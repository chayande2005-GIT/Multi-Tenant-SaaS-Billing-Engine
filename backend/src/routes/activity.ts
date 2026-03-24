import { Router } from 'express';
import { ActivityController } from '../controllers/activity';
import { verifyToken } from '../middleware/auth';

const router = Router();

router.use(verifyToken);

router.get('/', ActivityController.getActivity);

export default router;