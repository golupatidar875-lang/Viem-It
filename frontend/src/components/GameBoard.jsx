import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import MatchHistoryModal from "./MatchHistoryModal";
import LiveLeaderboardOverlay from "./LiveLeaderboardOverlay";
import { saveMatchHistory } from "../utils/matchHistory";

const TOTAL_QUESTIONS = 10;
const API_BASE_URL = "http://localhost:5000";

const getTimeByLevel = (level) => {
  if (level === "easy") return 15;
  if (level === "medium") return 25;
  return 35;
};

const getRangeByLevel = (level) => {
  if (level === "easy") return 9;
  if (level === "medium") return 99;
  return 999;
};

const getOperatorSymbol = (mode) => {
  if (mode === "add") return "+";
  if (mode === "sub") return "-";
  if (mode === "mul") return "x";
  if (mode === "div") return "/";
  return "?";
};

const getCorrectAnswer = (mode, a, b) => {
  if (mode === "add") return a + b;
  if (mode === "sub") return a - b;
  if (mode === "mul") return a * b;
  if (mode === "div") return Math.floor(a / b);
  return 0;
};

const getRandomOperands = (mode, level) => {
  const maxValue = getRangeByLevel(level);
  let a = Math.floor(Math.random() * maxValue) + 1;
  let b = Math.floor(Math.random() * maxValue) + 1;

  if (mode === "sub" && a < b) {
    [a, b] = [b, a];
  }

  if (mode === "div") {
    b = Math.floor(Math.random() * 9) + 1;
    const maxMultiplier = Math.max(2, Math.floor(maxValue / b));
    const multiplier = Math.floor(Math.random() * maxMultiplier) + 1;
    a = b * multiplier;
  }

  return [a, b];
};

const getCarryRequirementMap = (mode, a, b, columns) => {
  if (mode !== "add" && mode !== "sub") return [];

  const digits1 = String(a).padStart(columns, "0").split("").map(Number);
  const digits2 = String(b).padStart(columns, "0").split("").map(Number);
  const required = Array(columns).fill(false);

  if (mode === "add") {
    let carryIn = 0;
    for (let i = columns - 1; i >= 0; i -= 1) {
      const sum = digits1[i] + digits2[i] + carryIn;
      const carryOut = sum >= 10 ? 1 : 0;
      required[i] = carryOut === 1;
      carryIn = carryOut;
    }
  } else {
    let borrowIn = 0;
    for (let i = columns - 1; i >= 0; i -= 1) {
      const top = digits1[i] - borrowIn;
      const needsBorrow = top < digits2[i];
      required[i] = needsBorrow;
      borrowIn = needsBorrow ? 1 : 0;
    }
  }

  return required;
};

const GameBoard = () => {
  const { mode = "add", level = "medium" } = useParams();
  const navigate = useNavigate();
  const isScoreSavedRef = useRef(false);
  const timeoutHandledRef = useRef(false);

  const [num1, setNum1] = useState(0);
  const [num2, setNum2] = useState(0);
  const [answerDigits, setAnswerDigits] = useState([]);
  const [carryRequiredMap, setCarryRequiredMap] = useState([]);
  const [carryMap, setCarryMap] = useState([]);
  const [activeInput, setActiveInput] = useState("answer");
  const [selectedCarryIndex, setSelectedCarryIndex] = useState(null);
  const [score, setScore] = useState(0);
  const [questionCount, setQuestionCount] = useState(1);
  const [timer, setTimer] = useState(getTimeByLevel(level));
  const [gameOver, setGameOver] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [gameEvents, setGameEvents] = useState([]);
  const [questionStartMs, setQuestionStartMs] = useState(Date.now());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const isHistorySavedRef = useRef(false);
  const showCarryBorrow = mode === "add" || mode === "sub";

  const generateQuestion = useCallback(() => {
    const [a, b] = getRandomOperands(mode, level);
    const correctAnswer = getCorrectAnswer(mode, a, b);
    const answerLength = String(correctAnswer).length;
    const questionColumns = Math.max(String(a).length, String(b).length);
    const requiredMap = showCarryBorrow
      ? getCarryRequirementMap(mode, a, b, questionColumns)
      : [];

    setNum1(a);
    setNum2(b);
    setAnswerDigits(Array(answerLength).fill(""));
    setCarryRequiredMap(requiredMap);
    setCarryMap(requiredMap.map((required) => (required ? "" : null)));
    setActiveInput("answer");
    setSelectedCarryIndex(null);
    setTimer(getTimeByLevel(level));
    setQuestionStartMs(Date.now());
    timeoutHandledRef.current = false;
  }, [level, mode, showCarryBorrow]);

  const saveScore = useCallback(
    async (finalScore) => {
      if (isScoreSavedRef.current) return;
      isScoreSavedRef.current = true;

      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        setSaveError("");
        const response = await fetch(`${API_BASE_URL}/api/score`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            score: finalScore,
            mode,
            difficulty: level,
          }),
        });

        if (!response.ok) {
          throw new Error(`Score save failed with status ${response.status}`);
        }
      } catch (error) {
        console.error("Unable to save score:", error);
        setSaveError("Score sync failed. Please check backend connection.");
      }
    },
    [level, mode]
  );

  const finalizeGame = useCallback(
    (finalScore) => {
      if (gameOver) return;
      setScore(finalScore);
      setGameOver(true);
      void saveScore(finalScore);
    },
    [gameOver, saveScore]
  );

  const validateCarryInputs = useCallback(() => {
    if (!showCarryBorrow || carryRequiredMap.length === 0) return true;

    return carryRequiredMap.every((required, index) => {
      if (!required) return true;
      return carryMap[index] === "1";
    });
  }, [carryMap, carryRequiredMap, showCarryBorrow]);

  const handleSubmit = useCallback(
    (timeout = false) => {
      if (gameOver) return;

      const expectedAnswer = getCorrectAnswer(mode, num1, num2);
      const userAnswer = answerDigits.join("");
      const enteredAnswer = Number.parseInt(userAnswer, 10);
      const isAnswerCorrect =
        Number.isInteger(enteredAnswer) && enteredAnswer === expectedAnswer;
      const isCarryCorrect = validateCarryInputs();
      const correct = !timeout && isAnswerCorrect && isCarryCorrect;

      const earnedPoints = correct ? 10 : 0;
      const nextScore = score + earnedPoints;
      const timeTakenMs = Math.max(0, Date.now() - questionStartMs);

      const eventRecord = {
        question: `${num1} ${getOperatorSymbol(mode)} ${num2}`,
        userAnswer: userAnswer || "",
        correctAnswer: String(expectedAnswer),
        correct,
        timeTakenMs,
      };

      const nextEvents = [...gameEvents, eventRecord];
      setGameEvents(nextEvents);

      if (earnedPoints > 0) {
        setScore(nextScore);
      }

      const isFinalQuestion = questionCount >= TOTAL_QUESTIONS;
      if (isFinalQuestion) {
        if (!isHistorySavedRef.current) {
          isHistorySavedRef.current = true;
          saveMatchHistory({
            id: `match-${Date.now()}`,
            playedAt: new Date().toISOString(),
            mode,
            difficulty: level,
            score: nextScore,
            questions: nextEvents,
          });
        }
        finalizeGame(nextScore);
        return;
      }

      setQuestionCount((prev) => prev + 1);
      generateQuestion();
    },
    [
      answerDigits,
      finalizeGame,
      gameEvents,
      gameOver,
      generateQuestion,
      level,
      mode,
      num1,
      num2,
      questionCount,
      questionStartMs,
      score,
      validateCarryInputs,
    ]
  );

  const startFreshGame = useCallback(() => {
    isScoreSavedRef.current = false;
    setSaveError("");
    setScore(0);
    setQuestionCount(1);
    setGameOver(false);
    setGameEvents([]);
    setQuestionStartMs(Date.now());
    isHistorySavedRef.current = false;
    generateQuestion();
  }, [generateQuestion]);

  const handleNext = useCallback(() => {
    if (gameOver) return;

    if (questionCount >= TOTAL_QUESTIONS) {
      finalizeGame(score);
      return;
    }

    setQuestionCount((prev) => prev + 1);
    generateQuestion();
  }, [finalizeGame, gameOver, generateQuestion, questionCount, score]);

  const handleDigit = useCallback(
    (digit) => {
      const digitText = String(digit);

      if (
        activeInput === "carry" &&
        selectedCarryIndex !== null &&
        carryRequiredMap[selectedCarryIndex]
      ) {
        const normalizedCarry = digitText === "0" ? "0" : "1";
        setCarryMap((prev) => {
          const next = [...prev];
          next[selectedCarryIndex] = normalizedCarry;
          return next;
        });
        return;
      }

      setAnswerDigits((prev) => {
        let insertIndex = -1;
        for (let i = prev.length - 1; i >= 0; i -= 1) {
          if (prev[i] === "") {
            insertIndex = i;
            break;
          }
        }

        if (insertIndex === -1) return prev;

        const next = [...prev];
        next[insertIndex] = digitText;
        return next;
      });

      setActiveInput("answer");
      setSelectedCarryIndex(null);
    },
    [activeInput, carryRequiredMap, selectedCarryIndex]
  );

  const handleDelete = useCallback(() => {
    if (
      activeInput === "carry" &&
      selectedCarryIndex !== null &&
      carryRequiredMap[selectedCarryIndex]
    ) {
      setCarryMap((prev) => {
        const next = [...prev];
        next[selectedCarryIndex] = "";
        return next;
      });
      return;
    }

    setAnswerDigits((prev) => {
      let removeIndex = -1;
      for (let i = 0; i < prev.length; i += 1) {
        if (prev[i] !== "") {
          removeIndex = i;
          break;
        }
      }

      if (removeIndex === -1) return prev;

      const next = [...prev];
      next[removeIndex] = "";
      return next;
    });

    setActiveInput("answer");
    setSelectedCarryIndex(null);
  }, [activeInput, carryRequiredMap, selectedCarryIndex]);

  const handleClear = useCallback(() => {
    setAnswerDigits((prev) => prev.map(() => ""));
    setCarryMap(carryRequiredMap.map((required) => (required ? "" : null)));
    setActiveInput("answer");
    setSelectedCarryIndex(null);
  }, [carryRequiredMap]);

  useEffect(() => {
    startFreshGame();
  }, [startFreshGame]);

  useEffect(() => {
    if (gameOver) return undefined;

    const intervalId = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [gameOver, questionCount]);

  useEffect(() => {
    if (gameOver || timer > 0 || timeoutHandledRef.current) return;
    timeoutHandledRef.current = true;
    handleSubmit(true);
  }, [gameOver, handleSubmit, timer]);

  if (gameOver) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white p-4">
        <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-slate-900/90 p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          <h1 className="mb-4 text-4xl font-bold text-cyan-300">Game Over</h1>
          <p className="mb-6 text-2xl">
            Final Score: <span className="font-bold text-cyan-200">{score}</span>
          </p>

          {saveError && (
            <p className="mb-5 rounded-lg border border-red-400/40 bg-red-500/10 p-2 text-sm text-red-200">
              {saveError}
            </p>
          )}

          <div className="grid gap-3">
            <button
              type="button"
              onClick={startFreshGame}
              className="rounded-lg bg-cyan-500 px-4 py-3 font-bold text-slate-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400 hover:shadow-[0_8px_26px_rgba(34,211,238,0.4)]"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => navigate("/game")}
              className="rounded-lg border border-cyan-400/60 px-4 py-3 font-bold text-cyan-100 transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-500/15 hover:shadow-[0_8px_22px_rgba(34,211,238,0.2)]"
            >
              Change Mode
            </button>
            <button
              type="button"
              onClick={() =>
                navigate("/leaderboard", { state: { mode, difficulty: level } })
              }
              className="rounded-lg border border-slate-500 px-4 py-3 font-bold text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:text-cyan-100"
            >
              View Leaderboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const questionColumns = Math.max(String(num1).length, String(num2).length);
  const boardColumns = Math.max(questionColumns, answerDigits.length);
  const carryOffset = Math.max(0, boardColumns - questionColumns);
  const answerOffset = Math.max(0, boardColumns - answerDigits.length);

  const topDigits = String(num1).padStart(boardColumns, " ").split("");
  const bottomDigits = String(num2).padStart(boardColumns, " ").split("");
  const operatorSymbol = getOperatorSymbol(mode);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-black to-slate-900 p-4 text-white">
      <div className="relative w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-slate-900/80 p-6 text-center shadow-[0_20px_45px_rgba(0,0,0,0.45)]">
        <div className="absolute top-4 right-4 flex gap-2">
          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="rounded-lg bg-cyan-500/90 px-3 py-2 text-xs font-bold text-black transition hover:bg-cyan-400"
          >
            Live Leaderboard
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="rounded-lg border border-cyan-400/60 bg-black/40 px-3 py-2 text-xs font-bold text-cyan-100 transition hover:bg-black/60"
          >
            Match History
          </button>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold">
          <span className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1">
            Q {questionCount}/{TOTAL_QUESTIONS}
          </span>
          <span className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1">
            Score: {score}
          </span>
          <span className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1">
            Time: {timer}s
          </span>
        </div>

        {showCarryBorrow && carryRequiredMap.length > 0 && (
          <div
            className="mb-2 grid justify-center gap-2"
            style={{ gridTemplateColumns: `repeat(${boardColumns}, 40px)` }}
          >
            {Array.from({ length: carryOffset }).map((_, index) => (
              <div key={`carry-offset-${index}`} className="h-8" />
            ))}
            {carryMap.map((value, index) =>
              carryRequiredMap[index] ? (
                <button
                  type="button"
                  key={`carry-${index}`}
                  onClick={() => {
                    setActiveInput("carry");
                    setSelectedCarryIndex(index);
                  }}
                  className={`h-8 rounded border text-sm font-bold transition-all duration-200 ${
                    selectedCarryIndex === index && activeInput === "carry"
                      ? "border-cyan-200 bg-cyan-400 text-black shadow-[0_0_0_2px_rgba(34,211,238,0.28)]"
                      : "border-yellow-300/70 bg-yellow-300 text-black hover:-translate-y-0.5 hover:bg-yellow-200"
                  }`}
                >
                  {value}
                </button>
              ) : (
                <div key={`carry-empty-${index}`} className="h-8" />
              )
            )}
          </div>
        )}

        <div
          className="grid justify-center gap-2 font-mono text-3xl font-bold"
          style={{ gridTemplateColumns: `repeat(${boardColumns + 1}, 40px)` }}
        >
          <span />
          {topDigits.map((digit, index) => (
            <span key={`top-${index}`}>{digit === " " ? "" : digit}</span>
          ))}
          <span className="text-cyan-300">{operatorSymbol}</span>
          {bottomDigits.map((digit, index) => (
            <span key={`bottom-${index}`}>{digit === " " ? "" : digit}</span>
          ))}
        </div>

        <div className="my-3 border-b-2 border-cyan-200/70" />

        <div
          className="mb-5 grid justify-center gap-2"
          style={{ gridTemplateColumns: `repeat(${boardColumns}, 40px)` }}
        >
          {Array.from({ length: answerOffset }).map((_, index) => (
            <div key={`answer-offset-${index}`} className="h-12" />
          ))}
          {answerDigits.map((digit, index) => (
            <button
              type="button"
              key={`answer-${index}`}
              onClick={() => {
                setActiveInput("answer");
                setSelectedCarryIndex(null);
              }}
              className={`h-12 rounded border-2 text-xl font-bold transition-all duration-200 ${
                activeInput === "answer"
                  ? "border-cyan-300 bg-slate-700/60 text-cyan-100"
                  : "border-slate-300/70 bg-slate-700 text-white"
              }`}
            >
              {digit}
            </button>
          ))}
        </div>

        <div className="mx-auto mb-4 grid w-64 grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit) => (
            <button
              type="button"
              key={digit}
              onClick={() => handleDigit(digit)}
              className="rounded-lg bg-slate-700 py-3 text-lg font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-500/85 hover:text-slate-950 hover:shadow-[0_8px_20px_rgba(34,211,238,0.35)]"
            >
              {digit}
            </button>
          ))}
        </div>

        <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            className="rounded-lg bg-cyan-500 px-4 py-2.5 font-bold text-slate-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400 hover:shadow-[0_8px_20px_rgba(34,211,238,0.35)]"
          >
            Submit
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-4 py-2.5 font-bold text-cyan-100 transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-500/25"
          >
            Next
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-lg border border-slate-500 bg-slate-800 px-4 py-2.5 font-bold text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:text-cyan-100"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-slate-500 bg-slate-800 px-4 py-2.5 font-bold text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:text-cyan-100"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => finalizeGame(score)}
            className="col-span-2 rounded-lg border border-red-400/50 bg-red-500/10 px-4 py-2.5 font-bold text-red-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-500/20 hover:shadow-[0_8px_20px_rgba(248,113,113,0.3)]"
          >
            End Game
          </button>
        </div>
      </div>
      <MatchHistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <LiveLeaderboardOverlay
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        mode={mode}
        difficulty={level}
      />
    </div>
  );
};

export default GameBoard;



// import { useCallback, useEffect, useRef, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";

// const TOTAL_QUESTIONS = 10;
// const API_BASE_URL = "http://localhost:5000";

// const getTimeByLevel = (level) => {
//   if (level === "easy") return 15;
//   if (level === "medium") return 25;
//   return 35;
// };

// const getRangeByLevel = (level) => {
//   if (level === "easy") return 9;
//   if (level === "medium") return 99;
//   return 999;
// };

// const getOperatorSymbol = (mode) => {
//   if (mode === "add") return "+";
//   if (mode === "sub") return "-";
//   if (mode === "mul") return "x";
//   if (mode === "div") return "/";
//   return "?";
// };

// const getCorrectAnswer = (mode, a, b) => {
//   if (mode === "add") return a + b;
//   if (mode === "sub") return a - b;
//   if (mode === "mul") return a * b;
//   if (mode === "div") return Math.floor(a / b);
//   return 0;
// };

// const getRandomOperands = (mode, level) => {
//   const maxValue = getRangeByLevel(level);
//   let a = Math.floor(Math.random() * maxValue) + 1;
//   let b = Math.floor(Math.random() * maxValue) + 1;

//   if (mode === "sub" && a < b) {
//     [a, b] = [b, a];
//   }

//   if (mode === "div") {
//     b = Math.floor(Math.random() * 9) + 1;
//     const maxMultiplier = Math.max(2, Math.floor(maxValue / b));
//     const multiplier = Math.floor(Math.random() * maxMultiplier) + 1;
//     a = b * multiplier;
//   }

//   return [a, b];
// };

// const GameBoard = () => {
//   const { mode = "add", level = "medium" } = useParams();
//   const navigate = useNavigate();

//   const isColumnMultiplication =
//     mode === "mul" && (level === "medium" || level === "hard");

//   const isScoreSavedRef = useRef(false);
//   const timeoutHandledRef = useRef(false);

//   const [num1, setNum1] = useState(0);
//   const [num2, setNum2] = useState(0);
//   const [answerDigits, setAnswerDigits] = useState([]);
//   const [score, setScore] = useState(0);
//   const [questionCount, setQuestionCount] = useState(1);
//   const [timer, setTimer] = useState(getTimeByLevel(level));
//   const [gameOver, setGameOver] = useState(false);

//   const generateQuestion = useCallback(() => {
//     const [a, b] = getRandomOperands(mode, level);
//     const correctAnswer = getCorrectAnswer(mode, a, b);

//     setNum1(a);
//     setNum2(b);
//     setAnswerDigits(Array(String(correctAnswer).length).fill(""));
//     setTimer(getTimeByLevel(level));
//     timeoutHandledRef.current = false;
//   }, [level, mode]);

//   const handleDigit = (digit) => {
//     setAnswerDigits((prev) => {
//       let index = -1;

//       for (let i = prev.length - 1; i >= 0; i--) {
//         if (prev[i] === "") {
//           index = i;
//           break;
//         }
//       }

//       if (index === -1) return prev;

//       const next = [...prev];
//       next[index] = String(digit);
//       return next;
//     });
//   };

//   const handleDelete = () => {
//     setAnswerDigits((prev) => {
//       let index = -1;

//       for (let i = 0; i < prev.length; i++) {
//         if (prev[i] !== "") {
//           index = i;
//           break;
//         }
//       }

//       if (index === -1) return prev;

//       const next = [...prev];
//       next[index] = "";
//       return next;
//     });
//   };

//   const handleClear = () => {
//     setAnswerDigits((prev) => prev.map(() => ""));
//   };

//   const handleSubmit = () => {
//     const expected = getCorrectAnswer(mode, num1, num2);
//     const entered = parseInt(answerDigits.join(""));

//     if (entered === expected) {
//       setScore((s) => s + 10);
//     }

//     if (questionCount >= TOTAL_QUESTIONS) {
//       setGameOver(true);
//       return;
//     }

//     setQuestionCount((p) => p + 1);
//     generateQuestion();
//   };

//   useEffect(() => {
//     generateQuestion();
//   }, [generateQuestion]);

//   useEffect(() => {
//     if (gameOver) return;

//     const id = setInterval(() => {
//       setTimer((t) => (t > 0 ? t - 1 : 0));
//     }, 1000);

//     return () => clearInterval(id);
//   }, [gameOver]);

//   const boardColumns = Math.max(
//     String(num1).length,
//     String(num2).length,
//     answerDigits.length
//   );

//   const operatorSymbol = getOperatorSymbol(mode);

//   if (gameOver) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-black text-white">
//         <div className="text-center">
//           <h1 className="text-4xl mb-4">Game Over</h1>
//           <p className="text-2xl mb-6">Score: {score}</p>

//           <button
//             onClick={() => navigate("/game")}
//             className="bg-cyan-500 px-6 py-3 rounded"
//           >
//             Back
//           </button>
//         </div>
//       </div>
//     );
//   }

//   const topDigits = String(num1).padStart(boardColumns, " ").split("");
//   const bottomDigits = String(num2).padStart(boardColumns, " ").split("");

//   return (
//     <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">

//       <div className="mb-4 flex gap-4">
//         <span>Q {questionCount}/{TOTAL_QUESTIONS}</span>
//         <span>Score {score}</span>
//         <span>Time {timer}s</span>
//       </div>

//       <div
//         className="grid gap-2 font-mono text-3xl font-bold"
//         style={{ gridTemplateColumns: `repeat(${boardColumns + 1},40px)` }}
//       >
//         <span></span>
//         {topDigits.map((d, i) => (
//           <span key={i}>{d}</span>
//         ))}

//         <span>{operatorSymbol}</span>
//         {bottomDigits.map((d, i) => (
//           <span key={i}>{d}</span>
//         ))}
//       </div>

//       <div className="border-b-2 border-cyan-300 my-2 w-full max-w-xs"></div>

//       {isColumnMultiplication && (
//         <div className="mb-4 flex flex-col items-center gap-2">

//           {String(num2)
//             .split("")
//             .reverse()
//             .map((d, r) => (
//               <div
//                 key={r}
//                 className="grid gap-2"
//                 style={{ gridTemplateColumns: `repeat(${boardColumns},40px)` }}
//               >
//                 {Array.from({ length: r }).map((_, i) => (
//                   <div key={i}></div>
//                 ))}

//                 {Array.from({ length: boardColumns - r }).map((_, i) => (
//                   <div
//                     key={i}
//                     className="h-10 border border-gray-500 flex items-center justify-center"
//                   >
//                     ?
//                   </div>
//                 ))}
//               </div>
//             ))}
//         </div>
//       )}

//       <div
//         className="grid gap-2 mb-4"
//         style={{ gridTemplateColumns: `repeat(${boardColumns},40px)` }}
//       >
//         {answerDigits.map((d, i) => (
//           <div
//             key={i}
//             className="h-10 border-2 border-cyan-400 flex items-center justify-center text-xl"
//           >
//             {d}
//           </div>
//         ))}
//       </div>

//       <div className="grid grid-cols-3 gap-2 mb-4">
//         {[1,2,3,4,5,6,7,8,9,0].map((n) => (
//           <button
//             key={n}
//             onClick={() => handleDigit(n)}
//             className="bg-gray-700 px-4 py-2 rounded"
//           >
//             {n}
//           </button>
//         ))}
//       </div>

//       <div className="flex gap-2">
//         <button onClick={handleSubmit} className="bg-cyan-500 px-4 py-2 rounded">
//           Submit
//         </button>

//         <button onClick={handleDelete} className="bg-gray-600 px-4 py-2 rounded">
//           Delete
//         </button>

//         <button onClick={handleClear} className="bg-gray-600 px-4 py-2 rounded">
//           Clear
//         </button>
//       </div>

//     </div>
//   );
// };

// export default GameBoard;