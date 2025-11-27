import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const userSchema = new mongoose.Schema(
    {
        userName: {
            type: String,
            required: true,
        },
        userEmail: {
            type: String,
            required: true,
            unique: true,
        },
        userPassword: {
            type: String,
            required: true,
        },
        // userRole: {
        //     type: String,
        //     enum: ["admin", "user"],
        //     default: "user",
        // },

    

        userAddress: {
            type: String,
        },

        profileImage: {
            type: String,
            default: null,
        },

        // 🔹 For login cookies
        userRefreshToken: {
            type: String,
            default: null,
        },

        // 🔹 For email verification
        userIsVerified: {
            type: Boolean,
            default: false,
        },
        userVerificationToken: String,
        userVerificationTokenExpiry: Date,

        // 🔹 For forgot password
        userPasswordResetToken: String,
        userPasswordExpirationDate: Date,
    },
    {
        timestamps: true,
    }
);

// ----------------------------
// 🔹 HASH PASSWORD BEFORE SAVE
// ----------------------------
userSchema.pre("save", async function (next) {
    if (!this.isModified("userPassword")) return next();

    this.userPassword = await bcrypt.hash(this.userPassword, 10);
    next();
});

// ----------------------------
// 🔹 CHECK PASSWORD
// ----------------------------
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.userPassword);
};

// ----------------------------
// 🔹 ACCESS TOKEN (short lived)
// ----------------------------
userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            userEmail: this.userEmail,
            userName: this.userName,
            userRole: this.userRole,
        },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
    );
};

// ----------------------------
// 🔹 REFRESH TOKEN (long lived)
// ----------------------------
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        { _id: this._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
    );
};

// ----------------------------
// 🔹 TEMPORARY TOKEN (verify + reset)
// ----------------------------
userSchema.methods.generateTemporaryToken = function () {
    const unHashedToken = crypto.randomBytes(20).toString("hex");

    const hashedToken = crypto
        .createHash("sha256")
        .update(unHashedToken)
        .digest("hex");

    const tokenExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes

    return { unHashedToken, hashedToken, tokenExpiry };
};

const User = mongoose.model("User", userSchema);

export default User;
