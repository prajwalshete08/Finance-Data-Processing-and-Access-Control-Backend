<<<<<<< HEAD
# Finance Data Processing and Access Control

A comprehensive backend API built with Node.js, Express, and MongoDB for managing finance records with role-based access control, analytics, and user management. Includes a React dashboard for visualization.

## 🚀 Features

- **Role-Based Access Control**: Viewer, Analyst, and Admin roles with granular permissions
- **Finance Record Management**: Create, read, update, delete financial transactions with balance validation
- **Analytics & Insights**: Comprehensive financial analytics including trends, category breakdowns, and customer totals
- **User Management**: Admin panel for user creation, role assignment, and status management
- **Authentication**: JWT-based authentication with secure password hashing
- **Soft Delete**: Archive and restore records without permanent deletion
- **Balance Validation**: Prevent overdrafts on expense transactions
- **Pagination & Filtering**: Efficient data retrieval with query parameters

## 🏗️ Architecture

### Roles & Permissions

| Role     | Finance Records | Insights | User Management | Notes |
|----------|-----------------|----------|-----------------|-------|
| **Viewer** | Own records only | ❌ Forbidden | ❌ No access | Can view personal transactions |
| **Analyst** | ❌ Forbidden | ✅ Full access | ❌ No access | Access to organization-wide analytics |
| **Admin** | ✅ All records | ❌ Forbidden | ✅ Full access | Complete system management |

### Tech Stack

- **Backend**: Node.js, Express.js, MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: bcryptjs for password hashing, Helmet for security headers
- **Validation**: Custom middleware with error handling
- **Frontend**: React with Vite (separate repository)


## 📖 API Documentation

### Authentication Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user (viewer role) |
| POST | `/api/auth/login` | ❌ | User login |
| GET | `/api/auth/me` | ✅ | Get current user profile |

### Finance Endpoints

| Method | Endpoint | Auth Required | Role | Description |
|--------|----------|---------------|------|-------------|
| GET | `/api/finance` | ✅ | viewer, admin | List finance records (paginated) |
| POST | `/api/finance` | ✅ | admin | Create new finance record |
| GET | `/api/finance/:id` | ✅ | viewer, admin | Get single record |
| PUT | `/api/finance/:id` | ✅ | admin | Update record |
| DELETE | `/api/finance/:id` | ✅ | admin | Soft delete record |
| PATCH | `/api/finance/:id/restore` | ✅ | admin | Restore soft-deleted record |
| GET | `/api/finance/insights` | ✅ | analyst | Get analytics insights |
| GET | `/api/finance/account-balance/:userId` | ✅ | admin | Get account balance |

### User Management Endpoints

| Method | Endpoint | Auth Required | Role | Description |
|--------|----------|---------------|------|-------------|
| GET | `/api/users` | ✅ | admin | List all users |
| POST | `/api/users` | ✅ | admin | Create new user |
| PATCH | `/api/users/:id` | ✅ | admin | Update user role |
| PATCH | `/api/users/:id/status` | ✅ | admin | Update user status |
| DELETE | `/api/users/:id` | ✅ | admin | Delete user |

### Health Check

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/health` | ❌ | API health status |


## 📁 Project Structure

```
backend/
├── src/
│   ├── app.js                 # Express app configuration
│   ├── server.js              # Server entry point
│   ├── config/
│   │   └── db.js              # Database configuration
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── financeController.js
│   │   └── userController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── financeRoutes.js
│   │   └── userRoutes.js
│   ├── schemas/
│   │   ├── user.js
│   │   └── financialRecord.js
│   ├── services/
│   │   ├── accountBalanceService.js
│   │   └── financeAnalyticsService.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   └── parseQuery.js
│   └── scripts/
│       └── seedAdmin.js
├── package.json
├── .env.example
└── README.md
```

## 🔒 Security Features

- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Stateless authentication with configurable expiration
- **Input Validation**: Comprehensive validation for all endpoints
- **CORS Protection**: Configured CORS policies
- **Helmet Security**: Security headers for production
- **Rate Limiting**: (Recommended to add for production)

=======
# Finance-Data-Processing-and-Access-Control-Backend
>>>>>>> 224525519647f8ed842c7b5f3f825e205d171f64
