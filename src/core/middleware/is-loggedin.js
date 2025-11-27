import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import jwt from "jsonwebtoken";

const isLoggedIn = asyncHandler(async (req, res, next) => {
  // Check token from cookies or Authorization header
  const accessToken =
    req.cookies?.userAccessToken ||
    req.cookies?.adminAccessToken ||
    req.headers.authorization?.split(" ")[1]; // Bearer token

  if (!accessToken) {
    throw new ApiError(401, "Unauthorized — access token missing");
  }

  try {
    // Verify JWT
    const decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);

    // Attach user info to request
    req.user = decoded;

    // Optional: identify role
    if (req.cookies?.adminAccessToken) req.userRole = "admin";
    else if (req.cookies?.userAccessToken) req.userRole = "user";
    else req.userRole = decoded.role || "unknown";

    next();
  } catch (error) {
    console.error("Token verification failed:", error.message);
    throw new ApiError(401, "Invalid or expired token");
  }
});

export { isLoggedIn };
