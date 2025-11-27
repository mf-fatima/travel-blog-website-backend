// src/modules/blog/blog.route.js

import { Router } from "express";
import { upload } from "../../core/middleware/multer.js";

import {
  createBlog,
  getAllBlogs,
  getSingleBlog,
  getBlogsByCategory,
  updateBlog,
  deleteBlog,
} from "./blog.controller.js";

import { authMiddleware } from "../../core/middleware/auth.middleware.js";
import { authorizeRoles } from "../../core/middleware/authorizeRole.js";

const router = Router();

// ===============================================================
// CREATE BLOG — user only
// ===============================================================
router.post(
  "/",
  authMiddleware,
  authorizeRoles("user"),
  upload.fields([
    { name: "coverImage", maxCount: 1 },
    { name: "images", maxCount: 10 },
  ]),
  createBlog
);

// ===============================================================
// PUBLIC GET ROUTES
// ===============================================================
router.get("/", getAllBlogs);
router.get("/category/:categoryId", getBlogsByCategory);
router.get("/:id", getSingleBlog);

// ===============================================================
// UPDATE BLOG — Author Only
// ===============================================================
router.put(
  "/:id",
  authMiddleware,
  authorizeRoles("user"),
  upload.fields([
    { name: "coverImage", maxCount: 1 },
    { name: "images", maxCount: 10 },
  ]),
  updateBlog
);

// ===============================================================
// DELETE BLOG — Author or Admin
// ===============================================================
router.delete(
  "/:id",
  authMiddleware,
  authorizeRoles("user", "admin"),
  deleteBlog
);

export default router;
