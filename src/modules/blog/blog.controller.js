// src/modules/blog/blog.controller.js
import Blog from "../../models/blog.model.js";
import Category from "../../models/category.model.js";
import { ApiError } from "../../core/utils/api-error.js";
import { ApiResponse } from "../../core/utils/api-response.js";
import { asyncHandler } from "../../core/utils/async-handler.js";
import S3UploadHelper from "../../shared/helpers/s3uploads.js";

// -------------------------------------------------------------
// Parse tags helper
// -------------------------------------------------------------
const parseTags = (tags) => {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags;
  try {
    const parsed = JSON.parse(tags);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {}
  return String(tags).split(",").map(t => t.trim()).filter(Boolean);
};

// ===================================================================
// CREATE BLOG (Instant Publish — No Pending/Approval System)
// ===================================================================
export const createBlog = asyncHandler(async (req, res) => {
  const { title, content, category, tags, metaTitle, metaDescription } = req.body;

  if (!title || !content || !category) {
    throw new ApiError(400, "Title, content and category are required");
  }

  // Check category exists
  const categoryExists = await Category.findById(category);
  if (!categoryExists) throw new ApiError(400, "Invalid category selected");

  let coverImageKey = null;
  let galleryImageKeys = [];

  // Upload cover image
  if (req.files?.coverImage?.length > 0) {
    const uploaded = await S3UploadHelper.uploadFile(
      req.files.coverImage[0],
      "blog-covers"
    );
    coverImageKey = uploaded.key;
  }

  // Upload gallery images
  if (req.files?.images?.length > 0) {
    const uploadedImages = await S3UploadHelper.uploadMultipleFiles(
      req.files.images,
      "blog-gallery"
    );
    galleryImageKeys = uploadedImages.map(file => file.key);
  }

  const blog = await Blog.create({
    title,
    content,
    category,
    tags: parseTags(tags),
    coverImage: coverImageKey,
    images: galleryImageKeys,
    author: req.user._id,
    metaTitle: metaTitle || undefined,
    metaDescription: metaDescription || undefined,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, blog, "Blog post created successfully"));
});

// ===================================================================
// GET ALL BLOGS (Public – No Status Filter)
// ===================================================================
export const getAllBlogs = asyncHandler(async (req, res) => {
  const { q, page = 1, perPage = 20 } = req.query;

  const filter = { deleted: false };

  if (q) filter.$text = { $search: q };

  const skip = (Math.max(1, Number(page)) - 1) * Number(perPage);

  const blogs = await Blog.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(perPage))
    .populate("category", "name slug")
    .populate("author", "userName userEmail");

  const total = await Blog.countDocuments(filter);

  return res.status(200).json(
    new ApiResponse(
      200,
      { blogs, total, page: Number(page), perPage: Number(perPage) },
      "Blogs fetched successfully"
    )
  );
});

// ===================================================================
// GET BLOG BY CATEGORY (No Status Required Now)
// ===================================================================
export const getBlogsByCategory = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;
  const { page = 1, perPage = 20 } = req.query;

  const categoryExists = await Category.findById(categoryId);
  if (!categoryExists) throw new ApiError(404, "Category not found");

  const skip = (Math.max(1, Number(page)) - 1) * Number(perPage);

  const blogs = await Blog.find({
    category: categoryId,
    deleted: false,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(perPage))
    .populate("author", "userName userEmail");

  const total = await Blog.countDocuments({
    category: categoryId,
    deleted: false,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      { blogs, total, page: Number(page), perPage: Number(perPage) },
      "Blogs fetched by category"
    )
  );
});

// ===================================================================
// GET SINGLE BLOG
// ===================================================================
export const getSingleBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const blog = await Blog.findById(id)
    .populate("category", "name slug")
    .populate("author", "userName userEmail");

  if (!blog || blog.deleted) throw new ApiError(404, "Blog not found");

  // Add view
  Blog.findByIdAndUpdate(id, { $inc: { viewsCount: 1 } }).catch(() => {});

  return res
    .status(200)
    .json(new ApiResponse(200, blog, "Blog fetched successfully"));
});

// ===================================================================
// UPDATE BLOG (Author Only)
// ===================================================================
export const updateBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, content, category, tags, removeImages, metaTitle, metaDescription } =
    req.body;

  const blog = await Blog.findById(id);
  if (!blog || blog.deleted) throw new ApiError(404, "Blog not found");

  if (String(blog.author) !== String(req.user._id)) {
    throw new ApiError(403, "You are not authorized to update this blog");
  }

  if (category && String(category) !== String(blog.category)) {
    const categoryExists = await Category.findById(category);
    if (!categoryExists) throw new ApiError(400, "Invalid category selected");
    blog.category = category;
  }

  if (title) blog.title = title;
  if (content) blog.content = content;
  if (tags) blog.tags = parseTags(tags);
  if (metaTitle !== undefined) blog.metaTitle = metaTitle;
  if (metaDescription !== undefined) blog.metaDescription = metaDescription;

  // Replace cover image
  if (req.files?.coverImage?.length > 0) {
    if (blog.coverImage)
      await S3UploadHelper.deleteFile(blog.coverImage).catch(() => {});
    const uploaded = await S3UploadHelper.uploadFile(
      req.files.coverImage[0],
      "blog-covers"
    );
    blog.coverImage = uploaded.key;
  }

  // Remove gallery images
  if (removeImages) {
    const removeList = Array.isArray(removeImages)
      ? removeImages
      : JSON.parse(removeImages || "[]");

    for (const key of removeList)
      await S3UploadHelper.deleteFile(key).catch(() => {});

    blog.images = blog.images.filter((img) => !removeList.includes(img));
  }

  // Add new gallery images
  if (req.files?.images?.length > 0) {
    const uploaded = await S3UploadHelper.uploadMultipleFiles(
      req.files.images,
      "blog-gallery"
    );
    blog.images.push(...uploaded.map((f) => f.key));
  }

  await blog.save();

  return res
    .status(200)
    .json(new ApiResponse(200, blog, "Blog updated successfully"));
});

// ===================================================================
// DELETE BLOG (Author or Admin)
// ===================================================================
export const deleteBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const blog = await Blog.findById(id);
  if (!blog || blog.deleted) throw new ApiError(404, "Blog not found");

  const isAuthor = String(blog.author) === String(req.user._id);
  const isAdmin = req.user?.userRole === "admin";

  if (!isAuthor && !isAdmin)
    throw new ApiError(403, "You are not authorized to delete this blog");

  if (blog.coverImage)
    await S3UploadHelper.deleteFile(blog.coverImage).catch(() => {});

  if (blog.images?.length > 0)
    await S3UploadHelper.deleteMultipleFiles(blog.images).catch(() => {});

  blog.deleted = true;
  await blog.save();

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Blog deleted successfully"));
});
