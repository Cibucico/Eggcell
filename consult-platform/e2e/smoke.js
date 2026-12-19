/**
 * Smoke test: quick, read-only checks that a deployment is up and behaving.
 * It only loads pages (no sign-up, no forms), so it is safe to run against
 * any copy of the site, including the live one.
 *   E2E_BASE_URL=https://eggcell.vercel.app node e2e/smoke.js
 *   node e2e/smoke.js                       (defaults to http://localhost:3000)
 */
const { chromium } = require("playwright");

const BASE = (process.env.E2E_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
let failures = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok || !detail ? "" : ` -> ${detail}`}`);
};

(async () => {
  const started = Date.now();

  // Public pages answer quickly and successfully.
  for (const p of ["/", "/about", "/login", "/register", "/forgot-password", "/legal/privacy", "/legal/terms"]) {
    const t = Date.now();
    const res = await fetch(`${BASE}${p}`, { redirect: "manual" });
    check(res.status === 200, `${p} answers 200`, `HTTP ${res.status}`);
    check(Date.now() - t < 8000, `${p} answers within 8 s`, `${Date.now() - t} ms`);
  }

  // Members-only and staff pages send signed-out visitors to the login page.
  for (const p of ["/dashboard", "/admin", "/toolkit", "/meeting-room", "/investors", "/contact", "/book"]) {
    const res = await fetch(`${BASE}${p}`, { redirect: "manual" });
    const to = res.headers.get("location") ?? "";
    check(res.status >= 300 && res.status < 400 && to.includes("/login"), `${p} asks visitors to log in`, `HTTP ${res.status} ${to}`);
  }

  // Unknown pages are a proper 404.
  const missing = await fetch(`${BASE}/this-page-does-not-exist-${Date.now()}`);
  check(missing.status === 404, "unknown pages answer 404", `HTTP ${missing.status}`);

  // Search engines and the installable app.
  const robots = await fetch(`${BASE}/robots.txt`);
  check(robots.ok && (await robots.text()).toLowerCase().includes("sitemap"), "robots.txt points to the sitemap");
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  check(sitemap.includes("/about") && !sitemap.includes("/toolkit") && !sitemap.includes("/admin"), "sitemap lists public pages only");
  const manifest = await fetch(`${BASE}/manifest.webmanifest`);
  check(manifest.ok && Boolean((await manifest.json()).name), "web app manifest loads");

  // The payment webhook is closed while payments are off.
  const itn = await fetch(`${BASE}/api/payfast/itn`, { method: "POST", body: "x=1" });
  check(itn.status === 404 || itn.status === 400, "payment webhook refuses junk", `HTTP ${itn.status}`);

  // Security headers.
  const home = await fetch(`${BASE}/`);
  const h = (n) => home.headers.get(n) ?? "";
  check(h("x-frame-options") === "SAMEORIGIN", "X-Frame-Options is sent");
  check(h("x-content-type-options") === "nosniff", "X-Content-Type-Options is sent");
  check(h("referrer-policy") !== "", "Referrer-Policy is sent");
  check(h("content-security-policy").includes("frame-ancestors"), "Content-Security-Policy is sent");
  check(h("strict-transport-security").includes("max-age"), "Strict-Transport-Security is sent");
  check(!home.headers.has("x-powered-by"), "X-Powered-By is not sent");

  // The home page renders in a real browser without script errors.
  const browser = await chromium.launch();
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    // Vercel Analytics is served by Vercel itself, so it is missing on a local server.
    const vercelOnly = (text) => text.includes("/_vercel/");
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      const text = m.text();
      // Failed downloads are reported below with their address.
      if (m.type() === "error" && !text.startsWith("Failed to load resource") && !vercelOnly(text)) errors.push(text);
    });
    page.on("response", (r) => {
      if (r.status() >= 400 && !vercelOnly(r.url())) errors.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(`${BASE}/`, { waitUntil: "load" });
    const label = viewport.width < 500 ? "phone" : "desktop";
    check(await page.locator("h1").first().isVisible(), `home shows its headline (${label})`);
    check(await page.getByRole("link", { name: "Log in" }).first().isVisible().catch(() => false), `home offers a log in (${label})`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check(!overflow, `home has no sideways scrolling (${label})`);
    check(errors.length === 0, `home has no browser errors (${label})`, errors.slice(0, 2).join(" | "));
    await page.close();
  }
  await browser.close();

  console.log(`\n${BASE} checked in ${((Date.now() - started) / 1000).toFixed(1)} s`);
  console.log(failures === 0 ? "ALL SMOKE CHECKS PASSED" : `${failures} SMOKE CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => {
  console.error("\nSTOPPED:", err.message.split("\n").slice(0, 6).join("\n"));
  process.exit(1);
});
