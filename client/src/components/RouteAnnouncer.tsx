import { useEffect, useState } from "react";
import { useLocation } from "react-router";

function routeLabel(pathname: string) {
  if (pathname === "/") return "Home";
  if (pathname === "/login") return "Log in";
  if (pathname === "/register") return "Register";
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname.startsWith("/admin")) return "Administration";
  if (pathname.startsWith("/exams")) return "Exams";
  if (pathname.startsWith("/questions")) return "Questions";
  if (pathname === "/journal") return "Journal";
  if (pathname === "/practice-exam") return "Practice exam";
  return "Page";
}

export default function RouteAnnouncer() {
  const { pathname } = useLocation();
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const label = routeLabel(pathname);
    setAnnouncement(`${label} page`);

    // Move keyboard and screen-reader focus to the new page's main landmark.
    const main = document.querySelector<HTMLElement>("main");
    if (main) {
      main.setAttribute("tabindex", "-1");
      main.focus();
    }
  }, [pathname]);

  return (
    <div
      key={pathname}
      className="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {announcement}
    </div>
  );
}
