import { Router } from 'express';
import { ProjectController } from '../controllers/project';
import { verifyToken, verifyRole } from '../middleware/auth';

const router = Router();

router.use(verifyToken);

router.get('/', ProjectController.getProjects);
router.post('/', verifyRole(['ADMIN', 'PROJECT_MANAGER']), ProjectController.createProject);
router.delete('/:id', verifyRole(['ADMIN']), ProjectController.deleteProject);

export default router;