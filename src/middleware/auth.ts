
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

// AUTHENTICATION MIDDLEWARE
export const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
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
            return;
        }

        logger.error('Auth middleware error', { error });

        next(new UnauthorizedError('Authentication failed'));
    }
};

// ADMIN AUTHORIZATION MIDDLEWARE
export const requireAdmin = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {

    if (!req.user) {
        next(new UnauthorizedError());
        return;
    }

    if (req.user.role !== 'admin') {
        next(new ForbiddenError('Admin access is required'));
        return;
    }

    next();
};
