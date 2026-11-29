import { Router } from "express";
import { requireAuth } from "../auth/session-middleware.js";
import {
  createQuestion,
  loadQuestions,
  loadQuestion,
} from "./question-handlers.js";

const questionRoutes = Router();

// Accessible to all authenticated users.
questionRoutes.get("/", requireAuth, loadQuestions);
questionRoutes.post("/create", requireAuth, createQuestion);
questionRoutes.get("/:questionId", requireAuth, loadQuestion);

export default questionRoutes;
