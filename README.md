# User Management — Node.js + Express + MongoDB

A simple app to register/login and manage users (list, add, edit, delete). No roles, no permissions — any logged-in user can manage all users.

## 1. Backend setup

```bash
npm install
cp .env.example .env
```

Edit `.env`:
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/user_api_db
JWT_SECRET=replace_this_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
```

You need MongoDB running — either locally (`mongod`) or a free MongoDB Atlas cluster (paste its connection string into `MONGO_URI`).

## 2. Run the backend

```bash
npm run dev
```
Server starts on `http://localhost:5000`.

## 3. Run the frontend

Just double-click `frontend/index.html` — no server needed, it's plain HTML/CSS/JS.

If your backend runs on a different port, open `frontend/app.js` and change the `API_BASE` constant at the top.

## 4. How to use it

1. Open `frontend/index.html`
2. Click "Register", create an account
3. You land straight on the dashboard showing all users
4. "+ Add User" to create one, "Edit" or "Delete" on any row

## 5. Project structure

```
user-api-project/
├── config/db.js                    # MongoDB connection
├── models/User.js                  # User schema (name, email, hashed password)
├── middleware/auth.js              # JWT check (protect middleware)
├── controllers/authController.js   # register, login, getMe
├── controllers/userController.js   # list, get, create, update, delete users
├── routes/authRoutes.js
├── routes/userRoutes.js
├── frontend/                       # plain HTML/CSS/JS UI
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── server.js
```

## 6. API reference

All `/api/users` routes require `Authorization: Bearer <token>` (get the token from login/register).

| Method | Endpoint | Body |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` |
| POST | `/api/auth/login` | `{ email, password }` |
| GET | `/api/auth/me` | — |
| GET | `/api/users` | — (list all) |
| GET | `/api/users/:id` | — |
| POST | `/api/users` | `{ name, email, password }` |
| PUT | `/api/users/:id` | `{ name?, email?, password? }` |
| DELETE | `/api/users/:id` | — |

Example:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"secret123"}'
```
Response includes a `token` — use it as `Authorization: Bearer <token>` on the `/api/users` routes.

## 7. Notes

- Passwords are hashed with bcrypt before being saved (never stored in plain text).
- Every `/api/users` route just checks you have a valid JWT — there's no admin/user distinction and no ownership check, so any logged-in user can edit or delete any other user. That's a deliberate simplification for this project; a real production app would normally restrict who can modify who.
- The frontend stores the JWT in `localStorage`, which is fine for local testing.
