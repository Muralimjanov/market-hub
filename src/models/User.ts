import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { USER_TYPES } from '../utils/constants';
import bcrypt from 'bcryptjs';
import config from '../config/env';

export interface UserAttributes {
    id: number;
    email: string;
    phone: string;
    password_hash: string;
    user_type: typeof USER_TYPES[keyof typeof USER_TYPES];
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    is_verified: boolean;
    is_active: boolean;
    phone_verified: boolean;
    email_verified: boolean;
    verification_code: string | null;
    verification_code_expires: Date | null;
    refresh_token: string | null;
    fcm_token: string | null;
    last_login: Date | null;
    created_at: Date;
    updated_at: Date;
}

export interface UserCreationAttributes extends Optional<UserAttributes,
    'id' | 'user_type' | 'first_name' | 'last_name' | 'avatar_url' | 'is_verified' | 'is_active' |
    'phone_verified' | 'email_verified' | 'verification_code' | 'verification_code_expires' |
    'refresh_token' | 'fcm_token' | 'last_login' | 'created_at' | 'updated_at'
> { }

class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
    public id!: number;
    public email!: string;
    public phone!: string;
    public password_hash!: string;
    public user_type!: typeof USER_TYPES[keyof typeof USER_TYPES];
    public first_name!: string | null;
    public last_name!: string | null;
    public avatar_url!: string | null;
    public is_verified!: boolean;
    public is_active!: boolean;
    public phone_verified!: boolean;
    public email_verified!: boolean;
    public verification_code!: string | null;
    public verification_code_expires!: Date | null;
    public refresh_token!: string | null;
    public fcm_token!: string | null;
    public last_login!: Date | null;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public async comparePassword(candidatePassword: string): Promise<boolean> {
        return bcrypt.compare(candidatePassword, this.password_hash);
    }

    public static async hashPassword(password: string): Promise<string> {
        return bcrypt.hash(password, config.security.bcryptSaltRounds);
    }

    public toJSON(): Partial<UserAttributes> {
        const { password_hash, refresh_token, verification_code, ...values } = this.get();
        return values;
    }
}

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true,
            },
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
            validate: {
                is: /^\+?[1-9]\d{1,14}$/,
            },
        },
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        user_type: {
            type: DataTypes.ENUM(...Object.values(USER_TYPES)),
            allowNull: false,
            defaultValue: USER_TYPES.BUYER,
        },
        first_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        last_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        avatar_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        is_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        phone_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        email_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        verification_code: {
            type: DataTypes.STRING(10),
            allowNull: true,
        },
        verification_code_expires: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        refresh_token: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        fcm_token: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        last_login: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updated_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        sequelize,
        tableName: 'users',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['email'] },
            { fields: ['phone'] },
            { fields: ['user_type'] },
            { fields: ['is_active'] },
        ],
        hooks: {
            beforeCreate: async (user: User) => {
                if (user.password_hash) {
                    user.password_hash = await User.hashPassword(user.password_hash);
                }
            },
            beforeUpdate: async (user: User) => {
                if (user.changed('password_hash')) {
                    user.password_hash = await User.hashPassword(user.password_hash);
                }
            },
        },
    }
);

export default User;