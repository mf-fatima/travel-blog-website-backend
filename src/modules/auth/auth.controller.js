import { asyncHandler } from "../../core/utils/async-handler.js";
import S3UploadHelper from "../../shared/helpers/s3uploads.js";
import User from "../../models/User.model.js";
import { ApiError } from "../../core/utils/api-error.js";
import { ApiResponse } from "../../core/utils/api-response.js";
import { userForgotPasswordMailBody, userVerificationMailBody } from "../../shared/constants/mail.constant.js";
import { mailTransporter } from "../../shared/helpers/mail.helper.js";
import { storeAccessToken, storeLoginCookies } from "../../shared/helpers/cookies.helper.js";
import crypto from "crypto";


const registerUser = asyncHandler(async (req, res) => {
    const { userName, userEmail, userPassword, userAddress } = req.body;

    // 🔹 Check if user already exists
    const existingUser = await User.findOne({ userEmail });
    if (existingUser) {
        throw new ApiError(400, "User already exists");
    }

    // 🔹 Handle profile image upload (if provided)
    let profileImageKey = null;
    if (req.file) {
        try {
            const uploadResult = await S3UploadHelper.uploadFile(req.file, "user-profiles");
            profileImageKey = uploadResult.key; // store S3 key for later retrieval
        } catch (error) {
            console.error("S3 Upload Error:", error);
            throw new ApiError(500, "Profile image upload failed");
        }
    }

    // 🔹 Create new user document
    const user = await User.create({
        userName,
        userEmail,
        userPassword,
        userAddress,
        profileImage: profileImageKey || null // ✅ fix: defined even if null
    });

    if (!user) {
        throw new ApiError(400, "User not Created");
    }

    // 🔹 Generate and store email verification token
    const { unHashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.userVerificationToken = hashedToken;
    user.userVerificationTokenExpiry = tokenExpiry;
    await user.save();

    // 🔹 Create verification email link
    const userVerificationEmailLink = `${process.env.BASE_URL}/api/v1/auth/verify/${unHashedToken}`;


// 🔥 Debug logs — paste these 3 lines
console.log("🔍 BASE_URL =>", process.env.BASE_URL);
console.log("🔍 Unhashed token =>", unHashedToken);
console.log("🔍 Final verification URL =>", userVerificationEmailLink);

    // 🔹 Send verification email
    await mailTransporter.sendMail({
        from: process.env.MAILTRAP_SENDEREMAIL,
        to: userEmail,
        subject: "Verify your email",
        html: userVerificationMailBody(userName, userVerificationEmailLink),
    });

    // 🔹 Prepare API response
    const response = {
        userName: user.userName,
        userEmail: user.userEmail,
        phoneNumber: user.phoneNumber,
        userAddress: user.userAddress,
        profileImage: profileImageKey
            ? `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${profileImageKey}`
            : null
    };

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                response,
                "User created successfully"
            )
        );
});


const logInUser = asyncHandler(async (req, res) => {
    const { userEmail, userPassword } = req.body;
    const user = await User.findOne({ userEmail });
    if (!user) {
        throw new ApiError(400, "User not found");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(userPassword);
    if (!isPasswordCorrect) {
        throw new ApiError(400, "Invalid password");
    }

    if (!user.userIsVerified) {
        throw new ApiError(400, "User not verified");
    }

    const accessToken = await user.generateAccessToken();
    const refreshToken = await user.generateRefreshToken();

    storeLoginCookies(res, accessToken, refreshToken, "user");

    user.userRefreshToken = refreshToken;
    await user.save();

    const response = {
        user: {
            userName: user.userName,
            userEmail: user.userEmail,
            phoneNumber: user.phoneNumber,
            profileImage: user.profileImage || null
        },
        tokens: {
            accessToken,
            refreshToken
        }
    };

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                response,
                "User logged in successfully"
            )
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    const userId = req.user?._id;

    if (!userId) {
        throw new ApiError(401, "User not authenticated");
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    user.userRefreshToken = null;
    await user.save();

    res.clearCookie("accessToken", {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    });

    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const verifyUserMail = asyncHandler(async (req, res) => {
    const { token } = req.params;

    if (!token) {
        return res.status(400).send(`
            <h2 style="color:red;text-align:center;margin-top:40px;">
                Token not found!
            </h2>
        `);
    }

    const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const user = await User.findOne({
        userVerificationToken: hashedToken,
        userVerificationTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
        return res.status(400).send(`
            <h2 style="color:red;text-align:center;margin-top:40px;">
                Invalid or expired verification link.
            </h2>
        `);
    }

    // Mark user verified
    user.userIsVerified = true;
    user.userVerificationToken = null;
    user.userVerificationTokenExpiry = null;
    await user.save();

    // 🎉 Show HTML success page instead of JSON
    return res.send(`
        <div style="font-family:Arial;text-align:center;margin-top:50px;">
            <h2 style="color:green;"> Email Verified Successfully!</h2>
            <p>You can now close this page and login.</p>
        </div>
    `);
});


const getAccessToken = asyncHandler(async (req, res) => {
    const { userRefreshToken } = req.cookies;
    if (!userRefreshToken) throw new ApiError(400, "Refresh token not found");

    const user = await User.findOne({ userRefreshToken });
    if (!user) throw new ApiError(400, "Invalid refresh token");

    const accessToken = await user.generateAccessToken();

    await storeAccessToken(res, accessToken, "user");

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                { accessToken },
                "User access token generated successfully"
            )
        );
});

const forgotPasswordMail = asyncHandler(async (req, res) => {
    const { userEmail } = req.body;

    const user = await User.findOne({ userEmail });
    if (!user) {
        throw new ApiError(400, "User not found");
    }

    const { unHashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();

    user.userPasswordResetToken = hashedToken;
    user.userPasswordExpirationDate = tokenExpiry;
    await user.save();

    const userPasswordResetLink = `${process.env.BASE_URL}/api/v1/auth/reset-password/${unHashedToken}`;

    await mailTransporter.sendMail({
        from: process.env.MAILTRAP_SENDEREMAIL,
        to: userEmail,
        subject: "Reset your password",
        html: userForgotPasswordMailBody(user.userName, userPasswordResetLink),
    });

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                { userPasswordResetLink },
                "Password reset link sent successfully"
            )
        );
});

const resetPassword = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { userPassword } = req.body;

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
        userPasswordResetToken: hashedToken,
        userPasswordExpirationDate: { $gt: Date.now() },
    });

    if (!user) {
        throw new ApiError(400, "Invalid or expired password reset token");
    }

    user.userPassword = userPassword;
    user.userPasswordResetToken = null;
    user.userPasswordExpirationDate = null;
    await user.save();

    return res
        .status(201)
        .json(new ApiResponse(201, {}, "Password reset successfully"));
});

export { registerUser, logInUser, logoutUser, verifyUserMail, getAccessToken, forgotPasswordMail, resetPassword };