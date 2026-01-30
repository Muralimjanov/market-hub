import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { VERIFICATION_STATUS } from '../utils/constants';
import User from './User';

export interface SellerAttributes {
    id: number;
    user_id: number;
    shop_name: string;
    container_number: string | null;
    market_location: string;
    description: string | null;
    rating: number;
    total_sales: number;
    total_reviews: number;
    is_approved: boolean;
    verification_status: typeof VERIFICATION_STATUS[keyof typeof VERIFICATION_STATUS];
    documents_verified: boolean;
    passport_front_url: string | null;
    passport_back_url: string | null;
    container_photo_url: string | null;
    rejection_reason: string | null;
    bank_account_holder: string | null;
    bank_account_number: string | null;
    bank_name: string | null;
    working_hours: string | null;
    contact_phone: string | null;
    created_at: Date;
    updated_at: Date;
}

export interface SellerCreationAttributes extends Optional<SellerAttributes,
    'id' | 'container_number' | 'description' | 'rating' | 'total_sales' | 'total_reviews' |
    'is_approved' | 'verification_status' | 'documents_verified' | 'passport_front_url' |
    'passport_back_url' | 'container_photo_url' | 'rejection_reason' | 'bank_account_holder' |
    'bank_account_number' | 'bank_name' | 'working_hours' | 'contact_phone' |
    'created_at' | 'updated_at'
> { }

class Seller extends Model<SellerAttributes, SellerCreationAttributes> implements SellerAttributes {
    public id!: number;
    public user_id!: number;
    public shop_name!: string;
    public container_number!: string | null;
    public market_location!: string;
    public description!: string | null;
    public rating!: number;
    public total_sales!: number;
    public total_reviews!: number;
    public is_approved!: boolean;
    public verification_status!: typeof VERIFICATION_STATUS[keyof typeof VERIFICATION_STATUS];
    public documents_verified!: boolean;
    public passport_front_url!: string | null;
    public passport_back_url!: string | null;
    public container_photo_url!: string | null;
    public rejection_reason!: string | null;
    public bank_account_holder!: string | null;
    public bank_account_number!: string | null;
    public bank_name!: string | null;
    public working_hours!: string | null;
    public contact_phone!: string | null;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly user?: User;
}

Seller.init(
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
        shop_name: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },
        container_number: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        market_location: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        rating: {
            type: DataTypes.DECIMAL(3, 2),
            defaultValue: 0,
            validate: {
                min: 0,
                max: 5,
            },
        },
        total_sales: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        total_reviews: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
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
        passport_front_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        passport_back_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        container_photo_url: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        rejection_reason: {
            type: DataTypes.TEXT,
            allowNull: true,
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
        working_hours: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        contact_phone: {
            type: DataTypes.STRING(20),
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
        tableName: 'sellers',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['verification_status'] },
            { fields: ['is_approved'] },
            { fields: ['rating'] },
        ],
    }
);

Seller.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasOne(Seller, { foreignKey: 'user_id', as: 'seller' });

export default Seller;