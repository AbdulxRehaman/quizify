import express from 'express';
import {
  submitQuizAttempt,
  getMyAttempts,
  getAttemptById,
  getQuizLeaderboard
} from '../controllers/attemptController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/submit', submitQuizAttempt);
router.get('/my', getMyAttempts);
router.get('/quiz/:quizId/leaderboard', getQuizLeaderboard);
router.get('/:id', getAttemptById);

export default router;
