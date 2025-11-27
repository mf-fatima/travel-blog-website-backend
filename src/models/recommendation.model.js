import mongoose from "mongoose";

const recommendationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    viewedBlogs: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Blog",
    }],
    likedBlogs: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Blog",
    }],
    bookmarkedBlogs: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Blog",
    }],
    lastActive: {
        type: Date,
        default: Date.now,
    }
}, {
    timestamps: true
});

const Recommendation = mongoose.model("Recommendation", recommendationSchema);

export default Recommendation;
