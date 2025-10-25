// routes/ratingRoutes.js
import express from "express";
import {
  rateTool,
  getToolRatings,
  deleteRating,
} from "../controllers/ratingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public route
router.get("/:toolId", getToolRatings);

// Private route
router.post("/:toolId", protect, rateTool);
router.delete("/:id", protect, deleteRating);

export default router;
