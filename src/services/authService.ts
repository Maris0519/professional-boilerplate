
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
    email: string;
    password: string;
}

interface TokenPayload {
    userId: number;
    email: string;
}

interface AuthResponse {
    token: string;
    user: {
        id: number;
        email: string;
        name: string;
        role: 'admin' | 'user';
    };
}

function getErrorName(err: unknown): string | undefined {
    if (typeof err === 'object' && err !== null && 'name' in err) {
        return String((err as { name?: unknown }).name);
    }
    return undefined;
}

export class AuthService {
    static async login(input: LoginInput): Promise<AuthResponse> {
        const email = input.email.trim().toLowerCase();

        const user = await userRepository.findOne({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                password: true,
                role: true,
                isActive: true,
                isVerified: true,
            },
        });

        if (!user) {
            throw new UnauthorizedError('Invalid email or password');
        }

        if (!user.isVerified) {
            throw new UnauthorizedError(
                'Please verify your email address before logging in. Check your inbox for the verification link.'
            );
        }

        if (!user.isActive) {
            throw new UnauthorizedError('Account is deactivated');
        }

        const isPasswordValid = await bcrypt.compare(
            input.password,
            user.password
        );

        if (!isPasswordValid) {
            throw new UnauthorizedError('Invalid email or password');
        }

        const tokenPayload: TokenPayload = {
            userId: user.id,
            email: user.email,
        };

        const token = jwt.sign(
            tokenPayload,
            config.jwt.secret,
            {
                expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
            }
        );

        logger.info('User logged in successfully', {
            userId: user.id,
            email,
            role: user.role,
        });

        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        };
    }

    static async verifyToken(token: string): Promise<TokenPayload> {
        try {
            const decoded = jwt.verify(token, config.jwt.secret);

            if (
                typeof decoded === 'string' ||
                typeof decoded.userId !== 'number' ||
                typeof decoded.email !== 'string'
            ) {
                throw new UnauthorizedError('Invalid token payload');
            }

            return {
                userId: decoded.userId,
                email: decoded.email,
            };
        } catch (error: unknown) {
            if (error instanceof UnauthorizedError) {
                throw error;
            }

            const errorName = getErrorName(error);

            if (errorName === 'TokenExpiredError') {
                throw new UnauthorizedError('Token has expired');
            }

            if (errorName === 'JsonWebTokenError') {
                throw new UnauthorizedError('Invalid token');
            }

            throw new UnauthorizedError('Authentication failed');
        }
    }

    static async getUserFromToken(token: string): Promise<User> {
        const decoded = await this.verifyToken(token);

        const user = await userRepository.findOne({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                isVerified: true,
                createdAt: true,
            },
        });

        if (!user) {
            throw new UnauthorizedError('User not found');
        }

        if (!user.isActive) {
            throw new UnauthorizedError('Account is deactivated');
        }

        return user;
    }
}
