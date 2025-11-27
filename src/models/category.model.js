import mongoose from "mongoose";
import slugify from "slugify";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    }
  },
  { timestamps: true }
);

// 🔥 Auto-generate slug if missing or name is changed
categorySchema.pre("validate", function (next) {
  if (this.name && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

// Text index for searching categories
categorySchema.index({ name: "text", description: "text" });

const Category = mongoose.model("Category", categorySchema);
export default Category;
