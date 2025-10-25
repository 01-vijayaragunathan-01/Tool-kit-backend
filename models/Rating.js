// models/Rating.js
import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema(
  {
    tool: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tool",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    stars: {
      type: Number,
      required: true,
      min: [1, "Minimum rating is 1 star"],
      max: [5, "Maximum rating is 5 stars"],
    },
  },
  { timestamps: true }
);

// Ensure unique rating per user per tool
ratingSchema.index({ tool: 1, user: 1 }, { unique: true });

const Rating = mongoose.model("Rating", ratingSchema);
export default Rating;
