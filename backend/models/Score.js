const mongoose = require("mongoose");

const ScoreSchema = new mongoose.Schema({
  name: String,
  score: Number,
  mode: { type: String, required: true },
  difficulty: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  playedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Score", ScoreSchema);
