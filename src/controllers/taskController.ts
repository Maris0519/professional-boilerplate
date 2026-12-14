
import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import {
    sendSuccess,
    sendCreated,
    sendNoContent
} from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskController');

export class TaskController {

    // GET ALL TASKS
    static async getAll(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const isAdmin = req.user?.role === 'admin';

        const tasks = await TaskService.findAll(userId, isAdmin);

        logger.info('Tasks retrieved', {
            userId,
            isAdmin,
            count: tasks.length
        });

        sendSuccess(res, tasks);
    }

    // GET TASK BY ID
    static async getById(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const id = Number(req.params.id);
        const isAdmin = req.user?.role === 'admin';

        const task = await TaskService.findById(
            id,
            userId,
            isAdmin
        );

        sendSuccess(res, task);
    }

    // CREATE TASK
    // Admin can assign to another user.
    // Regular User creates a task for themselves.
    static async create(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const isAdmin = req.user?.role === 'admin';

        const task = isAdmin && req.body.assignedUserId
            ? await TaskService.createForUser(
                Number(req.body.assignedUserId),
                req.body
            )
            : await TaskService.create(userId, req.body);

        logger.info('Task created', {
            taskId: task.id,
            userId,
            assignedUserId: task.userId,
            isAdmin
        });

        sendCreated(res, task, 'Task created successfully');
    }

    // UPDATE TASK
    static async update(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const id = Number(req.params.id);
        const isAdmin = req.user?.role === 'admin';

        const task = await TaskService.update(
            id,
            userId,
            {
                ...req.body,
                assignedUserId: isAdmin
                    ? req.body.assignedUserId
                    : undefined
            },
            isAdmin
        );

        sendSuccess(res, task, 'Task updated successfully');
    }

    // DELETE TASK
    static async delete(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const id = Number(req.params.id);
        const isAdmin = req.user?.role === 'admin';

        await TaskService.delete(id, userId, isAdmin);

        logger.info('Task deleted', {
            taskId: id,
            userId,
            isAdmin
        });

        sendNoContent(res);
    }
}
