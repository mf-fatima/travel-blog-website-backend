// src/modules/blog/blog.model.js
import mongoose from "mongoose";
import slugify from "slugify";

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    content: {
      type: String,
      required: true,
    },

    coverImage: {
      type: String,
      default: null,
    },

    images: [
      {
        type: String,
      }
    ],

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    tags: [
      {
        type: String,
        trim: true,
      }
    ],

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    likesCount: {
      type: Number,
      default: 0,
    },

    viewsCount: {
      type: Number,
      default: 0,
    },

    // 🚀 Removed approval workflow completely
    // NO status field

    metaTitle: {
      type: String,
      trim: true,
    },

    metaDescription: {
      type: String,
      trim: true,
    },

    // Soft delete
    deleted: {
      type: Boolean,
      default: false,
    }
  },
  { timestamps: true }
);

// Auto-generate slug from title if missing
blogSchema.pre("validate", function (next) {
  if (this.title && !this.slug) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  next();
});

// Text search (title + content + tags)
blogSchema.index({
  title: "text",
  content: "text",
  tags: "text",
  metaTitle: "text",
  metaDescription: "text",
});

const Blog = mongoose.model("Blog", blogSchema);
export default Blog;
