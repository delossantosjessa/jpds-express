const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const studentRoutes = require("./routes/StudentRoutes");
const teacherRoutes = require("./routes/TeacherRoutes");
const { connectDatabase } = require("./config/database");
const { initializeCounters } = require("./config/initializeCounters");
const notFound = require("./middleware/notFound");
const authRoutes = require("./routes/AuthRoutes");
const { requireAuth } = require("./middleware/auth");

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (process.env.NODE_ENV === "production" && (!process.env.AUTH_SECRET || !process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD)) {
  throw new Error("AUTH_SECRET, ADMIN_USERNAME, and ADMIN_PASSWORD must be set in production.");
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/auth", authRoutes);
app.get("/health", (req, res) => {
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    status: mongoose.connection.readyState === 1 ? "ok" : "database unavailable",
  });
});
app.use("/api/students", requireAuth(), studentRoutes);
app.use("/api/teachers", requireAuth(), teacherRoutes);

app.use(notFound);

async function startServer() {
  try {
    await connectDatabase();
    await initializeCounters();

    app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT} http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  }
}

startServer();
