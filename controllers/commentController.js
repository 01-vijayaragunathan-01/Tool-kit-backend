// controllers/commentController.js
import Comment from "../models/Comment.js";
import Tool from "../models/Tool.js";

// 🧩 @desc   Add comment & rating to a tool
// 🛣️ @route  POST /api/comments/:toolId
// 🔒 @access Private
export const addComment = async (req, res) => {
  try {
    const { text, rating } = req.body;
    const { toolId } = req.params;

    if (!text || !rating) {
      return res.status(400).json({ message: "Comment text and rating are required" });
    }

    const tool = await Tool.findById(toolId);
    if (!tool) return res.status(404).json({ message: "Tool not found" });

    const comment = new Comment({
      tool: toolId,
      user: req.user._id,
      text,
      rating,
    });

    await comment.save();

    // Update average rating
    const comments = await Comment.find({ tool: toolId });
    const avgRating =
      comments.reduce((acc, c) => acc + c.rating, 0) / comments.length;

    tool.averageRating = avgRating.toFixed(1);
    await tool.save();

    res.status(201).json({
      message: "Comment added successfully",
      comment,
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 🧩 @desc   Get all comments for a tool
// 🛣️ @route  GET /api/comments/:toolId
// 🔒 @access Public
export const getComments = async (req, res) => {
  try {
    const { toolId } = req.params;
    const comments = await Comment.find({ tool: toolId, isApproved: true })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 🧩 @desc   Delete a comment (admin or comment owner)
// 🛣️ @route  DELETE /api/comments/:id
// 🔒 @access Private/Admin
export const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    // Only owner or admin can delete
    if (
      comment.user.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Not authorized to delete this comment" });
    }

    await comment.deleteOne();

    // Recalculate average rating
    const remainingComments = await Comment.find({ tool: comment.tool });
    const avgRating =
      remainingComments.length > 0
        ? remainingComments.reduce((acc, c) => acc + c.rating, 0) / remainingComments.length
        : 0;

    const tool = await Tool.findById(comment.tool);
    if (tool) {
      tool.averageRating = avgRating.toFixed(1);
      await tool.save();
    }

    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 🧩 @desc   Get all comments pending approval (admin)
// 🛣️ @route  GET /api/comments/pending
// 🔒 @access Admin
export const getPendingComments = async (req, res) => {
  try {
    const comments = await Comment.find({ isApproved: false })
      .populate("user", "name email")
      .populate("tool", "name");
    res.status(200).json(comments);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 🧩 @desc   Approve comment (admin)
// 🛣️ @route  PUT /api/comments/approve/:id
// 🔒 @access Admin
export const approveComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    comment.isApproved = true;
    await comment.save();
    res.status(200).json({ message: "Comment approved successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};