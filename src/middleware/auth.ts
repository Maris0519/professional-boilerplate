
import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import {
    UnauthorizedError,
    ForbiddenError,
} from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthMiddleware');

declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: number;
                email: string;
                role: 'admin' | 'user';
            };
        }
    }
}

export const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError('No valid token provided');
        }

        const token = authHeader.slice(7).trim();

        if (!token) {
            throw new UnauthorizedError('No token provided');
        }

        const user = await AuthService.getUserFromToken(token);

        req.user = {
            userId: user.id,
            email: user.email,
            role: user.role,
        };

        logger.debug('Token validated', {
            userId: user.id,
            role: user.role,
        });

        next();
    } catch (error) {
        if (
            error instanceof UnauthorizedError ||
            error instanceof ForbiddenError
        ) {
            logger.warn('Authentication failed', {
                path: req.path,
                error: error.message,
            });

            next(error);
        } else {
            logger.error('Auth middleware error', { error });
            next(new UnauthorizedError('Authentication failed'));
        }
    }
};

export const requireAdmin = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (!req.user) {
        return next(new UnauthorizedError());
    }

    if (req.user.role !== 'admin') {
        return next(
            new ForbiddenError('Admin access is required')
        );
    }

    next();
};
