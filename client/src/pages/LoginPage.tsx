import { Link } from "react-router";
import LoginForm from "../components/LoginForm";
import logo from "../assets/logos/thejobhackers_fb_333399_300_pixels_transparent.png";

export default function LoginPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <title>Log In | Agile Practice Exam</title>
      <div className="bg-surface border border-line rounded-card shadow-card w-full max-w-md p-8 sm:p-10">
        <Link to="/" className="mb-4 flex justify-center focus-visible">
          <img src={logo} alt="The Job Hackers" className="h-16 w-auto" />
        </Link>
        <h1 className="text-xl text-center mb-1">Log in</h1>
        <p className="text-center text-fg-muted mb-6">
          Welcome back. Keep practicing.
        </p>
        <LoginForm />
        <p className="mt-2 text-center text-sm text-fg-muted">
          Don't have an account?{" "}
          <Link to="/register" className="text-accent-fg hover:underline">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
