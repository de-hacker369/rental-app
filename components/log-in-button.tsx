import { ViewTransition } from "react";
import { useWords } from "./language";

const pair = { name: "log-in-ball", default: "none", share: { "log-in": "log-in-ball", default: "none" } } as const;

/** Goes in the owner's and tenant's pages. React needs the ball's partner there, or it does not move. */
export function BallLandsHere() {
  return (
    <ViewTransition {...pair}>
      <span aria-hidden="true" className="pointer-events-none fixed top-1/2 left-1/2 size-px" />
    </ViewTransition>
  );
}

/**
 * Only for log in. While the server checks, the button shrinks into a teal ball with a spinner.
 * When the next page is ready, the ball grows and opens it. See "Log in" in app/globals.css.
 */
export function LogInButton({ busy }: { busy: boolean }) {
  const { t } = useWords();
  return (
    <>
      <button
        type="submit"
        aria-disabled={busy}
        onClick={(event) => {
          if (busy) event.preventDefault();
        }}
        className="log-in-button press relative block w-full cursor-pointer rounded-[15px] text-[19px] leading-[26px] font-semibold text-white aria-disabled:cursor-default"
      >
        <ViewTransition {...pair}>
          <span className="log-in-ball flex min-h-[54px] w-full items-center justify-center bg-teal">
            <span className="log-in-words pt-1">{busy ? t.login.busy : t.login.button}</span>
            <svg className="log-in-spinner absolute" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" opacity="0.35" />
              <path d="M11 3A8 8 0 0 1 19 11" />
            </svg>
          </span>
        </ViewTransition>
      </button>
      <span role="status" className="sr-only">
        {busy ? t.login.busy : ""}
      </span>
    </>
  );
}

/** Tells the CSS where the ball is. Call it just before the next page opens. */
export function aimBall(form: HTMLFormElement) {
  const box = form.querySelector(".log-in-button")!.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const html = document.documentElement;
  html.style.viewTransitionName = "root"; // without this, React leaves the page itself out of the movement
  html.style.setProperty("--spread-x", `${x}px`);
  html.style.setProperty("--spread-y", `${y}px`);
  html.style.setProperty("--spread-size", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
}
