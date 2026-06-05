const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/customer.controller");
const { authenticate, requireAdmin } = require("../middleware/auth.middleware");

// All customer routes require authentication
router.use(authenticate);

// GET  /api/customers              — list (filtered by role)
router.get("/", ctrl.list);

// GET  /api/customers/:id          — single customer detail
router.get("/:id", ctrl.getOne);

// POST /api/customers              — create new customer
router.post("/", ctrl.create);

// PUT  /api/customers/:id          — full update
router.put("/:id", ctrl.update);

// PATCH /api/customers/:id/status  — update status only
router.patch("/:id/status", ctrl.updateStatus);

// GET  /api/customers/:id/profile-feedback  — AI tips
router.get("/:id/profile-feedback", ctrl.profileFeedback);

// DELETE /api/customers/:id        — admin only
router.delete("/:id", requireAdmin, ctrl.remove);

module.exports = router;