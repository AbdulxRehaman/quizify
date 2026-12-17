import express from 'express';
import {
  getQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz
} from '../controllers/quizController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getQuizzes)
  .post(authorizeRoles('host', 'admin'), createQuiz);

router
  .route('/:id')
  .get(getQuizById)
  .put(authorizeRoles('host', 'admin'), updateQuiz)
  .delete(authorizeRoles('host', 'admin'), deleteQuiz);

export default router;
