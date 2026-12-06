import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { attachUser } from "../auth/session-middleware.js";
import questionRoutes from "./question-routes.js";

const {
  mockGetSessionUser,
  mockCreateQuestion,
  mockLoadQuestions,
  mockLoadQuestion,
  mockLoadQuestionReview,
  mockEditQuestionDuringReview,
  mockReviewQuestion,
} = vi.hoisted(() => ({
  mockGetSessionUser: vi.fn(),
  mockCreateQuestion: vi.fn(),
  mockLoadQuestions: vi.fn(),
  mockLoadQuestion: vi.fn(),
  mockLoadQuestionReview: vi.fn(),
  mockEditQuestionDuringReview: vi.fn(),
  mockReviewQuestion: vi.fn(),
}));

vi.mock("../auth/session.js", () => ({
  getSessionUser: mockGetSessionUser,
}));

vi.mock("./question-handlers.js", () => ({
  createQuestion: mockCreateQuestion,
  loadQuestions: mockLoadQuestions,
  loadQuestion: mockLoadQuestion,
  loadQuestionReview: mockLoadQuestionReview,
  editQuestionDuringReview: mockEditQuestionDuringReview,
  reviewQuestion: mockReviewQuestion,
}));

const users = {
  LEARNER: {
    id: "user-learner",
    username: "learner",
    email: "learner@example.com",
    role: "LEARNER",
    status: "ACTIVE",
  },
  QUESTION_MANAGER: {
    id: "user-manager",
    username: "manager",
    email: "manager@example.com",
    role: "QUESTION_MANAGER",
    status: "ACTIVE",
  },
  ADMIN: {
    id: "user-admin",
    username: "admin",
    email: "admin@example.com",
    role: "ADMIN",
    status: "ACTIVE",
  },
} as const;

const questionId = "11111111-1111-4111-8111-111111111111";

const mockQuestion = {
  id: questionId,
  content: {
    text: "Who is responsible for maximizing the value of the product?",
  },
  category: "PSPO",
  reviewStatus: "PENDING",
};

function buildApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());
  app.use(attachUser);
  app.use("/api/questions", questionRoutes);

  return app;
}

describe("Question routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockLoadQuestions.mockImplementation((_req, res) => {
      res.status(200).json({ questions: [] });
    });

    mockCreateQuestion.mockImplementation((_req, res) => {
      res.status(201).json({ message: "Question submitted." });
    });

    mockLoadQuestion.mockImplementation((_req, res) => {
      res.status(200).json({ question: mockQuestion });
    });

    mockLoadQuestionReview.mockImplementation((_req, res) => {
      res.status(200).json({ question: mockQuestion });
    });

    mockEditQuestionDuringReview.mockImplementation((_req, res) => {
      res.status(200).json({
        message: "Question updated for review.",
        question: mockQuestion,
      });
    });

    mockReviewQuestion.mockImplementation((_req, res) => {
      res.status(200).json({
        message: "Question approved successfully.",
        question: mockQuestion,
      });
    });
  });

  describe("GET /api/questions", () => {
    it("returns 401 when the user is not authenticated", async () => {
      const response = await request(buildApp()).get("/api/questions");

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: "Authentication required.",
      });

      expect(mockLoadQuestions).not.toHaveBeenCalled();
    });

    it.each([
      ["LEARNER", users.LEARNER],
      ["QUESTION_MANAGER", users.QUESTION_MANAGER],
      ["ADMIN", users.ADMIN],
    ] as const)("allows %s to reach the handler", async (_role, user) => {
      mockGetSessionUser.mockResolvedValue(user);

      const response = await request(buildApp())
        .get("/api/questions")
        .set("Cookie", "sid=valid-session");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ questions: [] });
      expect(mockLoadQuestions).toHaveBeenCalledOnce();
    });
  });

  describe("POST /api/questions/create", () => {
    it("returns 401 when the user is not authenticated", async () => {
      const response = await request(buildApp())
        .post("/api/questions/create")
        .send({});

      expect(response.status).toBe(401);
      expect(mockCreateQuestion).not.toHaveBeenCalled();
    });

    it.each([
      ["LEARNER", users.LEARNER],
      ["QUESTION_MANAGER", users.QUESTION_MANAGER],
      ["ADMIN", users.ADMIN],
    ] as const)("allows %s to submit a question", async (_role, user) => {
      mockGetSessionUser.mockResolvedValue(user);

      const response = await request(buildApp())
        .post("/api/questions/create")
        .set("Cookie", "sid=valid-session")
        .send({});

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        message: "Question submitted.",
      });

      expect(mockCreateQuestion).toHaveBeenCalledOnce();
    });
  });

  describe("GET /api/questions/:questionId", () => {
    it("returns 401 when the user is not authenticated", async () => {
      const response = await request(buildApp()).get(
        `/api/questions/${questionId}`,
      );

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: "Authentication required.",
      });

      expect(mockLoadQuestion).not.toHaveBeenCalled();
    });

    it.each([
      ["LEARNER", users.LEARNER],
      ["QUESTION_MANAGER", users.QUESTION_MANAGER],
      ["ADMIN", users.ADMIN],
    ] as const)(
      "allows %s to access the question route",
      async (_role, user) => {
        mockGetSessionUser.mockResolvedValue(user);

        const response = await request(buildApp())
          .get(`/api/questions/${questionId}`)
          .set("Cookie", "sid=valid-session");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          question: mockQuestion,
        });

        expect(mockLoadQuestion).toHaveBeenCalledOnce();
        expect(mockLoadQuestion.mock.calls[0][0].params).toEqual({
          questionId,
        });
      },
    );
  });

  describe("GET /api/questions/:questionId/review", () => {
    it("returns 401 when the user is not authenticated", async () => {
      const response = await request(buildApp()).get(
        `/api/questions/${questionId}/review`,
      );

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: "Authentication required.",
      });

      expect(mockLoadQuestionReview).not.toHaveBeenCalled();
    });

    it.each([
      ["LEARNER", users.LEARNER],
      ["QUESTION_MANAGER", users.QUESTION_MANAGER],
      ["ADMIN", users.ADMIN],
    ] as const)(
      "allows %s to reach the review handler",
      async (_role, user) => {
        mockGetSessionUser.mockResolvedValue(user);

        const response = await request(buildApp())
          .get(`/api/questions/${questionId}/review`)
          .set("Cookie", "sid=valid-session");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          question: mockQuestion,
        });

        expect(mockLoadQuestionReview).toHaveBeenCalledOnce();
        expect(mockLoadQuestionReview.mock.calls[0][0].params).toEqual({
          questionId,
        });
      },
    );
  });

  describe("PATCH /api/questions/:questionId/review", () => {
    it("returns 401 when the user is not authenticated", async () => {
      const response = await request(buildApp()).patch(
        `/api/questions/${questionId}/review`,
      );
  
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: "Authentication required.",
      });
  
      expect(mockEditQuestionDuringReview).not.toHaveBeenCalled();
    });
  
    it.each([
      ["LEARNER", users.LEARNER],
      ["QUESTION_MANAGER", users.QUESTION_MANAGER],
      ["ADMIN", users.ADMIN],
    ] as const)(
      "routes an authenticated %s to the edit handler",
      async (_role, user) => {
        mockGetSessionUser.mockResolvedValue(user);
  
        const response = await request(buildApp())
          .patch(`/api/questions/${questionId}/review`)
          .set("Cookie", "sid=valid-session")
          .send({
            answerType: "SHORT_ANSWER",
            content: {
              text: "What does HTTP stand for?",
            },
            answerKey: {
              acceptedAnswers: ["Hypertext Transfer Protocol"],
            },
            category: "Web Development",
            difficulty: "EASY",
          });
  
        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          message: "Question updated for review.",
          question: mockQuestion,
        });
  
        expect(mockEditQuestionDuringReview).toHaveBeenCalledOnce();
        expect(
          mockEditQuestionDuringReview.mock.calls[0][0].params,
        ).toEqual({ questionId });
      },
    );
  });

  describe("PATCH /api/questions/:questionId/review/decision", () => {
    const validDecision = {
      decision: "APPROVED",
    };
  
    it("returns 401 when the user is not authenticated", async () => {
      const response = await request(buildApp())
        .patch(`/api/questions/${questionId}/review/decision`)
        .send(validDecision);
  
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: "Authentication required.",
      });
  
      expect(mockReviewQuestion).not.toHaveBeenCalled();
    });
  
    it.each([
      ["LEARNER", users.LEARNER],
      ["QUESTION_MANAGER", users.QUESTION_MANAGER],
      ["ADMIN", users.ADMIN],
    ] as const)(
      "routes an authenticated %s to the review handler",
      async (_role, user) => {
        mockGetSessionUser.mockResolvedValue(user);
  
        const response = await request(buildApp())
          .patch(`/api/questions/${questionId}/review/decision`)
          .set("Cookie", "sid=valid-session")
          .send(validDecision);
  
        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          message: "Question approved successfully.",
          question: mockQuestion,
        });
  
        expect(mockReviewQuestion).toHaveBeenCalledOnce();
        expect(
          mockReviewQuestion.mock.calls[0][0].params,
        ).toEqual({ questionId });
      },
    );
  
    it("passes a rejection decision to the handler", async () => {
      mockGetSessionUser.mockResolvedValue(users.QUESTION_MANAGER);
  
      const response = await request(buildApp())
        .patch(`/api/questions/${questionId}/review/decision`)
        .set("Cookie", "sid=valid-session")
        .send({
          decision: "REJECTED",
          feedback: "The answer key needs correction.",
        });
  
      expect(response.status).toBe(200);
      expect(mockReviewQuestion).toHaveBeenCalledOnce();
      expect(mockReviewQuestion.mock.calls[0][0].body).toEqual({
        decision: "REJECTED",
        feedback: "The answer key needs correction.",
      });
    });
  });
});
