
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import {
    NotFoundError,
    ConflictError,
    ForbiddenError,
} from '../utils/errors';
import bcrypt from 'bcrypt';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');
const userRepository = AppDataSource.getRepository(User);

const ALLOWED_SORT_FIELDS = [
    'id',
    'name',
    'email',
    'role',
    'isActive',
    'age',
    'createdAt',
    'updatedAt',
] as const;

type SortField = (typeof ALLOWED_SORT_FIELDS)[number];

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    isActive: true,
    isVerified: true,
    age: true,
    createdAt: true,
    updatedAt: true,
};

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

export interface CreateUserInput {
    name: string;
    email: string;
    password: string;
    age?: number;
}

export interface UpdateUserInput {
    name?: string;
    email?: string;
    age?: number;
    isActive?: boolean;
}

function sanitizeUser(user: User): User {
    const { password: _password, ...safeUser } =
        user as User & { password?: string };

    return safeUser as User;
}

function isUniqueViolation(err: unknown): boolean {
    if (typeof err !== 'object' || err === null) {
        return false;
    }

    const error = err as {
        code?: string;
        driverError?: { code?: string };
    };

    const code = error.code ?? error.driverError?.code;

    return code === '23505' || code === 'ER_DUP_ENTRY';
}

export class UserService {

    // GET ALL USERS
    static async findAll(
        options: FindAllOptions
    ): Promise<[User[], number]> {
        const page = Math.max(1, options.page);
        const limit = Math.min(100, Math.max(1, options.limit));

        const sortField: SortField =
            (ALLOWED_SORT_FIELDS as readonly string[]).includes(options.sort)
                ? options.sort as SortField
                : 'createdAt';

        const order = options.order === 'ASC' ? 'ASC' : 'DESC';
        const skip = (page - 1) * limit;

        return userRepository.findAndCount({
            select: publicUserSelect,
            order: { [sortField]: order },
            skip,
            take: limit,
        });
    }

    // GET USER BY ID
    static async findById(id: number): Promise<User> {
        const user = await userRepository.findOne({
            where: { id },
            select: publicUserSelect,
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        return user;
    }

    // NORMAL USER REGISTRATION
    // Existing email verification flow remains unchanged.
    static async create(data: CreateUserInput): Promise<User> {
        const normalizedEmail = data.email.trim().toLowerCase();

        const existing = await userRepository.findOne({
            where: { email: normalizedEmail },
            select: { id: true },
        });

        if (existing) {
            throw new ConflictError(
                'A user with this email already exists'
            );
        }

        const hashedPassword = await bcrypt.hash(data.password, 10);

        const user = userRepository.create({
            name: data.name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            age: data.age,
            role: 'user',
            isActive: true,
            isVerified: false,
        });

        try {
            const savedUser = await userRepository.save(user);

            logger.info('User registered', {
                userId: savedUser.id,
            });

            return sanitizeUser(savedUser);
        } catch (err) {
            if (isUniqueViolation(err)) {
                throw new ConflictError(
                    'A user with this email already exists'
                );
            }

            throw err;
        }
    }

    // ADMIN CREATES A USER
    // Admin-created users are automatically verified.
    // They are still regular users, not administrators.
    static async createByAdmin(
        data: CreateUserInput
    ): Promise<User> {
        const normalizedEmail = data.email.trim().toLowerCase();

        const existing = await userRepository.findOne({
            where: { email: normalizedEmail },
            select: { id: true },
        });

        if (existing) {
            throw new ConflictError(
                'A user with this email already exists'
            );
        }

        const hashedPassword = await bcrypt.hash(data.password, 10);

        const user = userRepository.create({
            name: data.name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            age: data.age,
            role: 'user',
            isActive: true,
            isVerified: true,
        });

        try {
            const savedUser = await userRepository.save(user);

            logger.info('User created by admin', {
                userId: savedUser.id,
            });

            return sanitizeUser(savedUser);
        } catch (err) {
            if (isUniqueViolation(err)) {
                throw new ConflictError(
                    'A user with this email already exists'
                );
            }

            throw err;
        }
    }

    // UPDATE USER
    static async update(
        id: number,
        data: UpdateUserInput
    ): Promise<User> {
        const user = await userRepository.findOne({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                age: true,
            },
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        if (data.email !== undefined) {
            const normalizedEmail = data.email.trim().toLowerCase();

            if (normalizedEmail !== user.email) {
                const existing = await userRepository.findOne({
                    where: { email: normalizedEmail },
                    select: { id: true },
                });

                if (existing) {
                    throw new ConflictError(
                        'A user with this email already exists'
                    );
                }

                user.email = normalizedEmail;
            }
        }

        if (data.name !== undefined) {
            user.name = data.name.trim();
        }

        if (data.age !== undefined) {
            user.age = data.age;
        }

        if (data.isActive !== undefined) {
            if (user.role === 'admin' && data.isActive === false) {
                const activeAdmins = await userRepository.count({
                    where: {
                        role: 'admin',
                        isActive: true,
                    },
                });

                if (activeAdmins <= 1) {
                    throw new ForbiddenError(
                        'Cannot deactivate the last active administrator'
                    );
                }
            }

            user.isActive = data.isActive;
        }

        try {
            await userRepository.save(user);

            logger.info('User updated', { userId: id });

            return this.findById(id);
        } catch (err) {
            if (isUniqueViolation(err)) {
                throw new ConflictError(
                    'A user with this email already exists'
                );
            }

            throw err;
        }
    }

    // DELETE USER
    static async delete(id: number): Promise<void> {
        const user = await userRepository.findOne({
            where: { id },
            select: {
                id: true,
                role: true,
            },
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        if (user.role === 'admin') {
            const activeAdmins = await userRepository.count({
                where: {
                    role: 'admin',
                    isActive: true,
                },
            });

            if (activeAdmins <= 1) {
                throw new ForbiddenError(
                    'Cannot delete the last administrator'
                );
            }
        }

        await userRepository.delete(id);

        logger.info('User deleted', { userId: id });
    }
}
