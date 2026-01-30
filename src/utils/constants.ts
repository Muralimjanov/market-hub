export const USER_TYPES = {
    BUYER: 'buyer',
    SELLER: 'seller',
    COURIER: 'courier',
    ADMIN: 'admin',
} as const;

export const ORDER_STATUS = {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    PREPARING: 'preparing',
    READY_FOR_PICKUP: 'ready_for_pickup',
    COURIER_ASSIGNED: 'courier_assigned',
    PICKED_UP: 'picked_up',
    IN_TRANSIT: 'in_transit',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
    DISPUTED: 'disputed',
} as const;

export const PAYMENT_STATUS = {
    PENDING: 'pending',
    ESCROWED: 'escrowed',
    COMPLETED: 'completed',
    REFUNDED: 'refunded',
    FAILED: 'failed',
} as const;

export const PAYMENT_METHODS = {
    ELSOM: 'elsom',
    O_MONEY: 'o_money',
    MEGAPAY: 'megapay',
    BANK_CARD: 'bank_card',
    CASH: 'cash',
} as const;

export const VERIFICATION_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
} as const;

export const PRODUCT_CATEGORIES = {
    CLOTHING: 'clothing',
    ELECTRONICS: 'electronics',
    SHOES: 'shoes',
    ACCESSORIES: 'accessories',
    HOME: 'home',
    BEAUTY: 'beauty',
    SPORTS: 'sports',
    TOYS: 'toys',
    BOOKS: 'books',
    FOOD: 'food',
    OTHER: 'other',
} as const;

export const NOTIFICATION_TYPES = {
    ORDER_NEW: 'order_new',
    ORDER_ACCEPTED: 'order_accepted',
    ORDER_CANCELLED: 'order_cancelled',
    ORDER_READY: 'order_ready',
    COURIER_ASSIGNED: 'courier_assigned',
    ORDER_PICKED_UP: 'order_picked_up',
    ORDER_DELIVERED: 'order_delivered',
    ORDER_STATUS_CHANGED: 'order_status_changed',
    PAYMENT_RECEIVED: 'payment_received',
    REVIEW_RECEIVED: 'review_received',
    VERIFICATION_APPROVED: 'verification_approved',
    VERIFICATION_REJECTED: 'verification_rejected',
    MESSAGE_NEW: 'message_new',
} as const;

export const VEHICLE_TYPES = {
    FOOT: 'foot',
    BICYCLE: 'bicycle',
    MOTORCYCLE: 'motorcycle',
    CAR: 'car',
} as const;

export const SALE_PRIORITY = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
} as const;

export const CACHE_TTL = {
    PRODUCT: 300, // 5 minutes
    USER: 600, // 10 minutes
    CATEGORY: 3600, // 1 hour
    SHORT: 60, // 1 minute
} as const;

export const PAGINATION = {
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
} as const;

export const FILE_LIMITS = {
    MAX_PRODUCT_IMAGES: 10,
    MAX_IMAGE_SIZE: 10 * 1024 * 1024, // 10MB
    MAX_DOCUMENT_SIZE: 5 * 1024 * 1024, // 5MB
} as const;

export const SOCKET_EVENTS = {
    // Connection
    CONNECT: 'connect',
    DISCONNECT: 'disconnect',

    // Orders
    ORDER_NEW: 'order:new',
    ORDER_ACCEPTED: 'order:accepted',
    ORDER_STATUS_CHANGED: 'order:status_changed',
    ORDER_CANCELLED: 'order:cancelled',

    // Courier
    COURIER_LOCATION_UPDATE: 'courier:location_update',
    COURIER_ASSIGNED: 'courier:assigned',

    // Chat
    MESSAGE_NEW: 'message:new',
    MESSAGE_READ: 'message:read',
    TYPING: 'typing',

    // Notifications
    NOTIFICATION_NEW: 'notification:new',
} as const;

export const ERROR_MESSAGES = {
    UNAUTHORIZED: 'Authentication required',
    FORBIDDEN: 'Access denied',
    NOT_FOUND: 'Resource not found',
    VALIDATION_ERROR: 'Validation failed',
    DUPLICATE: 'Resource already exists',
    INVALID_CREDENTIALS: 'Invalid credentials',
    TOKEN_EXPIRED: 'Token expired',
    INVALID_TOKEN: 'Invalid token',
    ACCOUNT_NOT_VERIFIED: 'Account not verified',
    SELLER_NOT_APPROVED: 'Seller account pending approval',
    COURIER_NOT_APPROVED: 'Courier account pending approval',
    INSUFFICIENT_STOCK: 'Insufficient stock',
    ORDER_NOT_AVAILABLE: 'Order not available',
    PAYMENT_FAILED: 'Payment failed',
} as const;

export const SUCCESS_MESSAGES = {
    REGISTERED: 'Registration successful',
    LOGGED_IN: 'Login successful',
    LOGGED_OUT: 'Logout successful',
    CREATED: 'Resource created successfully',
    UPDATED: 'Resource updated successfully',
    DELETED: 'Resource deleted successfully',
    VERIFIED: 'Verification successful',
    PAYMENT_SUCCESS: 'Payment successful',
    ORDER_PLACED: 'Order placed successfully',
} as const;