import express from 'express';
import {
  getAdminOverview,
  getAllUsers,
  updateUserByAdmin,
  deleteUserByAdmin,
  getAllQuizzesAdmin,
  getAllLiveSessionsAdmin
} from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getAdminOverview);
router.get('/users', getAllUsers);
router.patch('/users/:id', updateUserByAdmin);
router.delete('/users/:id', deleteUserByAdmin);
router.get('/quizzes', getAllQuizzesAdmin);
router.get('/sessions', getAllLiveSessionsAdmin);

export default router;
