export type Theme = "light" | "dark";

declare global {
  interface Window {
    /** Set by themeScript before the page is drawn. */
    chooseTheme?: (theme: Theme) => void;
  }
}

/**
 * Small script in the head of every page. It sets data-theme (what is shown) on <html>.
 * Without a choice the app follows the phone, also when the phone changes while the app is open.
 * A tap on the button wins and is remembered on this device. A tap that makes the app the same
 * as the phone again forgets the choice, so the app follows the phone again.
 */
export const themeScript = `(function () {
  var html = document.documentElement;
  var phone = matchMedia("(prefers-color-scheme: dark)");
  var bar = document.createElement("meta");
  bar.name = "theme-color";
  document.head.appendChild(bar);
  var chosen;
  function read() {
    try { chosen = localStorage.getItem("theme"); } catch (e) {}
    if (chosen !== "light" && chosen !== "dark") chosen = null;
  }
  function phoneTheme() { return phone.matches ? "dark" : "light"; }
  function show() {
    var theme = chosen || phoneTheme();
    html.dataset.theme = theme;
    bar.content = theme === "dark" ? "#08242c" : "#eef5f6";
  }
  window.chooseTheme = function (next) {
    chosen = next === phoneTheme() ? null : next;
    try {
      if (chosen) localStorage.setItem("theme", chosen);
      else localStorage.removeItem("theme");
    } catch (e) {}
    show();
  };
  phone.addEventListener("change", show);
  addEventListener("storage", function () { read(); show(); });
  addEventListener("pageshow", function (event) { if (event.persisted) { read(); show(); } });
  read();
  show();
})();`;
