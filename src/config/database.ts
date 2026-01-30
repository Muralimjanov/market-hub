import { Sequelize } from 'sequelize';
import config from './env';
import logger from '../utils/logger';

const sequelize = new Sequelize(config.database.url, {
    dialect: 'postgres',
    logging: config.env === 'development' ? (msg) => logger.debug(msg) : false,
    pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000,
    },
    define: {
        timestamps: true,
        underscored: true,
        freezeTableName: true,
    },
});

export const connectDatabase = async (): Promise<void> => {
    try {
        await sequelize.authenticate();
        logger.info('✅ PostgreSQL connected successfully');

        if (config.env === 'development') {
            await sequelize.sync({ alter: true });
            logger.info('📊 Database synchronized');
        }
    } catch (error) {
        logger.error('❌ Unable to connect to PostgreSQL:', error);
        process.exit(1);
    }
};

export default sequelize;