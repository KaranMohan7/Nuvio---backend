import { Router } from "express";
import { checkAuth, googleLogin, login, logout, register } from "../controllers/authController.js";
import { requireAuth } from "../middlewares/requireAuth.js";

const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/google", googleLogin);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, checkAuth);

export default authRouter;
