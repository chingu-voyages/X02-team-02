import { Router } from "express";
import { requireAuth } from "../auth/session-middleware.js";
import {
  createQuestion,
  loadQuestions,
  loadQuestion,
  loadQuestionReview,
  editQuestionDuringReview,
} from "./question-handlers.js";

const questionRoutes = Router();

// Accessible to all authenticated users.
questionRoutes.get("/", requireAuth, loadQuestions);
questionRoutes.post("/create", requireAuth, createQuestion);

// Question review and editing.
questionRoutes.get(
  "/:questionId/review",
  requireAuth,
  loadQuestionReview,
);

questionRoutes.patch(
  "/:questionId/review",
  requireAuth,
  editQuestionDuringReview,
);

// Keep the general question detail route after the more specific routes.
questionRoutes.get("/:questionId", requireAuth, loadQuestion);

export default questionRoutes;
