import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

interface Config {
    env: string;
    port: number;
    apiVersion: string;
    database: {
        url: string;
        host: string;
        port: number;
        name: string;
        user: string;
        password: string;
    };
    redis: {
        url: string;
        host: string;
        port: number;
    };
    mongodb: {
        url: string;
        host: string;
        port: number;
        db: string;
        user: string;
        password: string;
    };
    jwt: {
        secret: string;
        accessExpiration: string;
        refreshSecret: string;
        refreshExpiration: string;
    };
    aws: {
        accessKeyId: string;
        secretAccessKey: string;
        region: string;
        s3Bucket: string;
    };
    cloudinary?: {
        cloudName: string;
        apiKey: string;
        apiSecret: string;
    };
    payment: {
        elsom: {
            apiKey: string;
            merchantId: string;
        };
        oMoney: {
            apiKey: string;
            secret: string;
        };
        megaPay: {
            apiKey: string;
            secret: string;
        };
        stripe: {
            secretKey: string;
            publishableKey: string;
            webhookSecret: string;
        };
    };
    sms: {
        provider: string;
        twilio?: {
            accountSid: string;
            authToken: string;
            phoneNumber: string;
        };
        smsKg?: {
            login: string;
            password: string;
            sender: string;
        };
    };
    fcm: {
        serverKey: string;
        projectId: string;
    };
    email: {
        host: string;
        port: number;
        user: string;
        password: string;
        from: string;
    };
    urls: {
        web: string;
        mobileDeepLink: string;
    };
    rateLimit: {
        windowMs: number;
        maxRequests: number;
    };
    upload: {
        maxFileSize: number;
        allowedTypes: string[];
    };
    commission: {
        sellerPercent: number;
        courierPercent: number;
        minDeliveryFee: number;
    };
    googleMaps: {
        apiKey: string;
    };
    admin: {
        email: string;
        defaultPassword: string;
    };
    logging: {
        level: string;
        filePath: string;
    };
    security: {
        bcryptSaltRounds: number;
        sessionSecret: string;
    };
    escrow: {
        holdPeriodHours: number;
        autoReleaseDays: number;
    };
    socket: {
        corsOrigin: string[];
    };
}

const config: Config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '5000', 10),
    apiVersion: process.env.API_VERSION || 'v1',

    database: {
        url: process.env.DATABASE_URL || '',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        name: process.env.DB_NAME || 'markethub_db',
        user: process.env.DB_USER || 'markethub_user',
        password: process.env.DB_PASSWORD || '',
    },

    redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
    },

    mongodb: {
        url: process.env.MONGODB_URL || '',
        host: process.env.MONGODB_HOST || 'localhost',
        port: parseInt(process.env.MONGODB_PORT || '27017', 10),
        db: process.env.MONGODB_DB || 'markethub_chats',
        user: process.env.MONGODB_USER || '',
        password: process.env.MONGODB_PASSWORD || '',
    },

    jwt: {
        secret: process.env.JWT_SECRET || 'your_jwt_secret',
        accessExpiration: process.env.JWT_ACCESS_EXPIRATION || '15m',
        refreshSecret: process.env.JWT_REFRESH_SECRET || 'your_refresh_secret',
        refreshExpiration: process.env.JWT_REFRESH_EXPIRATION || '7d',
    },

    aws: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
        region: process.env.AWS_REGION || 'us-east-1',
        s3Bucket: process.env.AWS_S3_BUCKET || '',
    },

    cloudinary: process.env.CLOUDINARY_CLOUD_NAME ? {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY || '',
        apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    } : undefined,

    payment: {
        elsom: {
            apiKey: process.env.ELSOM_API_KEY || '',
            merchantId: process.env.ELSOM_MERCHANT_ID || '',
        },
        oMoney: {
            apiKey: process.env.O_MONEY_API_KEY || '',
            secret: process.env.O_MONEY_SECRET || '',
        },
        megaPay: {
            apiKey: process.env.MEGAPAY_API_KEY || '',
            secret: process.env.MEGAPAY_SECRET || '',
        },
        stripe: {
            secretKey: process.env.STRIPE_SECRET_KEY || '',
            publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
            webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
        },
    },

    sms: {
        provider: process.env.SMS_PROVIDER || 'twilio',
        twilio: process.env.TWILIO_ACCOUNT_SID ? {
            accountSid: process.env.TWILIO_ACCOUNT_SID,
            authToken: process.env.TWILIO_AUTH_TOKEN || '',
            phoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
        } : undefined,
        smsKg: process.env.SMS_KG_LOGIN ? {
            login: process.env.SMS_KG_LOGIN,
            password: process.env.SMS_KG_PASSWORD || '',
            sender: process.env.SMS_KG_SENDER || 'MarketHub',
        } : undefined,
    },

    fcm: {
        serverKey: process.env.FCM_SERVER_KEY || '',
        projectId: process.env.FCM_PROJECT_ID || '',
    },

    email: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        user: process.env.SMTP_USER || '',
        password: process.env.SMTP_PASSWORD || '',
        from: process.env.EMAIL_FROM || 'noreply@markethub.kg',
    },

    urls: {
        web: process.env.WEB_URL || 'http://localhost:3000',
        mobileDeepLink: process.env.MOBILE_DEEP_LINK_SCHEME || 'markethub://',
    },

    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
        maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    },

    upload: {
        maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10),
        allowedTypes: (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/webp,application/pdf').split(','),
    },

    commission: {
        sellerPercent: parseFloat(process.env.SELLER_COMMISSION_PERCENT || '5'),
        courierPercent: parseFloat(process.env.COURIER_COMMISSION_PERCENT || '10'),
        minDeliveryFee: parseFloat(process.env.MIN_DELIVERY_FEE || '100'),
    },

    googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    },

    admin: {
        email: process.env.ADMIN_EMAIL || 'admin@markethub.kg',
        defaultPassword: process.env.ADMIN_DEFAULT_PASSWORD || 'change_me',
    },

    logging: {
        level: process.env.LOG_LEVEL || 'info',
        filePath: process.env.LOG_FILE_PATH || './logs',
    },

    security: {
        bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
        sessionSecret: process.env.SESSION_SECRET || 'session_secret',
    },

    escrow: {
        holdPeriodHours: parseInt(process.env.ESCROW_HOLD_PERIOD_HOURS || '48', 10),
        autoReleaseDays: parseInt(process.env.AUTO_RELEASE_DAYS || '7', 10),
    },

    socket: {
        corsOrigin: (process.env.SOCKET_CORS_ORIGIN || 'http://localhost:3000').split(','),
    },
};

export default config;