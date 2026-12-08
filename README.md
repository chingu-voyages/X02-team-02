# Agile Practice Exam

An open-source quiz engine that helps community members practice for Scrum Master and Product Owner certification exams. Built as a Chingu VoyageXP 02 (Team 02) collaborative project.

---

## Key Features

- **Practice exams by category**: pick a category (e.g. PSM) and take an exam of random, approved questions. Questions are drawn from the pool each time, so retakes differ.
- **Exam flow**: answers are saved as you move between questions, a review screen shows unanswered questions, and an unfinished exam can be resumed.
- **Server-side grading**: multiple choice is all-or-nothing. Short answers are matched against a list of accepted answers, ignoring case, extra spaces and a final full stop. Results are shown at the end, and correct answers are never sent before submitting.
- **Unlimited retakes**
- **Accounts**: register, log in, log out, and reset a forgotten password by email.
- **Journal**: past attempts with a category filter, best, average and total stats, and a detail page for each attempt.
- **Community-submitted questions**: any user can submit multiple-choice or short-answer questions, including a new category, and can see their own submissions and each one's status.
- **Question review**: admins and Question Managers can approve, edit or reject a submitted question. A rejection needs a reason.
- **Public practice quiz**: a no-login demo (off in production by default).
- **Open source (AGPL)**, delivered as a Docker container.

---

## Tech Stack

| Layer        | Technology                              | Notes                                                     |
| :----------- | :-------------------------------------- | :-------------------------------------------------------- |
| **Frontend** | React 19, Vite, TypeScript, Tailwind    | Dev server on port 5173                                   |
| **Backend**  | Node.js, Express                        | API on port 3000, health check at `/health`               |
| **Database** | PostgreSQL (Docker), Prisma             | PostgreSQL runs in Docker                                 |
| **Tooling**  | pnpm workspaces                         | Monorepo: `client`, `server`, `shared`                    |
| **Auth**     | Server-side sessions, HTTP-only cookies | Cookie-backed sessions are checked through `/api/auth/me` |

---

## Prerequisites

- [Node.js](https://nodejs.org/) 22 or newer
- [pnpm](https://pnpm.io/installation)
- [Docker](https://docs.docker.com/get-docker/) with Docker Compose v2 (`docker compose` command). [Docker Desktop](https://www.docker.com/products/docker-desktop/) is the easiest option on macOS and Windows.
- Make sure Docker is running before you start the database.

---

## Quick Start

1. **Clone & enter the repo:**

```bash
git clone https://github.com/chingu-voyages/X02-team-02.git
cd X02-team-02
```

2. **Install dependencies:**

```bash
pnpm install
```

3. **Create your local environment file:**

```bash
cp .env.example .env
```

4. **Start the database, server and client** (make sure Docker is running first):

```bash
docker compose up -d --build
```

5. **Set up the database tables and the Prisma client** (migrations are not run automatically), inside Docker:

```bash
docker compose exec server pnpm --filter @x02/server exec prisma migrate dev
docker compose exec server pnpm --filter @x02/server exec prisma generate
```

6. **Open the app:**

- Client: http://localhost:5173
- Server health check: http://localhost:3000/health (should return `{"status":"ok"}`)

---

## Seed the first admin account

Configure the initial admin credentials in the repository-root `.env` file:

```dotenv
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-this-password
```

Use a strong, private password and do not commit your `.env` file.

After running the database migrations, create the first admin account, inside Docker:

```bash
docker compose exec server pnpm --filter @x02/server seed:admin
```

- The username is derived from the part of `ADMIN_EMAIL` before the `@` symbol.
- The password is hashed using the application's Argon2id password helper.
- The account is created with the `ADMIN` role and `ACTIVE` status.
- If an admin account already exists, the script makes no changes.
- If the configured email or derived username is already assigned to another account, the script reports an error rather than modifying that account.
- The script does not print or store the configured password.

---

## Seed sample questions

Load 30 sample Scrum questions so the question list and the practice quiz have content to work with. Run this after the database migrations, inside Docker:

```bash
docker compose exec server pnpm --filter @x02/server seed
```

- It is safe to run more than once. Re-running updates the same questions and does not create duplicates.
- Every seeded question is `APPROVED`, in the `PSM` category, and authored by a `seed-author` account that cannot be logged into.
- To change or add questions, edit `server/src/seed/sample-questions.json` (each entry needs a unique `seedId`) and run the server tests. Seeding overwrites question text with the file's version, so don't edit seeded questions directly in the database.
- If any entry is invalid, nothing is written and the script prints what is wrong.

The sample questions are original. They are based on concepts from the [Scrum Guide](https://scrumguides.org/scrum-guide.html) by Ken Schwaber and Jeff Sutherland, which is published under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). None of them come from a certification provider's assessments.

---

## Authentication

Accounts use server-side sessions stored in PostgreSQL and an HTTP-only `sid` cookie. No token is kept in browser local storage.

- **Endpoints:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, plus `POST /api/auth/forgot-password` and `POST /api/auth/reset-password`.
- **Session restore:** the client sends cookies with every request (`credentials: "include"`) and calls `GET /api/auth/me` on startup, so a page refresh keeps you logged in.
- **Passwords** are hashed with Argon2id.
- **Roles:** `LEARNER`, `QUESTION_MANAGER` and `ADMIN`. Routes are protected on the server with `requireAuth` and `requireRole`, and on the client with `RequireAuth` and `RequireRole`.
- **Login errors** are generic ("Invalid email or password"), so they don't reveal whether an account exists.
- **Same-origin API:** the Vite dev proxy forwards `/api` to `API_PROXY_TARGET` (default `http://localhost:3000`). Docker Compose sets it to `http://server:3000`, so the browser always uses the same-origin `/api` path.

---

## Practice quiz demo

A public demo of the quiz: 20 random seeded questions, one at a time, with a score and the correct answers at the end. No login needed.

### Demo on your own computer (for example over a screen share)

```bash
docker compose up -d --build
```

```bash
docker compose exec server pnpm --filter @x02/server exec prisma migrate deploy
```

```bash
docker compose exec server pnpm --filter @x02/server seed
```

Then open http://localhost:5173/practice-exam and click **Start quiz**.

### Share a link with a tunnel

A tunnel gives your local app a temporary public web address, so someone else can open it on their own computer. With the app running as above, install [cloudflared](https://github.com/cloudflare/cloudflared/releases) (on macOS: `brew install cloudflared`) and run:

```bash
cloudflared tunnel --url http://localhost:5173
```

It prints an address like `https://something-random.trycloudflare.com`. Share that address followed by `/practice-exam`.

- It only works while your computer, Docker, and the tunnel are all running, and the address changes every time you start it.
- The tunnel exposes the **whole local app** (registration and the question pages too), not just the quiz. Share the link only with people you trust, and press `Ctrl+C` to close the tunnel when you are done.
- The dev server only accepts tunnel addresses from `trycloudflare.com`, `ngrok-free.app`, `ngrok.app`, and `loca.lt`. For another tunnel service, add its domain to `allowedHosts` in `client/vite.config.ts`.

### Turning the quiz on and off

The quiz is on by default in development and **off in production**: with `NODE_ENV=production` the `/api/practice/*` routes answer 404. Set `ENABLE_PUBLIC_PRACTICE=true` to turn it on anyway, or `ENABLE_PUBLIC_PRACTICE=false` to turn it off in development.

This version keeps no history: answers stay in the browser until the end, and nothing is saved.

---

## System Architecture

The app is a pnpm monorepo with three packages:

- `client/`: React single-page app (Vite)
- `server/`: Express REST API, with Prisma as the database layer
- `shared/`: TypeScript types and Zod schemas used by both sides, so the API contract lives in one place

```mermaid
flowchart LR
  Browser --> Client["Client (React)"]
  Client -->|"/api, session cookie"| Server["Server (Express)"]
  Server -->|Prisma| DB[(PostgreSQL)]
```

### Key design decisions

- **Auth:** server-side sessions stored in PostgreSQL, sent as an HTTP-only `sid` cookie. `requireAuth` and `requireRole` protect routes.
- **Exam attempts keep their own copy of each question.** When an exam starts, the question text, options and answer key are copied into `AttemptQuestion`. Editing a question later never changes old attempts or results.
- **Grading happens only on the server.** Answer keys are never sent to the browser while an exam is in progress. They are only used to build the result after submitting.
- **Question review flow:** a question's `reviewStatus` (DRAFT, PENDING, APPROVED, REJECTED, FLAGGED) decides whether it can appear in exams. Only APPROVED multiple-choice and short-answer questions are used.
- **Generic by design:** categories are plain strings, so new certifications need no code changes.

---

## Known Issues And Limitations

- **Double-start race (exams):** two simultaneous start requests can create two unfinished attempts in the same category.
- **Typed text can be lost:** answers are saved when the learner clicks Next or Previous. Text typed on the current question is lost if the tab closes first.
- **Short answer grading is an exact string match:** the typed text and each accepted answer are lowercased, trimmed, have repeated spaces collapsed and lose a final `.`, `!` or `?`. Then they are compared exactly. There is no typo tolerance, so `15` and `fifteen` must both be listed. Authors separate accepted answers with `;` in the question form. Multiple choice is all-or-nothing.
- **Categories are plain strings:** the server reuses an existing spelling when the new one differs only by case. There is no way to rename or merge categories.
- **Questions used in an attempt can't be deleted:** `AttemptQuestion → Question` uses `onDelete: Restrict`.
- **Essay questions** exist in the schema, but exams and practice only use multiple choice and short answer.
- **Question Manager role:** it exists and has review rights, but there is no screen to grant or revoke it.
- **Question count has no UI:** the exam API and the practice API both accept a number of questions, but the intro pages always use the default of 20. For exams, `count` only applies when a new attempt is created, and a category with fewer approved questions than requested gives a shorter exam.
- **Test coverage is partial**

---

## License

WIP

---

## Our Team

| Name                     | Role          | Links                                                                                                     |
| :----------------------- | :------------ | :-------------------------------------------------------------------------------------------------------- |
| **Adewale Agboke**       | Scrum Master  | [GitHub](https://github.com/Adewal246) / [LinkedIn](https://linkedin.com/in/adewaleagboke/)               |
| **Tunde Ademola Kujore** | Product Owner | [GitHub](https://github.com/dhemmyhardy) / [LinkedIn](https://www.linkedin.com/in/tundeademolakujore/)    |
| **Dustin Hoeppner**      | Web Developer | [GitHub](https://github.com/dhoepp) / [LinkedIn](https://linkedin.com/in/dustin-hoeppner)                 |
| **William Barus**        | Web Developer | [GitHub](https://github.com/maki-keep) / [LinkedIn](https://www.linkedin.com/in/william-barus-3821a8234/) |
| **Eva Langerova**        | Web Developer | [GitHub](https://github.com/eva-lng) / [LinkedIn](https://www.linkedin.com/in/eva-langerova-61059027a/)   |
