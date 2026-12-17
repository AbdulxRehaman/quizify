import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import LiveSession from '../models/LiveSession.js';

// Per-room timers and sequential task queues to prevent race conditions
const roomTimers = new Map();
const roomQueues = new Map();

const enqueueRoomTask = (gamePin, fn) => {
  const previous = roomQueues.get(gamePin) || Promise.resolve();
  const nextTask = previous
    .then(() => fn())
    .catch((err) => {
      console.error(`[LiveRoom ${gamePin}] Task error:`, err.message);
    });
  roomQueues.set(gamePin, nextTask);
  return nextTask;
};

const clearRoomTimers = (gamePin) => {
  const timers = roomTimers.get(gamePin);
  if (!timers) return;
  if (timers.questionTimer) clearTimeout(timers.questionTimer);
  if (timers.advanceTimer) clearTimeout(timers.advanceTimer);
  if (timers.intervalTimer) clearInterval(timers.intervalTimer);
  roomTimers.delete(gamePin);
};

const computeLeaderboard = (participants = []) => {
  const sorted = [...participants].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    if ((b.correctCount || 0) !== (a.correctCount || 0)) {
      return (b.correctCount || 0) - (a.correctCount || 0);
    }
    return (a.totalResponseTimeMs || 0) - (b.totalResponseTimeMs || 0);
  });

  return sorted.map((p, index) => {
    const answeredCount = p.answers?.length || 0;
    const avgResponseTimeMs =
      answeredCount > 0 ? Math.round((p.totalResponseTimeMs || 0) / answeredCount) : 0;

    return {
      user: p.user,
      nickname: p.nickname,
      score: p.score || 0,
      correctCount: p.correctCount || 0,
      avgResponseTimeMs,
      rank: index + 1
    };
  });
};

const getPublicParticipants = (participants = []) =>
  participants.map((p) => ({
    user: p.user,
    nickname: p.nickname,
    score: p.score || 0,
    correctCount: p.correctCount || 0,
    isConnected: p.isConnected,
    isLocked: p.isLocked
  }));

const finishGame = async (io, gamePin) => {
  return enqueueRoomTask(gamePin, async () => {
    clearRoomTimers(gamePin);
    const session = await LiveSession.findOne({ gamePin }).populate('quiz', 'title category questions');
    if (!session || session.status === 'completed') return;

    session.status = 'completed';
    session.endedAt = new Date();
    session.participants.forEach((p) => {
      p.isLocked = true;
    });
    session.leaderboard = computeLeaderboard(session.participants);
    await session.save();

    io.to(`pin:${gamePin}`).emit('game:ended', {
      gamePin,
      quizTitle: session.quiz?.title || 'Live Quiz',
      category: session.quiz?.category || '',
      totalQuestions: session.quiz?.questions?.length || 0,
      leaderboard: session.leaderboard
    });
  });
};

const endQuestion = async (io, gamePin, questionIndex) => {
  return enqueueRoomTask(gamePin, async () => {
    clearRoomTimers(gamePin);
    const session = await LiveSession.findOne({ gamePin }).populate('quiz');
    if (
      !session ||
      session.status !== 'in_progress' ||
      session.currentQuestionIndex !== questionIndex
    ) {
      return;
    }

    const question = session.quiz.questions[questionIndex];
    if (!question) {
      await finishGame(io, gamePin);
      return;
    }

    session.status = 'question_results';
    session.leaderboard = computeLeaderboard(session.participants);
    await session.save();

    const distribution = new Array(question.options.length).fill(0);
    session.participants.forEach((p) => {
      const ans = p.answers.find((a) => a.questionIndex === questionIndex);
      if (ans && ans.selectedOption !== null && ans.selectedOption >= 0 && ans.selectedOption < distribution.length) {
        distribution[ans.selectedOption] += 1;
      }
    });

    const isLastQuestion = questionIndex >= session.quiz.questions.length - 1;
    const nextDelaySec = 4;

    io.to(`pin:${gamePin}`).emit('question:ended', {
      gamePin,
      questionIndex,
      totalQuestions: session.quiz.questions.length,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation || '',
      distribution,
      leaderboard: session.leaderboard,
      isLastQuestion,
      autoAdvance: session.autoAdvance,
      nextDelaySec: session.autoAdvance ? nextDelaySec : null
    });

    if (session.autoAdvance) {
      const advanceTimer = setTimeout(() => {
        if (isLastQuestion) {
          finishGame(io, gamePin);
        } else {
          startQuestion(io, gamePin, questionIndex + 1);
        }
      }, nextDelaySec * 1000);

      roomTimers.set(gamePin, { advanceTimer });
    }
  });
};

const startQuestion = async (io, gamePin, questionIndex) => {
  return enqueueRoomTask(gamePin, async () => {
    clearRoomTimers(gamePin);
    const session = await LiveSession.findOne({ gamePin }).populate('quiz');
    if (!session || session.status === 'completed') return;

    if (!session.quiz || questionIndex >= session.quiz.questions.length) {
      await finishGame(io, gamePin);
      return;
    }

    const question = session.quiz.questions[questionIndex];
    const timeLimitSec = question.timeLimit || 20;

    session.status = 'in_progress';
    session.currentQuestionIndex = questionIndex;
    session.questionStartedAt = new Date();
    await session.save();

    const endsAt = Date.now() + timeLimitSec * 1000;

    io.to(`pin:${gamePin}`).emit('question:started', {
      gamePin,
      questionIndex,
      totalQuestions: session.quiz.questions.length,
      questionId: question._id,
      questionText: question.questionText,
      options: question.options,
      points: question.points || 100,
      timeLimit: timeLimitSec,
      endsAt,
      serverTime: Date.now()
    });

    io.to(`pin:${gamePin}`).emit('host:answer_stats', {
      questionIndex,
      answeredCount: 0,
      totalActiveParticipants: session.participants.filter((p) => p.isConnected && !p.isLocked).length
    });

    let remainingSeconds = timeLimitSec;
    const intervalTimer = setInterval(() => {
      remainingSeconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      io.to(`pin:${gamePin}`).emit('timer:tick', {
        questionIndex,
        remainingSeconds,
        timeLimit: timeLimitSec
      });
      if (remainingSeconds <= 0) {
        clearInterval(intervalTimer);
      }
    }, 1000);

    const questionTimer = setTimeout(() => {
      endQuestion(io, gamePin, questionIndex);
    }, timeLimitSec * 1000);

    roomTimers.set(gamePin, { questionTimer, intervalTimer });
  });
};

export const initLiveQuizEngine = (io) => {
  // Authenticate Socket.IO connections via JWT
  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const token =
        socket.handshake.auth?.token ||
        (authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.split(' ')[1]
          : null);

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'fallback_secret_key'
      );

      const user = await User.findById(decoded.id).select('-password');
      if (!user || user.isActive === false) {
        return next(new Error('User not found or deactivated'));
      }

      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    // Host joins their live session control room
    socket.on('host:join_room', async ({ gamePin }, callback) => {
      try {
        const pin = String(gamePin || '').trim();
        const session = await LiveSession.findOne({ gamePin: pin })
          .populate('quiz')
          .populate('host', 'name email');

        if (!session) {
          return callback?.({ success: false, message: 'Session not found' });
        }

        const isAuthorized =
          socket.user.role === 'admin' ||
          session.host._id.toString() === socket.user._id.toString();

        if (!isAuthorized) {
          return callback?.({ success: false, message: 'Not authorized to control this room' });
        }

        socket.join(`pin:${pin}`);
        socket.data.gamePin = pin;
        socket.data.isHost = true;

        const currentQ =
          session.currentQuestionIndex >= 0 && session.quiz?.questions
            ? session.quiz.questions[session.currentQuestionIndex]
            : null;

        let remainingSeconds = 0;
        if (session.status === 'in_progress' && currentQ && session.questionStartedAt) {
          const elapsed = Math.floor(
            (Date.now() - new Date(session.questionStartedAt).getTime()) / 1000
          );
          remainingSeconds = Math.max(0, (currentQ.timeLimit || 20) - elapsed);
        }

        return callback?.({
          success: true,
          data: {
            gamePin: session.gamePin,
            status: session.status,
            autoAdvance: session.autoAdvance,
            currentQuestionIndex: session.currentQuestionIndex,
            remainingSeconds,
            quiz: session.quiz,
            participants: getPublicParticipants(session.participants),
            leaderboard: session.leaderboard
          }
        });
      } catch (err) {
        return callback?.({ success: false, message: err.message });
      }
    });

    // Student joins live session via Game PIN
    socket.on('student:join_room', async ({ gamePin, nickname }, callback) => {
      const pin = String(gamePin || '').trim();
      await enqueueRoomTask(pin, async () => {
        try {
          const session = await LiveSession.findOne({ gamePin: pin })
            .populate('quiz', 'title description category questions')
            .populate('host', 'name');

          if (!session) {
            return callback?.({ success: false, message: 'Invalid Game PIN. Session not found.' });
          }

          if (session.status === 'completed') {
            return callback?.({
              success: false,
              message: 'This live quiz session has already ended.'
            });
          }

          const existingIndex = session.participants.findIndex(
            (p) => p.user.toString() === socket.user._id.toString()
          );

          let participant;

          if (existingIndex !== -1) {
            participant = session.participants[existingIndex];

            if (participant.isLocked) {
              return callback?.({
                success: false,
                message: 'Attempt locked: duplicate re-entry is disabled for this session.'
              });
            }

            if (
              participant.isConnected &&
              participant.socketId &&
              participant.socketId !== socket.id &&
              io.sockets.sockets.get(participant.socketId)
            ) {
              return callback?.({
                success: false,
                message: 'Duplicate entry blocked: you are already active in this room.'
              });
            }

            if (session.status !== 'lobby') {
              return callback?.({
                success: false,
                message: 'Re-entry is restricted once the live quiz has started.'
              });
            }

            participant.socketId = socket.id;
            participant.isConnected = true;
            if (nickname && nickname.trim()) {
              participant.nickname = nickname.trim().slice(0, 24);
            }
          } else {
            if (session.status !== 'lobby') {
              return callback?.({
                success: false,
                message: 'This live quiz has already started. Entry is locked.'
              });
            }

            const cleanNickname = (nickname || socket.user.name || 'Player').trim().slice(0, 24);
            session.participants.push({
              user: socket.user._id,
              nickname: cleanNickname,
              socketId: socket.id,
              score: 0,
              correctCount: 0,
              totalResponseTimeMs: 0,
              answeredQuestionIndices: [],
              isLocked: false,
              isConnected: true,
              answers: []
            });
            participant = session.participants[session.participants.length - 1];
          }

          await session.save();

          socket.join(`pin:${pin}`);
          socket.data.gamePin = pin;
          socket.data.isHost = false;

          const publicParticipants = getPublicParticipants(session.participants);

          io.to(`pin:${pin}`).emit('lobby:updated', {
            gamePin: pin,
            participants: publicParticipants,
            participantCount: publicParticipants.length
          });

          return callback?.({
            success: true,
            data: {
              gamePin: session.gamePin,
              status: session.status,
              quizTitle: session.quiz?.title,
              category: session.quiz?.category,
              totalQuestions: session.quiz?.questions?.length || 0,
              hostName: session.host?.name || 'Host',
              nickname: participant.nickname,
              score: participant.score,
              participants: publicParticipants
            }
          });
        } catch (err) {
          return callback?.({ success: false, message: err.message });
        }
      });
    });

    // Host starts the game
    socket.on('host:start_game', async ({ gamePin, autoAdvance }, callback) => {
      const pin = String(gamePin || '').trim();
      try {
        const session = await LiveSession.findOne({ gamePin: pin }).populate('quiz');
        if (!session) {
          return callback?.({ success: false, message: 'Session not found' });
        }

        const isAuthorized =
          socket.user.role === 'admin' ||
          session.host.toString() === socket.user._id.toString();

        if (!isAuthorized) {
          return callback?.({ success: false, message: 'Not authorized' });
        }

        if (session.status !== 'lobby') {
          return callback?.({ success: false, message: 'Game has already started' });
        }

        if (session.participants.length === 0) {
          return callback?.({
            success: false,
            message: 'Wait for at least 1 participant to join the lobby before starting.'
          });
        }

        await enqueueRoomTask(pin, async () => {
          const fresh = await LiveSession.findOne({ gamePin: pin });
          fresh.startedAt = new Date();
          if (autoAdvance !== undefined) {
            fresh.autoAdvance = Boolean(autoAdvance);
          }
          await fresh.save();
        });

        callback?.({ success: true });
        await startQuestion(io, pin, 0);
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    // Student submits an answer during active question
    socket.on('student:submit_answer', async ({ gamePin, questionIndex, selectedOption }, callback) => {
      const pin = String(gamePin || '').trim();
      await enqueueRoomTask(pin, async () => {
        try {
          const session = await LiveSession.findOne({ gamePin: pin }).populate('quiz');
          if (!session) {
            return callback?.({ success: false, message: 'Session not found' });
          }

          if (
            session.status !== 'in_progress' ||
            session.currentQuestionIndex !== Number(questionIndex)
          ) {
            return callback?.({
              success: false,
              message: 'Question timer expired or question is not active'
            });
          }

          const participant = session.participants.find(
            (p) => p.user.toString() === socket.user._id.toString()
          );

          if (!participant || participant.isLocked) {
            return callback?.({
              success: false,
              message: 'Participant not eligible or attempt is locked'
            });
          }

          if (participant.answeredQuestionIndices.includes(Number(questionIndex))) {
            return callback?.({
              success: false,
              message: 'You have already submitted an answer for this question'
            });
          }

          const question = session.quiz.questions[Number(questionIndex)];
          if (!question) {
            return callback?.({ success: false, message: 'Question not found' });
          }

          const chosen = Number(selectedOption);
          if (Number.isNaN(chosen) || chosen < 0 || chosen >= question.options.length) {
            return callback?.({ success: false, message: 'Invalid answer option' });
          }

          const timeLimitMs = (question.timeLimit || 20) * 1000;
          const startedAtMs = session.questionStartedAt
            ? new Date(session.questionStartedAt).getTime()
            : Date.now();
          const responseTimeMs = Math.min(timeLimitMs, Math.max(0, Date.now() - startedAtMs));

          const isCorrect = chosen === question.correctAnswer;
          const basePoints = question.points || 100;
          const speedRatio = Math.max(0, 1 - responseTimeMs / timeLimitMs);
          const pointsEarned = isCorrect
            ? Math.round(basePoints + basePoints * 0.5 * speedRatio)
            : 0;

          participant.score += pointsEarned;
          if (isCorrect) participant.correctCount += 1;
          participant.totalResponseTimeMs += responseTimeMs;
          participant.answeredQuestionIndices.push(Number(questionIndex));
          participant.answers.push({
            questionId: question._id,
            questionIndex: Number(questionIndex),
            selectedOption: chosen,
            isCorrect,
            pointsEarned,
            responseTimeMs
          });

          await session.save();

          const activeParticipants = session.participants.filter(
            (p) => p.isConnected && !p.isLocked
          );
          const answeredCount = session.participants.filter((p) =>
            p.answeredQuestionIndices.includes(Number(questionIndex))
          ).length;

          io.to(`pin:${pin}`).emit('host:answer_stats', {
            questionIndex: Number(questionIndex),
            answeredCount,
            totalActiveParticipants: activeParticipants.length
          });

          callback?.({
            success: true,
            data: {
              questionIndex: Number(questionIndex),
              selectedOption: chosen,
              isCorrect,
              pointsEarned,
              totalScore: participant.score,
              responseTimeMs
            }
          });

          // If all active connected participants have answered, reveal results early
          const allActiveAnswered =
            activeParticipants.length > 0 &&
            activeParticipants.every((p) =>
              p.answeredQuestionIndices.includes(Number(questionIndex))
            );

          if (allActiveAnswered) {
            setTimeout(() => {
              endQuestion(io, pin, Number(questionIndex));
            }, 350);
          }
        } catch (err) {
          return callback?.({ success: false, message: err.message });
        }
      });
    });

    // Host toggles auto-advance or manually advances
    socket.on('host:next_question', async ({ gamePin }, callback) => {
      const pin = String(gamePin || '').trim();
      try {
        const session = await LiveSession.findOne({ gamePin: pin }).populate('quiz');
        if (!session) return callback?.({ success: false, message: 'Session not found' });

        const isAuthorized =
          socket.user.role === 'admin' ||
          session.host.toString() === socket.user._id.toString();

        if (!isAuthorized) return callback?.({ success: false, message: 'Not authorized' });

        if (session.status === 'in_progress') {
          await endQuestion(io, pin, session.currentQuestionIndex);
          return callback?.({ success: true });
        }

        if (session.status === 'question_results') {
          const nextIdx = session.currentQuestionIndex + 1;
          if (nextIdx >= session.quiz.questions.length) {
            await finishGame(io, pin);
          } else {
            await startQuestion(io, pin, nextIdx);
          }
          return callback?.({ success: true });
        }

        return callback?.({ success: false, message: 'Cannot advance from current state' });
      } catch (err) {
        return callback?.({ success: false, message: err.message });
      }
    });

    socket.on('host:end_game', async ({ gamePin }, callback) => {
      const pin = String(gamePin || '').trim();
      try {
        const session = await LiveSession.findOne({ gamePin: pin });
        if (!session) return callback?.({ success: false, message: 'Session not found' });

        const isAuthorized =
          socket.user.role === 'admin' ||
          session.host.toString() === socket.user._id.toString();

        if (!isAuthorized) return callback?.({ success: false, message: 'Not authorized' });

        await finishGame(io, pin);
        return callback?.({ success: true });
      } catch (err) {
        return callback?.({ success: false, message: err.message });
      }
    });

    // Handle disconnects and enforce re-entry lock if game already started
    socket.on('disconnect', async () => {
      const pin = socket.data?.gamePin;
      if (!pin || socket.data?.isHost) return;

      await enqueueRoomTask(pin, async () => {
        const session = await LiveSession.findOne({ gamePin: pin });
        if (!session) return;

        const participant = session.participants.find(
          (p) => p.user.toString() === socket.user._id.toString()
        );
        if (!participant) return;

        if (participant.socketId === socket.id) {
          participant.isConnected = false;
          if (session.status !== 'lobby') {
            participant.isLocked = true;
          }
          await session.save();

          io.to(`pin:${pin}`).emit('lobby:updated', {
            gamePin: pin,
            participants: getPublicParticipants(session.participants),
            participantCount: session.participants.length
          });
        }
      });
    });
  });
};
