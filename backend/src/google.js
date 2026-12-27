const { OAuth2Client } = require("google-auth-library");
const { randomBytes } = require("node:crypto");
const {
  GOOGLE_CLIENT_ID: id,
  GOOGLE_CLIENT_SECRET: secret,
  GOOGLE_REDIRECT_URI: redirect,
} = process.env;
const client =
  id?.endsWith(".apps.googleusercontent.com") && secret && redirect
    ? new OAuth2Client(id, secret, redirect)
    : null;
const flows = new Map();
const random = () => randomBytes(32).toString("hex");
function keep(value) {
  const key = random();
  flows.set(key, value);
  setTimeout(() => flows.delete(key), 300000).unref();
  return key;
}
function take(key) {
  const value = flows.get(key);
  flows.delete(key);
  return value;
}
async function start() {
  const { codeVerifier, codeChallenge } =
    await client.generateCodeVerifierAsync();
  const nonce = random(),
    state = keep({ nonce, codeVerifier });
  return {
    state,
    url: client.generateAuthUrl({
      scope: ["openid", "email", "profile"],
      state,
      nonce,
      prompt: "select_account",
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    }),
  };
}
async function finish({ state, code }) {
  const pending = take(state);
  if (!pending?.nonce || typeof code !== "string") return null;
  const { tokens } = await client.getToken({
    code,
    codeVerifier: pending.codeVerifier,
  });
  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: id,
  });
  const data = ticket.getPayload();
  if (
    data.nonce !== pending.nonce ||
    data.email_verified !== true ||
    !data.sub ||
    !data.email
  )
    return null;
  return {
    googleId: data.sub,
    email: data.email.toLowerCase(),
    name: data.name || "",
  };
}
module.exports = { enabled: !!client, start, finish, keep, take };
