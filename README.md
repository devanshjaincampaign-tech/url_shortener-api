# URL Shortener API

A production-ready URL shortening service built with Node.js, Express, and PostgreSQL. Users can register, authenticate, shorten URLs, track click analytics, and manage their links through a clean REST API.

## Live Demo

Base URL: `https://urlshortener-api-production.up.railway.app`

> Test the API directly using the endpoints documented below.

## Features

- Shorten any valid HTTP or HTTPS URL into a compact short code
- Redirect short codes to their original URLs
- Track click count and last clicked timestamp for every link
- JWT-based authentication with access and refresh token rotation
- User-specific link management — users only see and manage their own links
- Input validation on all endpoints with descriptive error messages
- Rate limiting on authentication and shortening endpoints
- Proper HTTP status codes and consistent error response format
- MVC architecture for clean separation of concerns
- Docker support for consistent local development

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| Node.js | Runtime environment |
| Express 4 | Web framework |
| PostgreSQL | Primary database |
| bcrypt | Password hashing |
| JSON Web Tokens | Authentication |
| nanoid | Short code generation |
| Docker | Containerization |

## Project Structure

url-shortener-api/
├── src/
│   ├── config/
│   │   └── db.js              # PostgreSQL connection pool
│   ├── controllers/
│   │   ├── authController.js  # Register, login, refresh, logout
│   │   └── urlController.js   # Shorten, redirect, analytics, delete
│   ├── middleware/
│   │   ├── auth.js            # JWT verification
│   │   ├── validate.js        # Input validation
│   │   └── rateLimiter.js     # In-memory rate limiting
│   ├── models/
│   │   ├── userModel.js       # User database queries
│   │   └── urlModel.js        # URL database queries
│   ├── routes/
│   │   ├── authRoutes.js      # Auth route definitions
│   │   └── urlRoutes.js       # URL route definitions
│   └── utils/
│       └── generateCode.js    # Short code generator
├── app.js                     # Express app setup and entry point
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── package.json

## Getting Started

### Prerequisites

- Node.js v18 or higher
- PostgreSQL 14 or higher
- npm

### Installation

**Step 1 — Clone the repository**

```bash
git clone https://github.com/yourusername/url-shortener-api.git
cd url-shortener-api
```

**Step 2 — Install dependencies**

```bash
npm install
```

**Step 3 — Set up environment variables**

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=url_shortener
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_ACCESS_SECRET=your_long_random_access_secret
JWT_REFRESH_SECRET=your_long_random_refresh_secret
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

BCRYPT_ROUNDS=12
BASE_URL=http://localhost:3000
```

**Step 4 — Set up the database**

Connect to PostgreSQL and run:

```sql
CREATE DATABASE url_shortener;
\c url_shortener

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) UNIQUE NOT NULL,
  password      VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE urls (
  id            SERIAL PRIMARY KEY,
  original_url  TEXT NOT NULL,
  short_code    VARCHAR(20) UNIQUE NOT NULL,
  user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
  click_count   INTEGER DEFAULT 0,
  created_at    TIMESTAMP DEFAULT NOW(),
  last_clicked  TIMESTAMP
);

CREATE TABLE refresh_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  token       TEXT NOT NULL,
  expires_at  TIMESTAMP NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_urls_short_code ON urls(short_code);
CREATE INDEX idx_urls_user_id ON urls(user_id);
```

**Step 5 — Start the server**

```bash
npm run dev
```

Server runs at `http://localhost:3000`

---

### Docker Setup (Alternative)

Run the entire stack with one command:

```bash
docker compose up
```

This starts the API server and PostgreSQL together. No manual database setup needed.

---

## API Documentation

### Authentication Endpoints

All auth endpoints are public except `/api/auth/me`.

---

#### Register


Request body:

```json
{
  "name": "Rahul Singh",
  "email": "rahul@example.com",
  "password": "password123"
}
```

Success response `201`:

```json
{
  "message": "Account created successfully",
  "user": {
    "id": 1,
    "name": "Rahul Singh",
    "email": "rahul@example.com",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "tokens": {
    "accessToken": "eyJhbGci...",
    "refreshToken": "eyJhbGci...",
    "accessExpiresIn": "15 minutes"
  }
}
```

---

#### Login

Request body:

```json
{
  "email": "rahul@example.com",
  "password": "password123"
}
```

Success response `200`:

```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "name": "Rahul Singh",
    "email": "rahul@example.com"
  },
  "tokens": {
    "accessToken": "eyJhbGci...",
    "refreshToken": "eyJhbGci...",
    "accessExpiresIn": "15 minutes"
  }
}
```

---

#### Get My Profile

Success response `200`:

```json
{
  "user": {
    "id": 1,
    "name": "Rahul Singh",
    "email": "rahul@example.com",
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

---

#### Refresh Token

Request body:

```json
{
  "refreshToken": "eyJhbGci..."
}
```

Success response `200`:

```json
{
  "message": "Token refreshed",
  "accessToken": "eyJhbGci...",
  "accessExpiresIn": "15 minutes"
}
```

---

#### Logout

Request body:

```json
{
  "refreshToken": "eyJhbGci..."
}
```

Success response `200`:

```json
{
  "message": "Logged out successfully"
}
```

---

### URL Endpoints

All URL endpoints require authentication except the redirect.

---

#### Shorten a URL

Request body:

```json
{
  "url": "https://www.example.com/very/long/url/that/needs/shortening"
}
```

Success response `201`:

```json
{
  "message": "URL shortened successfully",
  "originalUrl": "https://www.example.com/very/long/url/that/needs/shortening",
  "shortUrl": "http://localhost:3000/ab3Kp9xQ",
  "shortCode": "ab3Kp9xQ",
  "clickCount": 0,
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

---

#### Redirect to Original URL

No authentication required. Open in browser or use curl.

```bash
curl -L http://localhost:3000/ab3Kp9xQ
```

Responds with `302` redirect to the original URL. Increments click count on every visit.

---

#### Get All My Links

Success response `200`:

```json
{
  "count": 2,
  "urls": [
    {
      "id": 1,
      "original_url": "https://www.example.com",
      "short_code": "ab3Kp9xQ",
      "shortUrl": "http://localhost:3000/ab3Kp9xQ",
      "click_count": 14,
      "created_at": "2024-01-15T10:30:00.000Z",
      "last_clicked": "2024-01-16T08:15:00.000Z"
    }
  ]
}
```

---

#### Get Link Stats

Success response `200`:

```json
{
  "url": {
    "id": 1,
    "original_url": "https://www.example.com",
    "short_code": "ab3Kp9xQ",
    "shortUrl": "http://localhost:3000/ab3Kp9xQ",
    "click_count": 14,
    "created_at": "2024-01-15T10:30:00.000Z",
    "last_clicked": "2024-01-16T08:15:00.000Z"
  }
}
```

---

#### Delete a Link

Success response `200`:

```json
{
  "message": "URL deleted successfully",
  "deletedUrl": {
    "id": 1,
    "shortCode": "ab3Kp9xQ",
    "originalUrl": "https://www.example.com"
  }
}
```

---

### Error Response Format

All errors follow this consistent structure:

```json
{
  "error": "Error Type",
  "message": "Human readable explanation"
}
```

Validation errors return all failed fields at once:

```json
{
  "error": "Validation Failed",
  "errors": [
    { "field": "email", "message": "Email is not valid" },
    { "field": "password", "message": "Password must be at least 8 characters" }
  ]
}
```

---

### HTTP Status Codes Used

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created successfully |
| 302 | Redirect to original URL |
| 400 | Bad request or validation failed |
| 401 | Unauthorized — login required |
| 404 | Resource not found |
| 409 | Conflict — email already registered |
| 429 | Too many requests — rate limited |
| 500 | Internal server error |

---

## Rate Limiting

| Endpoint | Limit |
|----------|-------|
| POST /api/auth/register | 5 requests per 15 minutes per IP |
| POST /api/auth/login | 5 requests per 15 minutes per IP |
| POST /api/urls/shorten | 10 requests per minute per IP |

---

## Security

- Passwords hashed with bcrypt at cost factor 12
- JWT access tokens expire in 15 minutes
- Refresh tokens stored in database and deleted on logout
- Parameterized queries used throughout — no SQL injection possible
- Users can only access and modify their own links
- Input validated and sanitized on all endpoints

---

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| PORT | Server port | 3000 |
| NODE_ENV | Environment | development |
| DB_HOST | PostgreSQL host | localhost |
| DB_PORT | PostgreSQL port | 5432 |
| DB_NAME | Database name | url_shortener |
| DB_USER | Database user | postgres |
| DB_PASSWORD | Database password | yourpassword |
| JWT_ACCESS_SECRET | Secret for access tokens | random 32+ char string |
| JWT_REFRESH_SECRET | Secret for refresh tokens | different random string |
| JWT_ACCESS_EXPIRES | Access token expiry | 15m |
| JWT_REFRESH_EXPIRES | Refresh token expiry | 7d |
| BCRYPT_ROUNDS | bcrypt cost factor | 12 |
| BASE_URL | Base URL for short links | http://localhost:3000 |

---

## Author

**Devansh jain**
- GitHub: (https://github.com/devanshjaincampaign-tech)
- LinkedIn: [Devansh jain] (https://www.linkedin.com/in/devansh-jain-314208375)
- Email: devanshjain@gmail.com

---

## License

This project is open source and available under the [MIT License](LICENSE).