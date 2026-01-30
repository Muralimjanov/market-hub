import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import User from './User';
import Order from './Order';

export interface ReviewAttributes {
    id: number;
    order_id: number;
    reviewer_id: number;
    reviewee_id: number;
    reviewee_type: 'seller' | 'courier' | 'buyer';
    rating: number;
    comment: string | null;
    images: string[];
    is_visible: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface ReviewCreationAttributes extends Optional<ReviewAttributes,
    'id' | 'comment' | 'images' | 'is_visible' | 'created_at' | 'updated_at'
> { }

class Review extends Model<ReviewAttributes, ReviewCreationAttributes> implements ReviewAttributes {
    public id!: number;
    public order_id!: number;
    public reviewer_id!: number;
    public reviewee_id!: number;
    public reviewee_type!: 'seller' | 'courier' | 'buyer';
    public rating!: number;
    public comment!: string | null;
    public images!: string[];
    public is_visible!: boolean;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly reviewer?: User;
    public readonly reviewee?: User;
    public readonly order?: Order;
}

Review.init(
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        order_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'orders', key: 'id' },
            onDelete: 'CASCADE',
        },
        reviewer_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
        },
        reviewee_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
        },
        reviewee_type: {
            type: DataTypes.ENUM('seller', 'courier', 'buyer'),
            allowNull: false,
        },
        rating: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 1, max: 5 },
        },
        comment: { type: DataTypes.TEXT, allowNull: true },
        images: { type: DataTypes.ARRAY(DataTypes.TEXT), defaultValue: [] },
        is_visible: { type: DataTypes.BOOLEAN, defaultValue: true },
        created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
        updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
        sequelize,
        tableName: 'reviews',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['order_id'] },
            { fields: ['reviewer_id'] },
            { fields: ['reviewee_id'] },
            { fields: ['reviewee_type'] },
            { fields: ['rating'] },
            { fields: ['created_at'] },
            { unique: true, fields: ['order_id', 'reviewer_id', 'reviewee_id'] },
        ],
    }
);

Review.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });
Review.belongsTo(User, { foreignKey: 'reviewee_id', as: 'reviewee' });
Review.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });

User.hasMany(Review, { foreignKey: 'reviewer_id', as: 'reviews_given' });
User.hasMany(Review, { foreignKey: 'reviewee_id', as: 'reviews_received' });
Order.hasMany(Review, { foreignKey: 'order_id', as: 'reviews' });

export default Review;