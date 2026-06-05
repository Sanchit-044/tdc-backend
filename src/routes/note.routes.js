const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/note.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);

// GET    /api/notes/:customerId         — list notes for a customer
router.get("/:customerId", ctrl.list);

// POST   /api/notes/:customerId         — add a note
router.post("/:customerId", ctrl.create);

// PUT    /api/notes/entry/:id           — edit a note
router.put("/entry/:id", ctrl.update);

// DELETE /api/notes/entry/:id           — delete a note
router.delete("/entry/:id", ctrl.remove);

module.exports = router;