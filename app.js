import express from "express";
import dotenv from "dotenv";
import cors from "cors";

import { errorHandler } from "./src/core/middleware/errorHandler.js";
import authRouter from "./src/modules/auth/auth.route.js";
import userRouter from "./src/modules/user/user.route.js";
import categoryRoutes from "./src/modules/category/category.route.js";
import blogRoutes from "./src/modules/blog/blog.route.js";  

dotenv.config();

const app = express();

// =======================================================
// 🔹 GLOBAL MIDDLEWARE
// =======================================================
app.use(cors({
  origin: "http://localhost:5173", // your frontend origin
  methods:['GET','POST','PATCH','PUT','DELETE'],
     //allowedHeaders:['Authorization','Content-Type'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =======================================================
// 🔹 ROUTES
// =======================================================

// AUTH ROUTES
app.use("/api/v1/auth", authRouter);

// USER ROUTES
app.use("/api/v1/users", userRouter);

// CATEGORY ROUTES
app.use("/api/v1/categories", categoryRoutes);   

// BLOG ROUTES
app.use("/api/v1/blogs", blogRoutes);           

// HEALTH CHECK
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "🚀 Server is running smoothly",
    timestamp: new Date().toISOString(),
  });
});

// =======================================================
// 🔹 GLOBAL ERROR HANDLER
// =======================================================
app.use(errorHandler);

export default app;
