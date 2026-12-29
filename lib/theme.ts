export type ThemeChoice = "light" | "dark" | "phone";

declare global {
  interface Window {
    /** Set by themeScript before the page is drawn. */
    chooseTheme?: (choice: ThemeChoice) => void;
  }
}

/**
 * Small script in the head of every page. It sets data-theme (what is shown) and
 * data-choice (what the person chose) on <html>, remembers the choice on this
 * device, and follows the phone's own setting and the app's other tabs.
 */
export const themeScript = `(function () {
  var html = document.documentElement;
  var phone = matchMedia("(prefers-color-scheme: dark)");
  var bar = document.createElement("meta");
  bar.name = "theme-color";
  document.head.appendChild(bar);
  var choice;
  function read() {
    try { choice = localStorage.getItem("theme"); } catch (e) {}
    if (choice !== "light" && choice !== "dark") choice = "phone";
  }
  function show() {
    var dark = choice === "dark" || (choice === "phone" && phone.matches);
    html.dataset.theme = dark ? "dark" : "light";
    html.dataset.choice = choice;
    bar.content = dark ? "#08242c" : "#eef5f6";
  }
  window.chooseTheme = function (next) {
    choice = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    show();
  };
  phone.addEventListener("change", show);
  addEventListener("storage", function () { read(); show(); });
  addEventListener("pageshow", function (event) { if (event.persisted) { read(); show(); } });
  read();
  show();
})();`;
