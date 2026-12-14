
import Joi from 'joi';

// CREATE TASK
export const createTaskSchema = Joi.object({
    title: Joi.string()
        .trim()
        .min(2)
        .max(200)
        .required()
        .messages({
            'string.min': 'Task title must be at least 2 characters',
            'string.max': 'Task title must not exceed 200 characters',
            'any.required': 'Task title is required',
        }),

    description: Joi.string()
        .trim()
        .max(2000)
        .allow('', null)
        .optional(),

    priority: Joi.string()
        .valid('High', 'Medium', 'Low')
        .default('Medium'),

    dueDate: Joi.string()
        .isoDate()
        .allow('', null)
        .optional(),

    // Used by Admin when assigning tasks.
    assignedUserId: Joi.number()
        .integer()
        .positive()
        .optional(),
});

// UPDATE TASK
export const updateTaskSchema = Joi.object({
    title: Joi.string()
        .trim()
        .min(2)
        .max(200),

    description: Joi.string()
        .trim()
        .max(2000)
        .allow('', null),

    priority: Joi.string()
        .valid('High', 'Medium', 'Low'),

    status: Joi.string()
        .valid('Pending', 'Done', 'Disabled'),

    dueDate: Joi.string()
        .isoDate()
        .allow('', null),

    // Admin-only reassignment.
    assignedUserId: Joi.number()
        .integer()
        .positive(),
}).min(1);

// TASK ID PARAMETER
export const taskIdParamSchema = Joi.object({
    id: Joi.number()
        .integer()
        .positive()
        .required(),
});


export const assignTaskSchema = createTaskSchema.keys({
    assignedUserId: Joi.number().integer().positive().required(),
});