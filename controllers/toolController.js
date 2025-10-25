// controllers/toolController.js
import Tool from "../models/Tool.js";

// @desc    Get all tools
// @route   GET /api/tools
// @access  Public
export const getAllTools = async (req, res) => {
  try {
    const { search, category, toolType, sort } = req.query;

    // Build query
    let query = { isApproved: true };

    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Filter by tool type (AI Tool or Normal Tool)
    if (toolType) {
      query.toolType = toolType;
    }

    // Sort options
    let sortOptions = {};
    if (sort === "rating") {
      sortOptions = { averageRating: -1 };
    } else if (sort === "newest") {
      sortOptions = { createdAt: -1 };
    } else if (sort === "oldest") {
      sortOptions = { createdAt: 1 };
    } else {
      sortOptions = { createdAt: -1 };
    }

    const tools = await Tool.find(query)
      .sort(sortOptions)
      .populate("createdBy", "name email");

    res.status(200).json({
      success: true,
      count: tools.length,
      tools,
    });
  } catch (error) {
    console.error("Get all tools error:", error);
    res.status(500).json({
      success: false,
      message: "Server error fetching tools",
    });
  }
};

// @desc    Get single tool by ID
// @route   GET /api/tools/:id
// @access  Public
export const getToolById = async (req, res) => {
  try {
    const tool = await Tool.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("comments.user", "name")
      .populate("ratings.user", "name");

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    // Convert tool to object and ensure createdBy is a string
    const toolObject = tool.toObject();
    toolObject.createdBy = toolObject.createdBy._id.toString();

    res.status(200).json({
      success: true,
      tool: toolObject,
    });
  } catch (error) {
    console.error("Get tool by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Server error fetching tool",
    });
  }
};

// @desc    Create new tool
// @route   POST /api/tools
// @access  Private
export const createTool = async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      toolType,
      websiteUrl,
      imageUrl,
      keyFeatures,
      tags,
    } = req.body;

    // Validation
    if (!name || !description || !category || !toolType || !websiteUrl) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    // Check if tool already exists
    const toolExists = await Tool.findOne({ name });
    if (toolExists) {
      return res.status(400).json({
        success: false,
        message: "A tool with this name already exists",
      });
    }

    // Create tool
    const tool = await Tool.create({
      name,
      description,
      category,
      toolType,
      websiteUrl,
      imageUrl: imageUrl || "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=300&fit=crop",
      keyFeatures: keyFeatures || [],
      tags: tags || [],
      createdBy: req.user.id,
      createdByName: req.user.name,
    });

    res.status(201).json({
      success: true,
      message: "Tool created successfully",
      tool,
    });
  } catch (error) {
    console.error("Create tool error:", error);
    res.status(500).json({
      success: false,
      message: "Server error creating tool",
    });
  }
};

// @desc    Update tool
// @route   PUT /api/tools/:id
// @access  Private (Only creator or admin)
export const updateTool = async (req, res) => {
  try {
    const tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    // Check if user is the creator or admin
    if (tool.createdBy.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this tool",
      });
    }

    const updatedTool = await Tool.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: "Tool updated successfully",
      tool: updatedTool,
    });
  } catch (error) {
    console.error("Update tool error:", error);
    res.status(500).json({
      success: false,
      message: "Server error updating tool",
    });
  }
};

// @desc    Delete tool
// @route   DELETE /api/tools/:id
// @access  Private (Only creator or admin)
export const deleteTool = async (req, res) => {
  try {
    const tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    // Check if user is the creator or admin
    if (tool.createdBy.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this tool",
      });
    }

    await Tool.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Tool deleted successfully",
    });
  } catch (error) {
    console.error("Delete tool error:", error);
    res.status(500).json({
      success: false,
      message: "Server error deleting tool",
    });
  }
};

// @desc    Add rating to tool
// @route   POST /api/tools/:id/rating
// @access  Private
export const addRating = async (req, res) => {
  try {
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rating between 1 and 5",
      });
    }

    const tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    // Check if user already rated
    const existingRatingIndex = tool.ratings.findIndex(
      (r) => r.user.toString() === req.user.id
    );

    if (existingRatingIndex !== -1) {
      // Update existing rating
      tool.ratings[existingRatingIndex].rating = rating;
    } else {
      // Add new rating
      tool.ratings.push({
        user: req.user.id,
        rating,
      });
    }

    await tool.save();

    res.status(200).json({
      success: true,
      message: "Rating added successfully",
      averageRating: tool.averageRating,
      totalRatings: tool.totalRatings,
    });
  } catch (error) {
    console.error("Add rating error:", error);
    res.status(500).json({
      success: false,
      message: "Server error adding rating",
    });
  }
};

// @desc    Add comment to tool
// @route   POST /api/tools/:id/comment
// @access  Private
export const addComment = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Comment text is required",
      });
    }

    const tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    tool.comments.push({
      user: req.user.id,
      userName: req.user.name,
      text: text.trim(),
    });

    await tool.save();

    // Populate the newly added comment
    const updatedTool = await Tool.findById(req.params.id)
      .populate("comments.user", "name");

    res.status(200).json({
      success: true,
      message: "Comment added successfully",
      comment: updatedTool.comments[updatedTool.comments.length - 1],
    });
  } catch (error) {
    console.error("Add comment error:", error);
    res.status(500).json({
      success: false,
      message: "Server error adding comment",
    });
  }
};

// @desc    Delete comment
// @route   DELETE /api/tools/:id/comment/:commentId
// @access  Private (Only comment creator or admin)
export const deleteComment = async (req, res) => {
  try {
    const tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: "Tool not found",
      });
    }

    const comment = tool.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    // Check if user is the comment creator or admin
    if (comment.user.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this comment",
      });
    }

    comment.deleteOne();
    await tool.save();

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    console.error("Delete comment error:", error);
    res.status(500).json({
      success: false,
      message: "Server error deleting comment",
    });
  }
};