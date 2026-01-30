import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

export const validateRequest = (schema: AnyZodObject) => {
    return (req: Request, res: Response, next: NextFunction) => {
        schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        }).then(() => {
            next();
        }).catch((error) => {
            if (error instanceof ZodError) {
                const errors = error.errors.map((err) => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));

                res.status(422).json({
                    success: false,
                    error: {
                        message: 'Validation failed',
                        details: errors,
                    },
                });
            } else {
                next(error);
            }
        });
    };
};