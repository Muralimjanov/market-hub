import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import config from './config/env';
import logger from './utils/logger';
import routes from './routes';

const app: Application = express();

app.use(helmet());
app.use(cors({
    origin: config.socket.corsOrigin,
    credentials: true,
}));

const limiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.maxRequests,
    message: 'Too many requests from this IP, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
});

app.use('/api/', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(compression());

app.use((req: Request, _res: Response, next: NextFunction) => {
    logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
    });
    next();
});

app.get('/health', (_req: Request, res: Response) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        env: config.env,
    });
});

app.use(`/api/${config.apiVersion}`, routes);

import { notFoundHandler, errorHandler } from './middlewares/error.middleware';

app.use(notFoundHandler);

app.use(errorHandler);

export default app;