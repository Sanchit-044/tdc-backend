const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/dashboard.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);

// GET /api/dashboard/stats     — aggregate stats
router.get("/stats", ctrl.getStats);

// GET /api/dashboard/activity  — recent activity feed
router.get("/activity", ctrl.getActivity);

module.exports = router;