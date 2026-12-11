
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { NotFoundError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskService');
const taskRepository = AppDataSource.getRepository(Task);

export interface CreateTaskInput {
    title: string;
    description?: string;
    priority?: 'High' | 'Medium' | 'Low';
    dueDate?: string | null;
}

export interface UpdateTaskInput {
    title?: string;
    description?: string | null;
    priority?: 'High' | 'Medium' | 'Low';
    status?: 'Pending' | 'Done' | 'Disabled';
    dueDate?: string | null;
}

export class TaskService {

    // GET ALL TASKS OF A USER
    static async findAll(userId: number): Promise<Task[]> {
        return taskRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });
    }

    // GET TASK BY ID
    static async findById(id: number, userId: number): Promise<Task> {
        const task = await taskRepository.findOne({
            where: { id, userId },
        });

        if (!task) {
            throw new NotFoundError('Task', id);
        }

        return task;
    }

    // CREATE TASK
    static async create(
        userId: number,
        data: CreateTaskInput
    ): Promise<Task> {

        const task = taskRepository.create({
            title: data.title.trim(),
            description: data.description?.trim() || null,
            priority: data.priority || 'Medium',
            status: 'Pending',
            dueDate: data.dueDate || null,
            userId,
        });

        const savedTask = await taskRepository.save(task);

        logger.info('Task created', {
            taskId: savedTask.id,
            userId,
        });

        return savedTask;
    }

    // UPDATE TASK
    static async update(
        id: number,
        userId: number,
        data: UpdateTaskInput
    ): Promise<Task> {

        const task = await this.findById(id, userId);

        if (data.title !== undefined) {
            task.title = data.title.trim();
        }

        if (data.description !== undefined) {
            task.description = data.description?.trim() || null;
        }

        if (data.priority !== undefined) {
            task.priority = data.priority;
        }

        if (data.status !== undefined) {
            task.status = data.status;
        }

        if (data.dueDate !== undefined) {
            task.dueDate = data.dueDate || null;
        }

        const updatedTask = await taskRepository.save(task);

        logger.info('Task updated', {
            taskId: updatedTask.id,
            userId,
        });

        return updatedTask;
    }

    // DELETE TASK
    static async delete(id: number, userId: number): Promise<void> {

        const task = await this.findById(id, userId);

        await taskRepository.remove(task);

        logger.info('Task deleted', {
            taskId: id,
            userId,
        });
    }
}
