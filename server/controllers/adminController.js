import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import LiveSession from '../models/LiveSession.js';

// @desc    Get platform overview statistics
// @route   GET /api/admin/overview
// @access  Admin
export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      studentsCount,
      hostsCount,
      adminsCount,
      activeUsersCount,
      totalQuizzes,
      standardQuizzesCount,
      liveQuizzesCount,
      totalAttempts,
      totalLiveSessions,
      activeLiveSessions,
      recentAttempts,
      recentSessions
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'host' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isActive: { $ne: false } }),
      Quiz.countDocuments(),
      Quiz.countDocuments({ mode: 'standard' }),
      Quiz.countDocuments({ mode: 'live' }),
      QuizAttempt.countDocuments(),
      LiveSession.countDocuments(),
      LiveSession.countDocuments({ status: { $in: ['lobby', 'in_progress', 'question_results'] } }),
      QuizAttempt.find()
        .populate('student', 'name email')
        .populate('quiz', 'title category')
        .sort({ submittedAt: -1 })
        .limit(6),
      LiveSession.find()
        .populate('host', 'name email')
        .populate('quiz', 'title category')
        .sort({ createdAt: -1 })
        .limit(6)
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          studentsCount,
          hostsCount,
          adminsCount,
          activeUsersCount,
          totalQuizzes,
          standardQuizzesCount,
          liveQuizzesCount,
          totalAttempts,
          totalLiveSessions,
          activeLiveSessions
        },
        recentAttempts,
        recentSessions
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Admin
export const getAllUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const filter = {};

    if (role && role !== 'all') {
      filter.role = role;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role or active status
// @route   PATCH /api/admin/users/:id
// @access  Admin
export const updateUserByAdmin = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (user._id.toString() === req.user._id.toString()) {
      if (isActive === false || (role && role !== 'admin')) {
        res.status(400);
        throw new Error('Administrators cannot deactivate or demote their own account');
      }
    }

    if (role) {
      if (!['student', 'host', 'admin'].includes(role)) {
        res.status(400);
        throw new Error('Invalid role specified');
      }
      user.role = role;
    }

    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Admin
export const deleteUserByAdmin = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      res.status(400);
      throw new Error('Administrators cannot delete their own account');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all quizzes for admin oversight
// @route   GET /api/admin/quizzes
// @access  Admin
export const getAllQuizzesAdmin = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find()
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    const attemptCounts = await QuizAttempt.aggregate([
      { $group: { _id: '$quiz', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(attemptCounts.map((c) => [c._id.toString(), c.count]));

    const data = quizzes.map((q) => ({
      ...q.toObject(),
      questionCount: q.questions.length,
      attemptCount: countMap.get(q._id.toString()) || 0
    }));

    res.json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all live sessions for admin oversight
// @route   GET /api/admin/sessions
// @access  Admin
export const getAllLiveSessionsAdmin = async (req, res, next) => {
  try {
    const sessions = await LiveSession.find()
      .populate('quiz', 'title category')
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
