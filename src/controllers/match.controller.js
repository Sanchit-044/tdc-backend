/**
 * match.controller.js
 *
 * Orchestrates:
 *  1. Run matching algorithm against the profile pool
 *  2. Optionally enrich with AI summaries
 *  3. Record "Send Match" actions
 *  4. Return sent-match history
 */

const customerService = require("../services/customer.service");
const matchingService = require("../services/matching.service");
const sentMatchService = require("../services/sentMatch.service");
const aiService = require("../services/ai.service");

// We'll load the pool lazily — the caller injects it via app context
// (set on req.app.locals.profilePool by server startup)

/** GET /api/matches/:customerId — compute matches for a customer */
async function getMatches(req, res, next) {
  try {
    const customer = customerService.getCustomer(req.params.customerId);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && customer.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const pool = req.app.locals.profilePool || [];
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const withAI = req.query.ai === "true" && !!process.env.ANTHROPIC_API_KEY;

    const matches = matchingService.getMatches(customer, pool, limit);

    // Optionally add AI compatibility summary to top 5
    if (withAI && matches.length > 0) {
      const topN = Math.min(5, matches.length);
      await Promise.all(
        matches.slice(0, topN).map(async (m) => {
          try {
            m.aiSummary = await aiService.generateCompatibilitySummary(
              customer,
              m.profile,
              m
            );
          } catch {
            m.aiSummary = null;
          }
        })
      );
    }

    res.json({
      success: true,
      customerId: customer.id,
      customerName: `${customer.firstName} ${customer.lastName}`,
      count: matches.length,
      matches,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/matches/:customerId/send
 * Body: { profileId, generateIntro?: boolean }
 * Records the send action and optionally generates an AI intro email.
 */
async function sendMatch(req, res, next) {
  try {
    const { profileId, generateIntro = false } = req.body;
    if (!profileId) return res.status(400).json({ error: "profileId is required" });

    const customer = customerService.getCustomer(req.params.customerId);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && customer.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const pool = req.app.locals.profilePool || [];
    const matchProfile = pool.find((p) => p.id === profileId);
    if (!matchProfile) return res.status(404).json({ error: "Profile not found in pool" });

    // Re-score to get label / reasons
    const matchData = matchingService.scoreMatch(customer, matchProfile);
    if (!matchData) {
      return res.status(422).json({ error: "Profiles are not compatible enough to send" });
    }

    let introEmail = null;
    if (generateIntro && process.env.ANTHROPIC_API_KEY) {
      try {
        introEmail = await aiService.generateMatchIntro(customer, matchProfile, matchData);
      } catch {
        introEmail = null;
      }
    }

    const record = sentMatchService.recordSentMatch({
      customerId: customer.id,
      profileId,
      matchmakerId: req.user.id,
      score: matchData.score,
      label: matchData.label,
      introEmail,
    });

    // Bump customer status if it was "new" or "active_search"
    if (["new", "active_search"].includes(customer.status)) {
      customerService.updateStatus(customer.id, "matches_sent");
    }

    res.status(201).json({
      success: true,
      message: `Match sent for ${customer.firstName}`,
      sentMatch: record,
      introEmail,
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/matches/:customerId/sent — history of sent matches */
function getSentMatches(req, res, next) {
  try {
    const customer = customerService.getCustomer(req.params.customerId);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    if (req.user.role !== "admin" && customer.matchmakerId !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    const pool = req.app.locals.profilePool || [];
    const sent = sentMatchService.listSentMatches(req.params.customerId);

    // Hydrate with profile data
    const hydrated = sent.map((sm) => ({
      ...sm,
      profile: pool.find((p) => p.id === sm.profileId) || null,
    }));

    res.json({ success: true, count: hydrated.length, sentMatches: hydrated });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/matches/sent/:id/status */
function updateSentStatus(req, res, next) {
  try {
    const { status } = req.body;
    const updated = sentMatchService.updateSentMatchStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: "Sent match not found" });
    res.json({ success: true, sentMatch: updated });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/matches/:customerId/icebreaker
 * Body: { profileId }
 * Generate an AI icebreaker for the customer to use with a match.
 */
async function getIcebreaker(req, res, next) {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: "AI service not configured" });
    }

    const { profileId } = req.body;
    if (!profileId) return res.status(400).json({ error: "profileId is required" });

    const customer = customerService.getCustomer(req.params.customerId);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    const pool = req.app.locals.profilePool || [];
    const matchProfile = pool.find((p) => p.id === profileId);
    if (!matchProfile) return res.status(404).json({ error: "Profile not found" });

    const icebreaker = await aiService.generateIcebreaker(customer, matchProfile);
    res.json({ success: true, icebreaker });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMatches, sendMatch, getSentMatches, updateSentStatus, getIcebreaker };