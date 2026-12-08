import { Link, useSearchParams } from "react-router";
import ResetPasswordForm from "../components/ResetPasswordForm.tsx";
import logo from "../assets/logos/thejobhackers_fb_333399_300_pixels_transparent.png";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <title>Reset Password | Agile Practice Exam</title>
      <div className="bg-surface border border-line rounded-card shadow-card w-full max-w-md p-8 sm:p-10">
        <Link to="/" className="mb-4 flex justify-center">
          <img src={logo} alt="The Job Hackers" className="h-16 w-auto" />
        </Link>

        <h1 className="mb-1 text-center text-xl">Reset your password</h1>

        {!token ? (
          <div className="space-y-4 text-center">
            <p role="alert" className="text-sm text-danger-fg">
              This password reset link is invalid or missing.
            </p>
            <Link
              to="/forgot-password"
              className="text-accent-fg hover:underline"
            >
              Request another reset link
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-6 text-center text-fg-muted">
              Choose a new password for your account.
            </p>
            <ResetPasswordForm token={token} />
          </>
        )}
      </div>
    </main>
  );
}
