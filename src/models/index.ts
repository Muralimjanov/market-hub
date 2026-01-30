// PostgreSQL Models (Sequelize)
import User from './User';
import Seller from './Seller';
import Courier from './Courier';
import Product from './Product';
import Order from './Order';
import OrderItem from './OrderItem';
import Review from './Review';
import Favorite from './Favorite';
import EscrowTransaction from './EscrowTransaction';

// MongoDB Models (Mongoose)
import Chat from './Chat';
import Notification from './Notification';

// Initialize all associations
const initializeModels = () => {
    // All associations are already defined in individual model files
    // This function is called to ensure all models are loaded
};

export {
    // PostgreSQL
    User,
    Seller,
    Courier,
    Product,
    Order,
    OrderItem,
    Review,
    Favorite,
    EscrowTransaction,

    // MongoDB
    Chat,
    Notification,

    // Utils
    initializeModels,
};

export default {
    User,
    Seller,
    Courier,
    Product,
    Order,
    OrderItem,
    Review,
    Favorite,
    EscrowTransaction,
    Chat,
    Notification,
};