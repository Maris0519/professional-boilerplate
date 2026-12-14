
import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import {
    authMiddleware,
    requireAdmin
} from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
    createTaskSchema,
    updateTaskSchema,
    assignTaskSchema,
    taskIdParamSchema
} from '../dto/task.dto';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();

// All task routes require authentication.
taskRoutes.use(authMiddleware);

// Admin-only: view all tasks
taskRoutes.get(
    '/admin/all',
    requireAdmin,
    asyncHandler(TaskController.getAll)
);

// Admin-only: create and assign tasks to a user
taskRoutes.post(
    '/admin/assign',
    requireAdmin,
    validate(assignTaskSchema),
    asyncHandler(TaskController.create)
);

// Regular and Admin task routes
taskRoutes.get(
    '/',
    asyncHandler(TaskController.getAll)
);

taskRoutes.get(
    '/:id',
    validate(taskIdParamSchema, 'params'),
    asyncHandler(TaskController.getById)
);

taskRoutes.post(
    '/',
    validate(createTaskSchema),
    asyncHandler(TaskController.create)
);

taskRoutes.put(
    '/:id',
    validate(taskIdParamSchema, 'params'),
    validate(updateTaskSchema),
    asyncHandler(TaskController.update)
);

taskRoutes.delete(
    '/:id',
    validate(taskIdParamSchema, 'params'),
    asyncHandler(TaskController.delete)
);
