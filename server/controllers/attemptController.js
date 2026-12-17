import mongoose from 'mongoose';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';

// @desc    Submit standard quiz attempt and perform server-side grading
// @route   POST /api/attempts/submit
// @access  Private
export const submitQuizAttempt = async (req, res, next) => {
  try {
    const { quizId, answers = [], timeTaken = 0 } = req.body;

    if (!quizId) {
      res.status(400);
      throw new Error('Quiz ID is required');
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (req.user.role === 'student' && quiz.status !== 'published') {
      res.status(403);
      throw new Error('Cannot submit attempt for an unpublished quiz');
    }

    const submittedMap = new Map();
    if (Array.isArray(answers)) {
      answers.forEach((ans) => {
        if (ans && ans.questionId) {
          submittedMap.set(String(ans.questionId), ans.selectedOption);
        }
      });
    }

    let score = 0;
    let totalPoints = 0;
    let correctCount = 0;

    const evaluatedAnswers = quiz.questions.map((question) => {
      const qId = String(question._id);
      const rawSelected = submittedMap.has(qId) ? submittedMap.get(qId) : null;
      const selectedOption =
        rawSelected === null || rawSelected === undefined || rawSelected === ''
          ? null
          : Number(rawSelected);

      const isCorrect =
        selectedOption !== null &&
        !Number.isNaN(selectedOption) &&
        selectedOption === question.correctAnswer;

      const maxPoints = question.points || 100;
      const pointsEarned = isCorrect ? maxPoints : 0;

      totalPoints += maxPoints;
      score += pointsEarned;
      if (isCorrect) correctCount += 1;

      return {
        questionId: question._id,
        questionText: question.questionText,
        options: question.options,
        selectedOption,
        correctAnswer: question.correctAnswer,
        isCorrect,
        pointsEarned,
        maxPoints,
        explanation: question.explanation || ''
      };
    });

    const totalQuestions = quiz.questions.length;
    const accuracy =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const attempt = await QuizAttempt.create({
      quiz: quiz._id,
      student: req.user._id,
      answers: evaluatedAnswers,
      score,
      totalPoints,
      correctCount,
      totalQuestions,
      accuracy,
      timeTaken: Math.max(0, Number(timeTaken) || 0),
      submittedAt: new Date()
    });

    const populatedAttempt = await QuizAttempt.findById(attempt._id)
      .populate('quiz', 'title category mode')
      .populate('student', 'name email');

    res.status(201).json({
      success: true,
      message: 'Quiz submitted and evaluated successfully',
      data: populatedAttempt
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's quiz attempt history & summary stats
// @route   GET /api/attempts/my
// @access  Private
export const getMyAttempts = async (req, res, next) => {
  try {
    const attempts = await QuizAttempt.find({ student: req.user._id })
      .populate('quiz', 'title category mode')
      .sort({ submittedAt: -1 });

    const totalAttempts = attempts.length;
    const totalScore = attempts.reduce((sum, a) => sum + (a.score || 0), 0);
    const avgAccuracy =
      totalAttempts > 0
        ? Math.round(
            attempts.reduce((sum, a) => sum + (a.accuracy || 0), 0) /
              totalAttempts
          )
        : 0;
    const bestAccuracy =
      totalAttempts > 0
        ? Math.max(...attempts.map((a) => a.accuracy || 0))
        : 0;

    res.json({
      success: true,
      data: {
        attempts,
        stats: {
          totalAttempts,
          totalScore,
          avgAccuracy,
          bestAccuracy
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed attempt result
// @route   GET /api/attempts/:id
// @access  Private (attempt owner, quiz host, or admin)
export const getAttemptById = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.id)
      .populate('quiz', 'title category mode createdBy')
      .populate('student', 'name email role');

    if (!attempt) {
      res.status(404);
      throw new Error('Attempt not found');
    }

    const isOwner =
      attempt.student &&
      attempt.student._id.toString() === req.user._id.toString();
    const isQuizHost =
      attempt.quiz &&
      attempt.quiz.createdBy &&
      attempt.quiz.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isQuizHost && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to view this attempt');
    }

    res.json({
      success: true,
      data: attempt
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get historical leaderboard for a quiz
// @route   GET /api/attempts/quiz/:quizId/leaderboard
// @access  Private
export const getQuizLeaderboard = async (req, res, next) => {
  try {
    const { quizId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      res.status(400);
      throw new Error('Invalid quiz ID');
    }

    const leaderboard = await QuizAttempt.aggregate([
      { $match: { quiz: new mongoose.Types.ObjectId(quizId) } },
      { $sort: { score: -1, timeTaken: 1, submittedAt: 1 } },
      {
        $group: {
          _id: '$student',
          bestScore: { $first: '$score' },
          totalPoints: { $first: '$totalPoints' },
          accuracy: { $first: '$accuracy' },
          timeTaken: { $first: '$timeTaken' },
          submittedAt: { $first: '$submittedAt' },
          attemptsCount: { $sum: 1 }
        }
      },
      { $sort: { bestScore: -1, timeTaken: 1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'studentInfo'
        }
      },
      { $unwind: { path: '$studentInfo', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          studentId: '$_id',
          name: { $ifNull: ['$studentInfo.name', 'Unknown Student'] },
          score: '$bestScore',
          totalPoints: 1,
          accuracy: 1,
          timeTaken: 1,
          attemptsCount: 1,
          submittedAt: 1
        }
      }
    ]);

    const ranked = leaderboard.map((entry, idx) => ({
      rank: idx + 1,
      ...entry
    }));

    res.json({
      success: true,
      data: ranked
    });
  } catch (error) {
    next(error);
  }
};
