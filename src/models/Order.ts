import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } from '../utils/constants';
import User from './User';
import Seller from './Seller';
import Courier from './Courier';

export interface OrderAttributes {
    id: number;
    order_number: string;
    buyer_id: number;
    seller_id: number;
    courier_id: number | null;
    status: typeof ORDER_STATUS[keyof typeof ORDER_STATUS];
    payment_status: typeof PAYMENT_STATUS[keyof typeof PAYMENT_STATUS];
    payment_method: typeof PAYMENT_METHODS[keyof typeof PAYMENT_METHODS];
    subtotal: number;
    delivery_fee: number;
    total_amount: number;
    seller_commission: number;
    courier_commission: number;
    delivery_address: string;
    delivery_latitude: number | null;
    delivery_longitude: number | null;
    buyer_phone: string;
    buyer_name: string;
    notes: string | null;
    confirmation_code: string | null;
    confirmed_at: Date | null;
    accepted_at: Date | null;
    ready_at: Date | null;
    picked_up_at: Date | null;
    delivered_at: Date | null;
    cancelled_at: Date | null;
    cancellation_reason: string | null;
    estimated_delivery_time: Date | null;
    dispute_opened: boolean;
    dispute_reason: string | null;
    dispute_resolution: string | null;
    created_at: Date;
    updated_at: Date;
}

export interface OrderCreationAttributes extends Optional<OrderAttributes,
    'id' | 'order_number' | 'courier_id' | 'status' | 'payment_status' | 'delivery_latitude' |
    'delivery_longitude' | 'notes' | 'confirmation_code' | 'confirmed_at' | 'accepted_at' |
    'ready_at' | 'picked_up_at' | 'delivered_at' | 'cancelled_at' | 'cancellation_reason' |
    'estimated_delivery_time' | 'dispute_opened' | 'dispute_reason' | 'dispute_resolution' |
    'created_at' | 'updated_at'
> { }

class Order extends Model<OrderAttributes, OrderCreationAttributes> implements OrderAttributes {
    public id!: number;
    public order_number!: string;
    public buyer_id!: number;
    public seller_id!: number;
    public courier_id!: number | null;
    public status!: typeof ORDER_STATUS[keyof typeof ORDER_STATUS];
    public payment_status!: typeof PAYMENT_STATUS[keyof typeof PAYMENT_STATUS];
    public payment_method!: typeof PAYMENT_METHODS[keyof typeof PAYMENT_METHODS];
    public subtotal!: number;
    public delivery_fee!: number;
    public total_amount!: number;
    public seller_commission!: number;
    public courier_commission!: number;
    public delivery_address!: string;
    public delivery_latitude!: number | null;
    public delivery_longitude!: number | null;
    public buyer_phone!: string;
    public buyer_name!: string;
    public notes!: string | null;
    public confirmation_code!: string | null;
    public confirmed_at!: Date | null;
    public accepted_at!: Date | null;
    public ready_at!: Date | null;
    public picked_up_at!: Date | null;
    public delivered_at!: Date | null;
    public cancelled_at!: Date | null;
    public cancellation_reason!: string | null;
    public estimated_delivery_time!: Date | null;
    public dispute_opened!: boolean;
    public dispute_reason!: string | null;
    public dispute_resolution!: string | null;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly buyer?: User;
    public readonly seller?: Seller;
    public readonly courier?: Courier;
}

Order.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        order_number: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
        },
        buyer_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
        },
        seller_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'sellers', key: 'id' },
        },
        courier_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: 'couriers', key: 'id' },
        },
        status: {
            type: DataTypes.ENUM(...Object.values(ORDER_STATUS)),
            defaultValue: ORDER_STATUS.PENDING,
        },
        payment_status: {
            type: DataTypes.ENUM(...Object.values(PAYMENT_STATUS)),
            defaultValue: PAYMENT_STATUS.PENDING,
        },
        payment_method: {
            type: DataTypes.ENUM(...Object.values(PAYMENT_METHODS)),
            allowNull: false,
        },
        subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        delivery_fee: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        total_amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        seller_commission: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        courier_commission: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
        delivery_address: { type: DataTypes.TEXT, allowNull: false },
        delivery_latitude: { type: DataTypes.DECIMAL(10, 8), allowNull: true },
        delivery_longitude: { type: DataTypes.DECIMAL(11, 8), allowNull: true },
        buyer_phone: { type: DataTypes.STRING(20), allowNull: false },
        buyer_name: { type: DataTypes.STRING(200), allowNull: false },
        notes: { type: DataTypes.TEXT, allowNull: true },
        confirmation_code: { type: DataTypes.STRING(10), allowNull: true },
        confirmed_at: { type: DataTypes.DATE, allowNull: true },
        accepted_at: { type: DataTypes.DATE, allowNull: true },
        ready_at: { type: DataTypes.DATE, allowNull: true },
        picked_up_at: { type: DataTypes.DATE, allowNull: true },
        delivered_at: { type: DataTypes.DATE, allowNull: true },
        cancelled_at: { type: DataTypes.DATE, allowNull: true },
        cancellation_reason: { type: DataTypes.TEXT, allowNull: true },
        estimated_delivery_time: { type: DataTypes.DATE, allowNull: true },
        dispute_opened: { type: DataTypes.BOOLEAN, defaultValue: false },
        dispute_reason: { type: DataTypes.TEXT, allowNull: true },
        dispute_resolution: { type: DataTypes.TEXT, allowNull: true },
        created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
        updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
        sequelize,
        tableName: 'orders',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['order_number'], unique: true },
            { fields: ['buyer_id'] },
            { fields: ['seller_id'] },
            { fields: ['courier_id'] },
            { fields: ['status'] },
            { fields: ['payment_status'] },
            { fields: ['created_at'] },
        ],
        hooks: {
            beforeCreate: (order: Order) => {
                const timestamp = Date.now();
                const random = Math.floor(Math.random() * 1000);
                order.order_number = `ORD${timestamp}${random}`;
                order.confirmation_code = Math.floor(100000 + Math.random() * 900000).toString();
            },
        },
    }
);

Order.belongsTo(User, { foreignKey: 'buyer_id', as: 'buyer' });
Order.belongsTo(Seller, { foreignKey: 'seller_id', as: 'seller' });
Order.belongsTo(Courier, { foreignKey: 'courier_id', as: 'courier' });

User.hasMany(Order, { foreignKey: 'buyer_id', as: 'orders' });
Seller.hasMany(Order, { foreignKey: 'seller_id', as: 'orders' });
Courier.hasMany(Order, { foreignKey: 'courier_id', as: 'deliveries' });

export default Order;