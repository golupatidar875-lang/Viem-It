const mongoose = require("mongoose");

const DB_UNAVAILABLE_RESPONSE = {
  code: "DB_UNAVAILABLE",
  message: "Database offline. Start MongoDB and try again."
};

const getDbStatus = () => {
  const state = mongoose.connection.readyState;
  if (state === 1) return "connected";
  if (state === 2) return "connecting";
  if (state === 3) return "disconnecting";
  return "disconnected";
};

const requireDbConnection = (_req, res, next) => {
  if (mongoose.connection.readyState === 1) {
    next();
    return;
  }

  res.status(503).json(DB_UNAVAILABLE_RESPONSE);
};

module.exports = {
  DB_UNAVAILABLE_RESPONSE,
  getDbStatus,
  requireDbConnection
};
