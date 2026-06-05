/**
 * matching.test.js — Unit tests for the matching algorithm
 */

const { getMatches, scoreMatch } = require("../src/services/matching.service");

const maleCust = {
  id: "cust_test_m",
  gender: "male",
  dateOfBirth: "1992-04-15",
  height: 178,
  income: 2400000,
  religion: "Hindu",
  caste: "Brahmin",
  partnerCastePreference: "open",
  wantKids: "yes",
  openToRelocate: "yes",
  openToPets: "maybe",
  dietaryPreference: "vegetarian",
  smokingHabits: "never",
  drinkingHabits: "occasionally",
  hobbies: ["Photography", "Trekking"],
  undergraduateCollege: "IIT Bombay",
  degree: "B.Tech",
  partnerAgeMin: 24,
  partnerAgeMax: 30,
};

const goodFemaleProfile = {
  id: "prof_test_f",
  gender: "female",
  dateOfBirth: "1995-06-20", // ~29 yrs — within range
  height: 163,
  income: 1200000,
  religion: "Hindu",
  caste: "Brahmin",
  wantKids: "yes",
  openToRelocate: "yes",
  openToPets: "yes",
  dietaryPreference: "vegetarian",
  smokingHabits: "never",
  drinkingHabits: "never",
  hobbies: ["Photography", "Yoga"],
  undergraduateCollege: "BITS Pilani",
  degree: "B.E.",
};

const incompatibleProfile = {
  id: "prof_test_inc",
  gender: "female",
  dateOfBirth: "1987-01-01", // ~37 yrs — outside range
  height: 170,
  income: 5000000,
  religion: "Christian",
  caste: "Other",
  wantKids: "no",        // dealbreaker
  openToRelocate: "no",
  openToPets: "no",
  dietaryPreference: "non_vegetarian",
  smokingHabits: "regularly",
  drinkingHabits: "regularly",
  hobbies: [],
  undergraduateCollege: "Unknown College",
  degree: "B.A.",
};

describe("scoreMatch", () => {
  it("returns a valid score object for compatible profiles", () => {
    const result = scoreMatch(maleCust, goodFemaleProfile);
    expect(result).not.toBeNull();
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.label).toBeDefined();
    expect(Array.isArray(result.reasons)).toBe(true);
    expect(result.scoreBreakdown).toBeDefined();
  });

  it("returns null for kids dealbreaker", () => {
    const result = scoreMatch(maleCust, incompatibleProfile);
    expect(result).toBeNull();
  });

  it("returns null for profiles outside age range", () => {
    // incompatibleProfile is 37 — outside partnerAgeMax=30
    const result = scoreMatch(
      { ...maleCust, wantKids: "no" }, // remove kids dealbreaker
      { ...incompatibleProfile, wantKids: "no" }
    );
    expect(result).toBeNull();
  });

  it("score is higher for more compatible profile", () => {
    const goodScore = scoreMatch(maleCust, goodFemaleProfile);
    // Create a mediocre profile
    const mediocre = {
      ...goodFemaleProfile,
      id: "mediocre",
      religion: "Sikh",
      dietaryPreference: "non_vegetarian",
      openToRelocate: "no",
      hobbies: [],
    };
    const mediocreScore = scoreMatch(maleCust, mediocre);
    if (goodScore && mediocreScore) {
      expect(goodScore.score).toBeGreaterThan(mediocreScore.score);
    }
  });
});

describe("getMatches", () => {
  const pool = [goodFemaleProfile, incompatibleProfile];

  it("filters to opposite gender only", () => {
    const results = getMatches(maleCust, pool);
    results.forEach((r) => expect(r.profile.gender).toBe("female"));
  });

  it("returns sorted by score descending", () => {
    const pool2 = [
      goodFemaleProfile,
      { ...goodFemaleProfile, id: "f2", hobbies: [], income: 200000 },
    ];
    const results = getMatches(maleCust, pool2);
    for (let i = 1; i < results.length; i++) {
      expect(results[i - 1].score).toBeGreaterThanOrEqual(results[i].score);
    }
  });

  it("respects the limit param", () => {
    const bigPool = Array.from({ length: 30 }, (_, i) => ({
      ...goodFemaleProfile,
      id: `f_${i}`,
    }));
    const results = getMatches(maleCust, bigPool, 5);
    expect(results.length).toBeLessThanOrEqual(5);
  });

  it("excludes same-gender profiles", () => {
    const maleProfile = { ...goodFemaleProfile, id: "m1", gender: "male" };
    const results = getMatches(maleCust, [maleProfile]);
    expect(results).toHaveLength(0);
  });
});