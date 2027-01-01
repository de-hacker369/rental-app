/**
 * The Content-Security-Policy: a list that tells the browser what a page may load. Everything else is blocked.
 * Scripts come only from our own address, or carry the secret code of this one page (the nonce).
 * So no tracker, no analytics and no script from another website can run.
 */
export function pageRules(nonce: string, supabaseUrl: string | undefined, developing = false) {
  const supabase = supabaseUrl ? ` ${new URL(supabaseUrl).origin}` : "";
  return [
    "default-src 'self'",
    // React needs eval while developing, for its error pages. Never online.
    `script-src 'self' 'nonce-${nonce}'${developing ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", // colours and sizes that a page works out itself, such as the bars of a chart
    `img-src 'self' blob: data:${supabase}`, // receipt photos come from Supabase, blob: is a photo you just chose
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
