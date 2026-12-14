# Secure Notes API — Backend

A secure, role-based note-taking REST API built with **Node.js**, **Express**, and **MongoDB**. This backend was built to satisfy a technical assessment brief covering authentication, role-based access control, pagination, MongoDB indexing, and aggregation pipelines. This README explains what was built, why it was built that way, and exactly where each assessment requirement is satisfied in the code.

---

## Table of Contents

1. [What This Project Is](#what-this-project-is)
2. [Tech Stack](#tech-stack)
3. [How to Run This Project](#how-to-run-this-project)
4. [Environment Variables](#environment-variables)
5. [Folder Structure Explained](#folder-structure-explained)
6. [System Design (How Requests Flow)](#system-design-how-requests-flow)
7. [Database Models](#database-models)
8. [Assessment Requirement: Indexing](#assessment-requirement-indexing)
9. [Assessment Requirement: Pagination](#assessment-requirement-pagination)
10. [Assessment Requirement: Aggregation Pipelines](#assessment-requirement-aggregation-pipelines)
11. [Assessment Requirement: Authentication & Roles](#assessment-requirement-authentication--roles)
12. [Full API Endpoint Reference](#full-api-endpoint-reference)
13. [Error Handling](#error-handling)
14. [Security Decisions Explained](#security-decisions-explained)
15. [Deployment](#deployment)
16. [Requirement Checklist (Quick Summary)](#requirement-checklist-quick-summary)

---

## What This Project Is

This is the **backend/server** half of a note-taking application. It does not have any visual interface on its own — it's a REST API, meaning it listens for HTTP requests (from a frontend website, Postman, or any HTTP client) and responds with JSON data.

In plain terms: this is the "brain" of the app. It:
- Lets people **register** and **log in** securely.
- Lets logged-in people create, read, update, and delete their own **notes**.
- Lets an **admin** manage all users and see every note in the system.
- Demonstrates two different **MongoDB aggregation pipelines** (a required assessment skill) — one that groups users by shared interests, and one that joins a user with their public posts.
- Protects data properly: users can never see or touch another user's private notes, and only admins can manage other accounts.

---

## Tech Stack

| Purpose | Technology | Why |
|---|---|---|
| Server runtime | Node.js | JavaScript runtime required by the assessment |
| Web framework | Express 5 | Industry-standard, minimal, widely understood |
| Database | MongoDB (hosted on Atlas) | Document database, required by the assessment (for aggregation pipeline practice) |
| ODM (database layer) | Mongoose | Gives schemas, validation, and a cleaner query API over raw MongoDB |
| Authentication | JSON Web Tokens (`jsonwebtoken`) | Stateless auth — no server-side session storage needed |
| Password security | `bcryptjs` | Industry-standard password hashing (never stores plain text passwords) |
| Dev convenience | `nodemon` | Auto-restarts server on file changes during development |

---

## How to Run This Project

### Prerequisites
- Node.js installed (v18 or newer recommended)
- A MongoDB Atlas account (free tier is enough) — or any MongoDB connection string

### Steps

```bash
# 1. Clone this repository
git clone https://github.com/ZackSid07/secure-notes-backend.git
cd secure-notes-backend

# 2. Install dependencies
npm install

# 3. Create your own .env file from the example
cp .env.example .env

# 4. Open .env and fill in your own values (see next section)

# 5. Run in development mode (auto-restarts on changes)
npm run dev

# OR run in production mode
npm start
```

The server will start on `http://localhost:5000` (or whatever `PORT` you set).

---

## Environment Variables

The `.env` file is **never committed to GitHub** (it's listed in `.gitignore`) because it contains secrets. You must create your own locally, or set these same values as environment variables on your hosting platform (e.g. Render).

| Variable | What it is | Example |
|---|---|---|
| `PORT` | What port the server listens on | `5000` |
| `MONGO_URI` | Your MongoDB connection string (includes username/password) | `mongodb+srv://user:pass@cluster.mongodb.net/notesapp` |
| `JWT_SECRET` | A random secret string used to sign login tokens — keep this private | any long random string |

A `.env.example` file is included in the repo showing the required keys without real values, so anyone cloning the project knows exactly what to fill in.

---

## Folder Structure Explained

```
backend/
├── src/
│   ├── config/
│   │   └── db.js                 → connects to MongoDB using Mongoose
│   ├── controllers/              → the actual logic for each feature
│   │   ├── authController.js     → register & login logic
│   │   ├── noteController.js     → create/read/update/delete notes
│   │   ├── userController.js     → admin user management + interests report
│   │   └── postController.js     → public posts + the $lookup aggregation demo
│   ├── middleware/                → code that runs *before* a controller
│   │   ├── auth.js               → checks the JWT token is valid
│   │   ├── role.js                → checks the user's role (user/admin)
│   │   └── errorHandler.js       → catches every error in one place
│   ├── models/                    → MongoDB schema definitions
│   │   ├── User.js
│   │   ├── Note.js
│   │   └── Post.js
│   ├── routes/                    → maps URLs to controller functions
│   │   ├── authRoutes.js
│   │   ├── noteRoutes.js
│   │   ├── userRoutes.js
│   │   └── postRoutes.js
│   ├── utils/
│   │   ├── asyncHandler.js       → wraps async functions so errors are caught automatically
│   │   └── paginate.js           → shared helper that calculates page/limit/skip
│   └── server.js                  → starts everything up
├── .env.example                   → template for environment variables
├── .gitignore                     → tells Git to ignore .env and node_modules
├── package.json
└── README.md                      → this file
```

**Why organized this way?** This is the standard MVC-inspired pattern for Express apps: **routes** decide *which* URL triggers *which* function, **controllers** hold the actual business logic, **models** define what data looks like, and **middleware** handles cross-cutting concerns (auth checks, error formatting) so controllers stay clean and focused.

---

## System Design (How Requests Flow)

```
┌──────────────┐        HTTPS/JSON         ┌───────────────────┐       Mongoose        ┌──────────────┐
│   Frontend    │ ────────────────────────▶ │   Express Server    │ ─────────────────────▶ │   MongoDB     │
│ (browser app) │ ◀──────────────────────── │   (this backend)     │ ◀───────────────────── │   Atlas       │
└──────────────┘   JWT in Authorization     └───────────────────┘                        └──────────────┘
                    header
```

**Step by step, what happens when a request comes in:**

1. The frontend sends a request (e.g. "get my notes") and attaches the user's login token in the `Authorization: Bearer <token>` header.
2. The request hits Express's routing layer, which decides which controller should handle it.
3. For any protected route, the `authenticate` middleware runs **first** — it checks the token is valid and not expired, then attaches the user's identity (`id` and `role`) to the request.
4. If the route is admin-only, the `authorize('admin')` middleware runs next — it rejects the request with `403 Forbidden` if the user isn't an admin.
5. The controller runs the actual logic — e.g. fetching notes, but **only the notes owned by this user** (unless they're an admin).
6. If anything goes wrong at any step (bad input, database error, invalid token), it's passed to the centralized `errorHandler`, which converts it into a clean, consistent JSON error response.
7. The response goes back to the frontend as JSON.

---

## Database Models

### User
| Field | Type | Notes |
|---|---|---|
| `name` | String | required |
| `email` | String | required, unique, stored lowercase |
| `passwordHash` | String | bcrypt hash — **never** the real password, and excluded from all API responses |
| `role` | String | `"user"` or `"admin"`, defaults to `"user"` |
| `interests` | Array of Strings | used for the aggregation demo; duplicates automatically removed |
| `createdAt` / `updatedAt` | Date | automatic timestamps |

### Note
| Field | Type | Notes |
|---|---|---|
| `title` | String | required |
| `body` | String | required |
| `owner` | ObjectId (reference to User) | required — this is how ownership is enforced |

### Post
| Field | Type | Notes |
|---|---|---|
| `text` | String | required, max 5000 characters |
| `author` | ObjectId (reference to User) | required |

---

## Assessment Requirement: Indexing

The brief required thoughtful, justified use of MongoDB indexes — not just adding indexes everywhere, but adding them where they actually improve real query patterns.

**Exactly 4 custom indexes exist in this codebase, each tied to a real query the app performs:**

| Collection | Index | Why it exists |
|---|---|---|
| `User` | `{ email: 1 }` (unique) | Every login does a lookup by email. This index makes that lookup fast, and also enforces that no two users can share an email. |
| `User` | `{ interests: 1 }` | Supports the "group users by interest" aggregation pipeline, which needs to `$unwind` and `$group` on this field efficiently. |
| `Note` | `{ owner: 1, createdAt: -1 }` | Every "list my notes" request filters by `owner` and sorts newest-first. This compound index makes that single operation fast instead of needing a separate sort step. |
| `Post` | `{ author: 1 }` | Supports the `$lookup` aggregation that joins a user to their posts by matching `author`. |

You can verify this yourself by running, from the `backend/src/models/` folder:
```bash
grep -rn "\.index(" .
```
This should return exactly 4 lines — proof that indexing was done deliberately and minimally, not scattered everywhere "just in case."

---

## Assessment Requirement: Pagination

The brief required consistent, reusable pagination across list endpoints.

A shared utility, `getPagination(query)` (in `src/utils/paginate.js`), is used by **every** list endpoint (`GET /api/notes`, `GET /api/admin/notes`, `GET /api/admin/users`). It:
- Reads `page` and `limit` from the query string (e.g. `?page=2&limit=10`)
- Clamps `page` to be at least 1
- Clamps `limit` to be between 1 and 100 (prevents someone requesting 1 million records at once)
- Calculates `skip` for the database query

Every paginated response has the **same predictable shape**:
```json
{
  "data": [ /* array of results */ ],
  "page": 1,
  "limit": 10,
  "total": 42,
  "totalPages": 5
}
```

---

## Assessment Requirement: Aggregation Pipelines

The brief specifically required two MongoDB aggregation pipelines. Both are implemented as a **single `.aggregate()` call each** — not multiple separate queries stitched together in JavaScript, which is what makes it a true aggregation pipeline demonstration.

### Pipeline 1 — Group users by shared interests
**Endpoint:** `GET /api/admin/users/by-interests` (admin only)
**File:** `src/controllers/userController.js` → `groupUsersByInterests`

```js
User.aggregate([
  { $unwind: "$interests" },
  { $group: {
      _id: "$interests",
      users: { $push: { id: "$_id", name: "$name" } },
      count: { $sum: 1 }
  }},
  { $sort: { count: -1 } }
])
```

**What this does, in plain terms:** Every user can have multiple interests (e.g. `["chess", "reading"]`). This pipeline "unwinds" (flattens) each user's interest list into separate rows, then groups all users back together **by interest**, counting how many people share each interest, and sorting the most popular interests first.

**Example output:**
```json
[
  { "_id": "chess", "count": 3, "users": [...] },
  { "_id": "reading", "count": 2, "users": [...] }
]
```

### Pipeline 2 — A user and their posts, via `$lookup`
**Endpoint:** `GET /api/users/:id/posts` (public)
**File:** `src/controllers/postController.js` → `getUserPosts`

```js
User.aggregate([
  { $match: { _id: userId } },
  { $lookup: {
      from: 'posts',
      localField: '_id',
      foreignField: 'author',
      as: 'posts'
  }},
  { $project: { name: 1, email: 1, posts: 1 } }
])
```

**What this does, in plain terms:** `$lookup` is MongoDB's version of a SQL JOIN. This pipeline finds one specific user, then "joins" in every post where that user is listed as the `author`, attaching them as a `posts` array on the user document — all in a single database round-trip, rather than one query for the user and a separate query for their posts.

---

## Assessment Requirement: Authentication & Roles

### Registration (`POST /api/auth/register`)
- Password is hashed with `bcrypt` (cost factor 10) before being stored — the plain password is **never** saved anywhere.
- **Important security decision:** even if someone sends `"role": "admin"` in their registration request body, the server **ignores it** and always creates the account as `role: "user"`. This prevents a classic vulnerability called **privilege escalation**, where a malicious user tricks the API into giving themselves admin rights at signup.

### Login (`POST /api/auth/login`)
- Verifies the submitted password against the stored hash using `bcrypt.compare`.
- On success, issues a JWT containing `{ id, role }`, valid for 1 hour.

### Protecting routes
- `authenticate` middleware: checks every protected request has a valid `Authorization: Bearer <token>` header; rejects with `401 Unauthorized` if missing or invalid.
- `authorize('admin')` middleware: used on admin-only routes; rejects with `403 Forbidden` if the logged-in user isn't an admin.

### Ownership enforcement
- A regular user can only ever see/edit/delete **their own** notes — enforced by filtering every database query with `owner: req.user.id`.
- If a user tries to access another user's note by guessing its ID, the API returns **`404 Not Found`**, not `403 Forbidden`. This is a deliberate security choice: returning `403` would confirm to an attacker "this note exists, you're just not allowed to see it" — which leaks information. Returning `404` instead makes it indistinguishable from the note simply not existing at all.

---

## Full API Endpoint Reference

### Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create a new account |
| POST | `/api/auth/login` | Public | Log in, receive a JWT |

### Notes (owner-scoped)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/notes` | Logged in | List your own notes (paginated) |
| POST | `/api/notes` | Logged in | Create a note |
| GET | `/api/notes/:id` | Owner or admin | Get one note |
| PUT | `/api/notes/:id` | Owner or admin | Update a note |
| DELETE | `/api/notes/:id` | Owner or admin | Delete a note |

### Admin
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/admin/notes` | Admin only | View every note in the system (paginated) |
| GET | `/api/admin/users` | Admin only | List all users (paginated) |
| POST | `/api/admin/users` | Admin only | Create a user (admin sets role directly) |
| PUT | `/api/admin/users/:id` | Admin only | Update a user |
| DELETE | `/api/admin/users/:id` | Admin only | Delete a user (can't delete the last remaining admin) |
| GET | `/api/admin/users/by-interests` | Admin only | **Aggregation Pipeline #1** — users grouped by shared interest |

### Posts
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/posts` | Logged in | Publish a short public post |
| GET | `/api/users/:id/posts` | Public | **Aggregation Pipeline #2** — a user and their posts via `$lookup` |

---

## Error Handling

Every error in the app — whether it's bad input, a database problem, or an invalid token — passes through **one centralized error handler** (`src/middleware/errorHandler.js`), so every error response has the same consistent JSON shape and correct HTTP status code:

| Situation | Status Code |
|---|---|
| Malformed JSON in request body | `400 Bad Request` |
| Missing required field / invalid data | `400 Bad Request` |
| Invalid MongoDB ID format | `400 Bad Request` |
| Missing / invalid / expired login token | `401 Unauthorized` |
| Logged in, but wrong role for this action | `403 Forbidden` |
| Resource doesn't exist, or belongs to someone else | `404 Not Found` |
| Duplicate value (e.g. email already registered) | `409 Conflict` |
| Anything unexpected | `500 Internal Server Error` (no internal details ever leaked to the client) |

---

## Security Decisions Explained

This section exists to show the **reasoning**, not just the implementation — this is often what an assessor is actually evaluating.

1. **Passwords are hashed, never stored in plain text.** Even if the database were ever leaked, raw passwords would not be exposed.
2. **`passwordHash` is excluded from every API response** via Mongoose's `toJSON`/`toObject` transform — it's physically impossible for this field to accidentally leak in any response.
3. **`role` and `owner` are always set server-side**, never trusted from the client's request body. This is the single most important defense against privilege escalation and data tampering.
4. **404, not 403, on cross-user access attempts** — avoids confirming the existence of other users' private data.
5. **`.env` is never committed** — real secrets (database password, JWT signing key) stay out of version control. (During development, an `.env` file was accidentally committed once; it was immediately removed from the repository and **all credentials were rotated** — the database password and JWT secret in use today are not the ones that were ever exposed.)
6. **JWTs expire after 1 hour** — limits the window of damage if a token is ever stolen.

---

## Deployment

| Component | Platform | URL |
|---|---|---|
| Backend API | Render (Free Tier) | `https://secure-notes-backend-3r7r.onrender.com` |
| Database | MongoDB Atlas | Network Access configured to `0.0.0.0/0` (required since Render's free tier doesn't have a fixed outbound IP) |
| Frontend | Netlify | see frontend repository README |

**Note on free-tier hosting:** Render's free instance type spins down after a period of inactivity. The first request after idle time may take 30–50 seconds to respond while the server wakes up — this is expected behavior of the free tier, not a bug.

---

## Requirement Checklist (Quick Summary)

| Requirement from assessment brief | Status | Where |
|---|---|---|
| Node.js / Express / MongoDB stack | ✅ | entire project |
| Secure password storage (hashing) | ✅ | `authController.js`, bcrypt |
| JWT-based authentication | ✅ | `authController.js`, `middleware/auth.js` |
| Role-based access control (user/admin) | ✅ | `middleware/role.js` |
| Notes CRUD, scoped to owner | ✅ | `noteController.js` |
| Admin can manage all users | ✅ | `userController.js` |
| Admin can view all notes | ✅ | `noteController.js` → `listAllNotes` |
| Pagination on list endpoints | ✅ | `utils/paginate.js`, used everywhere relevant |
| Justified MongoDB indexes | ✅ | exactly 4, documented above |
| Aggregation pipeline #1 (group/unwind) | ✅ | `userController.js` → `groupUsersByInterests` |
| Aggregation pipeline #2 (`$lookup`) | ✅ | `postController.js` → `getUserPosts` |
| Centralized error handling | ✅ | `middleware/errorHandler.js` |
| No privilege escalation via request body | ✅ | role/owner always server-set |
| Backend hosted live | ✅ | Render, link above |
| GitHub repository | ✅ | this repository |
