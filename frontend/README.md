# Fun Digit Game

Frontend: React + Vite  
Backend: Express + MongoDB

## Quick Start (single command)

From the project root:

```bash
npm run dev:all
```

This command:
- checks MongoDB reachability from `backend/.env`
- prints exact local fix commands if DB is offline
- starts backend (`http://localhost:5000`) and frontend (`http://localhost:5173`)

## Manual Start

Terminal 1:

```bash
cd backend
npm run start
```

Terminal 2:

```bash
npm run dev
```

## Environment

`backend/.env` should include:

```env
MONGO_URI=mongodb://127.0.0.1:27017/mathgame
JWT_SECRET=your_secret
PORT=5000
# Optional: enable password reset email delivery
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=your_smtp_password
EMAIL_FROM="Fun Digit" <noreply@example.com>
# Optional: used for reset links if deployed behind a reverse proxy
APP_URL=http://localhost:5173
```

`MONGODB_URI` is also supported.

## Health Check

Backend health endpoint:

```bash
GET http://localhost:5000/api/health
```

Example response:

```json
{ "api": "up", "db": "connected", "code": "OK" }
```

If MongoDB is offline, DB-dependent routes return:

```json
{ "code": "DB_UNAVAILABLE", "message": "Database offline. Start MongoDB and try again." }
```

## Troubleshooting

- MongoDB offline:
  - `powershell -Command "Start-Service MongoDB"`
- Check DB only:
  - `npm run dev:check-db`
- If auth fails with old accounts:
  - login now auto-upgrades legacy plain-text passwords to bcrypt on successful login.
"# Viem-It" 
"# Viem-It" 
