import Router from "express"
import { upload } from "../../core/middleware/multer.js";
import {
  getAllUsers,
  //createUser,
  updateUser,
  updateProfileImage,
  getUserProfile,
  //deleteUser,
  //deleteProfileImage,
  //deleteUser

} from "../../modules/user/user.controller.js";
const userRouter = Router()
// 📍 Get all users
userRouter.get("/all-users", getAllUsers)
// 📍 Get single user profile
userRouter.get("/:userId", getUserProfile);

// 📍 Update user info
userRouter.put("/update/:id", updateUser);

// 📍 Update profile image
 userRouter.put("/:userId/profile-image", upload.single("profileImage"), updateProfileImage);

 // 📍 Delete profile image
// userRouter.delete("/:userId/profile-image", deleteProfileImage);

// 📍 Delete user + related data
// userRouter.delete("/delete/:id", deleteUser);

export default userRouter