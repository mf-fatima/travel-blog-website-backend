import jwt from "jsonwebtoken";
import { ApiError } from "../utils/api-error.js";

export const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Unauthorized - Token missing");
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    if (!decoded) {
      throw new ApiError(401, "Invalid token");
    }

    req.user = decoded;  
    next();
  } catch (error) {
    next(error);
  }
};

// 🔒 Admin check middleware
export const isAdmin = (req, res, next) => {
  if (req.user?.userRole !== "admin") {
    return next(new ApiError(403, "Access denied – Admin only"));
  }
  next();
};
