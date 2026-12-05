import { Router } from "express";
import { requireAuth } from "../auth/session-middleware.js";
import {
  createQuestion,
  loadQuestions,
  loadQuestion,
  loadQuestionReview,
} from "./question-handlers.js";

const questionRoutes = Router();

// Accessible to all authenticated users.
questionRoutes.get("/", requireAuth, loadQuestions);
questionRoutes.post("/create", requireAuth, createQuestion);

// Keep the more specific review route alongside the question detail route.
questionRoutes.get(
  "/:questionId/review",
  requireAuth,
  loadQuestionReview,
);
questionRoutes.get("/:questionId", requireAuth, loadQuestion);

export default questionRoutes;
