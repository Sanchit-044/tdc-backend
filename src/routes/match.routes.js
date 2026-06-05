const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/match.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);

// GET  /api/matches/:customerId              — get ranked matches for a customer
//      ?limit=20&ai=true
router.get("/:customerId", ctrl.getMatches);

// POST /api/matches/:customerId/send         — action a match ("Send Match" button)
//      body: { profileId, generateIntro?: boolean }
router.post("/:customerId/send", ctrl.sendMatch);

// GET  /api/matches/:customerId/sent         — history of sent matches
router.get("/:customerId/sent", ctrl.getSentMatches);

// PATCH /api/matches/sent/:id/status         — update sent match status
router.patch("/sent/:id/status", ctrl.updateSentStatus);

// POST /api/matches/:customerId/icebreaker   — AI icebreaker question
//      body: { profileId }
router.post("/:customerId/icebreaker", ctrl.getIcebreaker);

module.exports = router;