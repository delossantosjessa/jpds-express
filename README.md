# JPDS Express

Express and MongoDB CRUD API for students and teachers.

## Run locally

1. Install Node.js (LTS) and MongoDB locally, or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your connection string. The default local value is `mongodb://127.0.0.1:27017/StudentDb`.
   Set `AUTH_SECRET` to a long random secret as well (required in production).
3. Run `npm install`, then `npm start`.
4. Open `http://localhost:3000`. The health endpoint is `http://localhost:3000/health`.

Never commit `.env` or share its database password. `.env` is ignored by Git.

## Teacher CRUD API

All teacher routes are under `/api/teachers`. Records have an auto-assigned numeric `id`, `name`, `email`, `subject`, and `department`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/teachers` | List teachers |
| GET | `/api/teachers/:id` | Get one teacher |
| POST | `/api/teachers` | Create a teacher |
| PUT | `/api/teachers/:id` | Replace editable fields |
| DELETE | `/api/teachers/:id` | Delete a teacher |

Example create body:

```json
{
  "name": "Alex Rivera",
  "email": "alex.rivera@example.edu",
  "subject": "Mathematics",
  "department": "Science and Mathematics"
}
```

`PUT` requires all four editable fields. Email addresses must be unique. Student and teacher API routes require a matching signed-in role.

## Student and teacher login

The starting page offers student or teacher sign-in. A student account can manage student records; a teacher account can manage both student and teacher records. To create a first login, choose the account type, enter the email already on that record, and a password with at least 8 characters, then select **Create login for an existing record**. After setup, use **Sign in**. Passwords are stored as salted hashes and the sign-in cookie is HTTP-only. Existing records need a login set up before the dashboard API can be used. The first teacher record must be added directly in MongoDB Atlas before a teacher can create a login.

Set `AUTH_SECRET` to a long, random value in Render's environment settings. Keep it private and do not commit it.

### Default administrator login

For local development, the default administrator login is username `admin` and password `Admin123!`. You can override these with `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env`. Before deploying, set unique values for both variables in Render; production startup requires them. The administrator can manage both students and teachers.

## Deploy to MongoDB Atlas and Render

### 1. Create the Atlas database

1. Create a MongoDB Atlas project and cluster.
2. In **Database Access**, create a database user with a strong password. This database login is separate from your Atlas website login.
3. In **Network Access**, add the outbound IP range that Render uses for your web service's region. Render lists outbound IP ranges in the service details. Atlas must allow the service's current outbound IPs; avoid `0.0.0.0/0` for a production database.
4. In the cluster's **Connect** panel, choose **Drivers** and copy the Node.js connection string. Replace the username/password placeholders and use `StudentDb` as the database name, for example:

   `mongodb+srv://<db_user>:<db_password>@<cluster-host>/StudentDb?retryWrites=true&w=majority`

   URL-encode special characters in the username or password. Keep this URI private.

### 2. Push the project to GitHub

Commit the project and push it to a GitHub repository. Confirm `.env` is not tracked (`git status --short`); `.gitignore` excludes it. If a real database password was ever committed or shared, rotate it in Atlas.

### 3. Create the Render web service

1. In Render, choose **New + → Web Service** and connect the GitHub repository.
2. For a manual service, use runtime **Node**, build command `npm install`, and start command `npm start`.
3. In the service's **Environment** settings, add `MONGODB_URI` with the Atlas URI, `AUTH_SECRET` with a long random secret, and unique `ADMIN_USERNAME` and `ADMIN_PASSWORD` values. Set `NODE_ENV` to `production` if it is not already present. Do not put secrets in source code or commit them.
4. Deploy and inspect the service logs. Once the service is live, open `https://<your-service>.onrender.com/health`; a healthy response is `{"status":"ok"}`. The student API remains at `/api/students` and teacher API at `/api/teachers`.

The app listens on Render's provided `PORT` environment variable automatically.

## Project folders

- `config/` contains database connection and startup initialization.
- `controllers/` contains student and teacher CRUD handlers.
- `middleware/` contains shared Express middleware such as the 404 handler.
- `models/` contains Mongoose schemas and ID counters.
- `routes/` maps API paths to controller handlers.
- `public/` contains static frontend files.
