import { Router } from "express";
import {
  createCategory,
  getCategories,
  getCategoryBySlug,
  updateCategory,
  deleteCategory
} from "./category.controller.js";

import { validate } from "../../core/middleware/validate.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../../shared/validators/category.validator.js";

const router = Router();

// CREATE
router.post("/", validate(createCategorySchema), createCategory);

// READ
router.get("/", getCategories);
router.get("/:slug", getCategoryBySlug);

// UPDATE
router.put("/:id", validate(updateCategorySchema), updateCategory);

// DELETE
router.delete("/:id", deleteCategory);

export default router;
