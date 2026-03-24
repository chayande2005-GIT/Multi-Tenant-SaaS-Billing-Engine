import { Router, Request, Response } from 'express';
import { AuthController } from '../controllers/auth';
import { verifyToken } from '../middleware/auth';

const router = Router();

router.post('/login', AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', verifyToken, AuthController.logout);

export default router;