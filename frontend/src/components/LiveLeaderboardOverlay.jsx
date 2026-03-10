import { useCallback, useEffect, useState } from "react";
import { requestJson, getReadableApiError } from "../utils/apiClient";

const REFRESH_INTERVAL = 5000;

const LiveLeaderboardOverlay = ({ open, onClose, mode = "add", difficulty = "medium" }) => {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentMode, setCurrentMode] = useState(mode);
  const [currentDifficulty, setCurrentDifficulty] = useState(difficulty);

  const fetchLeaderboard = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Login required to view leaderboard.");
      setScores([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await requestJson(
        `/api/leaderboard?mode=${encodeURIComponent(currentMode)}&difficulty=${encodeURIComponent(currentDifficulty)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setScores(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getReadableApiError(err, "Unable to load leaderboard."));
      setScores([]);
    } finally {
      setLoading(false);
    }
  }, [currentDifficulty, currentMode]);

  useEffect(() => {
    if (!open) return undefined;
    fetchLeaderboard();
    const intervalId = setInterval(fetchLeaderboard, REFRESH_INTERVAL);
    return () => clearInterval(intervalId);
  }, [fetchLeaderboard, open]);

  useEffect(() => {
    setCurrentMode(mode);
    setCurrentDifficulty(difficulty);
  }, [mode, difficulty]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-cyan-400/40 bg-slate-900/95 shadow-[0_0_60px_rgba(0,255,255,0.2)]">
        <div className="flex items-center justify-between border-b border-slate-700/70 bg-black/40 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-cyan-200">Live Leaderboard</h2>
            <p className="text-sm text-slate-300">Updated every 5 seconds. Challenge yourself!</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-transparent bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            Close
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {['add','sub','mul','div'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setCurrentMode(opt)}
                  className={`rounded-lg px-4 py-2 text-sm font-bold uppercase transition-all duration-200 ${
                    currentMode === opt
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_8px_20px_rgba(34,211,238,0.35)]'
                      : 'bg-slate-800 text-slate-300 hover:-translate-y-0.5 hover:bg-slate-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {['easy','medium','hard'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setCurrentDifficulty(opt)}
                  className={`rounded-lg px-4 py-2 text-sm font-bold uppercase transition-all duration-200 ${
                    currentDifficulty === opt
                      ? 'bg-cyan-500/85 text-slate-950 shadow-[0_8px_20px_rgba(34,211,238,0.35)]'
                      : 'bg-slate-800 text-slate-300 hover:-translate-y-0.5 hover:bg-slate-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <p className="text-lg text-cyan-100">Loading leaderboard...</p>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
              {error}
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
              {scores.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  No scores yet. Play a match to appear here.
                </div>
              ) : (
                scores.map((entry, index) => (
                  <div
                    key={entry._id || `${entry.name}-${index}`}
                    className="flex items-center justify-between gap-4 rounded-lg border border-slate-700 bg-slate-800/50 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300/70 hover:shadow-[0_10px_24px_rgba(34,211,238,0.15)]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-white">#{index + 1}</span>
                      <div>
                        <p className="text-sm font-semibold text-white">{entry.name}</p>
                        <p className="text-xs uppercase tracking-wide text-slate-400">
                          {entry.mode} - {entry.difficulty}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-cyan-200">{entry.score}</p>
                      <p className="text-xs text-slate-400">{new Date(entry.playedAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveLeaderboardOverlay;
