import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import User from './User';
import Product from './Product';

export interface FavoriteAttributes {
    id: number;
    user_id: number;
    product_id: number;
    created_at: Date;
    updated_at: Date;
}

export interface FavoriteCreationAttributes extends Optional<FavoriteAttributes,
    'id' | 'created_at' | 'updated_at'
> { }

class Favorite extends Model<FavoriteAttributes, FavoriteCreationAttributes> implements FavoriteAttributes {
    public id!: number;
    public user_id!: number;
    public product_id!: number;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly user?: User;
    public readonly product?: Product;
}

Favorite.init(
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
            onDelete: 'CASCADE',
        },
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'products', key: 'id' },
            onDelete: 'CASCADE',
        },
        created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
        updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
        sequelize,
        tableName: 'favorites',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['product_id'] },
            { unique: true, fields: ['user_id', 'product_id'] },
        ],
    }
);

Favorite.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Favorite.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

User.hasMany(Favorite, { foreignKey: 'user_id', as: 'favorites' });
Product.hasMany(Favorite, { foreignKey: 'product_id', as: 'favorited_by' });

export default Favorite;