
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { User } from '../entities/User';
import { NotFoundError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskService');

const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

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
    assignedUserId?: number;
}

export class TaskService {

    // GET ALL TASKS
    // Admin: all tasks
    // User: own tasks only
    static async findAll(
        userId: number,
        isAdmin = false
    ): Promise<Task[]> {

        if (isAdmin) {
            return taskRepository.find({
                relations: {
                    user: true,
                },
                order: {
                    createdAt: 'DESC',
                },
            });
        }

        return taskRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });
    }

    // GET TASK BY ID
    static async findById(
        id: number,
        userId: number,
        isAdmin = false
    ): Promise<Task> {

        const task = isAdmin
            ? await taskRepository.findOne({
                where: { id },
                relations: {
                    user: true,
                },
            })
            : await taskRepository.findOne({
                where: { id, userId },
            });

        if (!task) {
            throw new NotFoundError('Task', id);
        }

        return task;
    }

    // CREATE TASK FOR LOGGED-IN USER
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

    // ADMIN: CREATE AND ASSIGN TASK TO A USER
    static async createForUser(
        assignedUserId: number,
        data: CreateTaskInput
    ): Promise<Task> {

        const user = await userRepository.findOne({
            where: { id: assignedUserId },
        });

        if (!user) {
            throw new NotFoundError('User', assignedUserId);
        }

        const task = taskRepository.create({
            title: data.title.trim(),
            description: data.description?.trim() || null,
            priority: data.priority || 'Medium',
            status: 'Pending',
            dueDate: data.dueDate || null,
            userId: assignedUserId,
        });

        const savedTask = await taskRepository.save(task);

        logger.info('Task assigned by admin', {
            taskId: savedTask.id,
            assignedUserId,
        });

        return savedTask;
    }

    // UPDATE TASK
    static async update(
        id: number,
        userId: number,
        data: UpdateTaskInput,
        isAdmin = false
    ): Promise<Task> {

        const task = await this.findById(id, userId, isAdmin);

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

        // Only Admin can reassign a task.
        if (data.assignedUserId !== undefined && isAdmin) {
            const user = await userRepository.findOne({
                where: { id: data.assignedUserId },
            });

            if (!user) {
                throw new NotFoundError('User', data.assignedUserId);
            }

            task.userId = data.assignedUserId;
        }

        const updatedTask = await taskRepository.save(task);

        logger.info('Task updated', {
            taskId: updatedTask.id,
            userId,
            isAdmin,
        });

        return updatedTask;
    }

    // DELETE TASK
    static async delete(
        id: number,
        userId: number,
        isAdmin = false
    ): Promise<void> {

        const task = await this.findById(id, userId, isAdmin);

        await taskRepository.remove(task);

        logger.info('Task deleted', {
            taskId: id,
            userId,
            isAdmin,
        });
    }
}
