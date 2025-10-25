// routes/toolRoutes.js
import express from "express";
import {
  getAllTools,
  getToolById,
  createTool,
  updateTool,
  deleteTool,
  addRating,
  addComment,
  deleteComment,
} from "../controllers/toolController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getAllTools);
router.get("/:id", getToolById);

// Protected routes
router.post("/", protect, createTool);
router.put("/:id", protect, updateTool);
router.delete("/:id", protect, deleteTool);
router.post("/:id/rating", protect, addRating);
router.post("/:id/comment", protect, addComment);
router.delete("/:id/comment/:commentId", protect, deleteComment);

export default router;