/**
 * dashboard.controller.js
 * Returns aggregated stats for the matchmaker dashboard.
 */

const customerService = require("../services/customer.service");
const noteService = require("../services/note.service");
const sentMatchService = require("../services/sentMatch.service");
const { customers, notes, sentMatches } = require("../data/store");

/** GET /api/dashboard/stats */
function getStats(req, res, next) {
  try {
    const stats = customerService.getStats(req.user.id, req.user.role);

    // Sent matches count
    const myCustomerIds =
      req.user.role === "admin"
        ? customers.map((c) => c.id)
        : customers.filter((c) => c.matchmakerId === req.user.id).map((c) => c.id);

    const mySentMatches = sentMatches.filter((sm) =>
      myCustomerIds.includes(sm.customerId)
    );

    const recentActivity = buildRecentActivity(myCustomerIds);

    res.json({
      success: true,
      stats: {
        ...stats,
        totalMatchesSent: mySentMatches.length,
        pendingFollowUps: notes.filter(
          (n) => myCustomerIds.includes(n.customerId) && n.followUpDate
        ).length,
      },
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/dashboard/activity */
function getActivity(req, res, next) {
  try {
    const myCustomerIds =
      req.user.role === "admin"
        ? customers.map((c) => c.id)
        : customers.filter((c) => c.matchmakerId === req.user.id).map((c) => c.id);

    const activity = buildRecentActivity(myCustomerIds);
    res.json({ success: true, activity });
  } catch (err) {
    next(err);
  }
}

function buildRecentActivity(customerIds) {
  const events = [];

  // Recent notes
  notes
    .filter((n) => customerIds.includes(n.customerId))
    .slice(-5)
    .forEach((n) => {
      events.push({
        type: "note",
        icon: "📝",
        text: `Note added for customer`,
        customerId: n.customerId,
        timestamp: n.createdAt,
      });
    });

  // Recent sent matches
  sentMatches
    .filter((sm) => customerIds.includes(sm.customerId))
    .slice(-5)
    .forEach((sm) => {
      events.push({
        type: "match_sent",
        icon: "💌",
        text: `Match sent (${sm.label})`,
        customerId: sm.customerId,
        timestamp: sm.sentAt,
      });
    });

  // Sort newest first
  return events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 10);
}

module.exports = { getStats, getActivity };