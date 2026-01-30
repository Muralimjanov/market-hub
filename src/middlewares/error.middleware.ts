import { Request, Response, NextFunction } from 'express';
import { NotFoundError } from '../utils/errors';
import logger from '../utils/logger';

interface ErrorResponse {
    success: boolean;
    error: {
        message: string;
        code?: number;
        details?: any;
    };
}

export const errorHandler = (
    err: any,
    req: Request,
    res: Response,
    _next: NextFunction
) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    logger.error('Error:', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        body: req.body,
        query: req.query,
        params: req.params,
    });

    const response: ErrorResponse = {
        success: false,
        error: {
            message,
            code: statusCode,
        },
    };

    if (process.env.NODE_ENV === 'development') {
        response.error.details = err.stack;
    }

    res.status(statusCode).json(response);
};

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
};