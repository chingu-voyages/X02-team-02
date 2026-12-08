import { Link } from "react-router";
import logo from "../assets/logos/thejobhackers_fb_white_300_pixels_transparent.png";
import { ArrowRight, Shuffle, ChartSpline, TimerOff } from "lucide-react";

export default function HomePage() {
  return (
    <>
      <main className="focus:outline-none">
        <title>Home Page | Agile Practice Exam</title>
        <section
          aria-labelledby="hero-title"
          className="px-5 py-14 sm:px-8 sm:py-20 lg:py-24"
        >
          <div className="mx-auto flex max-w-[860px] flex-col items-center gap-5 text-center sm:gap-6">
            <p className="eyebrow">Scrum & agile certification practice</p>
            <h1
              id="hero-title"
              className="text-balance font-display text-4xl font-semibold leading-[1.12] text-fg sm:text-5xl lg:text-[56px]"
            >
              Practice until the exam feels easy.
            </h1>
            <p className="max-w-[640px] text-pretty text-lg leading-relaxed text-fg-muted sm:text-xl">
              Random questions on every attempt, your score at the end, and the
              correct answers to learn from. No timer, no pressure.
            </p>
            <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row sm:justify-center sm:gap-3.5">
              <Link
                to="/register"
                className="btn-primary min-h-13 w-full px-7 text-base sm:w-auto"
              >
                Create free account <ArrowRight className="size-[18px]" />
              </Link>
              <Link
                to="/practice-exam"
                className="btn-secondary min-h-13 w-full px-7 text-base sm:w-auto"
              >
                Try a practice exam
              </Link>
            </div>
            <p className="text-sm text-fg-muted">
              No account needed for the practice exam.
            </p>
          </div>
        </section>

        {/* How it works */}
        <section
          aria-labelledby="how-title"
          className="mx-auto w-full max-w-[1100px] px-5 pb-16 pt-6 sm:px-8 sm:pb-24"
        >
          <h2
            id="how-title"
            className="mb-6 font-display text-2xl font-semibold text-fg"
          >
            How it works
          </h2>
          <ul className="grid gap-5 md:grid-cols-3">
            <li className="flex flex-col gap-3 rounded-control border border-line bg-surface p-6">
              <span className="flex size-11 items-center justify-center rounded-control bg-accent-soft text-accent">
                <Shuffle className="size-[22px]" aria-hidden="true" />
              </span>
              <h3 className="font-display text-lg font-semibold text-fg">
                Different every attempt
              </h3>
              <p className="text-[15px] leading-relaxed text-fg-muted">
                Questions are picked at random, so you learn the material and
                not the order.
              </p>
            </li>
            <li className="flex flex-col gap-3 rounded-control border border-line bg-surface p-6">
              <span className="flex size-11 items-center justify-center rounded-control bg-accent-soft text-accent">
                <TimerOff className="size-[22px]" aria-hidden="true" />
              </span>
              <h3 className="font-display text-lg font-semibold text-fg">
                Go at your own pace
              </h3>
              <p className="text-[15px] leading-relaxed text-fg-muted">
                There is no time limit, and you can go back to any question you
                are unsure about.
              </p>
            </li>
            <li className="flex flex-col gap-3 rounded-control border border-line bg-surface p-6">
              <span className="flex size-11 items-center justify-center rounded-control bg-accent-soft text-accent">
                <ChartSpline className="size-[22px]" aria-hidden="true" />
              </span>
              <h3 className="font-display text-lg font-semibold text-fg">
                Learn from your results
              </h3>
              <p className="text-[15px] leading-relaxed text-fg-muted">
                See your score and the correct answers, and track your progress
                in your journal.
              </p>
            </li>
          </ul>
        </section>

        {/* Call to action band */}
        <section
          aria-labelledby="cta-title"
          className="bg-accent px-5 py-16 text-center sm:px-8 sm:py-20"
        >
          <div className="mx-auto flex max-w-[640px] flex-col items-center gap-4">
            <h2
              id="cta-title"
              className="text-balance font-display text-2xl font-semibold leading-tight text-white sm:text-[32px]"
            >
              Ready for your first attempt?
            </h2>

            <p className="text-pretty text-lg leading-relaxed text-nav-fg">
              Create a free account to keep your scores, or try the practice
              exam first.
            </p>

            <div className="flex w-full flex-col gap-3 pt-3 sm:w-auto sm:flex-row sm:gap-3.5">
              <Link to="/register" className="btn-light w-full sm:w-auto">
                Create account
              </Link>
              <Link
                to="/practice-exam"
                className="btn-outline-light w-full sm:w-auto"
              >
                Try a practice exam
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-nav px-5 pb-7 pt-12 sm:px-8">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-8">
          <div className="flex flex-col gap-8 md:flex-row md:justify-between">
            {/* Brand */}
            <div className="flex max-w-sm items-center gap-5">
              <a
                href="https://www.thejobhackers.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <img
                  src={logo}
                  alt="The Job Hackers (opens in a new tab)"
                  className="h-24 w-auto"
                />
              </a>
              <p className="text-[15px] leading-relaxed text-nav-fg-muted">
                An open-source quiz engine app for Scrum and agile
                certifications practice.
              </p>
            </div>

            {/* Contributors */}
            <nav aria-label="Contributors" className="flex flex-col gap-2.5">
              <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-nav-fg-muted">
                Built by
              </h2>
              <ul className="grid grid-cols-2 gap-x-7 gap-y-1 sm:flex sm:flex-wrap">
                <li>
                  <a
                    href="https://github.com/Adewal246"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-sm py-1.5 text-[15px] text-nav-fg transition
                         hover:text-white hover:underline
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    Adewale Agboke
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/dhoepp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-sm py-1.5 text-[15px] text-nav-fg transition
                         hover:text-white hover:underline
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    Dustin Hoeppner
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/eva-lng"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-sm py-1.5 text-[15px] text-nav-fg transition
                         hover:text-white hover:underline
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    Eva Langerova
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/dhemmyhardy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-sm py-1.5 text-[15px] text-nav-fg transition
                         hover:text-white hover:underline
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    Tunde Ademola Kujore
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/maki-keep"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-sm py-1.5 text-[15px] text-nav-fg transition
                         hover:text-white hover:underline
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    William Barus
                  </a>
                </li>
              </ul>
            </nav>
          </div>

          <p className="border-t border-white/15 pt-5 text-sm text-nav-fg-muted">
            A Chingu VoyageXP project built in collaboration with The Job
            Hackers.
          </p>
        </div>
      </footer>
    </>
  );
}
