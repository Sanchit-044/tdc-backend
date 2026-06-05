/**
 * note.controller.js
 */

const noteService = require("../services/note.service");
const customerService = require("../services/customer.service");

/** GET /api/notes/:customerId */
function list(req, res, next) {
  try {
    const customer = customerService.getCustomer(req.params.customerId);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && customer.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const notes = noteService.listNotes(req.params.customerId);
    res.json({ success: true, count: notes.length, notes });
  } catch (err) {
    next(err);
  }
}

/** POST /api/notes/:customerId */
function create(req, res, next) {
  try {
    const customer = customerService.getCustomer(req.params.customerId);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && customer.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const { type, title, body, followUpDate } = req.body;
    if (!body) return res.status(400).json({ error: "body is required" });

    const note = noteService.createNote({
      customerId: req.params.customerId,
      matchmakerId: req.user.id,
      type: type || "general",
      title,
      body,
      followUpDate,
    });

    res.status(201).json({ success: true, note });
  } catch (err) {
    next(err);
  }
}

/** PUT /api/notes/entry/:id */
function update(req, res, next) {
  try {
    const updated = noteService.updateNote(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Note not found" });
    res.json({ success: true, note: updated });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/notes/entry/:id */
function remove(req, res, next) {
  try {
    const deleted = noteService.deleteNote(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Note not found" });
    res.json({ success: true, message: "Note deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };