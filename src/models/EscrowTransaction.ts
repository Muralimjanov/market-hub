import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import Order from './Order';

export interface EscrowTransactionAttributes {
    id: number;
    order_id: number;
    amount: number;
    status: 'held' | 'released' | 'refunded';
    held_at: Date;
    released_at: Date | null;
    refunded_at: Date | null;
    auto_release_at: Date;
    transaction_id: string;
    payment_gateway: string;
    notes: string | null;
    created_at: Date;
    updated_at: Date;
}

export interface EscrowTransactionCreationAttributes extends Optional<EscrowTransactionAttributes,
    'id' | 'status' | 'held_at' | 'released_at' | 'refunded_at' | 'notes' | 'created_at' | 'updated_at'
> { }

class EscrowTransaction extends Model<EscrowTransactionAttributes, EscrowTransactionCreationAttributes> implements EscrowTransactionAttributes {
    public id!: number;
    public order_id!: number;
    public amount!: number;
    public status!: 'held' | 'released' | 'refunded';
    public held_at!: Date;
    public released_at!: Date | null;
    public refunded_at!: Date | null;
    public auto_release_at!: Date;
    public transaction_id!: string;
    public payment_gateway!: string;
    public notes!: string | null;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly order?: Order;
}

EscrowTransaction.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        order_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'orders',
                key: 'id',
            },
            onDelete: 'CASCADE',
            unique: true,
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM('held', 'released', 'refunded'),
            defaultValue: 'held',
        },
        held_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        released_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        refunded_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        auto_release_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        transaction_id: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
        },
        payment_gateway: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        notes: {
            type: DataTypes.TEXT,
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
        tableName: 'escrow_transactions',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['order_id'] },
            { fields: ['status'] },
            { fields: ['auto_release_at'] },
            { fields: ['transaction_id'], unique: true },
        ],
    }
);

EscrowTransaction.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });
Order.hasOne(EscrowTransaction, { foreignKey: 'order_id', as: 'escrow' });

export default EscrowTransaction;