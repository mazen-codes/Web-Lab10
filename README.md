# CSE343 — Web Development (Lab 10)

A full-stack containerized Posts & Comments application built with **Express**, **MongoDB**, and **React (Vite)**, verified with **Jest + Supertest** inside **GitHub Actions**, and structured for deployment on **Railway**.

## Completed Lab Tasks

1. **Backend Containerization:** `Dockerfile` packages the Express API on Node 22 Alpine and runs on port `5000` (`docker run -p 5000:5000`).
2. **Multi-Service Stack:** `compose.yaml` orchestrates MongoDB, the Express backend, and the React/nginx frontend (`docker compose up --build`).
3. **Environment-Driven Config:** Reads `PORT`, `MONGO_URI` (or `MONGODB_URI`), `MONGO_DB`, `MONGO_COLLECTION`, and `CLIENT_URL` from `process.env` and binds to `0.0.0.0`.
4. **Cloud Deployment Ready:** Configured for Railway deployment with a MongoDB reference variable and public HTTPS domain.
5. **Automated CI Pipeline:** Includes `GET /api/health` returning `{ "status": "ok" }`, Jest + Supertest coverage in `app.test.js`, and a GitHub Actions workflow in `.github/workflows/ci.yml` that runs tests and builds both Docker images on every push/PR to `main`.
6. **Wait for CI Verification:** Ready to demonstrate a skipped deployment by temporarily breaking the `/api/health` test, pushing, and then restoring it.
7. **Bonus — Frontend Service:** `client/` builds a static React + Vite bundle served by `nginx`, accepting `VITE_API_URL` at build time.

## Author

- **GitHub:** `mazen-codes`
- **Email:** `mazenhi1106@gmail.com`

## Configuration Variables

Copy `.env.example` to `.env` for local runs (do not commit `.env`).

### Backend

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Port the HTTP server listens on (`0.0.0.0`) | `5000` |
| `MONGO_URI` | MongoDB connection URI (`MONGODB_URI` fallback supported) | — |
| `MONGO_DB` | Target database name | `lab10` |
| `MONGO_COLLECTION` | Collection storing posts and embedded comments | `posts` |
| `CLIENT_URL` | Comma-separated allowed CORS origins | Allow all when unset |

### Frontend (`client/`)

| Variable | Purpose | Default |
| --- | --- | --- |
| `VITE_API_URL` | Backend base URL embedded during Vite build | `http://localhost:5000` |

## Local Commands

### Run automated tests

```powershell
npm ci
npm test
```

### Run backend container only

```powershell
docker build -t cse343-lab10-backend .
docker run -p 5000:5000 --env-file .env cse343-lab10-backend
```

### Run full stack with Docker Compose

```powershell
docker compose up --build
```

- **Backend API:** `http://localhost:5000` (health: `http://localhost:5000/api/health`)
- **Frontend UI:** `http://localhost:3000`
- **MongoDB:** `mongodb://localhost:27017/lab10`

## REST API Reference

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/` | Service metadata and available routes |
| `GET` | `/api/health` | Health check (`{ "status": "ok" }`) |
| `GET` | `/posts` | Retrieve all posts |
| `POST` | `/posts` | Create a new post |
| `GET` | `/posts/:id` | Retrieve a single post |
| `PUT` | `/posts/:id` | Update post title/content |
| `DELETE` | `/posts/:id` | Delete a post |
| `GET` | `/posts/:id/comments` | List comments for a post |
| `POST` | `/posts/:id/comments` | Add a comment to a post |

## Deploying on Railway

1. **Backend & Database**
   - Create a Railway project from your GitHub repository (root directory `/`).
   - Add a MongoDB service (`+ New` → `Database` → `MongoDB`).
   - In the backend **Variables** tab, add `MONGO_URI=${{MongoDB.MONGO_URL}}`.
   - Under **Settings → Networking**, generate a public HTTPS domain.
   - Under **Settings**, enable **Wait for CI**.
2. **Frontend (Bonus)**
   - Add a second service from the same repository with Root Directory `/client`.
   - Set `VITE_API_URL=https://<backend-domain>.up.railway.app` before building.
   - Generate a public domain for the frontend service.
   - Add `CLIENT_URL=https://<frontend-domain>.up.railway.app` to the backend service variables so CORS allows browser requests.

## Verifying "Wait for CI" (Task 6)

1. Push with passing tests to confirm a green GitHub Actions run and successful Railway deploy.
2. Temporarily change the expected status in `app.test.js` (e.g., `201` instead of `200`), commit, and push.
3. Confirm the Actions run fails (red) and Railway skips deployment.
4. Restore the test, commit, and push to confirm CI passes (green) and Railway deploys again.
