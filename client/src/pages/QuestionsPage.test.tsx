import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router";
import {
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuestionsPage from "./QuestionsPage";
import { getQuestions } from "../api/questions";
import type {
  LoadedQuestion,
  LoadQuestionsResponse,
} from "@x02/shared";

vi.mock("../api/questions.ts", () => ({
  getQuestions: vi.fn(),
}));

const mockGetQuestions = vi.mocked(getQuestions);

const mockUseAuth = vi.hoisted(() => vi.fn());

vi.mock("../auth/useAuth.ts", () => ({
  useAuth: mockUseAuth,
}));

const pendingQuestion: LoadedQuestion = {
  id: "11111111-1111-1111-1114-111111111111",
  createdAt: "2026-10-20T10:00:00Z",
  updatedAt: "2026-10-29T10:00:00Z",
  answerType: "MULTIPLE_CHOICE",
  content: {
    text: "Who is responsible for maximizing the value of the product?",
  },
  category: "PSPO",
  reviewStatus: "PENDING",
  difficulty: null,
  authorId: "user1",
  author: { username: "name1" },
};

const approvedQuestion: LoadedQuestion = {
  id: "11111111-1111-1111-1114-111111111112",
  createdAt: "2026-10-20T10:00:00Z",
  updatedAt: "2026-10-29T10:00:00Z",
  answerType: "SHORT_ANSWER",
  content: {
    text: "How long is a Sprint at most?",
  },
  category: "PSM",
  reviewStatus: "APPROVED",
  difficulty: null,
  authorId: "user1",
  author: { username: "name1" },
};

const statusCounts = {
  DRAFT: 0,
  PENDING: 21,
  APPROVED: 19,
  REJECTED: 0,
  FLAGGED: 0,
};

function createResponse(
  questions: LoadedQuestion[],
  options: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  } = {},
): LoadQuestionsResponse {
  const {
    page = 1,
    limit = 20,
    total = questions.length,
    totalPages = Math.ceil(total / limit),
  } = options;

  return {
    questions,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
    statusCounts,
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <QuestionsPage />
    </MemoryRouter>,
  );
}

describe("QuestionsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: { id: "admin-1", role: "ADMIN" },
      status: "authenticated",
    });
  });

  it("shows loading, then the questions", async () => {
    mockGetQuestions.mockResolvedValue(
      createResponse([pendingQuestion], {
        total: 21,
        totalPages: 2,
      }),
    );

    renderPage();

    expect(
      screen.getByText("Loading questions..."),
    ).toBeInTheDocument();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Loading questions..."),
    ).not.toBeInTheDocument();

    expect(mockGetQuestions).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      status: "PENDING",
    });
  });

  it("requests approved questions from the server when changing filters", async () => {
    const user = userEvent.setup();

    mockGetQuestions
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], { total: 21, totalPages: 2 }),
      )
      .mockResolvedValueOnce(
        createResponse([approvedQuestion], { total: 19, totalPages: 1 }),
      );

    renderPage();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /approved/i }),
    );

    expect(
      await screen.findByText("How long is a Sprint at most?"),
    ).toBeInTheDocument();

    expect(
      screen.queryByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).not.toBeInTheDocument();

    expect(mockGetQuestions).toHaveBeenLastCalledWith({
      page: 1,
      limit: 20,
      status: "APPROVED",
    });
  });

  it("shows status counts from the server and preserves them when changing filters", async () => {
    const user = userEvent.setup();

    mockGetQuestions
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], { total: 21, totalPages: 2 }),
      )
      .mockResolvedValueOnce(
        createResponse([approvedQuestion], { total: 19, totalPages: 1 }),
      );

    renderPage();

    expect(
      await screen.findByRole("button", { name: "Pending (21)" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Approved (19)" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Rejected (0)" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Flagged (0)" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "All" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /approved/i }),
    );

    expect(
      await screen.findByText("How long is a Sprint at most?"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Pending (21)" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Approved (19)" }),
    ).toBeInTheDocument();
  });

  it("disables Previous on the first page", async () => {
    mockGetQuestions.mockResolvedValue(
      createResponse([pendingQuestion], {
        page: 1,
        total: 21,
        totalPages: 2,
      }),
    );

    renderPage();

    expect(await screen.findByText("Page 1 of 2")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Previous" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Next" }),
    ).toBeEnabled();
  });

  it("navigates between pages and disables Next on the last page", async () => {
    const user = userEvent.setup();

    mockGetQuestions
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], {
          page: 1,
          total: 21,
          totalPages: 2,
        }),
      )
      .mockResolvedValueOnce(
        createResponse([approvedQuestion], {
          page: 2,
          total: 21,
          totalPages: 2,
        }),
      )
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], {
          page: 1,
          total: 21,
          totalPages: 2,
        }),
      );

    renderPage();

    expect(
      await screen.findByText("Who is responsible for maximizing the value of the product?"),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Next" }),
    );

    expect(
      await screen.findByText("How long is a Sprint at most?"),
    ).toBeInTheDocument();

    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Previous" }),
    ).toBeEnabled();

    expect(
      screen.getByRole("button", { name: "Next" }),
    ).toBeDisabled();

    expect(mockGetQuestions).toHaveBeenLastCalledWith({
      page: 2,
      limit: 20,
      status: "PENDING",
    });

    await user.click(
      screen.getByRole("button", { name: "Previous" }),
    );

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("resets pagination to page 1 when changing the status filter", async () => {
    const user = userEvent.setup();

    mockGetQuestions
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], {
          page: 1,
          total: 21,
          totalPages: 2,
        }),
      )
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], {
          page: 2,
          total: 21,
          totalPages: 2,
        }),
      )
      .mockResolvedValueOnce(
        createResponse([approvedQuestion], {
          page: 1,
          total: 19,
          totalPages: 1,
        }),
      );

    renderPage();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Next" }),
    );

    expect(await screen.findByText("Page 2 of 2")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /approved/i }),
    );

    expect(
      await screen.findByText("How long is a Sprint at most?"),
    ).toBeInTheDocument();

    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();

    expect(mockGetQuestions).toHaveBeenLastCalledWith({
      page: 1,
      limit: 20,
      status: "APPROVED",
    });
  });

  it("shows 'No rejected questions.' when the filter has no results", async () => {
    const user = userEvent.setup();

    mockGetQuestions
      .mockResolvedValueOnce(
        createResponse([pendingQuestion], { total: 21, totalPages: 2 }),
      )
      .mockResolvedValueOnce(
        createResponse([], { total: 0, totalPages: 0 }),
      );

    renderPage();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /rejected/i }),
    );

    expect(
      await screen.findByText("No rejected questions."),
    ).toBeInTheDocument();

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", {
        name: "Questions pagination",
      }),
    ).not.toBeInTheDocument();
  });

  it("shows 'No questions yet.' when All has no results", async () => {
    const user = userEvent.setup();

    mockGetQuestions.mockResolvedValue(
      createResponse([], { total: 0, totalPages: 0 }),
    );

    renderPage();

    expect(
      await screen.findByText("No pending questions."),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "All" }),
    );

    expect(
      await screen.findByText("No questions yet."),
    ).toBeInTheDocument();
  });

  it("shows an error message and no table when loading fails", async () => {
    mockGetQuestions.mockRejectedValue(
      new Error("Network error"),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load questions.",
    );

    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    expect(
      screen.queryByText("Loading questions..."),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText(/no .*questions/i),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("navigation", {
        name: "Questions pagination",
      }),
    ).not.toBeInTheDocument();
  });

  it("shows the learner view with own heading and All filter", async () => {
    mockUseAuth.mockReturnValue({
      user: { id: "learner-1", role: "LEARNER" },
      status: "authenticated",
    });

    mockGetQuestions.mockResolvedValue(
      createResponse(
        [pendingQuestion, approvedQuestion],
        { total: 2, totalPages: 1 },
      ),
    );

    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "My questions",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "All" }),
    ).toHaveAttribute("aria-pressed", "true");

    expect(
      screen.getByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByText("How long is a Sprint at most?"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("columnheader", {
        name: "Submitted on",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Submitted by"),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("link", { name: /review|edit/i }),
    ).not.toBeInTheDocument();

    expect(mockGetQuestions).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      status: "ALL",
    });
  });
});
