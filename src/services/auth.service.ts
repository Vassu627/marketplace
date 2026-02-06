import { pool } from "../db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export async function signup(email: string, password: string, role: string) {
  const hash = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query(
      "INSERT INTO users (email, password_hash, role) VALUES ($1,$2,$3) RETURNING id, role",
      [email, hash, role]
    );

    return result.rows[0];
  } catch (err: any) {
    if (err.code === "23505") {
      throw {
        status: 400,
        code: "EMAIL_EXISTS",
        message: "Email already registered",
      };
    }
    throw err;
  }
}

export async function login(email: string, password: string) {
  const result = await pool.query(
    "SELECT * FROM users WHERE email=$1",
    [email]
  );

  const user = result.rows[0];
  if (!user) {
    throw {
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    };
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw {
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    };
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: "1d" }
  );

  return {
    token,
    user: { id: user.id, role: user.role },
  };
}
