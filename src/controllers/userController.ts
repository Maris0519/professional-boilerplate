
import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import {
    sendSuccess,
    sendCreated,
    sendNoContent,
    sendPaginated,
    createPaginationMeta,
} from '../utils/response';
import { createLogger } from '../utils/logger';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

const logger = createLogger('UserController');

export class UserController {

    // GET ALL USERS
    static async getAll(req: Request, res: Response) {
        const {
            page = 1,
            limit = 10,
            sort = 'createdAt',
            order = 'DESC',
        } = req.query;

        const [users, total] = await UserService.findAll({
            page: Number(page),
            limit: Number(limit),
            sort: sort as string,
            order: order as 'ASC' | 'DESC',
        });

        const meta = createPaginationMeta(
            total,
            Number(page),
            Number(limit)
        );

        logger.info('Users retrieved', {
            count: total,
            page,
            limit,
        });

        sendPaginated(res, users, meta);
    }

    // GET USER BY ID
    static async getById(req: Request, res: Response) {
        const id = Number(req.params.id);

        const user = await UserService.findById(id);

        logger.info('User retrieved', { userId: id });

        sendSuccess(res, user);
    }

    // ADMIN CREATES A VERIFIED USER
    static async create(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError();
        }

        if (req.user.role !== 'admin') {
            throw new ForbiddenError(
                'Only administrators can create users'
            );
        }

        const user = await UserService.createByAdmin(req.body);

        logger.info('User created by admin', {
            userId: user.id,
            email: user.email,
            adminId: req.user.userId,
        });

        sendCreated(
            res,
            user,
            'User created successfully'
        );
    }

    // UPDATE USER
    static async update(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError();
        }

        const id = Number(req.params.id);

        if (
            id === req.user.userId &&
            req.body.isActive === false
        ) {
            throw new ForbiddenError(
                'You cannot deactivate your own account'
            );
        }

        const user = await UserService.update(id, req.body);

        logger.info('User updated', { userId: id });

        sendSuccess(
            res,
            user,
            'User updated successfully'
        );
    }

    // DELETE USER
    static async delete(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError();
        }

        const id = Number(req.params.id);

        if (id === req.user.userId) {
            throw new ForbiddenError(
                'You cannot delete your own account'
            );
        }

        await UserService.delete(id);

        logger.info('User deleted', { userId: id });

        sendNoContent(res);
    }
}
