import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import config from './config/env';
import logger from './utils/logger';
import sequelize, { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import mongoose, { connectMongoDB } from './config/mongodb';
import { initializeSocketIO } from './sockets';

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: config.socket.corsOrigin,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

initializeSocketIO(io);

app.set('io', io);

const startServer = async () => {
  try {
    await connectDatabase();
    await connectRedis();
    await connectMongoDB();

    server.listen(config.port, () => {
      logger.info(`🚀 Server running on port ${config.port}`);
      logger.info(`📡 Environment: ${config.env}`);
      logger.info(`🔗 API URL: http://localhost:${config.port}/api/${config.apiVersion}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

const gracefulShutdown = async () => {
  logger.info('Shutting down gracefully...');
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    try {
      await sequelize.close();
      logger.info('PostgreSQL connection closed');
      
      const { getRedisClient } = await import('./config/redis.js');
      try {
        const redis = getRedisClient();
        await redis.quit();
        logger.info('Redis connection closed');
      } catch (error) {
        logger.warn('Redis already disconnected');
      }
      
      await mongoose.connection.close();
      logger.info('MongoDB connection closed');
      
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

process.on('unhandledRejection', (reason: Error) => {
  logger.error('Unhandled Rejection:', reason);
  gracefulShutdown();
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown();
});

startServer();

export { server, io };