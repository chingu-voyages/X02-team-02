import { Link } from "react-router";
import RegisterForm from "../components/RegisterForm.tsx";
import logo from "../assets/logos/thejobhackers_fb_333399_300_pixels_transparent.png";

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <title>Register | Agile Practice Exam</title>
      <div className="bg-surface border border-line rounded-card shadow-card w-full max-w-md p-8 sm:p-10">
        <Link to="/" className="mb-4 flex justify-center">
          <img src={logo} alt="The Job Hackers" className="h-16 w-auto" />
        </Link>
        <h1 className="text-xl text-center mb-1">Register</h1>
        <p className="text-center text-fg-muted mb-6">
          Sign up to start practicing.
        </p>
        <RegisterForm />
        <p className="mt-2 text-center text-sm text-fg-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-accent-fg hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
