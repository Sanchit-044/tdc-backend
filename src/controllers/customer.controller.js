/**
 * customer.controller.js
 */

const customerService = require("../services/customer.service");
const aiService = require("../services/ai.service");

/** GET /api/customers */
function list(req, res, next) {
  try {
    const { status, gender, search } = req.query;
    const customers = customerService.listCustomers({
      matchmakerId: req.user.id,
      role: req.user.role,
      status,
      gender,
      search,
    });
    res.json({ success: true, count: customers.length, customers });
  } catch (err) {
    next(err);
  }
}

/** GET /api/customers/:id */
function getOne(req, res, next) {
  try {
    const customer = customerService.getCustomer(req.params.id);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    // Ownership check for non-admins
    if (req.user.role !== "admin" && customer.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json({ success: true, customer });
  } catch (err) {
    next(err);
  }
}

/** POST /api/customers */
function create(req, res, next) {
  try {
    const customer = customerService.createCustomer(req.body, req.user.id);
    res.status(201).json({ success: true, customer });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/customers/:id */
function update(req, res, next) {
  try {
    const existing = customerService.getCustomer(req.params.id);
    if (!existing) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && existing.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const updated = customerService.updateCustomer(req.params.id, req.body);
    res.json({ success: true, customer: updated });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/customers/:id/status */
function updateStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: "status is required" });

    const existing = customerService.getCustomer(req.params.id);
    if (!existing) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && existing.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const updated = customerService.updateStatus(req.params.id, status);
    res.json({ success: true, customer: updated });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/customers/:id — admin only */
function remove(req, res, next) {
  try {
    const deleted = customerService.deleteCustomer(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Customer not found" });
    res.json({ success: true, message: "Customer deleted" });
  } catch (err) {
    next(err);
  }
}

/** GET /api/customers/:id/profile-feedback — AI profile tips */
async function profileFeedback(req, res, next) {
  try {
    const customer = customerService.getCustomer(req.params.id);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: "AI service not configured (ANTHROPIC_API_KEY missing)" });
    }

    const feedback = await aiService.generateProfileFeedback(customer);
    res.json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getOne, create, update, updateStatus, remove, profileFeedback };