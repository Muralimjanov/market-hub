import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import Order from './Order';
import Product from './Product';

export interface OrderItemAttributes {
    id: number;
    order_id: number;
    product_id: number;
    product_name: string;
    product_image: string;
    price: number;
    quantity: number;
    size: string | null;
    color: string | null;
    subtotal: number;
    created_at: Date;
    updated_at: Date;
}

export interface OrderItemCreationAttributes extends Optional<OrderItemAttributes,
    'id' | 'size' | 'color' | 'created_at' | 'updated_at'
> { }

class OrderItem extends Model<OrderItemAttributes, OrderItemCreationAttributes> implements OrderItemAttributes {
    public id!: number;
    public order_id!: number;
    public product_id!: number;
    public product_name!: string;
    public product_image!: string;
    public price!: number;
    public quantity!: number;
    public size!: string | null;
    public color!: string | null;
    public subtotal!: number;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly order?: Order;
    public readonly product?: Product;
}

OrderItem.init(
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        order_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'orders', key: 'id' },
            onDelete: 'CASCADE',
        },
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'products', key: 'id' },
        },
        product_name: { type: DataTypes.STRING(255), allowNull: false },
        product_image: { type: DataTypes.TEXT, allowNull: false },
        price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
        size: { type: DataTypes.STRING(50), allowNull: true },
        color: { type: DataTypes.STRING(50), allowNull: true },
        subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
        updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
        sequelize,
        tableName: 'order_items',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['order_id'] },
            { fields: ['product_id'] },
        ],
    }
);

OrderItem.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'items' });
Product.hasMany(OrderItem, { foreignKey: 'product_id', as: 'order_items' });

export default OrderItem;