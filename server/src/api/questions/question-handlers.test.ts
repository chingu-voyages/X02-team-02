import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createQuestion,
  loadQuestions,
  loadQuestion,
  loadQuestionReview,
  editQuestionDuringReview,
  reviewQuestion,
} from "./question-handlers.js";

const {
  mockCreate,
  mockFindMany,
  mockFindFirst,
  mockCount,
  mockGroupBy,
  mockUpdateMany,
} = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockFindMany: vi.fn(),
  mockFindFirst: vi.fn(),
  mockCount: vi.fn(),
  mockGroupBy: vi.fn(),
  mockUpdateMany: vi.fn(),
}));

vi.mock("../../db/prisma.js", () => ({
  prisma: {
    question: {
      create: mockCreate,
      findMany: mockFindMany,
      findFirst: mockFindFirst,
      count: mockCount,
      groupBy: mockGroupBy,
      updateMany: mockUpdateMany,
    },
  },
}));

const validQuestion = {
  answerType: "SHORT_ANSWER",
  content: {
    text: "What does HTTP stand for?",
  },
  answerKey: {
    acceptedAnswers: ["Hypertext Transfer Protocol"],
  },
  category: "Web Development",
  difficulty: "EASY",
};

const activeUser = {
  id: "00000000-0000-0000-0004-000000000001",
  role: "LEARNER" as const,
  status: "ACTIVE" as const,
};

const managerUser = {
  id: "00000000-0000-0000-0004-000000000003",
  role: "QUESTION_MANAGER" as const,
  status: "ACTIVE" as const,
};

const adminUser = {
  id: "00000000-0000-0000-0004-000000000004",
  role: "ADMIN" as const,
  status: "ACTIVE" as const,
};

const blockedUser = {
  id: "00000000-0000-0000-0004-000000000002",
  role: "LEARNER" as const,
  status: "BLOCKED" as const,
};

type TestUser =
  | typeof activeUser
  | typeof managerUser
  | typeof adminUser
  | typeof blockedUser;

const statusCounts = [
  { reviewStatus: "DRAFT", _count: { _all: 0 } },
  { reviewStatus: "PENDING", _count: { _all: 1 } },
  { reviewStatus: "APPROVED", _count: { _all: 19 } },
  { reviewStatus: "REJECTED", _count: { _all: 0 } },
  { reviewStatus: "FLAGGED", _count: { _all: 0 } },
];

const questionId = "11111111-1111-4111-8114-111111111111";

const questionFromOtherAuthor = {
  id: questionId,
  createdAt: new Date("2026-10-31T00:00:00.000Z"),
  updatedAt: new Date("2026-10-31T00:00:00.000Z"),
  answerType: "SHORT_ANSWER",
  content: validQuestion.content,
  answerKey: validQuestion.answerKey,
  category: validQuestion.category,
  difficulty: validQuestion.difficulty,
  reviewStatus: "PENDING",
  author: { username: "another-author" },
  editedAt: new Date("2026-11-01T00:00:00.000Z"),
  editedById: "00000000-0000-0000-0004-000000000005",
  editedBy: { username: "editor" },
  reviewedAt: null,
  reviewedById: null,
  reviewFeedback: null,
  reviewedBy: null,
  flaggedAt: null,
  flaggedReason: null,
};

function createMocks(
  options: {
    body?: unknown;
    user?: TestUser;
    params?: Record<string, string>;
  } = {},
) {
  const req = {
    body: options.body ?? validQuestion,
    user: "user" in options ? options.user : activeUser,
    params: options.params ?? {
      questionId,
    },
    query: {},
  } as unknown as Request;

  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;

  return { req, res };
}

describe("Question handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createQuestion", () => {
    it("returns 401 when the user is not authenticated", async () => {
      const { req, res } = createMocks({ user: undefined });

      await createQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        error: "Authentication required.",
      });
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("returns 403 when the user account is blocked", async () => {
      const { req, res } = createMocks({ user: blockedUser });

      await createQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        message: "Blocked users cannot submit questions.",
      });
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("returns 400 when the request body is invalid", async () => {
      const { req, res } = createMocks({
        body: {
          answerType: "SHORT_ANSWER",
          content: { text: "" },
          answerKey: { acceptedAnswers: [] },
          category: "",
        },
      });

      await createQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: "Validation failed.",
          fieldErrors: expect.any(Array),
        }),
      );
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("creates a question with PENDING status when submission succeeds", async () => {
      const createdQuestion = {
        id: questionId,
        createdAt: new Date("2026-10-31T00:00:00.000Z"),
        updatedAt: new Date("2026-10-31T00:00:00.000Z"),
        answerType: "SHORT_ANSWER",
        content: validQuestion.content,
        category: validQuestion.category,
        difficulty: validQuestion.difficulty,
        reviewStatus: "PENDING",
        authorId: activeUser.id,
      };

      mockCreate.mockResolvedValue(createdQuestion);

      const { req, res } = createMocks();

      await createQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: "Question submitted for review.",
        question: createdQuestion,
      });

      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          answerType: validQuestion.answerType,
          content: validQuestion.content,
          answerKey: validQuestion.answerKey,
          category: validQuestion.category,
          difficulty: validQuestion.difficulty,
          reviewStatus: "PENDING",
          authorId: activeUser.id,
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

      expect(createdQuestion).not.toHaveProperty("answerKey");
    });

    it("returns 500 when an unexpected database error occurs", async () => {
      mockCreate.mockRejectedValue(new Error("Database connection failed"));

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const { req, res } = createMocks();

      await createQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "An error occurred while creating the question.",
      });

      consoleError.mockRestore();
    });
  });

  describe("loadQuestions", () => {
    beforeEach(() => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);
      mockGroupBy.mockResolvedValue(statusCounts);
    });

    it("loads only the learner's own questions", async () => {
      const { req, res } = createMocks();

      await loadQuestions(req, res);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { authorId: activeUser.id },
          skip: 0,
          take: 20,
        }),
      );

      expect(mockCount).toHaveBeenCalledWith({
        where: { authorId: activeUser.id },
      });

      expect(mockGroupBy).toHaveBeenCalledWith({
        by: ["reviewStatus"],
        where: { authorId: activeUser.id },
        _count: { _all: true },
      });
    });

    it.each([
      ["Admin", adminUser],
      ["Question Manager", managerUser],
    ] as const)("loads questions from all authors for a %s", async (_role, user) => {
      const { req, res } = createMocks({ user });

      await loadQuestions(req, res);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );

      expect(mockCount).toHaveBeenCalledWith({ where: {} });

      expect(mockGroupBy).toHaveBeenCalledWith({
        by: ["reviewStatus"],
        where: {},
        _count: { _all: true },
      });
    });

    it("returns 401 when the user is not authenticated", async () => {
      const { req, res } = createMocks({ user: undefined });

      await loadQuestions(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockFindMany).not.toHaveBeenCalled();
      expect(mockCount).not.toHaveBeenCalled();
      expect(mockGroupBy).not.toHaveBeenCalled();
    });

    it("returns 403 when the user account is blocked", async () => {
      const { req, res } = createMocks({ user: blockedUser });

      await loadQuestions(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockFindMany).not.toHaveBeenCalled();
      expect(mockCount).not.toHaveBeenCalled();
      expect(mockGroupBy).not.toHaveBeenCalled();
    });

    it("uses the requested pagination parameters", async () => {
      mockCount.mockResolvedValue(45);

      const { req, res } = createMocks();

      req.query = { page: "2", limit: "10" };

      await loadQuestions(req, res);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 10,
        }),
      );

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          pagination: {
            page: 2,
            limit: 10,
            total: 45,
            totalPages: 5,
          },
        }),
      );
    });

    it("filters questions by status", async () => {
      const { req, res } = createMocks({ user: adminUser });

      req.query = {
        page: "1",
        limit: "20",
        status: "APPROVED",
      };

      mockCount.mockResolvedValue(19);

      await loadQuestions(req, res);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { reviewStatus: "APPROVED" },
        }),
      );

      expect(mockCount).toHaveBeenCalledWith({
        where: { reviewStatus: "APPROVED" },
      });

      expect(mockGroupBy).toHaveBeenCalledWith({
        by: ["reviewStatus"],
        where: {},
        _count: { _all: true },
      });
    });

    it("combines learner ownership and status filters", async () => {
      const { req, res } = createMocks();

      req.query = { status: "PENDING" };

      await loadQuestions(req, res);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            authorId: activeUser.id,
            reviewStatus: "PENDING",
          },
        }),
      );

      expect(mockCount).toHaveBeenCalledWith({
        where: {
          authorId: activeUser.id,
          reviewStatus: "PENDING",
        },
      });
    });

    it.each([
      ["zero page", { page: "0" }],
      ["negative page", { page: "-1" }],
      ["non-numeric page", { page: "abc" }],
      ["zero limit", { limit: "0" }],
      ["negative limit", { limit: "-1" }],
      ["non-numeric limit", { limit: "abc" }],
      ["limit above maximum", { limit: "101" }],
      ["invalid status", { status: "UNKNOWN" }],
      ["array status", { status: ["APPROVED"] }],
    ])("returns 400 for %s", async (_description, query) => {
      const { req, res } = createMocks();

      req.query = query;

      await loadQuestions(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockFindMany).not.toHaveBeenCalled();
      expect(mockCount).not.toHaveBeenCalled();
      expect(mockGroupBy).not.toHaveBeenCalled();
    });

    it("returns an empty result when the selected status has no questions", async () => {
      const { req, res } = createMocks({ user: adminUser });

      req.query = { status: "REJECTED" };
      mockCount.mockResolvedValue(0);

      await loadQuestions(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          questions: [],
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0,
          },
        }),
      );
    });

    it("returns 500 when the database query fails", async () => {
      mockFindMany.mockRejectedValue(
        new Error("Database connection failed"),
      );

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const { req, res } = createMocks();

      await loadQuestions(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        message: "An error occurred while loading questions.",
      });

      consoleError.mockRestore();
    });
  });

  describe("loadQuestion", () => {
    beforeEach(() => {
      mockFindFirst.mockResolvedValue(questionFromOtherAuthor);
    });

    it("loads only the learner's own question", async () => {
      const { req, res } = createMocks();

      await loadQuestion(req, res);

      expect(mockFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: questionId,
            authorId: activeUser.id,
          },
        }),
      );

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          question: expect.any(Object),
        }),
      );
    });

    it.each([
      ["Admin", adminUser],
      ["Question Manager", managerUser],
    ] as const)("allows a %s to load another author's question", async (_role, user) => {
      const { req, res } = createMocks({ user });

      await loadQuestion(req, res);

      expect(mockFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: questionId },
        }),
      );

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          question: expect.any(Object),
        }),
      );
    });

    it("returns 404 when the question does not belong to the learner", async () => {
      mockFindFirst.mockResolvedValue(null);

      const { req, res } = createMocks();

      await loadQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        error: "Question not found.",
      });
    });

    it("returns 404 for an invalid question ID", async () => {
      const { req, res } = createMocks({
        params: { questionId: "invalid-id" },
      });

      await loadQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockFindFirst).not.toHaveBeenCalled();
    });

    it("returns 401 when the user is not authenticated", async () => {
      const { req, res } = createMocks({ user: undefined });

      await loadQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockFindFirst).not.toHaveBeenCalled();
    });

    it("returns 403 when the user account is blocked", async () => {
      const { req, res } = createMocks({ user: blockedUser });

      await loadQuestion(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockFindFirst).not.toHaveBeenCalled();
    });
  });

  describe("loadQuestionReview", () => {
    beforeEach(() => {
      mockFindFirst.mockResolvedValue(questionFromOtherAuthor);
    });

    it("loads only the learner's own question without review metadata", async () => {
      const { req, res } = createMocks();

      await loadQuestionReview(req, res);

      expect(mockFindFirst).toHaveBeenCalledWith({
        where: {
          id: questionId,
          authorId: activeUser.id,
        },
        select: expect.objectContaining({
          id: true,
          answerKey: true,
          reviewStatus: true,
          author: { select: { username: true } },
        }),
      });

      const select = mockFindFirst.mock.calls[0][0].select;

      expect(select).not.toHaveProperty("editedAt");
      expect(select).not.toHaveProperty("editedBy");
      expect(select).not.toHaveProperty("reviewedAt");
      expect(select).not.toHaveProperty("reviewedBy");
      expect(select).not.toHaveProperty("flaggedAt");
      expect(select).not.toHaveProperty("flaggedReason");

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          question: expect.any(Object),
        }),
      );
    });

    it.each([
      ["Admin", adminUser],
      ["Question Manager", managerUser],
    ] as const)(
      "allows a %s to load another author's question with review metadata",
      async (_role, user) => {
        const { req, res } = createMocks({ user });

        await loadQuestionReview(req, res);

        expect(mockFindFirst).toHaveBeenCalledWith({
          where: { id: questionId },
          select: expect.objectContaining({
            editedAt: true,
            editedById: true,
            editedBy: { select: { username: true } },
            reviewedAt: true,
            reviewedById: true,
            reviewFeedback: true,
            reviewedBy: { select: { username: true } },
            flaggedAt: true,
            flaggedReason: true,
          }),
        });

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({
            question: expect.any(Object),
          }),
        );
      },
    );

    it("returns 404 when the question does not belong to the learner", async () => {
      mockFindFirst.mockResolvedValue(null);

      const { req, res } = createMocks();

      await loadQuestionReview(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        error: "Question not found.",
      });
    });

    it("returns 404 when the question does not exist for a reviewer", async () => {
      mockFindFirst.mockResolvedValue(null);

      const { req, res } = createMocks({
        user: managerUser,
      });

      await loadQuestionReview(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 404 for an invalid question ID", async () => {
      const { req, res } = createMocks({
        params: { questionId: "invalid-id" },
      });

      await loadQuestionReview(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockFindFirst).not.toHaveBeenCalled();
    });

    it("returns 401 when the user is not authenticated", async () => {
      const { req, res } = createMocks({ user: undefined });

      await loadQuestionReview(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockFindFirst).not.toHaveBeenCalled();
    });

    it("returns 403 when the user account is blocked", async () => {
      const { req, res } = createMocks({ user: blockedUser });

      await loadQuestionReview(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockFindFirst).not.toHaveBeenCalled();
    });

    it("returns 500 when the database query fails", async () => {
      mockFindFirst.mockRejectedValue(
        new Error("Database connection failed"),
      );

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const { req, res } = createMocks({
        user: managerUser,
      });

      await loadQuestionReview(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: "An error occurred while loading a question for review.",
      });

      consoleError.mockRestore();
    });
  });

  describe("editQuestionDuringReview", () => {
    const validEdit = {
      answerType: "SHORT_ANSWER",
      content: {
        text: "What does HTTP stand for?",
      },
      answerKey: {
        acceptedAnswers: ["Hypertext Transfer Protocol"],
      },
      category: "Web Development",
      difficulty: "EASY",
    };
  
    const updatedQuestion = {
      id: questionId,
      createdAt: new Date("2026-10-31T00:00:00.000Z"),
      updatedAt: new Date("2026-11-02T00:00:00.000Z"),
      answerType: "SHORT_ANSWER",
      content: validEdit.content,
      answerKey: validEdit.answerKey,
      category: validEdit.category,
      difficulty: validEdit.difficulty,
      reviewStatus: "PENDING",
      author: { username: "another-author" },
      editedAt: new Date("2026-11-02T00:00:00.000Z"),
      editedById: managerUser.id,
      editedBy: { username: "manager" },
      reviewedAt: null,
      reviewedById: null,
      reviewFeedback: true,
      reviewedBy: null,
      flaggedAt: null,
      flaggedReason: null,
    };
  
    beforeEach(() => {
      mockUpdateMany.mockResolvedValue({ count: 1 });
      mockFindFirst.mockResolvedValue(updatedQuestion);
    });
  
    it("allows a Question Manager to edit a pending question", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: {
          id: questionId,
          reviewStatus: "PENDING",
        },
        data: expect.objectContaining({
          answerType: validEdit.answerType,
          content: validEdit.content,
          answerKey: validEdit.answerKey,
          category: validEdit.category,
          difficulty: validEdit.difficulty,
          editedAt: expect.any(Date),
          editedById: managerUser.id,
        }),
      });
  
      expect(res.status).toHaveBeenCalledWith(200);
  
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Question updated for review.",
          question: expect.objectContaining({
            id: questionId,
            reviewStatus: "PENDING",
            editedById: managerUser.id,
            editedBy: { username: "manager" },
          }),
        }),
      );
    });
  
    it("allows an Admin to edit a pending question", async () => {
      const { req, res } = createMocks({
        user: adminUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(mockUpdateMany).toHaveBeenCalledOnce();
      expect(res.status).toHaveBeenCalledWith(200);
    });
  
    it("returns 401 when the user is not authenticated", async () => {
      const { req, res } = createMocks({
        user: undefined,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 403 when the user is blocked", async () => {
      const { req, res } = createMocks({
        user: blockedUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 403 when the user is not an Admin or Question Manager", async () => {
      const { req, res } = createMocks({
        user: activeUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 404 for an invalid question ID", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: validEdit,
        params: { questionId: "invalid-id" },
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 400 when the edit payload is invalid", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: {
          ...validEdit,
          answerKey: {
            acceptedAnswers: [],
          },
        },
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: "Validation failed.",
          fieldErrors: expect.any(Array),
        }),
      );
  
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 404 when the question does not exist", async () => {
      mockUpdateMany.mockResolvedValue({ count: 0 });
      mockFindFirst.mockResolvedValue(null);
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        error: "Question not found.",
      });
    });
  
    it("returns 409 when the question is no longer pending review", async () => {
      mockUpdateMany.mockResolvedValue({ count: 0 });
      mockFindFirst.mockResolvedValue({ id: questionId });
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        error: "Only questions pending review can be edited.",
      });
    });
  
    it("returns 500 when the database update fails", async () => {
      mockUpdateMany.mockRejectedValue(
        new Error("Database connection failed"),
      );
  
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validEdit,
      });
  
      await editQuestionDuringReview(req, res);
  
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: "An error occurred while editing the question.",
      });
  
      consoleError.mockRestore();
    });
  });

  describe("reviewQuestion", () => {
    const validApproval = {
      decision: "APPROVED",
    };
  
    const validRejection = {
      decision: "REJECTED",
      feedback: "The answer key needs correction.",
    };
  
    const reviewedQuestion = {
      ...questionFromOtherAuthor,
      reviewStatus: "APPROVED",
      reviewedAt: new Date("2026-12-05T12:00:00.000Z"),
      reviewedById: managerUser.id,
      reviewedBy: { username: "manager" },
    };
  
    beforeEach(() => {
      mockUpdateMany.mockResolvedValue({ count: 1 });
      mockFindFirst.mockResolvedValue(reviewedQuestion);
    });
  
    it("allows a Question Manager to approve a pending question", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: {
          id: questionId,
          reviewStatus: "PENDING",
        },
        data: {
          reviewStatus: "APPROVED",
          reviewedAt: expect.any(Date),
          reviewedById: managerUser.id,
          reviewFeedback: null,
        },
      });
  
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Question approved successfully.",
          question: expect.objectContaining({
            id: questionId,
            reviewStatus: "APPROVED",
            reviewedById: managerUser.id,
            reviewFeedback: null,
          }),
        }),
      );
    });
  
    it("allows an Admin to approve a pending question", async () => {
      const { req, res } = createMocks({
        user: adminUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(mockUpdateMany).toHaveBeenCalledOnce();
      expect(res.status).toHaveBeenCalledWith(200);
    });
  
    it("allows a Question Manager to reject a pending question", async () => {
      const rejectedQuestion = {
        ...reviewedQuestion,
        reviewStatus: "REJECTED",
        reviewFeedback: "The answer key needs correction.",
      };
  
      mockFindFirst.mockResolvedValue(rejectedQuestion);
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validRejection,
      });
  
      await reviewQuestion(req, res);
  
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: {
          id: questionId,
          reviewStatus: "PENDING",
        },
        data: {
          reviewStatus: "REJECTED",
          reviewedAt: expect.any(Date),
          reviewedById: managerUser.id,
          reviewFeedback: "The answer key needs correction.",
        },
      });
  
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Question rejected successfully.",
          question: expect.objectContaining({
            id: questionId,
            reviewStatus: "REJECTED",
            reviewedById: managerUser.id,
            reviewFeedback: "The answer key needs correction.",
          }),
        }),
      );
    });
  
    it("returns 401 when the user is not authenticated", async () => {
      const { req, res } = createMocks({
        user: undefined,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 403 when the user is blocked", async () => {
      const { req, res } = createMocks({
        user: blockedUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 403 when the user is not an Admin or Question Manager", async () => {
      const { req, res } = createMocks({
        user: activeUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 404 for an invalid question ID", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: validApproval,
        params: { questionId: "invalid-id" },
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 400 when the decision is invalid", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: {
          decision: "PENDING",
        },
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: "Validation failed.",
          fieldErrors: expect.any(Array),
        }),
      );
  
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 400 when rejection feedback is missing", async () => {
      const { req, res } = createMocks({
        user: managerUser,
        body: {
          decision: "REJECTED",
        },
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });
  
    it("returns 404 when the question does not exist", async () => {
      mockUpdateMany.mockResolvedValue({ count: 0 });
      mockFindFirst.mockResolvedValue(null);
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        error: "Question not found.",
      });
    });
  
    it("returns 409 when the question is no longer pending review", async () => {
      mockUpdateMany.mockResolvedValue({ count: 0 });
      mockFindFirst.mockResolvedValue({ id: questionId });
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({
        error: "Only questions pending review can be approved or rejected.",
      });
    });
  
    it("returns 500 when the database update fails", async () => {
      mockUpdateMany.mockRejectedValue(
        new Error("Database connection failed"),
      );
  
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
  
      const { req, res } = createMocks({
        user: managerUser,
        body: validApproval,
      });
  
      await reviewQuestion(req, res);
  
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: "An error occurred while reviewing the question.",
      });
  
      consoleError.mockRestore();
    });
  });
});
