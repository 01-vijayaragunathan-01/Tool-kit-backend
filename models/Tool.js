// models/Tool.js
import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: [true, "Comment text is required"],
      trim: true,
      maxlength: [500, "Comment cannot exceed 500 characters"],
    },
  },
  { timestamps: true }
);

const ratingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
});

const toolSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tool name is required"],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "Language Model",
        "Image Generation",
        "Video Editing",
        "Code Assistant",
        "Content Writing",
        "Design Tool",
        "Audio Tool",
        "Productivity",
        "Other",
      ],
    },
    toolType: {
      type: String,
      required: [true, "Tool type is required"],
      enum: ["AI Tool", "Normal Tool"],
      default: "AI Tool",
    },
    websiteUrl: {
      type: String,
      required: [true, "Website URL is required"],
      trim: true,
    },
    imageUrl: {
      type: String,
      default: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=300&fit=crop",
    },
    keyFeatures: [
      {
        type: String,
        trim: true,
      },
    ],
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: {
      type: String,
      required: true,
    },
    ratings: [ratingSchema],
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
    comments: [commentSchema],
    isApproved: {
      type: Boolean,
      default: true, // Auto-approve for now, can be changed to false for admin approval
    },
  },
  {
    timestamps: true,
  }
);

// Index for search
toolSchema.index({ name: "text", description: "text", tags: "text" });

// Calculate average rating before saving
toolSchema.pre("save", function (next) {
  if (this.ratings.length > 0) {
    const sum = this.ratings.reduce((acc, item) => acc + item.rating, 0);
    this.averageRating = (sum / this.ratings.length).toFixed(1);
    this.totalRatings = this.ratings.length;
  }
  next();
});

const Tool = mongoose.model("Tool", toolSchema);

export default Tool;