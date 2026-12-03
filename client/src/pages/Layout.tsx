import { Outlet, NavLink, Link, useNavigate } from "react-router";
import { useState } from "react";
import { useAuth } from "../auth/useAuth.ts";
import logo from "../assets/logos/thejobhackers_fb_white_300_pixels_transparent.png";

const adminLinks = [
  { label: "Dashboard", to: "/dashboard", end: true },
  { label: "Exams", to: "/exams", end: true },
  { label: "Questions", to: "/questions", end: false },
  // { label: "Users", to: "#", end: false },
  // { label: "Reports", to: "#", end: false },
];

const learnerLinks = [
  { label: "Dashboard", to: "/dashboard", end: true },
  { label: "Exams", to: "/exams", end: true },
  { label: "Journal", to: "/journal", end: false },
  { label: "Questions", to: "/questions", end: false },
];

export default function Layout() {
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    try {
      setLogoutError(null);
      await logout();
      navigate("/login");
    } catch (error) {
      console.error(error);
      setLogoutError("Couldn't log out. Please try again.");
    }
  };

  const links = user?.role === "ADMIN" ? adminLinks : learnerLinks;

  return (
    <div className="flex flex-col h-dvh">
      <header className="lg:mb-4 bg-nav">
        <div className="container mx-auto flex justify-between items-center px-2">
          <Link
            to="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <img src={logo} alt="The Job Hackers" className="h-16 w-auto" />
          </Link>

          <nav
            aria-label="Main navigation"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            {links.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    isActive
                      ? "bg-white/15 font-bold text-white"
                      : "text-nav-fg hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={onLogout}
              className="rounded-full px-3.5 py-2 text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 text-nav-fg-muted hover:bg-white/10 hover:text-white"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl p-5">
        {logoutError && (
          <p role="alert" className="field-error text-center">
            {logoutError}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
