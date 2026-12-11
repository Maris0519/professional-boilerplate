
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

        const tasks = await TaskService.findAll(userId);

        logger.info('Tasks retrieved', {
            userId,
            count: tasks.length
        });

        sendSuccess(res, tasks);
    }

    // GET TASK BY ID
    static async getById(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const id = Number(req.params.id);

        const task = await TaskService.findById(id, userId);

        sendSuccess(res, task);
    }

    // CREATE TASK
    static async create(req: Request, res: Response) {
        const userId = Number(req.user?.userId);

        const task = await TaskService.create(userId, req.body);

        logger.info('Task created', {
            taskId: task.id,
            userId
        });

        sendCreated(res, task, 'Task created successfully');
    }

    // UPDATE TASK
    static async update(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const id = Number(req.params.id);

        const task = await TaskService.update(
            id,
            userId,
            req.body
        );

        sendSuccess(res, task, 'Task updated successfully');
    }

    // DELETE TASK
    static async delete(req: Request, res: Response) {
        const userId = Number(req.user?.userId);
        const id = Number(req.params.id);

        await TaskService.delete(id, userId);

        logger.info('Task deleted', {
            taskId: id,
            userId
        });

        sendNoContent(res);
    }
}
