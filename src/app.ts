import express from "express";
import dotenv from "dotenv";
import { pool } from "./db";
import { errorHandler } from "./middlewares/errorHandler";
import { logger } from "./middlewares/logger";
import authRoutes from "./routes/auth.routes";
import experienceRoutes from "./routes/experience.routes";


dotenv.config();

export const app = express();

app.use(express.json());
app.use(logger);

app.use("/auth", authRoutes);
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch {
    res.status(500).json({ status: "db_error" });
  }
});
app.use("/experiences", experienceRoutes);


app.use(errorHandler);
