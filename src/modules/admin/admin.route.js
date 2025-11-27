import express from "express";
import {
  getPendingBlogs,
  approveBlog,
  rejectBlog,
  getApprovedBlogs,
  getAllBlogsAdmin,
} from "../controllers/adminBlog.controller.js";

import { authMiddleware, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Only admin can access these routes
router.use(authMiddleware, authorizeRoles("admin"));

// GET pending blogs
router.get("/pending", getPendingBlogs);

// Approve a blog
router.put("/approve/:blogId", approveBlog);

// Reject a blog
router.put("/reject/:blogId", rejectBlog);

// GET approved blogs
router.get("/approved", getApprovedBlogs);

// GET all blogs
router.get("/all", getAllBlogsAdmin);

export default router;
