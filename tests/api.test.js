/**
 * api.test.js — Integration tests using supertest
 * Run: npm test
 */

const request = require("supertest");
const app = require("../src/app");
const { initPasswords } = require("../src/services/auth.service");

let token = "";
let adminToken = "";

beforeAll(async () => {
  await initPasswords();
  // Load empty profile pool for tests
  app.locals.profilePool = [];
});

// ─── Auth ─────────────────────────────────────────────────────────────────────

describe("POST /api/auth/login", () => {
  it("returns 400 with missing credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(400);
  });

  it("returns 401 with wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "priya.sharma", password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("logs in successfully and returns a token", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "priya.sharma", password: "TDC@2024" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.matchmaker.username).toBe("priya.sharma");
    token = res.body.token;
  });

  it("admin can log in", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Admin@123" });
    expect(res.status).toBe(200);
    adminToken = res.body.token;
  });
});

describe("GET /api/auth/me", () => {
  it("returns 401 without token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns matchmaker profile with valid token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.matchmaker.username).toBe("priya.sharma");
  });
});

// ─── Customers ────────────────────────────────────────────────────────────────

describe("GET /api/customers", () => {
  it("returns 401 without auth", async () => {
    const res = await request(app).get("/api/customers");
    expect(res.status).toBe(401);
  });

  it("returns assigned customers for matchmaker", async () => {
    const res = await request(app)
      .get("/api/customers")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.customers)).toBe(true);
  });

  it("filters by gender", async () => {
    const res = await request(app)
      .get("/api/customers?gender=male")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    res.body.customers.forEach((c) => expect(c.gender).toBe("male"));
  });
});

describe("GET /api/customers/:id", () => {
  it("returns 404 for non-existent customer", async () => {
    const res = await request(app)
      .get("/api/customers/cust_nonexistent")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("returns customer detail for owned customer", async () => {
    const res = await request(app)
      .get("/api/customers/cust_001")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.customer.id).toBe("cust_001");
    expect(res.body.customer.age).toBeDefined();
  });

  it("returns 403 for customer belonging to another matchmaker", async () => {
    // cust_003 belongs to mm_002, priya.sharma is mm_001
    const res = await request(app)
      .get("/api/customers/cust_003")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});

describe("POST /api/customers", () => {
  it("creates a new customer", async () => {
    const newCustomer = {
      firstName: "Test",
      lastName: "User",
      gender: "male",
      dateOfBirth: "1995-01-01",
      city: "Delhi",
      country: "India",
      email: "test.user@test.com",
      religion: "Hindu",
      wantKids: "yes",
      openToRelocate: "yes",
    };

    const res = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${token}`)
      .send(newCustomer);

    expect(res.status).toBe(201);
    expect(res.body.customer.firstName).toBe("Test");
    expect(res.body.customer.status).toBe("new");
  });
});

// ─── Dashboard ────────────────────────────────────────────────────────────────

describe("GET /api/dashboard/stats", () => {
  it("returns stats object", async () => {
    const res = await request(app)
      .get("/api/dashboard/stats")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.stats.total).toBeDefined();
    expect(res.body.stats.byStatus).toBeDefined();
  });
});

// ─── Matching ─────────────────────────────────────────────────────────────────

describe("GET /api/matches/:customerId", () => {
  it("returns empty matches when pool is empty", async () => {
    const res = await request(app)
      .get("/api/matches/cust_001")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.matches).toHaveLength(0);
  });
});

// ─── Notes ────────────────────────────────────────────────────────────────────

describe("Notes CRUD", () => {
  let noteId;

  it("creates a note", async () => {
    const res = await request(app)
      .post("/api/notes/cust_001")
      .set("Authorization", `Bearer ${token}`)
      .send({ type: "call", title: "Initial call", body: "Had a great introductory call." });
    expect(res.status).toBe(201);
    expect(res.body.note.body).toContain("great");
    noteId = res.body.note.id;
  });

  it("lists notes for a customer", async () => {
    const res = await request(app)
      .get("/api/notes/cust_001")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.notes.length).toBeGreaterThan(0);
  });

  it("updates a note", async () => {
    const res = await request(app)
      .put(`/api/notes/entry/${noteId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ body: "Updated note content." });
    expect(res.status).toBe(200);
    expect(res.body.note.body).toBe("Updated note content.");
  });

  it("deletes a note", async () => {
    const res = await request(app)
      .delete(`/api/notes/entry/${noteId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});

// ─── Health ───────────────────────────────────────────────────────────────────

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});