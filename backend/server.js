require("dotenv").config();
const http = require("http");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const protect = require("./middleware/authMiddleware");
const {
  DB_UNAVAILABLE_RESPONSE,
  getDbStatus,
  requireDbConnection
} = require("./middleware/dbMiddleware");
const { initRealtime } = require("./multiplayer");
const Score = require("./models/Score");

// connect to MongoDB
const mongoURI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/mathgame";
mongoose.set("bufferCommands", false);
mongoose.connect(mongoURI, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log(`Mongoose connected to ${mongoURI}`))
  .catch(err => console.error("Mongoose connection error:", err));


  


const app = express();
app.use(cors());
app.use(express.json());

const clampLimit = (limitValue, fallback = 50) => {
  const parsed = Number.parseInt(limitValue, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(100, Math.max(1, parsed));
};

// Routes
app.get("/api/health", (_req, res) => {
  const dbStatus = getDbStatus();
  res.json({
    api: "up",
    db: dbStatus,
    code: dbStatus === "connected" ? "OK" : DB_UNAVAILABLE_RESPONSE.code
  });
});

app.use("/api/auth", requireDbConnection, authRoutes);

app.post("/api/score", protect, requireDbConnection, async (req, res) => {
  try {
    const { score, mode, difficulty } = req.body;
    await Score.create({
      name: req.user.username,
      score,
      mode,
      difficulty,
      userId: req.user.id
    });
    res.send("Saved");
  } catch (error) {
    console.error("Error saving score:", error);
    res.status(500).send("Error saving score");
  }
});

app.get("/api/leaderboard", protect, requireDbConnection, async (req, res) => {
  try {
    const { mode, difficulty } = req.query;
    const filter = {};
    if (mode) filter.mode = mode;
    if (difficulty) filter.difficulty = difficulty;

    const scores = await Score.find(filter).sort({ score: -1 }).limit(10);
    res.json(Array.isArray(scores) ? scores : []);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).send("Error fetching leaderboard");
  }
});

app.get("/api/history", protect, requireDbConnection, async (req, res) => {
  try {
    const limit = clampLimit(req.query.limit, 50);
    const history = await Score.find({ userId: req.user.id })
      .sort({ playedAt: -1 })
      .limit(limit);

    res.json(Array.isArray(history) ? history : []);
  } catch (error) {
    console.error("Error fetching history:", error);
    res.status(500).send("Error fetching history");
  }
});

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

initRealtime(server, {
  cors: {
    origin: true,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
