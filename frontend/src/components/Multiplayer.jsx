import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useNavigate } from "react-router-dom";
import LiveLeaderboardOverlay from "./LiveLeaderboardOverlay";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const safeGetToken = () => {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
};

const Multiplayer = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [roomId, setRoomId] = useState(null);
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState("");
  const [scores, setScores] = useState([]);
  const [players, setPlayers] = useState([]);
  const [gameOver, setGameOver] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [mode, setMode] = useState("add");
  const [difficulty, setDifficulty] = useState("medium");
  const [chatMessages, setChatMessages] = useState([]);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const socketRef = useRef(null);
  const timerRef = useRef(null);

  const token = useMemo(() => safeGetToken(), []);
  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ["websocket"],
      reconnectionAttempts: 2,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setStatus("connected");
      setMessage("Connected. Click 'Find Match' to begin.");
    });

    socket.on("queued", (payload) => {
      setStatus("queued");
      setMessage(payload?.message || "Searching for an opponent...");
    });

    socket.on("matched", (payload) => {
      setStatus("matched");
      setRoomId(payload.roomId);
      setMessage(
        `Match found! Mode: ${payload.mode ?? "?"} | Difficulty: ${
          payload.difficulty ?? "?"
        }`
      );
      setGameOver(null);
      setScores([]);
      setPlayers(payload?.players || []);
      setQuestion(null);
      setChatMessages([]);
    });

    socket.on("question", (payload) => {
      setQuestion(payload);
      setAnswer("");
      setMessage("");
      if (payload?.timeMs) {
        setTimeLeft(payload.timeMs);
      }
    });

    socket.on("answerResult", (payload) => {
      setMessage(payload?.message || "");
    });

    socket.on("scoreUpdate", (payload) => {
      setScores(payload?.scores || []);
    });

    socket.on("chat", (payload) => {
      setChatMessages((prev) => [
        ...(prev || []),
        { id: Date.now(), text: payload?.message || "" },
      ].slice(-20));
    });

    socket.on("gameOver", (payload) => {
      setGameOver(payload);
      setStatus("ended");
      setMessage(payload?.message || "Game over.");
      setQuestion(null);
      setRoomId(null);
      setPlayers([]);
    });

    socket.on("disconnect", () => {
      setStatus("disconnected");
      setMessage("Disconnected from server.");
      setPlayers([]);
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [token, navigate]);

  useEffect(() => {
    if (!question || !question.timeMs) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimeLeft(question.timeMs);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1000) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1000;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [question]);

  const joinQueue = () => {
    if (!socketRef.current) return;
    setStatus("queued");
    setMessage("Finding match...");
    socketRef.current.emit("joinQueue", { mode, difficulty });
  };

  const leaveQueue = () => {
    socketRef.current?.emit("leaveQueue");
    setStatus("connected");
    setMessage("Ready to find a match.");
    setPlayers([]);
    setChatMessages([]);
  };

  const submitAnswer = () => {
    if (!socketRef.current || !roomId || !question) return;
    socketRef.current.emit("submitAnswer", {
      roomId,
      questionId: question.questionId,
      answer: answer.trim(),
    });
    setAnswer("");
  };

  const leaveGame = () => {
    if (socketRef.current) {
      socketRef.current.emit("leaveQueue");
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setChatMessages([]);
    navigate("/game");
  };

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 px-4">
      <div className="card-container max-w-xl">
        <div className="mb-6 flex flex-col items-center justify-between gap-3 md:flex-row">
          <h2 className="text-3xl font-bold text-center text-gaming-primary">
            Multiplayer Matchmaking
          </h2>
          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="btn-secondary w-full md:w-auto"
          >
            Live Leaderboard
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-700 bg-slate-900/40 p-4">
            <p className="text-sm text-slate-200">Status: <span className="font-semibold text-white">{status}</span></p>
            <p className="text-sm text-slate-400">{message}</p>
          </div>

          {(status === "idle" || status === "connected") && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
                  <p className="text-sm text-gray-300 mb-2">Mode</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: "add", label: "Addition (+)" },
                      { value: "sub", label: "Subtraction (-)" },
                      { value: "mul", label: "Multiplication (×)" },
                      { value: "div", label: "Division (÷)" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMode(opt.value)}
                        className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                          mode === opt.value
                            ? "bg-cyan-400 text-slate-950 shadow-[0_8px_20px_rgba(34,211,238,0.35)]"
                            : "bg-slate-800 text-slate-300 hover:-translate-y-0.5 hover:bg-slate-700"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
                  <p className="text-sm text-gray-300 mb-2">Difficulty</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: "easy", label: "Easy" },
                      { value: "medium", label: "Medium" },
                      { value: "hard", label: "Hard" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDifficulty(opt.value)}
                        className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                          difficulty === opt.value
                            ? "bg-cyan-400 text-slate-950 shadow-[0_8px_20px_rgba(34,211,238,0.35)]"
                            : "bg-slate-800 text-slate-300 hover:-translate-y-0.5 hover:bg-slate-700"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button onClick={joinQueue} className="btn-primary">
                  Find Match
                </button>
                <button onClick={() => navigate("/game")} className="btn-secondary">
                  Back to Game Modes
                </button>
              </div>
            </div>
          )}

          {status === "queued" && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-cyan-200">Waiting for another player...</p>
              <button onClick={leaveQueue} className="btn-secondary">
                Cancel
              </button>
            </div>
          )}

          {status === "matched" && question && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div className="grid grid-cols-2 gap-3">
                  {players.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-slate-700 bg-slate-800/60 p-4 text-center"
                    >
                      <p className="text-sm text-gray-400">
                        {p.name}
                        {currentUser?.username === p.name ? " (You)" : ""}
                      </p>
                      <p className="text-xs text-slate-400">Player</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-4">
                  <p className="text-sm text-gray-300 mb-2">Match Chat</p>
                  <div className="max-h-36 overflow-y-auto space-y-2 rounded-lg bg-black/20 p-3 text-sm text-gray-200">
                    {chatMessages.length === 0 ? (
                      <p className="text-gray-400">No messages yet. Correct answers will show here.</p>
                    ) : (
                      chatMessages.map((msg) => (
                        <p key={msg.id} className="break-words">
                          {msg.text}
                        </p>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-300">Question</p>
                  <p className="text-3xl font-bold text-white">{question.question}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Time left</p>
                  <p className="text-xl font-bold text-cyan-200">{Math.ceil(timeLeft / 1000)}s</p>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  className="input-field flex-1"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submitAnswer();
                    }
                  }}
                  placeholder="Type your answer"
                />
                <button onClick={submitAnswer} className="btn-primary">
                  Submit
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {scores.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-slate-700 bg-slate-800/60 p-4 text-center"
                  >
                    <p className="text-sm text-gray-400">{entry.name}</p>
                    <p className="text-2xl font-bold text-cyan-200">{entry.score}</p>
                  </div>
                ))}
              </div>

              <button onClick={leaveGame} className="btn-secondary">
                Leave Match
              </button>
            </div>
          )}

          {gameOver && (
            <div className="rounded-lg border border-slate-700 bg-slate-900/40 p-4">
              <p className="mb-2 text-sm text-gray-300">Game over</p>
              {gameOver.message && <p className="text-sm text-gray-400 mb-2">{gameOver.message}</p>}
              <div className="grid grid-cols-2 gap-3">
                {gameOver.results?.map((player) => (
                  <div key={player.id} className="rounded-lg border border-slate-700 bg-slate-800/60 p-3 text-center">
                    <p className="text-sm text-gray-400">{player.name}</p>
                    <p className="text-xl font-bold text-cyan-200">{player.score}</p>
                  </div>
                ))}
              </div>
              <button onClick={joinQueue} className="btn-primary mt-4 w-full">
                Play Again
              </button>
              <button onClick={() => navigate("/game")} className="btn-secondary mt-2 w-full">
                Back to Game Modes
              </button>
            </div>
          )}
        </div>
      </div>
      <LiveLeaderboardOverlay
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        mode={mode}
        difficulty={difficulty}
      />
    </div>
  );
};

export default Multiplayer;
