import { Router } from 'express';
import { TaskController } from '../controllers/task';
import { verifyToken, verifyRole } from '../middleware/auth';

const router = Router();

router.use(verifyToken);

router.get('/', TaskController.getTasks);
router.post('/', verifyRole(['ADMIN', 'PROJECT_MANAGER']), TaskController.createTask);
router.put('/:id', TaskController.updateTask);

export default router;