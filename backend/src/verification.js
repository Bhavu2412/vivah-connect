const { randomInt, randomUUID } = require("node:crypto");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { rateLimit } = require("express-rate-limit");
const User = require("./models/User");

const pending = new Map();
const ttl = 5 * 60 * 1000;
setInterval(() => {
  for (const [id, entry] of pending)
    if (entry.until <= Date.now()) pending.delete(id);
}, 60000).unref();

async function twilio(endpoint, params) {
  const {
    TWILIO_ACCOUNT_SID: sid,
    TWILIO_AUTH_TOKEN: key,
    TWILIO_VERIFY_SERVICE_SID: service,
  } = process.env;
  if (!sid || !key || !service) return null;
  const response = await fetch(
    "https://verify.twilio.com/v2/Services/" + service + "/" + endpoint,
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization:
          "Basic " + Buffer.from(sid + ":" + key).toString("base64"),
      },
      body: new URLSearchParams(params),
    },
  );
  return response.ok ? response.json() : null;
}

let running = 0;
function compare(images) {
  return new Promise((resolve, reject) => {
    const cwd = path.resolve(__dirname, "..");
    const proc = spawn(
      path.join(cwd, ".venv/bin/python"),
      ["verification/match.py"],
      { cwd, timeout: 18000, stdio: ["pipe", "pipe", "ignore"] },
    );
    let out = "";
    proc.stdout.on("data", (chunk) => (out += chunk));
    proc.once("error", reject);
    proc.stdin.on("error", reject);
    proc.once("close", (code) => {
      if (code !== 0) return reject(Error("Matcher unavailable"));
      try {
        resolve(JSON.parse(out));
      } catch (error) {
        reject(error);
      }
    });
    proc.stdin.end(JSON.stringify(images));
  });
}

module.exports = function verification(app, demo, route) {
  const limit = (max, byAccount = false) =>
    rateLimit({
      windowMs: 15 * 60000,
      limit: max,
      ...(byAccount ? { keyGenerator: (req) => req.user.id } : {}),
      message: { error: "Too many attempts. Please wait 15 minutes." },
    });
  app.use("/api/verify", limit(30), limit(15, true));
  app.post(
    "/api/verify/send",
    limit(4, true),
    route(async ({ user, body }, res) => {
      const phone = String(body.phone || "").replace(/[\s()-]/g, "");
      if (!/^\+[1-9]\d{7,14}$/.test(phone))
        return res
          .status(400)
          .json({ error: "Enter a mobile number with its country code." });
      if (!user.portrait?.startsWith("data:image/jpeg;"))
        return res
          .status(400)
          .json({ error: "Upload your own photos before starting." });
      const entry = {
        phone,
        version: user.photoVersion || 0,
        attempts: 0,
        until: Date.now() + ttl,
      };
      if (demo) entry.code = String(randomInt(100000, 1000000));
      else {
        const result = await twilio("Verifications", {
          To: phone,
          Channel: "sms",
        }).catch(() => null);
        if (!result?.sid || result.status !== "pending")
          return res
            .status(503)
            .json({
              error:
                "SMS delivery unavailable. Check the Verify service configuration.",
            });
        entry.sid = result.sid;
      }
      pending.set(user.id, entry);
      res.json({ demoCode: entry.code });
    }),
  );
  app.post(
    "/api/verify/code",
    route(async ({ user, body }, res) => {
      const entry = pending.get(user.id);
      if (
        !entry ||
        entry.challenge ||
        entry.until < Date.now() ||
        ++entry.attempts > 5
      )
        return res.status(400).json({ error: "Request a new code." });
      const code = String(body.code || "");
      const result =
        !demo && /^\d{4,10}$/.test(code)
          ? await twilio("VerificationCheck", {
              VerificationSid: entry.sid,
              Code: code,
            }).catch(() => null)
          : null;
      const valid = demo
        ? entry.code === code
        : result?.status === "approved" &&
          result.to === entry.phone &&
          result.sid === entry.sid;
      if (!valid || pending.get(user.id) !== entry)
        return res.status(400).json({ error: "Invalid or expired code." });
      entry.challenge = randomUUID();
      entry.until = Date.now() + ttl;
      res.json({ challenge: entry.challenge });
    }),
  );
  app.post(
    "/api/verify/selfie",
    route(async ({ user, body }, res) => {
      const entry = pending.get(user.id);
      if (
        !entry?.challenge ||
        entry.challenge !== body.challenge ||
        entry.until < Date.now() ||
        entry.version !== (user.photoVersion || 0)
      )
        return res
          .status(403)
          .json({ error: "Repeat the phone check to start a fresh capture." });
      if (
        body.consent !== true ||
        typeof body.selfie !== "string" ||
        body.selfie.length > 800000 ||
        !body.selfie.startsWith("data:image/jpeg;base64,")
      )
        return res
          .status(400)
          .json({ error: "Consent and a camera capture are required." });
      if (running >= 2 || entry.busy)
        return res.status(429).json({ error: "Please retry in a moment." });
      entry.busy = true;
      running++;
      try {
        const profile = await User.findById(user.id).select(
          "portrait photoVersion +gallery",
        );
        if (!profile?.portrait || (profile.photoVersion || 0) !== entry.version)
          return res.sendStatus(409);
        const check = await compare([
          body.selfie,
          profile.portrait,
          ...(profile.gallery || []),
        ]).catch(() => null);
        if (!check)
          return res
            .status(503)
            .json({
              error:
                "Photo comparison unavailable. Check the local model installation.",
            });
        if (!check.matched) {
          const image = check.index ? "Photo " + check.index : "Selfie";
          return res
            .status(422)
            .json({
              error:
                check.issue === "face"
                  ? image + ": show exactly one clear, well-lit face."
                  : image +
                    " could not be matched. Retake the selfie or update your photos.",
            });
        }
        if (pending.get(user.id) !== entry || entry.until < Date.now())
          return res.sendStatus(409);
        pending.delete(user.id);
        const update = demo
          ? { demoMatched: true }
          : { phone: entry.phone, verifiedAt: new Date() };
        const result = await User.updateOne(
          { _id: user.id, photoVersion: entry.version || { $in: [0, null] } },
          { $set: update },
        );
        if (!result.matchedCount)
          return res
            .status(409)
            .json({ error: "Photos changed. Verify again." });
        res.json({ verified: !demo });
      } finally {
        running--;
        entry.busy = false;
      }
    }),
  );
};
