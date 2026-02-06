import { Router } from "express";
import { signup, login } from "../services/auth.service";
import { signupSchema, loginSchema } from "../validators/auth.validators";

const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    const data = signupSchema.parse(req.body);
    const user = await signup(data.email, data.password, data.role);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await login(data.email, data.password);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
