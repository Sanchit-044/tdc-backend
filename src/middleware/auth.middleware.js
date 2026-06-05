/**
 * auth.middleware.js
 * Validates JWT on protected routes.
 */

const { verifyToken } = require("../services/auth.service");

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

/** Only allow admins */
function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

/**
 * Ensure the requesting matchmaker owns the customer,
 * or is an admin.
 */
function requireOwnership(customerField = "matchmakerId") {
  return (req, res, next) => {
    // Attached by customer controller after fetching the record
    const resourceOwnerId = req.resourceOwnerId;
    if (!resourceOwnerId) return next(); // skip if not set
    if (req.user.role === "admin" || req.user.id === resourceOwnerId) {
      return next();
    }
    return res.status(403).json({ error: "Access denied" });
  };
}

module.exports = { authenticate, requireAdmin, requireOwnership };