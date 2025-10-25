// routes/commentRoutes.js
import express from "express";
import {
  addComment,
  getComments,
  deleteComment,
  getPendingComments,
  approveComment,
} from "../controllers/commentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Public
router.get("/:toolId", getComments);

// Private
router.post("/:toolId", protect, addComment);
router.delete("/:id", protect, deleteComment);

// Admin
router.get("/pending/list", protect, adminOnly, getPendingComments);
router.put("/approve/:id", protect, adminOnly, approveComment);

export default router;
