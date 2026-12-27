require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const crypto = require("node:crypto");
const User = require("./models/User");
const Interest = require("./models/Interest");
const View = require("./models/ProfileView");
const { Conversation, Message } = require("./models/Message");
const { protect, adminOnly } = require("./middleware/auth");
const { generateAccessToken } = require("./utils/jwt");
const demo = process.argv.includes("--demo");
const app = express();
const adminName = process.env.ADMIN_USERNAME?.trim().toLowerCase();
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
async function configureAdmin() {
  if (!adminPassword) return;
  if (
    !adminName ||
    adminName.includes("@") ||
    !z.string().email().safeParse(adminEmail).success ||
    adminPassword.length < 16 ||
    Buffer.byteLength(adminPassword) > 72
  )
    throw Error(
      "Check ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD (16–72 bytes)",
    );
  const existing = await User.findOne({ email: adminEmail }).select(
    "+password",
  );
  if (existing) {
    if (!existing.managedAdmin || existing.role !== "admin")
      throw Error(
        "ADMIN_EMAIL belongs to an existing account. Choose another address.",
      );
    if (!(await existing.matchPassword(adminPassword))) {
      existing.password = adminPassword;
      await existing.save();
    }
  } else
    await User.create({
      fullName: "Vivah Admin",
      email: adminEmail,
      password: adminPassword,
      role: "admin",
      managedAdmin: true,
      gender: "Other",
      dateOfBirth: new Date("1970-01-01"),
    });
}
const google = require("./google");
const day = 86400000;
const since = (n) => new Date(Date.now() - day * n);
const route = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res)).catch(next);
const string = z.string().trim().max(100);
const member = z.object({
  fullName: string.min(2),
  gender: z.enum(["Male", "Female", "Other"]),
  dateOfBirth: z
    .string()
    .date()
    .refine((d) => {
      const cutoff = new Date();
      cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18);
      return new Date(d) <= cutoff && +d.slice(0, 4) >= 1900;
    }, "Members must be at least 18 years old"),
  city: string.min(1),
  profession: string.min(1),
  state: string.optional(),
  country: string.optional(),
  maritalStatus: z
    .enum(["never_married", "divorced", "widowed", "separated"])
    .optional(),
  height: z.number().int().min(100).max(250).nullable().optional(),
  education: string.optional(),
  college: string.optional(),
  annualIncome: string.optional(),
  religion: string.optional(),
  community: string.optional(),
  language: string.optional(),
  diet: string.optional(),
  hobbies: string.optional(),
  familySummary: string.max(400).optional(),
  aboutMe: string.max(800).optional(),
  expectations: string.max(500).optional(),
  seeking: z.enum(["Male", "Female", "Other", "Anyone"]).optional(),
  preferredMin: z.number().int().min(18).max(100).optional(),
  preferredMax: z.number().int().min(18).max(100).optional(),
  portrait: z
    .string()
    .max(800000)
    .regex(/^(data:image\/jpeg;base64,[a-zA-Z0-9+/=]+|)$/)
    .optional(),
});
const validRange = (p) => (p.preferredMin ?? 18) <= (p.preferredMax ?? 100);
const credentials = z.object({
  email: z.string().email().max(254).toLowerCase(),
  password: z.string().min(8).max(72),
});
const fields = Object.keys(member.shape);
function profile(user, own = false) {
  const obj = Object.fromEntries(
    fields.filter((k) => k !== "portrait").map((k) => [k, user[k]]),
  );
  const complete = Math.round(
    (100 * fields.filter((k) => user[k]).length) / fields.length,
  );
  if (!own) delete obj.dateOfBirth;
  return {
    ...obj,
    id: user.id,
    age: user.age,
    verified: Boolean(user.verifiedAt),
    demoMatched: demo && user.demoMatched,
    photo: !!user.portrait,
    sample:
      demo && user.portrait?.startsWith("sample") ? user.portrait : undefined,
    ...(own
      ? { complete, admin: user.role === "admin", saved: user.favourites }
      : {}),
  };
}
app.use(
  require("helmet")({
    contentSecurityPolicy: {
      directives: { "upgrade-insecure-requests": null },
    },
  }),
);
app.use(
  express.static("public", {
    setHeaders: (res, path) => {
      if (path.endsWith(".webp"))
        res.set("Cache-Control", "public, max-age=86400");
    },
  }),
);
app.use("/fonts/dm", express.static("node_modules/@fontsource/dm-sans/files"));
app.use("/fonts/lora", express.static("node_modules/@fontsource/lora/files"));
app.use("/api/me", express.json({ limit: "4mb" }));
app.use(express.json({ limit: "1mb" }));
app.get("/mode", (req, res) => res.json({ demo, google: google.enabled }));
app.use(
  "/session",
  require("express-rate-limit").rateLimit({ windowMs: 60000, limit: 25 }),
);
app.post(
  "/session/:action",
  route(async ({ params, body }, res) => {
    let user;
    if (params.action.startsWith("google")) {
      if (!google.enabled)
        return res
          .status(503)
          .json({ error: "Google sign-in is not configured." });
      if (params.action === "google-start")
        return res.json(await google.start());
      if (params.action === "google-register") {
        const data = member.refine(validRange).parse(body);
        const account = google.take(body.ticket);
        if (!account?.googleId)
          return res
            .status(400)
            .json({ error: "Please sign in with Google again." });
        user = await User.create({
          ...data,
          email: account.email,
          googleId: account.googleId,
          password: crypto.randomBytes(32).toString("hex"),
        });
      } else {
        const account = await google.finish(body).catch(() => null);
        if (!account)
          return res
            .status(401)
            .json({ error: "Google sign-in failed. Please try again." });
        user = await User.findOne({ googleId: account.googleId });
        if (!user) {
          if (await User.exists({ email: account.email }))
            return res.status(409).json({
              error:
                "This email already has an account. Sign in with your password.",
            });
          return res.json({
            ticket: google.keep(account),
            name: account.name,
            email: account.email,
          });
        }
      }
    } else if (demo && params.action === "demo")
      user = await User.findOne({ email: "demo@example.test" });
    else if (params.action === "register") {
      const data = member.merge(credentials).refine(validRange).parse(body);
      user = await User.create(data);
    } else {
      const identifier = String(body.email || "")
        .trim()
        .toLowerCase();
      const { email, password } = credentials.parse({
        ...body,
        email:
          adminPassword && identifier === adminName ? adminEmail : identifier,
      });
      user = await User.findOne({ email }).select("+password");
      if (
        !user ||
        (user.managedAdmin && (!adminPassword || email !== adminEmail)) ||
        !(await user.matchPassword(password))
      )
        return res.status(401).json({ error: "Incorrect email or password" });
    }
    if (!user.isActive || user.isSuspended) return res.sendStatus(403);
    res.json({ token: generateAccessToken(user.id, user.role) });
  }),
);
app.use("/api", protect, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!req.user.isActive) return res.sendStatus(403);
  next();
});
require("./verification")(app, demo, route);
const visible = (u) => ({
  managedAdmin: { $ne: true },
  isActive: true,
  isSuspended: false,
  _id: { $ne: u._id, $nin: u.blockedUsers },
  blockedUsers: { $ne: u._id },
});
const involved = (id) => ({ $or: [{ sender: id }, { receiver: id }] });
const trend = (Model, field, query = {}) =>
  Model.aggregate([
    { $match: { ...query, [field]: { $gte: since(60) } } },
    {
      $group: {
        _id: { $dateToString: { date: "$" + field, format: "%Y-%m-%d" } },
        count: { $sum: 1 },
      },
    },
  ]);
app.get(
  "/api/home",
  route(async ({ user: u }, res) => {
    const projection = Object.fromEntries(fields.map((k) => [k, 1]));
    // Return only a demo tile identifier or the image URI prefix.
    projection.portrait = {
      $substrBytes: [{ $ifNull: ["$portrait", ""] }, 0, 7],
    };
    const [people, threads] = await Promise.all([
      User.find(visible(u))
        .select({ ...projection, verifiedAt: 1, demoMatched: 1 })
        .sort({ joinedAt: 1 }),
      Conversation.find({ participants: u.id, isBlocked: false }).select("_id"),
    ]);
    const ids = people.map((p) => p._id);
    const viewQuery = {
      viewed: u._id,
      viewer: { $in: ids },
      viewedAt: { $gte: since(60) },
    };
    const messageQuery = {
      conversation: { $in: threads.map((t) => t._id) },
      sender: { $in: ids },
      createdAt: { $gte: since(60) },
    };
    const [interests, views, messages, viewTotals, messageTotals, unread] =
      await Promise.all([
        Interest.find({
          ...involved(u.id),
          sender: { $in: [u._id, ...ids] },
          receiver: { $in: [u._id, ...ids] },
        }).select("sender receiver status createdAt updatedAt respondedAt"),
        View.find(viewQuery)
          .sort({ viewedAt: -1 })
          .limit(40)
          .select("viewer viewedAt -_id"),
        Message.find(messageQuery)
          .sort({ createdAt: -1 })
          .limit(40)
          .select("sender createdAt -_id"),
        trend(View, "viewedAt", viewQuery),
        trend(Message, "createdAt", messageQuery),
        Message.countDocuments({ ...messageQuery, isRead: false }),
      ]);
    res.json({
      me: profile(u, true),
      people: people.map((p) => profile(p)),
      interests,
      views,
      messages,
      viewTotals,
      messageTotals,
      unread,
    });
  }),
);
app.put(
  "/api/me",
  route(async ({ user, body }, res) => {
    user.set(
      member.refine(validRange, "Check your preferred age range").parse(body),
    );
    if (body.gallery !== undefined) {
      const image = member.shape.portrait.unwrap().min(24);
      const batch = z.array(image).min(1).max(5).parse(body.gallery);
      user.portrait = batch[0];
      user.gallery = batch.slice(1);
    }
    if (body.gallery !== undefined || body.portrait !== undefined) {
      user.$inc("photoVersion", 1);
      user.set({ verifiedAt: null, demoMatched: false, isVerified: false });
    }
    await user.save();
    res.json({ ok: true });
  }),
);
app.get(
  "/api/performance",
  adminOnly,
  route(async (req, res) => {
    const [
      members,
      verified,
      suspended,
      signups,
      views,
      interests,
      matches,
      messages,
    ] = await Promise.all([
      User.countDocuments({ managedAdmin: { $ne: true } }),
      User.countDocuments({ verifiedAt: { $type: "date" } }),
      User.countDocuments({ isSuspended: true }),
      trend(User, "joinedAt", { managedAdmin: { $ne: true } }),
      trend(View, "viewedAt"),
      trend(Interest, "createdAt"),
      trend(Interest, "respondedAt", { status: "matched" }),
      trend(Message, "createdAt"),
    ]);
    res.json({
      members,
      verified,
      suspended,
      signups,
      views,
      interests,
      matches,
      messages,
    });
  }),
);
app.get(
  "/api/gallery/:id",
  route(async ({ params, user }, res) => {
    if (!mongoose.isObjectIdOrHexString(params.id)) return res.sendStatus(404);
    const query =
      params.id === user.id
        ? { _id: user.id }
        : { ...visible(user), $and: [{ _id: params.id }] };
    const candidate = await User.findOne(query).select("portrait +gallery");
    if (!candidate) return res.sendStatus(404);
    res.json({
      images: [candidate.portrait, ...(candidate.gallery || [])].filter(
        Boolean,
      ),
    });
  }),
);
app.use("/api/member/:id", routePerson);
function routePerson(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id))
    return res.sendStatus(404);
  User.findOne({ ...visible(req.user), $and: [{ _id: req.params.id }] })
    .then((p) => {
      if (!p) return res.sendStatus(404);
      req.person = p;
      next();
    })
    .catch(next);
}
app.get("/api/me/photo", (req, res) => res.json({ photo: req.user.portrait }));
app.get("/api/member/:id/photo", (req, res) =>
  res.json({ photo: req.person.portrait }),
);
app.post(
  "/api/member/:id/:action",
  route(async ({ user: u, person: p, params, body }, res) => {
    const pair = {
      $or: [
        { sender: u.id, receiver: p.id },
        { sender: p.id, receiver: u.id },
      ],
    };
    const conflict = () =>
      res
        .status(409)
        .json({ error: "This connection has changed. Refresh and try again." });
    switch (params.action) {
      case "view":
        if (
          !(await View.exists({
            viewer: u.id,
            viewed: p.id,
            viewedAt: { $gte: since(1) },
          }))
        )
          await View.create({ viewer: u.id, viewed: p.id });
        break;
      case "save":
      case "remove":
        await User.updateOne(
          { _id: u.id },
          {
            [params.action === "save" ? "$addToSet" : "$pull"]: {
              favourites: p.id,
            },
          },
        );
        break;
      case "block":
        await User.updateOne(
          { _id: u.id },
          { $addToSet: { blockedUsers: p.id }, $pull: { favourites: p.id } },
        );
        break;
      case "send":
        if (await Interest.exists(pair)) return conflict();
        await Interest.create({ sender: u.id, receiver: p.id });
        break;
      case "accept":
      case "decline":
        if (
          !(await Interest.findOneAndUpdate(
            { sender: p.id, receiver: u.id, status: "pending" },
            {
              status: params.action === "accept" ? "matched" : "declined",
              respondedAt: new Date(),
            },
          ))
        )
          return conflict();
        break;
      case "chat":
      case "write": {
        if (!(await Interest.exists({ ...pair, status: "matched" })))
          return res.sendStatus(403);
        const participants = [u.id, p.id].sort();
        let thread = await Conversation.findOne({
          participants: { $all: participants },
          isBlocked: false,
        });
        if (!thread) {
          const pairKey = participants.join(":");
          thread = await Conversation.findOneAndUpdate(
            { pairKey },
            { $setOnInsert: { participants } },
            { upsert: true, new: true },
          );
          if (thread.isBlocked) return res.sendStatus(403);
        }
        if (params.action === "write")
          await Message.create({
            conversation: thread.id,
            sender: u.id,
            text: z.string().trim().min(1).max(1000).parse(body.text),
          });
        await Message.updateMany(
          { conversation: thread.id, sender: p.id, isRead: false },
          { isRead: true, readAt: new Date() },
        );
        return res.json(
          await Message.find({ conversation: thread.id }).sort({
            createdAt: 1,
          }),
        );
      }
      default:
        return res.sendStatus(404);
    }
    res.json({ ok: true });
  }),
);
app.use((err, req, res, next) => {
  if (err instanceof z.ZodError)
    return res.status(400).json({
      error: err.issues[0].path.join(" ") + " " + err.issues[0].message,
    });
  if (err.code === 11000)
    return res.status(409).json({ error: "This record already exists." });
  console.error(err.name);
  res.status(500).json({ error: "Unable to complete request" });
});
async function start() {
  if (demo) {
    process.env.JWT_SECRET = crypto.randomBytes(48).toString("hex");
    process.env.JWT_EXPIRE = "8h";
    await require("./sample")();
  } else {
    if (!process.env.JWT_SECRET || !process.env.MONGO_URI)
      throw Error("Set MONGO_URI and JWT_SECRET");
    await mongoose.connect(process.env.MONGO_URI);
  }
  await configureAdmin();
  app.listen(process.env.PORT || 5050, "127.0.0.1", () =>
    console.log(
      "Vivah Connect at http://127.0.0.1:" + (process.env.PORT || 5050),
    ),
  );
}
start().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
