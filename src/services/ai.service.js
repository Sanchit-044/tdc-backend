/**
 * ai.service.js
 *
 * AI-powered features using the Anthropic Claude API.
 *
 * Features:
 *  1. generateMatchIntro  — personalised email intro for a potential match
 *  2. generateCompatibilitySummary — natural-language explanation of why two
 *     profiles are compatible (shown on the match card)
 *  3. generateIcebreaker  — a short, fun conversation starter
 */

const Anthropic = require("@anthropic-ai/sdk");
const { calcAge } = require("./customer.service");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Helpers ──────────────────────────────────────────────────────────────────

function profileSummary(p) {
  const age = calcAge(p.dateOfBirth);
  return `
Name: ${p.firstName} ${p.lastName}
Age: ${age} | City: ${p.city} | Religion: ${p.religion}
Profession: ${p.designation} at ${p.currentCompany}
Education: ${p.degree} from ${p.undergraduateCollege}
Hobbies: ${(p.hobbies || []).join(", ")}
Lifestyle: Diet—${p.dietaryPreference}, Smoking—${p.smokingHabits}, Drinking—${p.drinkingHabits}
Wants kids: ${p.wantKids} | Open to relocate: ${p.openToRelocate}
About: ${p.aboutMe || "Not provided"}
  `.trim();
}

// ─── 1. Personalised Email Introduction ──────────────────────────────────────

/**
 * Generate a warm, professional introduction email from the matchmaker
 * to the customer, introducing a suggested match.
 *
 * @param {Object} customer  - TDC client
 * @param {Object} match     - Suggested match profile
 * @param {Object} matchData - Score + reasons from matching engine
 * @returns {string}         - Email body text
 */
async function generateMatchIntro(customer, match, matchData) {
  const prompt = `
You are a warm, professional Indian matchmaker from TDC (The Dating Company).
Write a SHORT, personalised introduction email (max 180 words) to ${customer.firstName} ${customer.lastName}
introducing a potential match: ${match.firstName} ${match.lastName}.

Customer profile:
${profileSummary(customer)}

Suggested match profile:
${profileSummary(match)}

Compatibility score: ${matchData.score}/100 (${matchData.label})
Key compatibility reasons: ${(matchData.reasons || []).join("; ")}

Tone: Warm, hopeful, professional. Mention 2-3 specific compatibility points.
Do NOT use generic phrases like "I hope this finds you well."
Start with the customer's first name. End with "Warm regards, Your TDC Matchmaker."
Output ONLY the email body — no subject line, no metadata.
  `.trim();

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 400,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].text.trim();
}

// ─── 2. Compatibility Summary ─────────────────────────────────────────────────

/**
 * Generate a 2-3 sentence natural language compatibility summary.
 * Displayed on match cards in the dashboard.
 */
async function generateCompatibilitySummary(customer, match, matchData) {
  const prompt = `
You are an expert Indian matchmaker. Write exactly 2-3 sentences explaining why
${customer.firstName} and ${match.firstName} are compatible.
Be specific, warm, and insightful. Mention shared values or complementary traits.
Score: ${matchData.score}/100. Key points: ${(matchData.reasons || []).join("; ")}
Output ONLY the 2-3 sentence summary. No headers.
  `.trim();

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 150,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].text.trim();
}

// ─── 3. Icebreaker ────────────────────────────────────────────────────────────

/**
 * Generate a fun, personalised icebreaker question the matchmaker can
 * share with the customer to start a conversation with their match.
 */
async function generateIcebreaker(customer, match) {
  const sharedHobbies = (customer.hobbies || []).filter((h) =>
    (match.hobbies || []).map((x) => x.toLowerCase()).includes(h.toLowerCase())
  );

  const prompt = `
Generate ONE fun, thoughtful icebreaker question that ${customer.firstName} could ask ${match.firstName}.
${sharedHobbies.length ? `They both enjoy: ${sharedHobbies.join(", ")}.` : ""}
${customer.city === match.city ? `They both live in ${customer.city}.` : ""}
Make it specific, light, and genuine. Output ONLY the question.
  `.trim();

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 80,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].text.trim();
}

// ─── 4. Profile Strength Feedback ────────────────────────────────────────────

/**
 * Give the matchmaker quick AI feedback on a customer's profile completeness
 * and suggestions to improve match quality.
 */
async function generateProfileFeedback(customer) {
  const prompt = `
You are an expert Indian matchmaker reviewing a client's matrimonial profile.
Provide 3 bullet-point suggestions (max 20 words each) to improve this profile for better matches.
Focus on what's missing or could be made more appealing.

Profile:
${profileSummary(customer)}

Output ONLY 3 bullets starting with "•". No intro text.
  `.trim();

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 200,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].text.trim();
}

module.exports = {
  generateMatchIntro,
  generateCompatibilitySummary,
  generateIcebreaker,
  generateProfileFeedback,
};