import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';

// Fisher-Yates shuffle returning a new array
const shuffleArray = (items) => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// Strip answers for student consumption
const sanitizeQuizForStudent = (quizDoc, shouldRandomize = false) => {
  const quiz = quizDoc.toObject ? quizDoc.toObject() : { ...quizDoc };
  const rawQuestions = (quiz.questions || []).map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options,
    points: q.points,
    timeLimit: q.timeLimit
  }));

  return {
    ...quiz,
    questions: shouldRandomize ? shuffleArray(rawQuestions) : rawQuestions
  };
};

// @desc    Get quizzes based on user role
// @route   GET /api/quizzes
// @access  Private
export const getQuizzes = async (req, res, next) => {
  try {
    const { search, category, mode, status } = req.query;
    const filter = {};

    if (req.user.role === 'student') {
      filter.status = 'published';
      filter.mode = mode === 'live' ? 'live' : 'standard';
    } else if (req.user.role === 'host') {
      filter.createdBy = req.user._id;
      if (mode) filter.mode = mode;
      if (status) filter.status = status;
    } else if (req.user.role === 'admin') {
      if (mode) filter.mode = mode;
      if (status) filter.status = status;
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const quizzes = await Quiz.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    // Attach attempt counts for hosts/admins
    const quizIds = quizzes.map((q) => q._id);
    const attemptStats = await QuizAttempt.aggregate([
      { $match: { quiz: { $in: quizIds } } },
      { $group: { _id: '$quiz', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(attemptStats.map((s) => [s._id.toString(), s.count]));

    const formatted = quizzes.map((quiz) => {
      const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || 0), 0);
      const totalTime = quiz.questions.reduce((sum, q) => sum + (q.timeLimit || 0), 0);
      const base =
        req.user.role === 'student'
          ? sanitizeQuizForStudent(quiz, false)
          : quiz.toObject();

      return {
        ...base,
        questionCount: quiz.questions.length,
        totalPoints,
        totalTime,
        attemptCount: countMap.get(quiz._id.toString()) || 0
      };
    });

    res.json({
      success: true,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single quiz (randomized & answer-stripped for students)
// @route   GET /api/quizzes/:id
// @access  Private
export const getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('createdBy', 'name email role');

    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (req.user.role === 'student') {
      if (quiz.status !== 'published') {
        res.status(403);
        throw new Error('This quiz is not currently published');
      }

      const shouldRandomize = quiz.randomizeQuestions !== false;
      const sanitized = sanitizeQuizForStudent(quiz, shouldRandomize);
      const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || 0), 0);

      return res.json({
        success: true,
        data: {
          ...sanitized,
          questionCount: quiz.questions.length,
          totalPoints
        }
      });
    }

    if (
      req.user.role === 'host' &&
      quiz.createdBy._id.toString() !== req.user._id.toString()
    ) {
      res.status(403);
      throw new Error('Not authorized to access this quiz');
    }

    return res.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new quiz
// @route   POST /api/quizzes
// @access  Host / Admin
export const createQuiz = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      questions,
      mode,
      status,
      randomizeQuestions
    } = req.body;

    const quiz = await Quiz.create({
      title,
      description,
      category: category || 'General',
      createdBy: req.user._id,
      questions,
      mode: mode || 'standard',
      status: status || 'published',
      randomizeQuestions: randomizeQuestions !== undefined ? randomizeQuestions : true
    });

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a quiz
// @route   PUT /api/quizzes/:id
// @access  Host (owner) / Admin
export const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (
      req.user.role !== 'admin' &&
      quiz.createdBy.toString() !== req.user._id.toString()
    ) {
      res.status(403);
      throw new Error('Not authorized to update this quiz');
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'questions',
      'mode',
      'status',
      'randomizeQuestions'
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        quiz[field] = req.body[field];
      }
    });

    const updatedQuiz = await quiz.save();

    res.json({
      success: true,
      message: 'Quiz updated successfully',
      data: updatedQuiz
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a quiz
// @route   DELETE /api/quizzes/:id
// @access  Host (owner) / Admin
export const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      res.status(404);
      throw new Error('Quiz not found');
    }

    if (
      req.user.role !== 'admin' &&
      quiz.createdBy.toString() !== req.user._id.toString()
    ) {
      res.status(403);
      throw new Error('Not authorized to delete this quiz');
    }

    await quiz.deleteOne();

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
