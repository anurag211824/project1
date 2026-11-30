import express from "express";
import {
  addUserRole,
  loginUser,
  loginWithEmail,
  myProfile,
  registerUser,
} from "../controllers/auth.js";
import { isAuth } from "../middlewares/isAuth.js";

const router = express.Router();

router.post("/login", loginUser); // Google OAuth (auth code)
router.post("/register", registerUser); // email + password + phone
router.post("/login/email", loginWithEmail); // email + password
router.put("/add/role", isAuth, addUserRole);
router.get("/me", isAuth, myProfile);

export default router;
