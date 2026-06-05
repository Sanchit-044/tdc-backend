/**
 * profilePool.js
 *
 * Loads the 100 opposite-gender profiles from the user-supplied JSON file.
 * Expected location: src/data/profiles.json
 *
 * Each profile must have at minimum:
 *   id, gender, firstName, lastName, dateOfBirth, city, religion,
 *   income, height, wantKids, openToRelocate
 *
 * Missing optional fields are defaulted gracefully so the matching
 * algorithm never throws on undefined access.
 */

const fs = require("fs");
const path = require("path");

const PROFILE_PATH = path.join(__dirname, "../data/profiles.json");

const DEFAULTS = {
  hobbies: [],
  dietaryPreference: "not_specified",
  smokingHabits: "not_specified",
  drinkingHabits: "not_specified",
  openToPets: "maybe",
  caste: null,
  undergraduateCollege: "",
  degree: "",
  currentCompany: "",
  designation: "",
  languagesKnown: [],
  siblings: 0,
  aboutMe: "",
  profilePhoto: null,
  tags: [],
};

function loadProfiles() {
  if (!fs.existsSync(PROFILE_PATH)) {
    console.warn(
      `⚠️  profiles.json not found at ${PROFILE_PATH}.\n` +
        `   Place your 100 dummy profiles there.\n` +
        `   Matching will return empty results until the file exists.`
    );
    return [];
  }

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));
  } catch (e) {
    console.error("❌  Failed to parse profiles.json:", e.message);
    return [];
  }

  if (!Array.isArray(raw)) {
    console.error("❌  profiles.json must export a JSON array");
    return [];
  }

  // Apply defaults and basic validation
  const valid = [];
  const required = ["id", "gender", "firstName", "lastName", "dateOfBirth"];

  raw.forEach((p, i) => {
    const missing = required.filter((f) => !p[f]);
    if (missing.length) {
      console.warn(`⚠️  Profile at index ${i} missing: ${missing.join(", ")} — skipped`);
      return;
    }
    valid.push({ ...DEFAULTS, ...p });
  });

  console.log(`✅  Loaded ${valid.length} profiles from profiles.json`);
  return valid;
}

module.exports = { loadProfiles };