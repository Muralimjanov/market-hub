import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';
import { PRODUCT_CATEGORIES, SALE_PRIORITY } from '../utils/constants';
import Seller from './Seller';

export interface ProductAttributes {
    id: number;
    seller_id: number;
    name: string;
    description: string | null;
    price: number;
    old_price: number | null;
    discount_percentage: number;
    category: typeof PRODUCT_CATEGORIES[keyof typeof PRODUCT_CATEGORIES];
    subcategory: string | null;
    images: string[];
    sizes: string[];
    colors: string[];
    stock_quantity: number;
    is_active: boolean;
    is_on_sale: boolean;
    sale_priority: typeof SALE_PRIORITY[keyof typeof SALE_PRIORITY] | null;
    sale_ends_at: Date | null;
    views_count: number;
    favorites_count: number;
    sales_count: number;
    rating: number;
    reviews_count: number;
    created_at: Date;
    updated_at: Date;
}

export interface ProductCreationAttributes extends Optional<ProductAttributes,
    'id' | 'description' | 'old_price' | 'discount_percentage' | 'subcategory' | 'images' |
    'sizes' | 'colors' | 'is_active' | 'is_on_sale' | 'sale_priority' | 'sale_ends_at' |
    'views_count' | 'favorites_count' | 'sales_count' | 'rating' | 'reviews_count' |
    'created_at' | 'updated_at'
> { }

class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
    public id!: number;
    public seller_id!: number;
    public name!: string;
    public description!: string | null;
    public price!: number;
    public old_price!: number | null;
    public discount_percentage!: number;
    public category!: typeof PRODUCT_CATEGORIES[keyof typeof PRODUCT_CATEGORIES];
    public subcategory!: string | null;
    public images!: string[];
    public sizes!: string[];
    public colors!: string[];
    public stock_quantity!: number;
    public is_active!: boolean;
    public is_on_sale!: boolean;
    public sale_priority!: typeof SALE_PRIORITY[keyof typeof SALE_PRIORITY] | null;
    public sale_ends_at!: Date | null;
    public views_count!: number;
    public favorites_count!: number;
    public sales_count!: number;
    public rating!: number;
    public reviews_count!: number;
    public readonly created_at!: Date;
    public readonly updated_at!: Date;

    public readonly seller?: Seller;
}

Product.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        seller_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'sellers',
                key: 'id',
            },
            onDelete: 'CASCADE',
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                min: 0,
            },
        },
        old_price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
        },
        discount_percentage: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            validate: {
                min: 0,
                max: 100,
            },
        },
        category: {
            type: DataTypes.ENUM(...Object.values(PRODUCT_CATEGORIES)),
            allowNull: false,
        },
        subcategory: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        images: {
            type: DataTypes.ARRAY(DataTypes.TEXT),
            defaultValue: [],
        },
        sizes: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: [],
        },
        colors: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            defaultValue: [],
        },
        stock_quantity: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            validate: {
                min: 0,
            },
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        is_on_sale: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        sale_priority: {
            type: DataTypes.ENUM(...Object.values(SALE_PRIORITY)),
            allowNull: true,
        },
        sale_ends_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        views_count: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        favorites_count: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        sales_count: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        rating: {
            type: DataTypes.DECIMAL(3, 2),
            defaultValue: 0,
        },
        reviews_count: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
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
        tableName: 'products',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['seller_id'] },
            { fields: ['category'] },
            { fields: ['is_active'] },
            { fields: ['is_on_sale'] },
            { fields: ['price'] },
            { fields: ['rating'] },
            { fields: ['created_at'] },
            { fields: ['name'], type: 'FULLTEXT' },
        ],
    }
);

Product.belongsTo(Seller, { foreignKey: 'seller_id', as: 'seller' });
Seller.hasMany(Product, { foreignKey: 'seller_id', as: 'products' });

export default Product;