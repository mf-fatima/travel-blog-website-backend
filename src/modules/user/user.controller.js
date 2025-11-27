import { ApiError } from "../../core/utils/api-error.js";
import { ApiResponse } from "../../core/utils/api-response.js";
import { asyncHandler } from "../../core/utils/async-handler.js";

import S3UploadHelper from "../../shared/helpers/s3uploads.js";
import User from "../../models/User.model.js";

// ------------------------------
// 📍 Get All Users
// ------------------------------
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-userPassword -userRefreshToken");

  if (!users || users.length === 0)
    throw new ApiError(404, "No users found");

  const usersWithImages = await Promise.all(
    users.map(async (user) => {
      const obj = user.toObject();

      if (obj.profileImage) {
        try {
          obj.profileImageUrl = await S3UploadHelper.getSignedUrl(obj.profileImage);
        } catch {
          obj.profileImageUrl = null;
        }
      }
      return obj;
    })
  );

  return res
    .status(200)
    .json(new ApiResponse(200, usersWithImages, "Users retrieved successfully"));
});

// ------------------------------
// 📍 Update User Info
// ------------------------------
export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Allow only updatable fields
  const allowedUpdates = ["userName", "userAddress"];
  const updates = {};

  for (let key of allowedUpdates) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const user = await User.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).select("-userPassword -userRefreshToken");

  if (!user) throw new ApiError(404, "User not found");

  return res
    .status(200)
    .json(new ApiResponse(200, user, "User updated successfully"));
});

// ------------------------------
// 📍 Update Profile Image
// ------------------------------
export const updateProfileImage = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!req.file)
    throw new ApiError(400, "Profile image file is required");

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  // Delete old image from S3
  if (user.profileImage) {
    await S3UploadHelper.deleteFile(user.profileImage).catch(() => {});
  }

  // Upload new image
  const uploadResult = await S3UploadHelper.uploadFile(
    req.file,
    "user-profiles"
  );

  user.profileImage = uploadResult.key;
  await user.save();

  const profileImageUrl = await S3UploadHelper.getSignedUrl(uploadResult.key);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { profileImageUrl },
        "Profile image updated successfully"
      )
    );
});

// ------------------------------
// 📍 Get User Profile
// ------------------------------
export const getUserProfile = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findById(userId).select(
    "-userPassword -userRefreshToken"
  );

  if (!user) throw new ApiError(404, "User not found");

  const obj = user.toObject();

  if (obj.profileImage) {
    obj.profileImageUrl = await S3UploadHelper.getSignedUrl(obj.profileImage).catch(
      () => null
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, obj, "User profile retrieved successfully"));
});
