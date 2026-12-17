import LiveSession from '../models/LiveSession.js';
import Quiz from '../models/Quiz.js';

const generateUniquePin = async () => {
  for (let i = 0; i < 15; i++) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const exists = await LiveSession.exists({ gamePin: pin });
    if (!exists) return pin;
  }
  throw new Error('Could not generate a unique Game PIN. Please try again.');
};

// @desc    Create a new live quiz session and generate a Game PIN
// @route   POST /api/live/sessions
// @access  Host / Admin
export const createLiveSession = async (req, res, next) => {
  try {
    const { quizId, autoAdvance = true } = req.body;

    if (!quizId) {
      res.status(400);
      throw new Error('Quiz ID is required');
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (
      req.user.role !== 'admin' &&
      quiz.createdBy.toString() !== req.user._id.toString()
    ) {
      res.status(403);
      throw new Error('Not authorized to host this quiz');
    }

    const gamePin = await generateUniquePin();

    const session = await LiveSession.create({
      gamePin,
      quiz: quiz._id,
      host: req.user._id,
      status: 'lobby',
      autoAdvance: Boolean(autoAdvance),
      participants: [],
      leaderboard: []
    });

    const populated = await LiveSession.findById(session._id)
      .populate('quiz', 'title description category mode questions')
      .populate('host', 'name email');

    res.status(201).json({
      success: true,
      message: 'Live session created successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live sessions hosted by current user (or all for admin)
// @route   GET /api/live/sessions
// @access  Host / Admin
export const getLiveSessions = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { host: req.user._id };

    const sessions = await LiveSession.find(filter)
      .populate('quiz', 'title category mode questions')
      .populate('host', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live session metadata by Game PIN
// @route   GET /api/live/sessions/:pin
// @access  Private
export const getLiveSessionByPin = async (req, res, next) => {
  try {
    const pin = String(req.params.pin || '').trim();
    const session = await LiveSession.findOne({ gamePin: pin })
      .populate('quiz', 'title description category mode questions')
      .populate('host', 'name email');

    if (!session) {
      res.status(404);
      throw new Error('No live quiz session found with that Game PIN');
    }

    const isHostOrAdmin =
      req.user.role === 'admin' ||
      session.host._id.toString() === req.user._id.toString();

    if (isHostOrAdmin) {
      return res.json({
        success: true,
        data: session
      });
    }

    const existingParticipant = session.participants.find(
      (p) => p.user.toString() === req.user._id.toString()
    );

    return res.json({
      success: true,
      data: {
        _id: session._id,
        gamePin: session.gamePin,
        status: session.status,
        currentQuestionIndex: session.currentQuestionIndex,
        autoAdvance: session.autoAdvance,
        host: { name: session.host?.name || 'Host' },
        quiz: {
          _id: session.quiz?._id,
          title: session.quiz?.title,
          description: session.quiz?.description,
          category: session.quiz?.category,
          questionCount: session.quiz?.questions?.length || 0
        },
        participantCount: session.participants.length,
        alreadyJoined: Boolean(existingParticipant),
        isLocked: Boolean(existingParticipant?.isLocked),
        leaderboard: session.status === 'completed' ? session.leaderboard : []
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live session final results & leaderboard
// @route   GET /api/live/sessions/:pin/results
// @access  Private
export const getLiveSessionResults = async (req, res, next) => {
  try {
    const pin = String(req.params.pin || '').trim();
    const session = await LiveSession.findOne({ gamePin: pin })
      .populate('quiz', 'title category questions')
      .populate('host', 'name email');

    if (!session) {
      res.status(404);
      throw new Error('Live session not found');
    }

    const participant = session.participants.find(
      (p) => p.user.toString() === req.user._id.toString()
    );

    res.json({
      success: true,
      data: {
        gamePin: session.gamePin,
        status: session.status,
        quizTitle: session.quiz?.title,
        category: session.quiz?.category,
        totalQuestions: session.quiz?.questions?.length || 0,
        hostName: session.host?.name,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        leaderboard: session.leaderboard,
        mySummary: participant
          ? {
              nickname: participant.nickname,
              score: participant.score,
              correctCount: participant.correctCount,
              answers: participant.answers
            }
          : null
      }
    });
  } catch (error) {
    next(error);
  }
};
