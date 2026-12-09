import type { Request, Response } from "express";
import { prisma } from "../../db/prisma.js";
import { validateCreateQuestion } from "./question-validation.js";
import {
  attemptIdSchema,
  editQuestionSchema,
  reviewQuestionSchema,
  type QuestionDetail,
} from "@x02/shared";

const QUESTION_STATUSES = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "FLAGGED",
] as const;

type QueryStatus = (typeof QUESTION_STATUSES)[number];

function isQuestionStatus(value: string): value is QueryStatus {
  return QUESTION_STATUSES.includes(value as QueryStatus);
}

/**
 * Admins and Question Managers can review questions from any author.
 * All other roles are restricted to their own questions.
 */
const canReview = (role: string): boolean =>
  role === "ADMIN" || role === "QUESTION_MANAGER";

export async function createQuestion(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = req.user;

  if (user.status === "BLOCKED") {
    res.status(403).json({
      message: "Blocked users cannot submit questions.",
    });
    return;
  }

  const validation = validateCreateQuestion(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "Validation failed.",
      fieldErrors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const { answerType, content, answerKey, category, difficulty } =
    validation.data;

  try {
    const existing = await prisma.question.findFirst({
      where: { category: { equals: category, mode: "insensitive" } },
      select: { category: true },
      orderBy: { createdAt: "asc" },
    });
    const question = await prisma.question.create({
      data: {
        answerType,
        content,
        answerKey,
        category: existing?.category ?? category,
        difficulty,
        reviewStatus: "PENDING",
        authorId: user.id,
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        answerType: true,
        content: true,
        category: true,
        difficulty: true,
        reviewStatus: true,
        authorId: true,
      },
    });

    res.status(201).json({
      message: "Question submitted for review.",
      question,
    });
  } catch (error) {
    console.error("Failed to create question:", error);

    res.status(500).json({
      message: "An error occurred while creating the question.",
    });
  }
}

export async function loadQuestions(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = req.user;

  if (user.status === "BLOCKED") {
    res.status(403).json({
      error: "Blocked users cannot view questions.",
    });
    return;
  }

  const DEFAULT_PAGE = 1;
  const DEFAULT_LIMIT = 20;
  const MAX_LIMIT = 100;

  const parseQueryNumber = (
    value: unknown,
    defaultValue: number,
  ): number | null => {
    if (value === undefined) return defaultValue;

    if (typeof value !== "string" || value.trim() === "") {
      return null;
    }

    const parsed = Number(value);

    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  };

  const page = parseQueryNumber(req.query?.page, DEFAULT_PAGE);
  const limit = parseQueryNumber(req.query?.limit, DEFAULT_LIMIT);
  const rawStatus = req.query?.status;

  const validStatus =
    rawStatus === undefined ||
    (typeof rawStatus === "string" && isQuestionStatus(rawStatus));

  if (page === null || limit === null || limit > MAX_LIMIT || !validStatus) {
    res.status(400).json({
      error: "Invalid pagination or filter parameters.",
    });
    return;
  }

  const status = typeof rawStatus === "string" ? rawStatus : undefined;

  const skip = (page - 1) * limit;

  const baseWhere = canReview(user.role) ? {} : { authorId: user.id };

  const where = {
    ...baseWhere,
    ...(status ? { reviewStatus: status } : {}),
  };

  try {
    const [questions, total, groupedCounts] = await Promise.all([
      prisma.question.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip,
        take: limit,
        select: {
          id: true,
          createdAt: true,
          updatedAt: true,
          answerType: true,
          content: true,
          category: true,
          difficulty: true,
          reviewStatus: true,
          authorId: true,
          author: { select: { username: true } },
        },
      }),

      prisma.question.count({ where }),

      prisma.question.groupBy({
        by: ["reviewStatus"],
        where: baseWhere,
        _count: { _all: true },
      }),
    ]);

    const statusCounts: Record<QueryStatus, number> = {
      DRAFT: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      FLAGGED: 0,
    };

    groupedCounts.forEach((item) => {
      statusCounts[item.reviewStatus] = item._count._all;
    });

    res.status(200).json({
      questions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      statusCounts,
    });
  } catch (error) {
    console.error("Failed to load questions:", error);

    res.status(500).json({
      message: "An error occurred while loading questions.",
    });
  }
}

export async function loadQuestion(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = req.user;

  if (user.status === "BLOCKED") {
    res.status(403).json({
      error: "Blocked users cannot view questions.",
    });
    return;
  }

  const questionId = attemptIdSchema.safeParse(req.params.questionId);

  if (!questionId.success) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  try {
    const question = await prisma.question.findFirst({
      where: {
        id: questionId.data,
        ...(!canReview(user.role) ? { authorId: user.id } : {}),
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        answerType: true,
        content: true,
        answerKey: true,
        category: true,
        difficulty: true,
        reviewStatus: true,
        author: { select: { username: true } },
      },
    });

    if (!question) {
      res.status(404).json({ error: "Question not found." });
      return;
    }

    const detail = {
      id: question.id,
      createdAt: question.createdAt.toISOString(),
      updatedAt: question.updatedAt.toISOString(),
      reviewStatus: question.reviewStatus,
      author: question.author,
      answerType: question.answerType,
      content: question.content,
      answerKey: question.answerKey,
      category: question.category,
      difficulty: question.difficulty ?? undefined,
    } as QuestionDetail;

    res.status(200).json({ question: detail });
  } catch (error) {
    console.error("Failed to load question:", error);

    res.status(500).json({
      error: "An error occurred while loading a question.",
    });
  }
}

/**
 * Loads a question for review.
 *
 * Admins and Question Managers can access questions from any author and
 * receive the additional review and edit metadata.
 *
 * Learners can access only their own questions and do not receive the
 * privileged review metadata.
 */
export async function loadQuestionReview(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = req.user;

  if (user.status === "BLOCKED") {
    res.status(403).json({
      error: "Blocked users cannot view questions.",
    });
    return;
  }

  const questionId = attemptIdSchema.safeParse(req.params.questionId);

  if (!questionId.success) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  const reviewer = canReview(user.role);

  try {
    const question = await prisma.question.findFirst({
      where: {
        id: questionId.data,
        ...(!reviewer ? { authorId: user.id } : {}),
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        answerType: true,
        content: true,
        answerKey: true,
        category: true,
        difficulty: true,
        reviewStatus: true,
        author: { select: { username: true } },

        ...(reviewer
          ? {
              editedAt: true,
              editedById: true,
              editedBy: {
                select: { username: true },
              },
              reviewedAt: true,
              reviewedById: true,
              reviewFeedback: true,
              reviewedBy: {
                select: { username: true },
              },
              flaggedAt: true,
              flaggedReason: true,
            }
          : {}),
      },
    });

    if (!question) {
      res.status(404).json({ error: "Question not found." });
      return;
    }

    const detail = {
      id: question.id,
      createdAt: question.createdAt.toISOString(),
      updatedAt: question.updatedAt.toISOString(),
      reviewStatus: question.reviewStatus,
      author: question.author,
      answerType: question.answerType,
      content: question.content,
      answerKey: question.answerKey,
      category: question.category,
      difficulty: question.difficulty ?? undefined,

      ...(reviewer
        ? {
            editedAt: question.editedAt?.toISOString() ?? null,
            editedById: question.editedById,
            editedBy: question.editedBy,
            reviewedAt: question.reviewedAt?.toISOString() ?? null,
            reviewedById: question.reviewedById,
            reviewFeedback: question.reviewFeedback,
            reviewedBy: question.reviewedBy,
            flaggedAt: question.flaggedAt?.toISOString() ?? null,
            flaggedReason: question.flaggedReason,
          }
        : {}),
    };

    res.status(200).json({ question: detail });
  } catch (error) {
    console.error("Failed to load question for review:", error);

    res.status(500).json({
      error: "An error occurred while loading a question for review.",
    });
  }
}

/**
 * Edits a pending question during SME review.
 *
 * Only Admins and Question Managers can edit questions.
 * The question must still have PENDING review status.
 * The editor and edit timestamp are recorded automatically.
 */
export async function editQuestionDuringReview(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = req.user;

  if (user.status === "BLOCKED") {
    res.status(403).json({
      error: "Blocked users cannot edit questions.",
    });
    return;
  }

  if (!canReview(user.role)) {
    res.status(403).json({
      error: "Only Admins and Question Managers can edit questions.",
    });
    return;
  }

  const questionId = attemptIdSchema.safeParse(req.params.questionId);

  if (!questionId.success) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  const validation = editQuestionSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "Validation failed.",
      fieldErrors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const { answerType, content, answerKey, category, difficulty } =
    validation.data;

  try {
    // Atomically update only questions that are still pending review.
    const result = await prisma.question.updateMany({
      where: {
        id: questionId.data,
        reviewStatus: "PENDING",
      },
      data: {
        answerType,
        content,
        answerKey,
        category,
        difficulty: difficulty ?? null,
        editedAt: new Date(),
        editedById: user.id,
      },
    });

    if (result.count === 0) {
      const existingQuestion = await prisma.question.findFirst({
        where: { id: questionId.data },
        select: { id: true },
      });

      if (!existingQuestion) {
        res.status(404).json({ error: "Question not found." });
        return;
      }

      res.status(409).json({
        error: "Only questions pending review can be edited.",
      });
      return;
    }

    const question = await prisma.question.findFirst({
      where: { id: questionId.data },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        answerType: true,
        content: true,
        answerKey: true,
        category: true,
        difficulty: true,
        reviewStatus: true,
        author: {
          select: { username: true },
        },
        editedAt: true,
        editedById: true,
        editedBy: {
          select: { username: true },
        },
        reviewedAt: true,
        reviewedById: true,
        reviewFeedback: true,
        reviewedBy: {
          select: { username: true },
        },
        flaggedAt: true,
        flaggedReason: true,
      },
    });

    if (!question) {
      res.status(404).json({ error: "Question not found." });
      return;
    }

    const detail = {
      id: question.id,
      createdAt: question.createdAt.toISOString(),
      updatedAt: question.updatedAt.toISOString(),
      answerType: question.answerType,
      content: question.content,
      answerKey: question.answerKey,
      category: question.category,
      difficulty: question.difficulty ?? undefined,
      reviewStatus: question.reviewStatus,
      author: question.author,
      editedAt: question.editedAt?.toISOString() ?? null,
      editedById: question.editedById,
      editedBy: question.editedBy,
      reviewedAt: question.reviewedAt?.toISOString() ?? null,
      reviewedById: question.reviewedById,
      reviewFeedback: question.reviewFeedback,
      reviewedBy: question.reviewedBy,
      flaggedAt: question.flaggedAt?.toISOString() ?? null,
      flaggedReason: question.flaggedReason,
    };

    res.status(200).json({
      message: "Question updated for review.",
      question: detail,
    });
  } catch (error) {
    console.error("Failed to edit question during review:", error);

    res.status(500).json({
      error: "An error occurred while editing the question.",
    });
  }
}

/**
 * Approves or rejects a question after SME review.
 *
 * Only Admins and Question Managers can review questions.
 * Only questions with PENDING status can be reviewed.
 * The reviewer and review timestamp are recorded automatically.
 */
export async function reviewQuestion(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const user = req.user;

  if (user.status === "BLOCKED") {
    res.status(403).json({
      error: "Blocked users cannot review questions.",
    });
    return;
  }

  if (!canReview(user.role)) {
    res.status(403).json({
      error: "Only Admins and Question Managers can review questions.",
    });
    return;
  }

  const questionId = attemptIdSchema.safeParse(req.params.questionId);

  if (!questionId.success) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  const validation = reviewQuestionSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "Validation failed.",
      fieldErrors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const { decision, feedback } = validation.data;

  try {
    // Atomically transition only questions that are still pending review.
    const result = await prisma.question.updateMany({
      where: {
        id: questionId.data,
        reviewStatus: "PENDING",
      },
      data: {
        reviewStatus: decision,
        reviewedAt: new Date(),
        reviewedById: user.id,
        reviewFeedback: feedback ?? null,
      },
    });

    if (result.count === 0) {
      const existingQuestion = await prisma.question.findFirst({
        where: { id: questionId.data },
        select: { id: true },
      });

      if (!existingQuestion) {
        res.status(404).json({ error: "Question not found." });
        return;
      }

      res.status(409).json({
        error: "Only questions pending review can be approved or rejected.",
      });
      return;
    }

    const question = await prisma.question.findFirst({
      where: { id: questionId.data },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        answerType: true,
        content: true,
        answerKey: true,
        category: true,
        difficulty: true,
        reviewStatus: true,
        author: {
          select: { username: true },
        },
        editedAt: true,
        editedById: true,
        editedBy: {
          select: { username: true },
        },
        reviewedAt: true,
        reviewedById: true,
        reviewFeedback: true,
        reviewedBy: {
          select: { username: true },
        },
        flaggedAt: true,
        flaggedReason: true,
      },
    });

    if (!question) {
      res.status(404).json({ error: "Question not found." });
      return;
    }

    const detail = {
      id: question.id,
      createdAt: question.createdAt.toISOString(),
      updatedAt: question.updatedAt.toISOString(),
      answerType: question.answerType,
      content: question.content,
      answerKey: question.answerKey,
      category: question.category,
      difficulty: question.difficulty ?? undefined,
      reviewStatus: question.reviewStatus,
      author: question.author,
      editedAt: question.editedAt?.toISOString() ?? null,
      editedById: question.editedById,
      editedBy: question.editedBy,
      reviewedAt: question.reviewedAt?.toISOString() ?? null,
      reviewedById: question.reviewedById,
      reviewFeedback: question.reviewFeedback,
      reviewedBy: question.reviewedBy,
      flaggedAt: question.flaggedAt?.toISOString() ?? null,
      flaggedReason: question.flaggedReason,
    };

    res.status(200).json({
      message:
        decision === "APPROVED"
          ? "Question approved successfully."
          : "Question rejected successfully.",
      question: detail,
    });
  } catch (error) {
    console.error("Failed to review question:", error);

    res.status(500).json({
      error: "An error occurred while reviewing the question.",
    });
  }
}
