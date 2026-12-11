# CampusFind

Campus lost and found management system with a React/Vite frontend and an Express/Mongoose REST API. The frontend uses the existing API for authentication, item reports, images, claims, dashboards, and admin review. Local test data is not used by the application.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB 6.0+ (local Community Server or MongoDB Atlas)

## Local setup

Install project dependencies from the repository root and for the backend:

```sh
npm install
npm --prefix backend install
```

Configure the frontend API base URL by copying the root example:

```sh
copy .env.example .env
```

The default `VITE_API_BASE_URL` points to `http://localhost:4000`. For the backend, copy `backend\.env.example` to `backend\.env`. On macOS/Linux, use `cp .env.example .env` and `cp backend/.env.example backend/.env`. Replace the backend `MONGODB_URI` with your MongoDB connection string and `JWT_SECRET` with a cryptographically random secret of at least 32 characters. Configure `CLIENT_ORIGINS` as a comma-separated allow-list of trusted browser origins. Both `.env` files are private local configuration and must never be committed.

Start the backend and frontend in separate terminals at the repository root:

```sh
npm --prefix backend run dev
npm run dev
```

The API listens at `http://localhost:4000`; the Vite frontend is normally served at `http://localhost:5173`. Check `GET /api/health` for service and database readiness.

## MongoDB Atlas setup

### Cluster and URI

1. Create or select an Atlas cluster, create a database user, and allow your development machine's IP in Atlas **Network Access**. Avoid allowing access from all IP addresses except as a temporary, deliberate development choice.
2. In Atlas, choose **Connect → Drivers**, copy the Node.js connection string, replace its database name with `campusfind`, and put it in `MONGODB_URI` in `backend/.env`. The example file uses a placeholder only; never commit real usernames, passwords, or connection strings.
3. If the database user's password contains reserved URI characters, percent-encode them before adding the password to the URI. Keep TLS and the connection options supplied by Atlas.

The backend loads `backend/.env` relative to its own configuration file, so starting it from the repository root or the backend folder uses the same settings. Startup waits for MongoDB before opening the API port. Connection failure messages omit the URI and other connection details.

`MONGODB_SERVER_SELECTION_TIMEOUT_MS` controls how long Mongoose waits to select a MongoDB server (default `10000`). MongoDB Atlas and local replica-set deployments support the multi-document transactions used to approve claims and delete an item's related claims atomically. A standalone local `mongod` does not support these operations; use a replica set for local development if you need to exercise those workflows.

The backend uses exactly three application data collections, explicitly named `users`, `items`, and `claims`. GridFS stores optional image bytes in its standard `itemImages.files` and `itemImages.chunks` bucket collections in the same MongoDB database.

The persisted Item name field is `itemName` and claim ownership is stored in `user`; API responses preserve the existing frontend-facing `name` and `claimant` keys. Item status accepts `Lost`, `Found`, and `Returned`. Items and claims reference valid users/items through Mongoose ObjectId references. A partial unique index allows one Pending or Approved claim per user/item while permitting a new claim after Rejected.

If upgrading a database created by the earlier backend, back up the database and migrate old Item `name` values to `itemName` and Claim `claimant` values to `user` before deploying this schema. The application does not automatically rename or migrate existing documents.

## API overview

All successful responses use a `data` property. Errors use `{ "error": { "code": "...", "message": "..." } }`. Authenticated requests send `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | API and MongoDB status |
| POST | `/api/auth/register` | Public | Register a student (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Public | Login and receive a bearer token |
| GET | `/api/auth/me` | Signed-in user | Return current account |
| GET | `/api/items` | Public | Search and list; optional `name`, `category`, `status`, `sort`, `page`, `limit` |
| GET | `/api/items/:itemId` | Public | Get an item report |
| POST | `/api/items` | Signed-in user | Create lost/found report; multipart fields `name`, `category`, `description`, `date`, `location`, `status`, optional `image` |
| PATCH | `/api/items/:itemId` | Owner or admin | Update report fields and optionally replace its image |
| DELETE | `/api/items/:itemId` | Owner or admin | Delete report and its stored image |
| GET | `/api/items/:itemId/image` | Signed-in user | Stream the report image |
| POST | `/api/claims` | Signed-in user | Claim a found item (`itemId`, `message`) |
| GET | `/api/claims/me` | Signed-in user | List own claims; optional `status` |
| GET | `/api/dashboard` | Signed-in user | Student dashboard counts |
| GET | `/api/admin/dashboard` | Admin | Global report and claim statistics |
| GET | `/api/admin/items` | Admin | List/manage reports; optional `status` |
| GET | `/api/admin/claims` | Admin | List submitted claims; optional `status` |
| PATCH | `/api/admin/claims/:claimId` | Admin | Set pending claim status to `Approved` or `Rejected` |

Item images are optional multipart uploads, limited to 5 MB and verified as JPEG, PNG, or WEBP. Binary image data is stored in MongoDB GridFS. Item responses include an `imageUrl` such as `/api/items/<id>/image` or `null` when no image exists; the image endpoint requires authentication.

Public registration always creates a student account. To provision the initial admin account, create a user through registration and change that account's `role` to `admin` using a trusted database administration process. Do not expose role assignment through public registration.

## Frontend workflows

- Register and sign in through the backend; the frontend persists the JWT locally, restores the signed-in user from `/api/auth/me`, and supports logout. Access tokens are stored in browser local storage.
- Student dashboard counts and recent reports load from Mongo-backed API responses.
- Lost/found reports submit to the API, including optional JPEG/PNG/WEBP photos (up to 5 MB), stored in GridFS. Authenticated image requests use the session token.
- Browse items with server-side name/category/status filters and sorting, view details, and submit claims for found items. Claims are tracked from the student's claims page.
- `My reports` lists only the signed-in student's reports and supports editing or deleting them; the API independently enforces report ownership.
- Admin routes are hidden from student navigation and guarded by the signed-in role; the backend also enforces admin authorization. Admins can view reports and claims, approve/reject pending claims, and delete reports.

There is no password-reset endpoint yet. Registration cannot create administrator accounts. To provision an admin, first register the account normally, then update its `role` to `admin` using trusted Atlas Data Explorer/database administration; never add public role selection to registration.

## Tests and verification

Run backend API and MongoDB workflow tests:

```sh
npm --prefix backend test
```

The workflow tests use a one-node `mongodb-memory-server` replica set; its first run may download a MongoDB binary. They verify application operations against the ephemeral test database, not real Atlas documents. The suite also runs a read-only Atlas `ping` when `MONGODB_URI` in `backend/.env` uses `mongodb+srv://`; that ping verifies reachability only, not the complete student/admin workflow. Without an Atlas URI, the ping is reported as skipped. Build the frontend from the repository root:

```sh
npm run build
```

## Current limitations

- Password reset email delivery is not implemented.
- Admin role provisioning is a trusted manual database operation; there is no public admin enrollment.
- Image storage requires MongoDB/GridFS and no external object-storage provider is configured.
- The database schema update does not migrate existing MongoDB documents automatically.
- A successful Atlas ping confirms the configured cluster can be reached, but does not by itself prove every UI workflow or persistence-after-restart against Atlas. Verify those workflows with accounts and data in the configured cluster before production use.
- Browser-level end-to-end testing against a real Atlas student/admin account is a manual check; the automated backend suite uses its isolated in-memory replica set for data workflows.
- Configure secrets, MongoDB network access, and allowed origins for the deployment environment before exposing the API.

## Technology Stack

- Frontend: React 18, Vite, React Router
- Backend: Node.js, Express 5
- Database: MongoDB, Mongoose
- Authentication: JWT and bcryptjs
- Validation: Zod
- Security: Helmet, CORS, express-rate-limit
- Image storage: MongoDB GridFS
- Testing: Node.js test runner, Supertest, mongodb-memory-server

## Architecture

CampusFind follows a client-server architecture:

1. React frontend provides student and admin interfaces.
2. Frontend communicates with the Express REST API.
3. Backend handles authentication, authorization, validation, and business logic.
4. Mongoose manages Users, Items, and Claims collections.
5. MongoDB stores application data, while GridFS stores uploaded item images.

## AI-Assisted Development

Code0 VS Code Extension assisted with three documented development activities:

1. Mongoose database layer improvements.
2. MongoDB Atlas connection configuration.
3. React frontend and backend API integration.

Detailed activity descriptions and independent verification notes are available in [Code0 AI Usage Documentation](docs/AI_USAGE.md).

## Application Screenshots

### Student Dashboard
![Student Dashboard](docs/screenshots/overview.png)

### Browse Items
![Browse Items](docs/screenshots/browse-items.png)

### Report Lost Item
![Report Lost](docs/screenshots/report-lost.png)

### Report Found Item
![Report Found](docs/screenshots/report-found.png)

### My Reports
![My Reports](docs/screenshots/my-reports.png)

## Testing and Build Verification

### Backend Tests
- Command: `npm --prefix backend test`
- Total tests: 11
- Passed: 11
- Failed: 0

### Frontend Production Build
- Command: `npm run build`
- Build tool: Vite
- Modules transformed: 45
- Result: Successful
