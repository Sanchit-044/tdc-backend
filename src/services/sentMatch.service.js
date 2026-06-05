/**
 * sentMatch.service.js
 * Records and retrieves matches that have been actioned ("Send Match" button).
 */

const { v4: uuidv4 } = require("uuid");
const { sentMatches } = require("../data/store");

const SEND_STATUSES = ["pending", "viewed", "interested", "not_interested", "meeting_scheduled"];

function listSentMatches(customerId) {
  return sentMatches
    .filter((m) => m.customerId === customerId)
    .sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
}

function recordSentMatch({ customerId, profileId, matchmakerId, score, label, introEmail }) {
  const existing = sentMatches.find(
    (m) => m.customerId === customerId && m.profileId === profileId
  );
  if (existing) {
    existing.sentAt = new Date().toISOString();
    existing.introEmail = introEmail || existing.introEmail;
    return existing;
  }

  const record = {
    id: "sm_" + uuidv4().replace(/-/g, "").slice(0, 8),
    customerId,
    profileId,
    matchmakerId,
    score,
    label,
    introEmail: introEmail || null,
    status: "pending",
    sentAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  sentMatches.push(record);
  return record;
}

function updateSentMatchStatus(id, status) {
  if (!SEND_STATUSES.includes(status)) throw new Error(`Invalid status: ${status}`);
  const idx = sentMatches.findIndex((m) => m.id === id);
  if (idx === -1) return null;
  sentMatches[idx].status = status;
  sentMatches[idx].updatedAt = new Date().toISOString();
  return sentMatches[idx];
}

module.exports = { listSentMatches, recordSentMatch, updateSentMatchStatus, SEND_STATUSES };