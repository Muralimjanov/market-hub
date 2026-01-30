import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { VERIFICATION_STATUS, VEHICLE_TYPES } from '../utils/constants';
import User from './User';

export interface CourierAttributes {
    id: number;
    user_id: number;
    vehicle_type: typeof VEHICLE_TYPES[keyof typeof VEHICLE_TYPES];
    license_number: string | null;
    license_photo_url: string | null;
    passport_front_url: string | null;
    passport_back_url: string | null;
    vehicle_photo_url: string | null;
    is_approved: boolean;
    verification_status: typeof VERIFICATION_STATUS[keyof typeof VERIFICATION_STATUS];
    documents_verified: boolean;
    rejection_reason: string | null;
    is_active: boolean;
    is_online: boolean;
    current_latitude: number | null;
    current_longitude: number | null;
    last_location_update: Date | null;
    rating: number;
    total_deliveries: number;
    completed_deliveries: number;
    cancelled_deliveries: number;
    total_reviews: number;
    earnings_balance: number;
    total_earnings: number;
    bank_account_holder: string | null;
    bank_account_number: string | null;
    bank_name: string | null;
    created_at: Date;
    updated_at: Date;
}

export interface CourierCreationAttributes extends Optional<CourierAttributes,
    'id' | 'license_number' | 'license_photo_url' | 'passport_front_url' | 'passport_back_url' |
    'vehicle_photo_url' | 'is_approved' | 'verification_status' | 'documents_verified' |
    'rejection_reason' | 'is_active' | 'is_online' | 'current_latitude' | 'current_longitude' |
    'last_location_update' | 'rating' | 'total_deliveries' | 'completed_deliveries' |
    'cancelled_deliveries' | 'total_reviews' | 'earnings_balance' | 'total_earnings' |
    'bank_account_holder' | 'bank_account_number' | 'bank_name' | 'created_at' | 'updated_at'
> { }

class Courier extends Model<CourierAttributes, CourierCreationAttributes> implements CourierAttributes {
    public id!: number;
    public user_id!: number;
    public vehicle_type!: typeof VEHICLE_TYPES[keyof typeof VEHICLE_TYPES];
    public license_number!: string | null;
    public license_photo_url!: string | null;
    public passport_front_url!: string | null;
    public passport_back_url!: string | null;
    public vehicle_photo_url!: string | null;
    public is_approved!: boolean;
    public verification_status!: typeof VERIFICATION_STATUS[keyof typeof VERIFICATION_STATUS];
    public documents_verified!: boolean;
    public rejection_reason!: string | null;
    public is_active!: boolean;
    public is_online!: boolean;
    public current_latitude!: number | null;
    public current_longitude!: number | null;
    public last_location_update!: Date | null;
    public rating!: number;
    public total_deliveries!: number;
    public completed_deliveries!: number;
    public cancelled_deliveries!: number;
    public total_reviews!: number;
    public earnings_balance!: number;
    public total_earnings!: number;
    public bank_account_holder!: string | null;
    public bank_account_number!: string | null;
    public bank_name!: string | null;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly user?: User;
}

Courier.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
            onDelete: 'CASCADE',
            unique: true,
        },
        vehicle_type: {
            type: DataTypes.ENUM(...Object.values(VEHICLE_TYPES)),
            allowNull: false,
        },
        license_number: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        license_photo_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        passport_front_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        passport_back_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        vehicle_photo_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        is_approved: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        verification_status: {
            type: DataTypes.ENUM(...Object.values(VERIFICATION_STATUS)),
            defaultValue: VERIFICATION_STATUS.PENDING,
        },
        documents_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        rejection_reason: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        is_online: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        current_latitude: {
            type: DataTypes.DECIMAL(10, 8),
            allowNull: true,
        },
        current_longitude: {
            type: DataTypes.DECIMAL(11, 8),
            allowNull: true,
        },
        last_location_update: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        rating: {
            type: DataTypes.DECIMAL(3, 2),
            defaultValue: 0,
        },
        total_deliveries: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        completed_deliveries: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        cancelled_deliveries: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        total_reviews: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        earnings_balance: {
            type: DataTypes.DECIMAL(10, 2),
            defaultValue: 0,
        },
        total_earnings: {
            type: DataTypes.DECIMAL(10, 2),
            defaultValue: 0,
        },
        bank_account_holder: {
            type: DataTypes.STRING(200),
            allowNull: true,
        },
        bank_account_number: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        bank_name: {
            type: DataTypes.STRING(100),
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
        tableName: 'couriers',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['verification_status'] },
            { fields: ['is_approved'] },
            { fields: ['is_online'] },
            { fields: ['rating'] },
        ],
    }
);

Courier.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasOne(Courier, { foreignKey: 'user_id', as: 'courier' });

export default Courier;