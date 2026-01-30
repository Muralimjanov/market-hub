# MarketHub - Локальная Маркетплейс Платформа

## 📋 Описание

MarketHub — это полнофункциональная платформа для локального рынка (например, Дордой) с тремя типами пользователей:
- **Покупатели** - поиск товаров, оформление заказов, отслеживание доставки
- **Продавцы** - управление магазином, товарами и заказами
- **Курьеры** - принятие и доставка заказов

## 🛠 Технологический Стек

### Backend
- **Node.js + Express.js** - API сервер
- **TypeScript** - типизация
- **PostgreSQL** - основная база данных
- **Redis** - кэширование и сессии
- **MongoDB** - чаты и уведомления
- **Socket.io** - real-time функционал
- **JWT** - аутентификация
- **Bull** - очереди задач
- **Sequelize** - ORM

### Frontend (Планируется)
- **React Native** - мобильное приложение
- **React.js** - веб панель для продавцов
- **Redux Toolkit** - state management
- **React Query** - server state

## 🚀 Быстрый Старт

### Предварительные требования

- Node.js >= 18.0.0
- Docker и Docker Compose
- npm >= 9.0.0

### Установка и Запуск

#### 1. Клонирование репозитория
```bash
git clone <repository-url>
cd marketplace-app
```

#### 2. Установка зависимостей backend
```bash
cd backend
npm install
```

#### 3. Настройка переменных окружения
```bash
cp .env.example .env
# Отредактируйте .env файл с вашими настройками
```

#### 4. Запуск с Docker Compose
```bash
# Из корневой директории
docker-compose up -d
```

Это запустит:
- PostgreSQL на порту 5432
- Redis на порту 6379
- MongoDB на порту 27017
- Backend API на порту 5000

#### 5. Запуск миграций
```bash
cd backend
npm run migrate
```

#### 6. (Опционально) Заполнение тестовыми данными
```bash
npm run seed
```

### Запуск в режиме разработки (без Docker)

#### 1. Установите и запустите PostgreSQL, Redis, MongoDB локально

#### 2. Обновите .env с локальными настройками
```bash
DATABASE_URL=postgresql://localhost:5432/markethub_db
REDIS_URL=redis://localhost:6379
MONGODB_URL=mongodb://localhost:27017/markethub_chats
```

#### 3. Запустите backend
```bash
cd backend
npm run dev
```

## 📚 API Документация

### Базовый URL
```
http://localhost:5000/api/v1
```

### Основные Эндпоинты

#### Аутентификация
```http
POST   /auth/register          # Регистрация
POST   /auth/login             # Вход
POST   /auth/verify-phone      # Верификация телефона
POST   /auth/refresh           # Обновление токена
POST   /auth/logout            # Выход
GET    /auth/me                # Текущий пользователь
```

#### Покупатели
```http
GET    /buyer/products         # Список товаров
GET    /buyer/products/:id     # Детали товара
POST   /buyer/orders           # Создать заказ
GET    /buyer/orders           # Мои заказы
GET    /buyer/orders/:id/track # Отслеживание
POST   /buyer/reviews          # Оставить отзыв
GET    /buyer/favorites        # Избранное
```

#### Продавцы
```http
GET    /seller/products        # Мои товары
POST   /seller/products        # Добавить товар
PUT    /seller/products/:id    # Обновить товар
DELETE /seller/products/:id    # Удалить товар
GET    /seller/orders          # Мои заказы
PUT    /seller/orders/:id/accept # Принять заказ
GET    /seller/analytics       # Статистика
POST   /seller/verify          # Верификация
```

#### Курьеры
```http
GET    /courier/orders/available     # Доступные заказы
POST   /courier/orders/:id/accept    # Принять заказ
PUT    /courier/orders/:id/status    # Обновить статус
PUT    /courier/location             # Обновить местоположение
GET    /courier/earnings             # Заработок
```

## 🔐 Безопасность

### Реализованные меры:
- ✅ Bcrypt для хеширования паролей (12 раундов)
- ✅ JWT аутентификация (Access + Refresh токены)
- ✅ Rate limiting (100 запросов за 15 минут)
- ✅ Helmet.js для HTTP заголовков
- ✅ CORS настроен правильно
- ✅ Input валидация на всех эндпоинтах
- ✅ SQL injection защита
- ✅ XSS защита
- ✅ Проверка MIME типов при загрузке файлов

## 📊 База Данных

### PostgreSQL Таблицы:
- `users` - пользователи
- `sellers` - профили продавцов
- `couriers` - профили курьеров
- `products` - товары
- `orders` - заказы
- `order_items` - позиции заказов
- `reviews` - отзывы
- `favorites` - избранное
- `escrow_transactions` - escrow транзакции

### MongoDB Коллекции:
- `chats` - чаты между пользователями
- `notifications` - уведомления

## 🧪 Тестирование

```bash
# Запуск всех тестов
npm test

# Запуск с покрытием
npm test -- --coverage

# Watch режим
npm run test:watch
```

## 📦 Структура Проекта

```
backend/
├── src/
│   ├── config/          # Конфигурации
│   ├── controllers/     # Контроллеры
│   ├── models/          # Модели БД
│   ├── routes/          # API роуты
│   ├── services/        # Бизнес-логика
│   ├── middlewares/     # Middleware
│   ├── validators/      # Схемы валидации
│   ├── sockets/         # Socket.io
│   ├── jobs/            # Bull очереди
│   ├── utils/           # Утилиты
│   └── types/           # TypeScript типы
├── tests/               # Тесты
├── uploads/             # Загрузки
└── logs/                # Логи
```

## 🔄 WebSocket События

```javascript
// Подключение
'connect'
'disconnect'

// Заказы
'order:new'              // Новый заказ
'order:accepted'         // Заказ принят
'order:status_changed'   // Статус изменен
'order:cancelled'        // Заказ отменен

// Курьеры
'courier:location_update' // Обновление локации
'courier:assigned'        // Курьер назначен

// Чат
'message:new'            // Новое сообщение
'message:read'           // Сообщение прочитано
'typing'                 // Печатает...

// Уведомления
'notification:new'       // Новое уведомление
```

## 💳 Интеграция Платежей

Поддерживаемые методы:
- ELSOM
- O! Money
- MegaPay
- Банковские карты (через Stripe)
- Наличные

## 🚚 Escrow Система

- Деньги замораживаются при создании заказа
- Удерживаются до подтверждения получения товара
- Автоматический релиз через 7 дней при отсутствии споров
- Возможность открытия спора в течение 48 часов

## 📱 Push Уведомления

Используется Firebase Cloud Messaging (FCM) для:
- Уведомлений о новых заказах
- Статусах доставки
- Новых сообщениях в чате
- Системных уведомлениях

## 🌍 Переменные Окружения

Смотрите `.env.example` для полного списка переменных окружения.

Основные:
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
MONGODB_URL=mongodb://...
JWT_SECRET=your_secret_here
AWS_S3_BUCKET=your_bucket
```

## 📈 Производительность

### Оптимизации:
- Redis кэширование популярных товаров (TTL: 5 мин)
- Пагинация везде (лимит: 20)
- Индексы на часто запрашиваемые поля
- Connection pooling для БД
- Сжатие изображений (Sharp)
- Compression middleware

## 🤝 Вклад

1. Fork репозитория
2. Создайте feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit изменения (`git commit -m 'Add some AmazingFeature'`)
4. Push в branch (`git push origin feature/AmazingFeature`)
5. Создайте Pull Request

## 📝 Лицензия

MIT License

## 👥 Команда

MarketHub Team

## 📞 Контакты

- Email: support@markethub.kg
- Telegram: @markethub_support

---

**Статус Разработки:** 🚧 В процессе разработки

**Текущая Фаза:** MVP Backend (Фаза 1)

**Следующие Шаги:**
- [ ] Завершение всех API эндпоинтов
- [ ] Интеграция платежных систем
- [ ] Разработка мобильного приложения
- [ ] Разработка веб-панели продавцов
- [ ] Тестирование и отладка
- [ ] Production deployment