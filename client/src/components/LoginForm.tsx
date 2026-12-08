import { Link, useNavigate } from "react-router";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginFormSchema, type LoginInput } from "../schemas/authSchema.ts";
import type { LoginRequest } from "@x02/shared";
import { ApiError } from "../api/client.ts";
import { useAuth } from "../auth/useAuth.ts";

export default function LoginForm() {
  const { login } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginFormSchema),
    mode: "onTouched",
  });

  const navigate = useNavigate();

  const onSubmit: SubmitHandler<LoginInput> = async (data) => {
    const request: LoginRequest = {
      email: data.email,
      password: data.password,
    };
    try {
      await login(request);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      // The API deliberately returns one generic message for invalid credentials.
      if (error instanceof ApiError) {
        // form-level errors
        setError("root.server", {
          type: String(error.status),
          message: error.message,
        });

        return;
      }

      setError("root.server", {
        type: "network",
        message: "Couldn't reach the server. Please try again.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          type="email"
          id="email"
          {...register("email")}
          aria-invalid={!!errors.email}
          aria-describedby="email-error"
          className="field"
          placeholder="example@domain.com"
          autoComplete="email"
        />
        {errors?.email && (
          <p id="email-error" role="alert" className="field-error">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          type="password"
          id="password"
          {...register("password")}
          aria-invalid={!!errors.password}
          aria-describedby="password-error"
          className="field"
          autoComplete="current-password"
        />
        {errors?.password && (
          <p id="password-error" role="alert" className="field-error">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="text-right">
        <Link
          to="/forgot-password"
          className="text-sm text-accent-fg hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      {errors.root?.server && (
        <p role="alert" className="field-error">
          {errors.root.server.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full btn-primary mt-3"
      >
        Login
      </button>
    </form>
  );
}
