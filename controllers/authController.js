const crypto = require("crypto");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { sign } = require("../middleware/auth");

const models = { student: Student, teacher: Teacher };
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, (error, key) => {
    if (error) return reject(error);
    resolve(`${salt}:${key.toString("hex")}`);
  }));
}

async function setupAccount(req, res) {
  const { role, email, password } = req.body || {};
  if (!models[role] || typeof email !== "string" || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ message: "Choose student or teacher, enter a valid email, and use a password of at least 8 characters." });
  }
  try {
    const Model = models[role];
    const account = await Model.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!account) return res.status(404).json({ message: "No matching student or teacher record was found. Ask the school to add your record first." });
    if (account.passwordHash) return res.status(409).json({ message: "This record already has a login. Please sign in." });
    account.passwordHash = await hashPassword(password);
    await account.save();
    res.status(201).json({ message: "Login created. You can now sign in." });
  } catch (error) {
    console.error("Account setup failed:", error);
    res.status(500).json({ message: "Could not create login." });
  }
}

async function login(req, res) {
  const { role, email, password } = req.body || {};
  if (role === "admin") {
    const expectedUsername = process.env.ADMIN_USERNAME || "admin";
    const expectedPassword = process.env.ADMIN_PASSWORD || "Admin123!";
    const usernameMatches = typeof email === "string" && crypto.timingSafeEqual(
      crypto.createHash("sha256").update(email).digest(),
      crypto.createHash("sha256").update(expectedUsername).digest()
    );
    const passwordMatches = typeof password === "string" && crypto.timingSafeEqual(
      crypto.createHash("sha256").update(password).digest(),
      crypto.createHash("sha256").update(expectedPassword).digest()
    );
    if (!usernameMatches || !passwordMatches) return res.status(401).json({ message: "Username or password is incorrect." });
    const name = process.env.ADMIN_NAME || "Administrator";
    const token = sign({ role: "admin", id: "admin", name, exp: Date.now() + 8 * 60 * 60 * 1000 });
    res.cookie("jpds_token", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 });
    return res.json({ message: `Welcome, ${name}.`, user: { role: "admin", id: "admin", name } });
  }
  if (!models[role] || typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Choose a role and enter your email and password." });
  }
  try {
    const account = await models[role].findOne({ email: email.trim().toLowerCase() }).select("+passwordHash id name email");
    if (!account?.passwordHash) return res.status(401).json({ message: "Email or password is incorrect. Create your login first if this is your first time." });
    const [salt, savedHash] = account.passwordHash.split(":");
    const attemptedHash = await hashPassword(password, salt);
    const saved = Buffer.from(savedHash, "hex");
    const attempted = Buffer.from(attemptedHash.split(":")[1], "hex");
    if (saved.length !== attempted.length || !crypto.timingSafeEqual(saved, attempted)) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    const token = sign({ role, id: account.id, name: account.name, exp: Date.now() + 8 * 60 * 60 * 1000 });
    res.cookie("jpds_token", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 });
    res.json({ message: `Welcome, ${account.name}.`, user: { role, id: account.id, name: account.name } });
  } catch (error) {
    console.error("Login failed:", error);
    res.status(500).json({ message: "Could not sign in." });
  }
}

function logout(req, res) {
  res.clearCookie("jpds_token", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.status(200).json({ message: "Signed out." });
}

module.exports = { setupAccount, login, logout };
