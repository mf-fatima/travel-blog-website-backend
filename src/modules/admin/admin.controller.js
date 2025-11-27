import Blog from "../models/blog.model.js";
import User from "../models/user.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";

// =============================================================
// GET ALL PENDING BLOGS (admin)
// =============================================================
export const getPendingBlogs = asyncHandler(async (req, res) => {
  const blogs = await Blog.find({ status: "pending", deleted: false })
    .populate("author", "userName userEmail");

  return res
    .status(200)
    .json(new ApiResponse(200, blogs, "Pending blogs fetched"));
});

// =============================================================
// APPROVE BLOG (admin)
// =============================================================
export const approveBlog = asyncHandler(async (req, res) => {
  const { blogId } = req.params;

  const blog = await Blog.findById(blogId);
  if (!blog) throw new ApiError(404, "Blog not found");

  blog.status = "approved";
  await blog.save();

  return res
    .status(200)
    .json(new ApiResponse(200, blog, "Blog approved successfully"));
});

// =============================================================
// REJECT BLOG (admin)
// =============================================================
export const rejectBlog = asyncHandler(async (req, res) => {
  const { blogId } = req.params;

  const blog = await Blog.findById(blogId);
  if (!blog) throw new ApiError(404, "Blog not found");

  blog.status = "rejected";
  await blog.save();

  return res
    .status(200)
    .json(new ApiResponse(200, blog, "Blog rejected successfully"));
});

// =============================================================
// GET ALL APPROVED BLOGS (admin)
// =============================================================
export const getApprovedBlogs = asyncHandler(async (req, res) => {
  const blogs = await Blog.find({ status: "approved", deleted: false })
    .populate("author", "userName userEmail");

  return res
    .status(200)
    .json(new ApiResponse(200, blogs, "Approved blogs fetched"));
});

// =============================================================
// GET ALL BLOGS (admin)
// =============================================================
export const getAllBlogsAdmin = asyncHandler(async (req, res) => {
  const blogs = await Blog.find({ deleted: false })
    .populate("author", "userName userEmail");

  return res
    .status(200)
    .json(new ApiResponse(200, blogs, "All blogs fetched"));
});
