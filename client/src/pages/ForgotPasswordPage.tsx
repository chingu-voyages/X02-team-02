import { Link } from "react-router";
import ForgotPasswordForm from "../components/ForgotPasswordForm.tsx";
import logo from "../assets/logos/thejobhackers_fb_333399_300_pixels_transparent.png";

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <title>Forgot Password | Agile Practice Exam</title>
      <div className="bg-surface border border-line rounded-card shadow-card w-full max-w-md p-8 sm:p-10">
        <Link to="/" className="mb-4 flex justify-center">
          <img src={logo} alt="The Job Hackers" className="h-16 w-auto" />
        </Link>

        <h1 className="mb-1 text-center text-xl">Forgot password?</h1>

        <p className="mb-6 text-center text-fg-muted">
          Enter your email address and we'll send you a link to reset your
          password.
        </p>

        <ForgotPasswordForm />

        <p className="mt-4 text-center text-sm text-fg-muted">
          Remember your password?{" "}
          <Link to="/login" className="text-accent-fg hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
