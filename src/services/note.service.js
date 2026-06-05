/**
 * note.service.js
 * CRUD for matchmaker notes attached to a customer.
 */

const { v4: uuidv4 } = require("uuid");
const { notes } = require("../data/store");

const NOTE_TYPES = ["call", "meeting", "email", "observation", "general"];

function listNotes(customerId) {
  return notes
    .filter((n) => n.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function createNote({ customerId, matchmakerId, type, title, body, followUpDate }) {
  if (!NOTE_TYPES.includes(type)) type = "general";
  const note = {
    id: "note_" + uuidv4().replace(/-/g, "").slice(0, 8),
    customerId,
    matchmakerId,
    type,
    title: title || "",
    body,
    followUpDate: followUpDate || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  notes.push(note);
  return note;
}

function updateNote(id, data) {
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) return null;
  const { id: _id, customerId: _c, matchmakerId: _m, createdAt: _cr, ...safe } = data;
  notes[idx] = { ...notes[idx], ...safe, updatedAt: new Date().toISOString() };
  return notes[idx];
}

function deleteNote(id) {
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) return false;
  notes.splice(idx, 1);
  return true;
}

module.exports = { listNotes, createNote, updateNote, deleteNote, NOTE_TYPES };