
import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();

taskRoutes.use(authMiddleware);

taskRoutes.get('/', asyncHandler(TaskController.getAll));
taskRoutes.get('/:id', asyncHandler(TaskController.getById));
taskRoutes.post('/', asyncHandler(TaskController.create));
taskRoutes.put('/:id', asyncHandler(TaskController.update));
taskRoutes.delete('/:id', asyncHandler(TaskController.delete));
