/**
 * matching.service.js
 *
 * Core matching algorithm for TDC Matchmaker.
 *
 * Philosophy (based on Indian matrimonial research — Shaadi.com, BharatMatrimony,
 * Jeevansathi behavioural studies):
 *
 *  For MALE customers  → traditional compatibility matrix:
 *    - Partner younger (preferred), shorter, lower or similar income
 *    - Matching views on children, relocation, lifestyle
 *    - Religion / caste alignment (respects preferences)
 *    - Education & professional compatibility
 *
 *  For FEMALE customers → balanced modern matrix:
 *    - Partner older or same age (small preference)
 *    - Profession & education tier compatibility
 *    - Shared values: relocation, kids, pets
 *    - Emotional compatibility signals (dietary, hobbies, lifestyle)
 *    - Religion / caste alignment (respects preferences)
 *
 * Each factor returns a sub-score [0..1]. Factors are weighted and summed
 * to produce a final compatibility score [0..100].
 *
 * Score bands:
 *   85-100  → ⭐ Exceptional Match
 *   70-84   → 🌟 High Potential Match
 *   55-69   → 👍 Good Match
 *   40-54   → 🤝 Possible Match
 *   <40     → ❌ Low Compatibility (filtered out)
 */

const { calcAge } = require("./customer.service");

// ─── Weight Matrices ──────────────────────────────────────────────────────────

const MALE_WEIGHTS = {
  age: 0.15,
  height: 0.05,
  income: 0.10,
  kids: 0.15,
  relocation: 0.10,
  religionCaste: 0.15,
  lifestyle: 0.10,
  education: 0.10,
  pets: 0.05,
  hobbies: 0.05,
};

const FEMALE_WEIGHTS = {
  age: 0.10,
  height: 0.03,
  income: 0.08,
  kids: 0.15,
  relocation: 0.12,
  religionCaste: 0.12,
  lifestyle: 0.12,
  education: 0.13,
  pets: 0.05,
  hobbies: 0.10,
};

// ─── Scoring Factors ──────────────────────────────────────────────────────────

/** Age compatibility */
function scoreAge(customer, profile, gender) {
  const custAge = calcAge(customer.dateOfBirth);
  const profAge = calcAge(profile.dateOfBirth);
  const diff = profAge - custAge; // positive = profile older than customer

  if (gender === "male") {
    // Male customers prefer slightly younger partners (0-5 yrs younger ideal)
    if (diff >= -5 && diff <= 0) return 1.0;
    if (diff >= -8 && diff < -5) return 0.7;
    if (diff > 0 && diff <= 2) return 0.5;
    return 0.2;
  } else {
    // Female customers prefer same-age or slightly older (0-5 yrs older ideal)
    if (diff >= 0 && diff <= 5) return 1.0;
    if (diff > 5 && diff <= 8) return 0.7;
    if (diff >= -2 && diff < 0) return 0.6;
    return 0.2;
  }
}

/** Height compatibility */
function scoreHeight(customer, profile, gender) {
  if (!customer.height || !profile.height) return 0.5;
  const diff = profile.height - customer.height; // positive = profile taller

  if (gender === "male") {
    // Male customers typically prefer shorter partners
    if (diff >= -15 && diff <= -2) return 1.0;
    if (diff < -15) return 0.6;
    if (diff > -2 && diff <= 2) return 0.4;
    return 0.2;
  } else {
    // Female customers prefer taller partners
    if (diff >= 5 && diff <= 20) return 1.0;
    if (diff > 20) return 0.7;
    if (diff >= 0 && diff < 5) return 0.5;
    return 0.3;
  }
}

/** Income compatibility */
function scoreIncome(customer, profile, gender) {
  if (!customer.income || !profile.income) return 0.5;
  const ratio = profile.income / customer.income;

  if (gender === "male") {
    // Male customers (traditionally) prefer similar or lower income
    if (ratio >= 0.4 && ratio <= 1.0) return 1.0;
    if (ratio > 1.0 && ratio <= 1.3) return 0.7;
    if (ratio > 1.3 && ratio <= 1.6) return 0.4;
    return 0.2;
  } else {
    // Female customers prefer higher or similar income partner
    if (ratio >= 1.2 && ratio <= 2.5) return 1.0;
    if (ratio >= 1.0 && ratio < 1.2) return 0.8;
    if (ratio >= 0.8 && ratio < 1.0) return 0.5;
    return 0.3;
  }
}

/** Kids preference alignment */
function scoreKids(customer, profile) {
  if (customer.wantKids === profile.wantKids) return 1.0;
  // yes ↔ maybe is tolerable
  if (
    (customer.wantKids === "yes" && profile.wantKids === "maybe") ||
    (customer.wantKids === "maybe" && profile.wantKids === "yes")
  )
    return 0.6;
  // no ↔ maybe
  if (
    (customer.wantKids === "no" && profile.wantKids === "maybe") ||
    (customer.wantKids === "maybe" && profile.wantKids === "no")
  )
    return 0.4;
  // yes ↔ no — dealbreaker
  return 0.1;
}

/** Relocation compatibility */
function scoreRelocation(customer, profile) {
  if (customer.openToRelocate === profile.openToRelocate) return 1.0;
  if (customer.openToRelocate === "yes" || profile.openToRelocate === "yes")
    return 0.7;
  if (customer.openToRelocate === "maybe" || profile.openToRelocate === "maybe")
    return 0.5;
  return 0.2;
}

/** Religion / Caste alignment (respects declared preferences) */
function scoreReligionCaste(customer, profile) {
  let score = 0.5; // baseline

  // Religion match
  if (customer.religion && profile.religion) {
    if (customer.religion === profile.religion) score += 0.3;
    else score -= 0.2;
  }

  // Caste preference
  const pref = customer.castePreference || customer.partnerCastePreference;
  if (pref === "same_preferred" && customer.caste === profile.caste) score += 0.2;
  if (pref === "same_religion" && customer.religion === profile.religion)
    score += 0.1;
  if (pref === "open") score = Math.max(score, 0.7); // open → never penalise

  return Math.min(Math.max(score, 0), 1);
}

/** Lifestyle compatibility (diet, smoking, drinking) */
function scoreLifestyle(customer, profile) {
  let points = 0;
  let total = 0;

  if (customer.dietaryPreference && profile.dietaryPreference) {
    total++;
    if (customer.dietaryPreference === profile.dietaryPreference) points++;
    else if (
      customer.dietaryPreference === "vegetarian" &&
      profile.dietaryPreference === "non_vegetarian"
    )
      points += 0.3; // mild incompatibility
    else points += 0.6;
  }

  if (customer.smokingHabits && profile.smokingHabits) {
    total++;
    if (customer.smokingHabits === profile.smokingHabits) points++;
    else if (
      customer.smokingHabits === "never" &&
      profile.smokingHabits !== "never"
    )
      points += 0.2;
    else points += 0.6;
  }

  if (customer.drinkingHabits && profile.drinkingHabits) {
    total++;
    if (customer.drinkingHabits === profile.drinkingHabits) points++;
    else if (
      customer.drinkingHabits === "never" &&
      profile.drinkingHabits !== "never"
    )
      points += 0.3;
    else points += 0.6;
  }

  return total > 0 ? points / total : 0.5;
}

/**
 * Education / career tier compatibility.
 * Both having elite degrees (IIT/IIM/BITS/NIT/top MBA) = high tier.
 */
function scoreEducation(customer, profile) {
  const eliteKeywords = [
    "iit", "iim", "bits", "nit", "aiims", "isb", "xlri", "fms", "imc", "sp jain",
    "stanford", "mit", "oxford", "cambridge",
  ];

  const isElite = (college, degree) => {
    const text = ((college || "") + " " + (degree || "")).toLowerCase();
    return eliteKeywords.some((kw) => text.includes(kw));
  };

  const custElite = isElite(customer.undergraduateCollege, customer.degree);
  const profElite = isElite(profile.undergraduateCollege, profile.degree);

  if (custElite && profElite) return 1.0;
  if (!custElite && !profElite) return 0.8;
  return 0.5; // mixed
}

/** Pets compatibility */
function scorePets(customer, profile) {
  if (customer.openToPets === profile.openToPets) return 1.0;
  if (customer.openToPets === "maybe" || profile.openToPets === "maybe")
    return 0.6;
  return 0.3;
}

/** Hobby overlap */
function scoreHobbies(customer, profile) {
  const cHobbies = (customer.hobbies || []).map((h) => h.toLowerCase());
  const pHobbies = (profile.hobbies || []).map((h) => h.toLowerCase());
  if (!cHobbies.length || !pHobbies.length) return 0.5;

  const overlap = cHobbies.filter((h) => pHobbies.includes(h)).length;
  const union = new Set([...cHobbies, ...pHobbies]).size;
  return union > 0 ? overlap / union : 0.5;
}

// ─── Score Label ──────────────────────────────────────────────────────────────

function getScoreLabel(score) {
  if (score >= 85) return { label: "Exceptional Match", emoji: "⭐", tier: "exceptional" };
  if (score >= 70) return { label: "High Potential Match", emoji: "🌟", tier: "high" };
  if (score >= 55) return { label: "Good Match", emoji: "👍", tier: "good" };
  return { label: "Possible Match", emoji: "🤝", tier: "possible" };
}

// ─── Reasons Generator ────────────────────────────────────────────────────────

function generateReasons(scores, customer, profile) {
  const reasons = [];
  const custAge = calcAge(customer.dateOfBirth);
  const profAge = calcAge(profile.dateOfBirth);

  if (scores.kids >= 0.9)
    reasons.push(`Both share the same view on children (${customer.wantKids})`);
  if (scores.education >= 0.9)
    reasons.push("Both from elite academic institutions");
  if (scores.lifestyle >= 0.9)
    reasons.push("Lifestyle habits are closely aligned (diet, smoking, drinking)");
  if (scores.religionCaste >= 0.8)
    reasons.push(`Same religion${customer.caste === profile.caste ? " and caste" : ""}`);
  if (scores.relocation >= 0.9)
    reasons.push("Compatible relocation preferences");
  if (scores.hobbies >= 0.4)
    reasons.push("Shared hobbies and interests");
  if (scores.age >= 0.9) {
    const ageDiff = Math.abs(custAge - profAge);
    reasons.push(`Ideal age gap (${ageDiff} year${ageDiff !== 1 ? "s" : ""})`);
  }
  if (scores.income >= 0.9)
    reasons.push("Income compatibility aligns with preferences");

  // Concerns
  const concerns = [];
  if (scores.kids <= 0.2)
    concerns.push("Differing views on having children");
  if (scores.lifestyle < 0.4)
    concerns.push("Lifestyle habits may need discussion");

  return { reasons, concerns };
}

// ─── Main Match Function ──────────────────────────────────────────────────────

/**
 * Score a single profile against a customer.
 * Returns null if below minimum threshold.
 */
function scoreMatch(customer, profile) {
  const gender = customer.gender; // "male" | "female"
  const weights = gender === "male" ? MALE_WEIGHTS : FEMALE_WEIGHTS;

  const scores = {
    age: scoreAge(customer, profile, gender),
    height: scoreHeight(customer, profile, gender),
    income: scoreIncome(customer, profile, gender),
    kids: scoreKids(customer, profile),
    relocation: scoreRelocation(customer, profile),
    religionCaste: scoreReligionCaste(customer, profile),
    lifestyle: scoreLifestyle(customer, profile),
    education: scoreEducation(customer, profile),
    pets: scorePets(customer, profile),
    hobbies: scoreHobbies(customer, profile),
  };

  // Weighted sum → 0..100
  const raw = Object.entries(weights).reduce((sum, [key, w]) => {
    return sum + (scores[key] || 0) * w;
  }, 0);

  const finalScore = Math.round(raw * 100);

  // Hard filters
  if (scores.kids <= 0.15) return null; // kids dealbreaker
  if (finalScore < 40) return null;

  // Age range filter (customer's stated preference)
  if (customer.partnerAgeMin || customer.partnerAgeMax) {
    const profAge = calcAge(profile.dateOfBirth);
    if (customer.partnerAgeMin && profAge < customer.partnerAgeMin) return null;
    if (customer.partnerAgeMax && profAge > customer.partnerAgeMax) return null;
  }

  const { label, emoji, tier } = getScoreLabel(finalScore);
  const { reasons, concerns } = generateReasons(scores, customer, profile);

  return {
    profileId: profile.id,
    score: finalScore,
    label,
    emoji,
    tier,
    reasons,
    concerns,
    scoreBreakdown: Object.fromEntries(
      Object.entries(scores).map(([k, v]) => [k, Math.round(v * 100)])
    ),
  };
}

/**
 * Get top N matches from a pool for a given customer.
 *
 * @param {Object} customer - TDC customer
 * @param {Array}  pool     - Array of opposite-gender profiles
 * @param {number} limit    - Max results (default 20)
 * @returns {Array}         - Sorted match results with scores
 */
function getMatches(customer, pool, limit = 20) {
  // Pool must be opposite gender
  const oppositeGender = customer.gender === "male" ? "female" : "male";
  const candidates = pool.filter((p) => p.gender === oppositeGender);

  const results = candidates
    .map((profile) => {
      const match = scoreMatch(customer, profile);
      if (!match) return null;
      return { ...match, profile };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return results;
}

module.exports = { getMatches, scoreMatch };