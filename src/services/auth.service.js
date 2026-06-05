/**
 * auth.service.js
 * Handles password hashing, JWT generation, and verification.
 */

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { matchmakers, hashedPasswords } = require("../data/store");

const JWT_SECRET = process.env.JWT_SECRET || "tdc_secret_key_change_in_prod";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "8h";

/**
 * Pre-hash all plain-text passwords at server start.
 * In production, store only bcrypt hashes — never plain text.
 */
async function initPasswords() {
  for (const mm of matchmakers) {
    const plainPassword = mm.passwordPlain || mm.password;
    if (plainPassword) {
      hashedPasswords[mm.id] = await bcrypt.hash(plainPassword, 10);
    }
  }
  console.log("✅  Passwords initialised");
}

/**
 * Attempt login — returns { matchmaker, token } or throws.
 */
async function login(username, password) {
  const mm = matchmakers.find(
    (m) => m.username.toLowerCase() === username.toLowerCase()
  );
  if (!mm) throw new Error("Invalid username or password");

  const hash = hashedPasswords[mm.id];
  const valid = await bcrypt.compare(password, hash);
  if (!valid) throw new Error("Invalid username or password");

  const payload = { id: mm.id, username: mm.username, role: mm.role };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  const { passwordPlain: _plainPassword, password: _password, ...safeProfile } = mm;
  return { matchmaker: safeProfile, token };
}

/**
 * Verify a JWT and return the decoded payload.
 */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

/**
 * Return safe matchmaker profile by ID (no password fields).
 */
function getProfile(id) {
  const mm = matchmakers.find((m) => m.id === id);
  if (!mm) return null;
  const { passwordPlain: _plainPassword, password: _password, ...safe } = mm;
  return safe;
}

module.exports = { initPasswords, login, verifyToken, getProfile };