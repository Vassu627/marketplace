import { Router } from "express";
import { pool } from "../db";
import { requireAuth, AuthRequest } from "../middlewares/requireAuth";
import { requireRole } from "../middlewares/requireRole";

const router = Router();


router.post(
  "/",
  requireAuth,
  requireRole("host", "admin"),
  async (req: AuthRequest, res, next) => {
    try {
      const { title, description, location, price, start_time } = req.body;

      const result = await pool.query(
        `INSERT INTO experiences
        (title, description, location, price, start_time, created_by, status)
        VALUES ($1,$2,$3,$4,$5,$6,'draft')
        RETURNING *`,
        [
          title,
          description,
          location,
          price,
          start_time,
          req.user!.userId,
        ]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      next(err);
    }
  }
);



router.patch(
  "/:id/publish",
  requireAuth,
  async (req: AuthRequest, res, next) => {
    try {
      const expId = req.params.id;

      const exp = await pool.query(
        "SELECT * FROM experiences WHERE id=$1",
        [expId]
      );

      if (!exp.rows[0]) {
        return res.status(404).json({
          error: { code: "NOT_FOUND", message: "Experience not found", details: [] },
        });
      }

      const experience = exp.rows[0];

      if (
        req.user!.role !== "admin" &&
        experience.created_by !== req.user!.userId
      ) {
        return res.status(403).json({
          error: { code: "FORBIDDEN", message: "Not allowed", details: [] },
        });
      }

      const updated = await pool.query(
        "UPDATE experiences SET status='published' WHERE id=$1 RETURNING *",
        [expId]
      );

      res.json(updated.rows[0]);
    } catch (err) {
      next(err);
    }
  }
);



router.patch(
  "/:id/block",
  requireAuth,
  requireRole("admin"),
  async (req: AuthRequest, res, next) => {
    try {
      const expId = req.params.id;

      const updated = await pool.query(
        "UPDATE experiences SET status='blocked' WHERE id=$1 RETURNING *",
        [expId]
      );

      if (!updated.rows[0]) {
        return res.status(404).json({
          error: { code: "NOT_FOUND", message: "Experience not found", details: [] },
        });
      }

      res.json(updated.rows[0]);
    } catch (err) {
      next(err);
    }
  }
);


router.get("/", async (req, res, next) => {
  try {
    const { location, from, to, page = 1, limit = 10, sort = "asc" } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    let conditions = ["status='published'"];
    let values: any[] = [];
    let idx = 1;

    if (location) {
      conditions.push(`location=$${idx++}`);
      values.push(location);
    }

    if (from) {
      conditions.push(`start_time >= $${idx++}`);
      values.push(from);
    }

    if (to) {
      conditions.push(`start_time <= $${idx++}`);
      values.push(to);
    }

    const query = `
      SELECT * FROM experiences
      WHERE ${conditions.join(" AND ")}
      ORDER BY start_time ${sort === "desc" ? "DESC" : "ASC"}
      LIMIT $${idx++}
      OFFSET $${idx}
    `;

    values.push(limit, offset);

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});


router.post(
  "/:id/book",
  requireAuth,
  async (req: AuthRequest, res, next) => {
    try {
      const expId = req.params.id;
      const { seats } = req.body;

      if (!seats || seats < 1) {
        return res.status(400).json({
          error: {
            code: "INVALID_SEATS",
            message: "Seats must be at least 1",
            details: [],
          },
        });
      }

      const expResult = await pool.query(
        "SELECT * FROM experiences WHERE id=$1",
        [expId]
      );

      const experience = expResult.rows[0];

      if (!experience) {
        return res.status(404).json({
          error: { code: "NOT_FOUND", message: "Experience not found", details: [] },
        });
      }

      if (experience.status !== "published") {
        return res.status(400).json({
          error: {
            code: "NOT_PUBLISHED",
            message: "Experience not available for booking",
            details: [],
          },
        });
      }

    
      if (
        req.user!.role === "host" &&
        experience.created_by === req.user!.userId
      ) {
        return res.status(403).json({
          error: {
            code: "FORBIDDEN",
            message: "Hosts cannot book their own experience",
            details: [],
          },
        });
      }

      // Only user or admin allowed
      if (!["user", "admin"].includes(req.user!.role)) {
        return res.status(403).json({
          error: {
            code: "FORBIDDEN",
            message: "Only users can book",
            details: [],
          },
        });
      }

      const result = await pool.query(
        `INSERT INTO bookings
        (experience_id, user_id, seats, status)
        VALUES ($1,$2,$3,'confirmed')
        RETURNING *`,
        [expId, req.user!.userId, seats]
      );

      res.status(201).json(result.rows[0]);
    } catch (err: any) {
     
      if (err.code === "23505") {
        return res.status(400).json({
          error: {
            code: "DUPLICATE_BOOKING",
            message: "You already booked this experience",
            details: [],
          },
        });
      }
      next(err);
    }
  }
);



export default router;

