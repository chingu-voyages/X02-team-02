import { Link } from "react-router";
import { useAuth } from "../auth/useAuth.ts";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <section aria-labelledby="dashboard-heading">
      <title>Dashboard | Agile Practice Exam</title>
      <h1 id="dashboard-heading" className="mb-3 text-2xl font-semibold">
        Welcome, {user?.username}!
      </h1>
      <p className="text-fg-muted">
        You're signed in. Your protected dashboard is ready.
      </p>
      <p className="mt-4">
        <Link to="/exams" className="text-accent-fg hover:underline">
          Browse exams
        </Link>
      </p>
    </section>
  );
}
