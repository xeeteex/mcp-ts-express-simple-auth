import { Router } from "express";
import { signup, login, getAllUsers, updateUser } from "../controllers/authController";
import { authenticateToken } from "../middleware/auth";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);

// Protected routes - require JWT token
router.get("/users", authenticateToken, getAllUsers);
router.put("/users/:userId", authenticateToken, updateUser);

export default router;