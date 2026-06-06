/**
 * ai.service.js
 *
 * AI-powered features using OpenAI GPT.
 *
 * Features:
 *  1. generateMatchIntro
 *  2. generateCompatibilitySummary
 *  3. generateIcebreaker
 *  4. generateProfileFeedback
 */

const OpenAI = require("openai");
const { calcAge } = require("./customer.service");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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

async function generateMatchIntro(customer, match, matchData) {
  const prompt = `
You are a warm, professional Indian matchmaker from TDC (The Dating Company).

Write a SHORT, personalised introduction email (max 180 words) to
${customer.firstName} ${customer.lastName}
introducing a potential match:
${match.firstName} ${match.lastName}.

Customer profile:
${profileSummary(customer)}

Suggested match profile:
${profileSummary(match)}

Compatibility score: ${matchData.score}/100 (${matchData.label})

Key compatibility reasons:
${(matchData.reasons || []).join("; ")}

Tone:
- Warm
- Hopeful
- Professional

Mention 2-3 specific compatibility points.

Do NOT use generic phrases like:
"I hope this finds you well"

Start with the customer's first name.

End with:
"Warm regards,
Your TDC Matchmaker"

Output ONLY the email body.
`;

  const response = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
    max_tokens: 400,
    temperature: 0.8,
  });

  return response.choices[0].message.content.trim();
}

// ─── 2. Compatibility Summary ────────────────────────────────────────────────

async function generateCompatibilitySummary(
  customer,
  match,
  matchData
) {
  const prompt = `
You are an expert Indian matchmaker.

Write exactly 2-3 sentences explaining why
${customer.firstName}
and
${match.firstName}
are compatible.

Be specific, warm, and insightful.

Mention:
- shared values
- lifestyle alignment
- complementary traits

Score:
${matchData.score}/100

Key points:
${(matchData.reasons || []).join("; ")}

Output ONLY the summary.
`;

  const response = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
    max_tokens: 150,
    temperature: 0.7,
  });

  return response.choices[0].message.content.trim();
}

// ─── 3. Icebreaker ────────────────────────────────────────────────────────────

async function generateIcebreaker(customer, match) {
  const sharedHobbies = (customer.hobbies || []).filter((h) =>
    (match.hobbies || [])
      .map((x) => x.toLowerCase())
      .includes(h.toLowerCase())
  );

  const prompt = `
Generate ONE fun and thoughtful icebreaker question.

${customer.firstName} could ask ${match.firstName}.

${
  sharedHobbies.length
    ? `Shared hobbies: ${sharedHobbies.join(", ")}`
    : ""
}

${
  customer.city === match.city
    ? `Both live in ${customer.city}`
    : ""
}

Requirements:
- light
- genuine
- natural

Output ONLY the question.
`;

  const response = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
    max_tokens: 80,
    temperature: 0.9,
  });

  return response.choices[0].message.content.trim();
}

// ─── 4. Profile Feedback ──────────────────────────────────────────────────────

async function generateProfileFeedback(customer) {
  const prompt = `
You are an expert Indian matchmaker.

Review this matrimonial profile.

${profileSummary(customer)}

Provide:

3 bullet-point suggestions

Rules:
- max 20 words each
- practical
- improve matchmaking success

Output ONLY bullets beginning with •
`;

  const response = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
    max_tokens: 200,
    temperature: 0.7,
  });

  return response.choices[0].message.content.trim();
}

module.exports = {
  generateMatchIntro,
  generateCompatibilitySummary,
  generateIcebreaker,
  generateProfileFeedback,
};