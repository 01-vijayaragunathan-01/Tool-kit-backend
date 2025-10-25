// controllers/ratingController.js
import Rating from "../models/Rating.js";
import Tool from "../models/Tool.js";

// 🧩 @desc   Add or update a rating for a tool
// 🛣️ @route  POST /api/ratings/:toolId
// 🔒 @access Private
export const rateTool = async (req, res) => {
  try {
    const { stars } = req.body;
    const { toolId } = req.params;

    if (!stars || stars < 1 || stars > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const tool = await Tool.findById(toolId);
    if (!tool) return res.status(404).json({ message: "Tool not found" });

    // Check if user already rated this tool
    const existing = await Rating.findOne({ tool: toolId, user: req.user._id });

    if (existing) {
      existing.stars = stars;
      await existing.save();
    } else {
      await Rating.create({
        tool: toolId,
        user: req.user._id,
        stars,
      });
    }

    // Update tool average rating
    const ratings = await Rating.find({ tool: toolId });
    const avgRating =
      ratings.reduce((acc, r) => acc + r.stars, 0) / ratings.length;

    tool.averageRating = avgRating.toFixed(1);
    tool.ratingCount = ratings.length;
    await tool.save();

    res.status(200).json({
      message: "Rating submitted successfully",
      averageRating: tool.averageRating,
      ratingCount: tool.ratingCount,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "You already rated this tool" });
    }
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 🧩 @desc   Get all ratings for a tool
// 🛣️ @route  GET /api/ratings/:toolId
// 🔒 @access Public
export const getToolRatings = async (req, res) => {
  try {
    const { toolId } = req.params;
    const ratings = await Rating.find({ tool: toolId })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(ratings);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 🧩 @desc   Delete a rating (admin or rating owner)
// 🛣️ @route  DELETE /api/ratings/:id
// 🔒 @access Private/Admin
export const deleteRating = async (req, res) => {
  try {
    const rating = await Rating.findById(req.params.id);
    if (!rating) return res.status(404).json({ message: "Rating not found" });

    if (
      rating.user.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const toolId = rating.tool;
    await rating.deleteOne();

    // Update tool average rating after deletion
    const remainingRatings = await Rating.find({ tool: toolId });
    const avgRating =
      remainingRatings.length > 0
        ? remainingRatings.reduce((acc, r) => acc + r.stars, 0) /
          remainingRatings.length
        : 0;

    const tool = await Tool.findById(toolId);
    if (tool) {
      tool.averageRating = avgRating.toFixed(1);
      tool.ratingCount = remainingRatings.length;
      await tool.save();
    }

    res.status(200).json({ message: "Rating deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
