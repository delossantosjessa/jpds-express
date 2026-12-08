const crypto = require("crypto");

const secret = process.env.AUTH_SECRET || "local-development-secret-change-before-deploy";

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

function verify(token) {
  const [body, signature] = (token || "").split(".");
  if (!body || !signature) return null;
  const expected = crypto.createHmac("sha256", secret).update(body).digest();
  let received;
  try { received = Buffer.from(signature, "base64url"); } catch { return null; }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    return payload.exp > Date.now() ? payload : null;
  } catch { return null; }
}

function requireAuth(role) {
  return (req, res, next) => {
    const cookieToken = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith("jpds_token="))?.slice("jpds_token=".length);
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "") || cookieToken;
    const user = verify(token);
    if (!user) return res.status(401).json({ message: "Please log in to continue." });
    if (role && user.role !== role && user.role !== "teacher" && user.role !== "admin") return res.status(403).json({ message: "This account cannot access these records." });
    req.user = user;
    next();
  };
}

module.exports = { sign, requireAuth };
