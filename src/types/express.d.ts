import { USER_TYPES } from '../utils/constants';

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: number;
                email: string;
                phone: string;
                user_type: typeof USER_TYPES[keyof typeof USER_TYPES];
            };
        }
    }
}

export { };