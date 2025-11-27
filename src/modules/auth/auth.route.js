import express from "express";
import multer from "multer";
import { validate } from "../../core/middleware/validate.js";

import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "../../shared/validators/auth.validator.js";

import {
  forgotPasswordMail,
  getAccessToken,
  logInUser,
  logoutUser,
  registerUser,
  resetPassword,
  verifyUserMail,
} from "./auth.controller.js";

import { isLoggedIn } from "../../core/middleware/is-loggedin.js";

const authRouter = express.Router();


// ⚠️ NOTE
// Multer does NOT break JSON routes — only the routes using multer should come after.

// Multer storage
const upload = multer({ storage: multer.memoryStorage() });

// ------------------------------------------------------------
// REGISTER (form-data) — requires multer
// ------------------------------------------------------------
authRouter.post(
  "/register",
  upload.single("profileImage"),
  (req, res, next) => {
    console.log("=== REGISTER HIT ===");
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Body:", req.body);
    console.log("File present:", !!req.file);
    next();
  },
  validate(registerSchema),
  registerUser
);

// ------------------------------------------------------------
// LOGIN (pure JSON) — MUST receive JSON body
// ------------------------------------------------------------
authRouter.post(
  "/login-user",
  validate(loginSchema),
  logInUser
);

// ------------------------------------------------------------
// OTHER ROUTES
// ------------------------------------------------------------
authRouter.post("/logout-user", isLoggedIn, logoutUser);
authRouter.get("/verify/:token", verifyUserMail);
authRouter.get("/get-access-token", getAccessToken);
authRouter.post("/forgot-password-mail", forgotPasswordMail);

authRouter.post(
  "/reset-password/:token",
  validate(resetPasswordSchema),
  resetPassword
);

export default authRouter;
