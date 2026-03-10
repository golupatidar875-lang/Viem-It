import { useCallback, useEffect, useState } from "react";
import { getMatchHistory, clearMatchHistory } from "../utils/matchHistory";

const formatDate = (iso) => {
  if (!iso) return "Unknown";
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const MatchHistoryModal = ({ open, onClose }) => {
  const [history, setHistory] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const selected = history[activeIndex];

  const refreshHistory = useCallback(() => {
    setHistory(getMatchHistory());
    setActiveIndex(0);
  }, []);

  useEffect(() => {
    if (!open) return;
    refreshHistory();
  }, [open, refreshHistory]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveQuestionIndex(0);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAutoPlay(false);
  }, [activeIndex]);

  useEffect(() => {
    if (!autoPlay || !selected) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveQuestionIndex((prev) => {
        const next = prev + 1;
        if (!selected || !selected.questions) return prev;
        if (next >= selected.questions.length) {
          setAutoPlay(false);
          return prev;
        }
        return next;
      });
    }, 1500);

    return () => window.clearInterval(intervalId);
  }, [autoPlay, selected]);

  const handleClear = () => {
    clearMatchHistory();
    setHistory([]);
    setActiveIndex(0);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-cyan-400/40 bg-slate-900/95 shadow-[0_0_60px_rgba(0,255,255,0.2)]">
        <div className="flex items-center justify-between border-b border-slate-700/70 bg-black/40 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-cyan-200">Match History</h2>
            <p className="text-sm text-slate-300">Replay your last games and see how you performed.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-transparent bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            Close
          </button>
        </div>

        <div className="flex flex-col lg:flex-row">
          <div className="w-full lg:w-1/3 border-r border-slate-700/50 p-4">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-slate-200">Recent Matches</span>
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-semibold text-red-300 hover:text-red-100"
              >
                Clear
              </button>
            </div>
            {history.length === 0 ? (
              <p className="text-sm text-slate-400">No history yet. Play a match to start recording.</p>
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-2">
                {history.map((entry, idx) => (
                  <button
                    key={entry.id || entry.playedAt || idx}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setAutoPlay(false);
                    }}
                    className={`w-full rounded-lg border px-3 py-3 text-left transition-all duration-200 ${
                      idx === activeIndex
                        ? "border-cyan-400 bg-cyan-500/10"
                        : "border-slate-700 bg-slate-900/50 hover:border-cyan-300 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{entry.mode.toUpperCase()}</span>
                      <span className="text-xs text-slate-400">{formatDate(entry.playedAt)}</span>
                    </div>
                    <div className="mt-1 text-sm text-slate-200">
                      {entry.difficulty} • Score {entry.score}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="w-full lg:w-2/3 p-4">
            {selected ? (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-300">Replay</p>
                    <h3 className="text-2xl font-bold text-white">
                      {selected.mode.toUpperCase()} • {selected.difficulty}
                    </h3>
                    <p className="text-sm text-slate-400">Score: {selected.score}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAutoPlay((prev) => !prev)}
                      className="rounded-lg bg-gaming-primary px-4 py-2 text-sm font-semibold text-black transition hover:bg-gaming-secondary"
                    >
                      {autoPlay ? "Pause" : "Auto Play"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveQuestionIndex((prev) => Math.max(0, prev - 1))}
                      className="rounded-lg border border-cyan-400/60 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-slate-800"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveQuestionIndex((prev) =>
                          Math.min((selected?.questions?.length || 1) - 1, prev + 1)
                        )
                      }
                      className="rounded-lg border border-cyan-400/60 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-slate-800"
                    >
                      Next
                    </button>
                  </div>
                </div>
                <div className="space-y-3 rounded-lg border border-slate-700 bg-slate-800/60 p-4">
                  {selected.questions.map((q, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg p-3 transition ${
                        idx === activeQuestionIndex
                          ? "border border-cyan-300 bg-slate-900"
                          : "border border-slate-700 bg-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-slate-300">Q{idx + 1}</p>
                          <p className="text-lg font-semibold text-white">{q.question}</p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            q.correct
                              ? "bg-emerald-500 text-black"
                              : "bg-red-500 text-white"
                          }`}
                        >
                          {q.correct ? "Correct" : "Incorrect"}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                        <div className="text-sm text-slate-200">
                          <span className="font-semibold">You:</span> {q.userAnswer || "—"}
                        </div>
                        <div className="text-sm text-slate-200">
                          <span className="font-semibold">Answer:</span> {q.correctAnswer}
                        </div>
                        <div className="text-sm text-slate-200">
                          <span className="font-semibold">Time:</span> {Math.round(q.timeTakenMs / 1000)}s
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center text-slate-400">
                Select a recent match to see the replay.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatchHistoryModal;
