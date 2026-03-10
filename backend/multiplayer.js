const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const Score = require("./models/Score");

const DEFAULT_GAME_LENGTH_MS = 60_000; // 1 minute
const QUESTION_TIMEOUT_MS = 12_000; // if nobody answers, move on

const makeId = () => Math.random().toString(36).slice(2, 10);

const operators = {
  add: {
    label: "+",
    fn: (a, b) => a + b,
  },
  sub: {
    label: "-",
    fn: (a, b) => a - b,
  },
  mul: {
    label: "×",
    fn: (a, b) => a * b,
  },
  div: {
    label: "÷",
    fn: (a, b) => Math.floor(a / b),
  },
};

const generateQuestion = (mode = "add") => {
  const op = operators[mode] ? mode : "add";
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;

  const { label, fn } = operators[op];
  const questionText = `${a} ${label} ${b}`;
  const answer = fn(a, b);

  return { id: makeId(), a, b, op, label, questionText, answer };
};

const createRoom = (playerA, playerB, { mode, difficulty }, onEnd) => {
  const roomId = makeId();
  const players = [playerA, playerB];
  const scores = new Map();
  scores.set(playerA.id, 0);
  scores.set(playerB.id, 0);
  const state = {
    id: roomId,
    players,
    mode,
    difficulty,
    startedAt: Date.now(),
    timer: null,
    questionTimer: null,
    currentQuestion: null,
    answeredBy: null,
    ended: false,
    scores,
  };

  const broadcast = (event, payload) => {
    players.forEach((p) => p.emit(event, payload));
  };

  const sendScores = () => {
    broadcast("scoreUpdate", {
      scores: players.map((p) => ({
        id: p.id,
        name: p.user?.username || "Guest",
        score: scores.get(p.id) || 0,
      })),
    });
  };

  const sendQuestion = () => {
    state.currentQuestion = generateQuestion(mode);
    state.answeredBy = null;

    broadcast("question", {
      question: state.currentQuestion.questionText,
      questionId: state.currentQuestion.id,
      mode,
      difficulty,
      timeMs: QUESTION_TIMEOUT_MS,
    });

    if (state.questionTimer) clearTimeout(state.questionTimer);
    state.questionTimer = setTimeout(() => {
      if (state.ended) return;
      // move to next question automatically
      sendQuestion();
    }, QUESTION_TIMEOUT_MS);
  };

  const endGame = async () => {
    if (state.ended) return;
    state.ended = true;

    if (state.questionTimer) clearTimeout(state.questionTimer);
    if (state.timer) clearTimeout(state.timer);

    const results = players.map((p) => ({
      id: p.id,
      name: p.user?.username || "Guest",
      score: scores.get(p.id) || 0,
    }));

    broadcast("gameOver", { results });

    // Persist scores for each player (if authenticated)
    try {
      await Promise.all(
        players.map((player) => {
          if (!player.user?.id) return Promise.resolve();
          return Score.create({
            name: player.user.username,
            score: scores.get(player.id) || 0,
            mode,
            difficulty,
            userId: player.user.id,
          });
        })
      );
    } catch (error) {
      // ignore persistence errors; game is already finished
      console.error("Error saving multiplayer scores:", error);
    }

    if (typeof onEnd === "function") {
      onEnd(roomId);
    }
  };

  // Start game timer
  state.timer = setTimeout(endGame, DEFAULT_GAME_LENGTH_MS);

  // Kick off first question
  sendQuestion();

  return {
    state,
    sendQuestion,
    sendScores,
    handleAnswer: (playerSocket, { questionId, answer }) => {
      if (state.ended) return;
      if (!state.currentQuestion || state.currentQuestion.id !== questionId) {
        playerSocket.emit("answerResult", {
          correct: false,
          message: "This question is no longer active.",
        });
        return;
      }

      const isCorrect = Number(answer) === state.currentQuestion.answer;
      const alreadyAnswered = state.answeredBy;
      const signedInUser = playerSocket.user?.username || "Guest";

      if (isCorrect && !alreadyAnswered) {
        state.answeredBy = playerSocket.id;
        const prev = scores.get(playerSocket.id) || 0;
        scores.set(playerSocket.id, prev + 1);
        playerSocket.emit("answerResult", {
          correct: true,
          message: "Correct! Score +1.",
        });
        broadcast("chat", {
          message: `${signedInUser} answered correctly!`,
        });
        sendScores();
        // send next question after a short delay so players can see result
        setTimeout(sendQuestion, 800);
        return;
      }

      playerSocket.emit("answerResult", {
        correct: isCorrect,
        message: isCorrect ? "Correct!" : "Wrong answer.",
      });
    },
    dispose: () => {
      if (state.questionTimer) clearTimeout(state.questionTimer);
      if (state.timer) clearTimeout(state.timer);
    },
  };
};

const initRealtime = (httpServer, { cors }) => {
  const io = new Server(httpServer, { cors });
  const waiting = [];
  const rooms = new Map();

  const getUserFromSocket = (socket) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/, "");
    if (!token) return null;

    try {
      return jwt.verify(token, process.env.JWT_SECRET || "secretKey");
    } catch {
      return null;
    }
  };

  const findMatch = (mode, difficulty, excludingSocket) => {
    const index = waiting.findIndex((item) => {
      if (item.socket.id === excludingSocket.id) return false;
      return item.mode === mode && item.difficulty === difficulty;
    });
    if (index === -1) return null;
    return waiting.splice(index, 1)[0];
  };

  io.on("connection", (socket) => {
    socket.user = getUserFromSocket(socket);

    socket.on("joinQueue", ({ mode = "add", difficulty = "medium" } = {}) => {
      // Prevent duplicates
      if (waiting.find((w) => w.socket.id === socket.id)) return;

      const match = findMatch(mode, difficulty, socket);
      if (match) {
        const room = createRoom(
          socket,
          match.socket,
          { mode, difficulty },
          (endedRoomId) => {
            rooms.delete(endedRoomId);
          }
        );
        rooms.set(room.state.id, room);

        socket.join(room.state.id);
        match.socket.join(room.state.id);

        const players = [socket, match.socket];
        const playerInfo = players.map((p) => ({
          id: p.id,
          name: p.user?.username || "Guest",
        }));

        io.to(room.state.id).emit("matched", {
          roomId: room.state.id,
          players: playerInfo,
          mode,
          difficulty,
          durationMs: DEFAULT_GAME_LENGTH_MS,
        });

        room.sendScores();
        return;
      }

      waiting.push({ socket, mode, difficulty });
      socket.emit("queued", { message: "Waiting for an opponent..." });
    });

    socket.on("leaveQueue", () => {
      const idx = waiting.findIndex((item) => item.socket.id === socket.id);
      if (idx !== -1) waiting.splice(idx, 1);
    });

    socket.on("submitAnswer", (payload) => {
      const { roomId } = payload || {};
      const room = rooms.get(roomId);
      if (!room) return;
      room.handleAnswer(socket, payload);
    });

    socket.on("disconnect", () => {
      // remove from waiting queue
      const idx = waiting.findIndex((item) => item.socket.id === socket.id);
      if (idx !== -1) waiting.splice(idx, 1);

      // find and end any room this socket is in
      for (const [roomId, room] of rooms.entries()) {
        if (room.state.players.some((p) => p.id === socket.id)) {
          room.dispose();
          room.state.ended = true;
          io.to(roomId).emit("gameOver", {
            results: room.state.players.map((p) => ({
              id: p.id,
              name: p.user?.username || "Guest",
              score: room.state.scores?.get(p.id) || 0,
            })),
            message: "Opponent disconnected.",
          });
          rooms.delete(roomId);
        }
      }
    });
  });

  return io;
};

module.exports = { initRealtime, createRoom, generateQuestion };
