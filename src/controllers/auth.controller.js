/**
 * auth.controller.js
 */

const authService = require("../services/auth.service");

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }
    const result = await authService.login(username, password);
    res.json({ success: true, ...result });
  } catch (err) {
    // Don't leak "user not found" vs "wrong password" — uniform message
    res.status(401).json({ error: "Invalid username or password" });
  }
}

function getMe(req, res) {
  const profile = authService.getProfile(req.user.id);
  if (!profile) return res.status(404).json({ error: "User not found" });
  res.json({ success: true, matchmaker: profile });
}

module.exports = { login, getMe };