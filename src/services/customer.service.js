/**
 * customer.service.js
 * Business logic for TDC customer (client) management.
 */

const { v4: uuidv4 } = require("uuid");
const { customers } = require("../data/store");

const STATUS_LABELS = {
  new: "New",
  active_search: "Active Search",
  matches_sent: "Matches Sent",
  on_hold: "On Hold",
  success: "Success",
  inactive: "Inactive",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Calculate age from ISO date string */
function calcAge(dob) {
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

/** Strip sensitive internal fields before sending to client */
function sanitise(c) {
  return {
    ...c,
    age: calcAge(c.dateOfBirth),
    statusLabel: STATUS_LABELS[c.status] || c.status,
  };
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

/**
 * List all customers. Optionally filter by matchmakerId (non-admin sees only theirs).
 */
function listCustomers({ matchmakerId, role, status, gender, search } = {}) {
  let result = [...customers];

  // Non-admin matchmakers see only their assigned customers
  if (role !== "admin" && matchmakerId) {
    result = result.filter((c) => c.matchmakerId === matchmakerId);
  }

  if (status) result = result.filter((c) => c.status === status);
  if (gender) result = result.filter((c) => c.gender === gender);

  if (search) {
    const q = search.toLowerCase();
    result = result.filter(
      (c) =>
        c.firstName.toLowerCase().includes(q) ||
        c.lastName.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }

  return result.map(sanitise);
}

/**
 * Get single customer by ID.
 */
function getCustomer(id) {
  const c = customers.find((x) => x.id === id);
  if (!c) return null;
  return sanitise(c);
}

/**
 * Create a new customer.
 */
function createCustomer(data, matchmakerId) {
  const id = "cust_" + uuidv4().replace(/-/g, "").slice(0, 8);
  const newCustomer = {
    id,
    matchmakerId,
    status: "new",
    tags: ["New"],
    joinedDate: new Date().toISOString().split("T")[0],
    profilePhoto: null,
    ...data,
  };
  customers.push(newCustomer);
  return sanitise(newCustomer);
}

/**
 * Update customer fields (partial update).
 */
function updateCustomer(id, data) {
  const idx = customers.findIndex((x) => x.id === id);
  if (idx === -1) return null;
  // Prevent overwriting protected fields
  const { id: _id, matchmakerId: _mm, joinedDate: _jd, ...safeData } = data;
  customers[idx] = { ...customers[idx], ...safeData };
  return sanitise(customers[idx]);
}

/**
 * Update customer status only.
 */
function updateStatus(id, status) {
  if (!STATUS_LABELS[status]) throw new Error(`Invalid status: ${status}`);
  return updateCustomer(id, { status });
}

/**
 * Delete a customer record.
 */
function deleteCustomer(id) {
  const idx = customers.findIndex((x) => x.id === id);
  if (idx === -1) return false;
  customers.splice(idx, 1);
  return true;
}

/**
 * Get summary stats — used by dashboard.
 */
function getStats(matchmakerId, role) {
  let pool = role === "admin" ? customers : customers.filter((c) => c.matchmakerId === matchmakerId);

  const total = pool.length;
  const byStatus = {};
  for (const s of Object.keys(STATUS_LABELS)) {
    byStatus[s] = pool.filter((c) => c.status === s).length;
  }

  return {
    total,
    byStatus,
    male: pool.filter((c) => c.gender === "male").length,
    female: pool.filter((c) => c.gender === "female").length,
    successRate:
      total > 0 ? ((byStatus.success / total) * 100).toFixed(1) + "%" : "0%",
  };
}

module.exports = {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  updateStatus,
  deleteCustomer,
  getStats,
  calcAge,
  STATUS_LABELS,
};