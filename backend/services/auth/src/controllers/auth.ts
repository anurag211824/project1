import User from "../model/User.js";
import jwt from "jsonwebtoken";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import { oauth2client } from "../config/googleConfig.js";
import axios from "axios";
import { hashPassword, verifyPassword } from "../utils/password.js";

export const loginUser = TryCatch(async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({
      message: "Authorization code is required",
    });
  }

  const googleRes = await oauth2client.getToken(code);

  oauth2client.setCredentials(googleRes.tokens);

  const userRes = await axios.get(
    `https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${googleRes.tokens.access_token}`
  );
  const { email, name, picture } = userRes.data;

  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      name,
      email,
      image: picture,
    });
  }

  const token = jwt.sign({ user }, process.env.JWT_SEC as string, {
    expiresIn: "15d",
  });

  res.status(200).json({
    message: "Logged Success",
    token,
    user,
  });
});

const allowedRoles = ["customer", "rider", "seller"] as const;
type Role = (typeof allowedRoles)[number];

export const addUserRole = TryCatch(async (req: AuthenticatedRequest, res) => {
  if (!req.user?._id) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  const { role } = req.body as { role: Role };

  if (!allowedRoles.includes(role)) {
    return res.status(400).json({
      message: "Invalid role",
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { role },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  const token = jwt.sign({ user }, process.env.JWT_SEC as string, {
    expiresIn: "15d",
  });

  res.json({ user, token });
});

// ---------- Email / password auth ----------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/; // 10-digit Indian mobile number

// Strip the password hash before putting the user in a JWT or a response.
const publicUser = (user: InstanceType<typeof User>) => {
  const obj = user.toObject();
  delete obj.password;
  return obj;
};

const signToken = (user: ReturnType<typeof publicUser>) =>
  jwt.sign({ user }, process.env.JWT_SEC as string, { expiresIn: "15d" });

export const registerUser = TryCatch(async (req, res) => {
  const { name, email, phone, password, role } = req.body ?? {};

  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim() : "";

  if (!cleanName || !cleanEmail || !cleanPhone || typeof password !== "string") {
    return res.status(400).json({
      message: "Name, email, phone and password are required",
    });
  }
  if (!EMAIL_RE.test(cleanEmail)) {
    return res.status(400).json({ message: "Please enter a valid email" });
  }
  if (!PHONE_RE.test(cleanPhone)) {
    return res
      .status(400)
      .json({ message: "Please enter a valid 10-digit mobile number" });
  }
  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }
  if (role !== undefined && role !== null && !allowedRoles.includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    return res.status(409).json({
      message: "An account with this email already exists. Please log in.",
    });
  }

  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    password: hashPassword(password),
    image: `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(cleanName)}`,
    role: role ?? null,
  });

  const safeUser = publicUser(user);

  res.status(201).json({
    message: "Account created",
    token: signToken(safeUser),
    user: safeUser,
  });
});

export const loginWithEmail = TryCatch(async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+password"
  );

  if (user && !user.password) {
    return res.status(400).json({
      message: "This account uses Google sign-in. Please continue with Google.",
    });
  }

  if (!user || !verifyPassword(password, user.password as string)) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const safeUser = publicUser(user);

  res.json({
    message: "Logged Success",
    token: signToken(safeUser),
    user: safeUser,
  });
});

export const myProfile = TryCatch(async (req: AuthenticatedRequest, res) => {
  const user = req.user;
  res.json(user);
});
