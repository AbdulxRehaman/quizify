import express from 'express';
import {
  createLiveSession,
  getLiveSessions,
  getLiveSessionByPin,
  getLiveSessionResults
} from '../controllers/liveController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router
  .route('/sessions')
  .get(authorizeRoles('host', 'admin'), getLiveSessions)
  .post(authorizeRoles('host', 'admin'), createLiveSession);

router.get('/sessions/:pin', getLiveSessionByPin);
router.get('/sessions/:pin/results', getLiveSessionResults);

export default router;
