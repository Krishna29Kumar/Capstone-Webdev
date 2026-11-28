# StudyBuddy

A full stack note library and AI study assistant. Students organize their notes and generate summaries or practice questions from them. Admins get usage snapshots and daily request breakdowns.

## Architecture

```text
React (Vite) / Context / Fetch
            │ JSON + Bearer JWT
            ▼
Express routes → auth/validation/rate middleware → controllers → services
                                                    │             ├─ AI provider (server Fetch)
                                                    │             └─ Mongo aggregation helpers
                                                    ▼
                                         Mongoose models → MongoDB
```

The API uses ES modules and keeps routes small. Controllers handle HTTP input/output, services contain provider and aggregation logic, and schema files define persistence rules and indexes. The React application is the View layer.

## Requirements and setup

Use Node.js 20+ and MongoDB (local or hosted). Copy `server/.env.example` to `server/.env`, then set `MONGO_URI`, a long random `JWT_SECRET`, `CLIENT_URL`, and admin credentials. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey), then set `AI_API_KEY` in `server/.env`. Keep the key server-side only. The example file already contains the Gemini API URL and model defaults. Copy `client/.env.example` to `client/.env` if the API is not at its default URL.

Install and run from the project root:

```sh
npm --prefix server install
npm --prefix client install
npm --prefix server run seed
```

Run the API and frontend in separate terminals:

```sh
npm run dev:server
npm run dev:client
```

The app is at http://localhost:5173 and the API health check is http://localhost:4000/api/health. Create the Mongo database by connecting to a running MongoDB instance; Mongoose will create collections and indexes on use.

Demo accounts created by the seed script:

- Admin: the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values from `server/.env`.
- Student: `student@example.com` / `StudyBuddy123`.

Change the demo password if you keep this database beyond local evaluation. The seed script is safe to rerun; it creates demo content only when the student has no notes.

## Environment variables

| Variable | Meaning |
| --- | --- |
| `PORT` | API port (default 4000) |
| `MONGO_URI` | MongoDB connection URI |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | JWT lifetime (default `7d`) |
| `CLIENT_URL` | Exact allowed browser origin |
| `AI_API_URL` | Gemini API base URL (default `https://generativelanguage.googleapis.com/v1beta`) |
| `AI_API_KEY` | Server-only provider key |
| `AI_MODEL` | Gemini model name (example: `gemini-3.8-flash`) |
| `RATE_LIMIT_WINDOW_MS` | AI limiter window length (default 60000) |
| `RATE_LIMIT_MAX` | AI request count per window per user (default 10) |
| `ADMIN_EMAIL` | Seed administrator email |
| `ADMIN_PASSWORD` | Seed administrator password (at least 8 chars) |
| `VITE_API_URL` | Client API base URL (default `http://localhost:4000/api`) |

## API reference

All successful endpoints return JSON with `success:true`; errors use `{success:false,message,code,details?}`. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register student |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Signed in | Current account |
| GET, POST | `/api/notes` | Signed in | List (page, limit, q, tag) / create |
| GET, PUT, DELETE | `/api/notes/:id` | Owner | Read, update, delete |
| POST | `/api/ai/notes/:noteId/summary` | Signed in | Generate note summary |
| POST | `/api/ai/notes/:noteId/questions` | Signed in | Generate questions (`count` 3–15, `difficulty`, `format`) |
| GET | `/api/ai/history` | Signed in | Paginated history; filter by type/status/note |
| GET, DELETE | `/api/ai/history/:id` | Owner | Read/delete history entry |
| GET | `/api/admin/stats/overview` | Admin | Counts, success rate and average duration |
| GET | `/api/admin/stats/requests-per-user-per-day` | Admin | Aggregated user/day breakdown; optional from/to |
| GET | `/api/admin/stats/daily-totals` | Admin | Daily chart data |
| GET | `/api/admin/users` | Admin | Paginated users and request counts |
| PATCH, DELETE | `/api/admin/users/:id/role` | Admin | Change role / remove account (self changes blocked) |

## Rate limiting

`createRateLimiter` uses an in-memory fixed window keyed by authenticated user ID (or IP for public auth endpoints). A request beyond the configured maximum receives HTTP 429 and `Retry-After`. `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` are returned on limited routes. A periodic, unreferenced timer removes expired buckets. The auth endpoints use a separate 20-attempt / 15-minute IP window. This in-memory limiter is suitable for a single-process learning deployment; multiple API instances need a shared store.

## Admin aggregation

The requests-per-user-per-day endpoint uses MongoDB aggregation: filter by the requested UTC date bounds, group by user and `$dateToString` day, count total/summary/question/failure events, join user profile details with `$lookup`, project the public result shape, and sort by day and name. The daily chart endpoint independently groups requests by UTC day. User rows use `$lookup` and `$size` to calculate each request count.

## Swapping the AI provider

`server/src/services/ai.service.js` calls Gemini’s REST Interactions endpoint with built-in Fetch, the `x-goog-api-key` header, `store:false`, and an `AbortController` timeout. To change the Gemini model, update `AI_MODEL`. To use another provider, change the request and response mapping while keeping the `generate({type,content,options})` result shape. The key is never included in frontend bundles or API responses. Provider errors are stored as failed `AIRequest` records before the normal JSON error handler responds.

## Assumptions

- The configured Gemini Interactions endpoint returns generated text in `output_text` or model output steps. For multiple choice practice, the frontend parses the requested JSON and falls back to readable raw text if parsing fails.
- Dates and daily chart buckets use UTC. Admin date filters include the full `to` date.
- Notes are private to their owner; a missing or other-user note returns 404.
- Registration always creates a student. Admin creation is through the seed script or a trusted database operation.
- The optional seeded demo student and notes are intended for local evaluation only.
- Running frontend and backend in two terminals avoids an additional process-runner dependency.

## Build check

Run `npm run build` from the root to create the Vite production bundle. Mongo-backed API checks require a reachable MongoDB and valid environment values. Do not commit `.env` files.
