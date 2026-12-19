/**
 * Security regression checks for a members-only brand (iNkqubo) against the
 * LOCAL stack. Never point this at the live site: it creates accounts and
 * changes rows directly in the database.
 *   powershell -File supabase/local/start-windows.ps1 -Reset   (or start.sh --reset)
 *   npm run build && npm start
 *   node e2e/security.js
 */
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error("e2e/security.js only runs against a local server.");
  process.exit(1);
}
const DB = process.env.LOCAL_DB ?? "consult_local";
const PSQL = (process.env.PSQL_SUPER ?? "sudo -u postgres psql").split(" ");
const sql = (q) => execFileSync(PSQL[0], [...PSQL.slice(1), "-d", DB, "-tAc", q]).toString().trim();
const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const API = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const stamp = Date.now();
const first = { name: "Thandi First", email: `thandi+${stamp}@example.test`, password: "first member 4242" };
const second = { name: "Lerato Second", email: `lerato+${stamp}@example.test`, password: "second member 4343" };
const pending = { name: "Palesa Pending", email: `palesa+${stamp}@example.test`, password: "pending member 4444" };

let failures = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok || !detail ? "" : ` -> ${detail}`}`);
};
const seen = (locator, timeout = 10000) =>
  locator.first().waitFor({ state: "visible", timeout }).then(() => true, () => false);

async function register(page, user) {
  await page.goto(`${BASE}/register`);
  await page.fill("[name=full_name]", user.name);
  await page.fill("[name=email]", user.email);
  await page.fill("[name=password]", user.password);
  await page.selectOption("[name=gender]", "woman");
  await page.check("[name=consent]");
  await page.click("button[type=submit]");
  await page.waitForURL("**/dashboard", { timeout: 15000 }).catch(() => {});
}
async function signIn(page, user) {
  await page.goto(`${BASE}/login`);
  await page.fill("[name=email]", user.email);
  await page.fill("[name=password]", user.password);
  await page.click("button[type=submit]");
  await page.waitForURL("**/dashboard", { timeout: 15000 }).catch(() => {});
}
const rest = (path, init = {}) =>
  fetch(`${API}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // ---- Database: members-only switch is on for this brand --------------------------
  check(sql("select value from private.settings where key = 'members_only'") === "true", "iNkqubo seed switches members-only on");

  // ---- Data API with only the public key (what a script could do) ------------------
  for (const [table, body] of [
    ["enquiries", { name: "Bot", email: "bot@example.test", message: "spam", consent: true }],
    ["bookings", { name: "Bot", email: "bot@example.test", preferred_date: "2099-01-01", preferred_time: "10:00", consent: true }],
    ["investor_leads", { name: "Bot", email: "bot@example.test", consent: true }],
  ]) {
    const before = sql(`select count(*) from ${table} where email = 'bot@example.test'`);
    const res = await rest(table, { method: "POST", body: JSON.stringify(body) });
    const after = sql(`select count(*) from ${table} where email = 'bot@example.test'`);
    check(res.status >= 400 && before === after, `public key cannot write ${table}`, `HTTP ${res.status}`);
  }
  for (const table of ["chat_conversations", "chat_messages", "profiles", "orders", "discount_codes"]) {
    const res = await rest(`${table}?select=*`);
    const body = res.ok ? await res.json() : [];
    check(!res.ok || body.length === 0, `public key reads nothing from ${table}`, `HTTP ${res.status}, ${body.length} rows`);
  }
  const settings = await fetch(`${API}/rest/v1/settings?select=*`, { headers: { apikey: ANON, "Accept-Profile": "private" } });
  check(!settings.ok, "private schema is not reachable through the data API", `HTTP ${settings.status}`);
  const rpc = await rest("rpc/set_verification", {
    method: "POST",
    body: JSON.stringify({ p_user_id: "00000000-0000-0000-0000-000000000000", p_status: "approved" }),
  });
  check(rpc.status >= 400, "visitors cannot call set_verification", `HTTP ${rpc.status}`);

  // ---- Accounts --------------------------------------------------------------------
  const ctxA = await browser.newContext();
  const a = await ctxA.newPage();
  a.on("pageerror", (e) => errors.push(String(e)));
  await register(a, first);
  await register(await (await browser.newContext()).newPage(), second);
  await register(await (await browser.newContext()).newPage(), pending);
  sql(`update profiles set verification_status = 'approved' where email in ('${first.email}', '${second.email}')`);

  // ---- An unapproved member is stopped by the database too -------------------------
  const pendingUser = await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email: pending.email, password: pending.password }),
  }).then((r) => r.json());
  check(Boolean(pendingUser.access_token), "pending member can sign in");
  const asPending = (path, body) =>
    fetch(`${API}/rest/v1/${path}`, {
      method: "POST",
      headers: { apikey: ANON, Authorization: `Bearer ${pendingUser.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const sessionId = sql("select id from live_sessions where price_cents = 0 and published order by starts_at limit 1");
  const seat = await asPending("rpc/register_for_live_session", { p_session_id: sessionId });
  check(seat.status >= 400, "pending member cannot take a seat through the data API", `HTTP ${seat.status}`);
  const enquiry = await asPending("enquiries", {
    user_id: pendingUser.user?.id, name: pending.name, email: pending.email, message: "hello", consent: true,
  });
  check(enquiry.status >= 400, "pending member cannot send an enquiry through the data API", `HTTP ${enquiry.status}`);
  const selfApprove = await fetch(`${API}/rest/v1/profiles?id=eq.${pendingUser.user?.id}`, {
    method: "PATCH",
    headers: { apikey: ANON, Authorization: `Bearer ${pendingUser.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ verification_status: "approved", role: "admin" }),
  });
  check(
    selfApprove.status >= 400 && sql(`select verification_status || '|' || role from profiles where email = '${pending.email}'`) === "pending|member",
    "pending member cannot approve herself or become admin",
    `HTTP ${selfApprove.status}`,
  );

  // ---- Chat stays with its owner on a shared browser -------------------------------
  await signIn(a, first);
  await a.getByRole("button", { name: "Chat with us" }).click();
  const panel = a.locator("#chat-panel");
  await panel.locator("#chat-first").fill(`Private question from Thandi ${stamp}`);
  await panel.locator("#chat-first").press("Enter");
  check(await seen(panel.getByText(`Private question from Thandi ${stamp}`)), "first member starts a chat");
  const chatCookie = (await ctxA.cookies()).find((c) => c.name === "inkqubo_chat");
  check(Boolean(chatCookie), "chat cookie is set (http-only)", "");
  check(chatCookie?.httpOnly === true, "chat cookie cannot be read by page scripts");

  // Someone else signs in on the same browser without signing out first
  // (e.g. the session expired): the old chat cookie is still there.
  await ctxA.clearCookies();
  await ctxA.addCookies([chatCookie]);
  await signIn(a, second);
  await a.getByRole("button", { name: "Chat with us" }).click();
  await a.waitForTimeout(1000);
  check(
    !(await a.locator("#chat-panel").getByText(`Private question from Thandi ${stamp}`).isVisible().catch(() => false)),
    "a leftover chat cookie does not show another member's chat",
  );
  check(await seen(a.locator("#chat-panel").getByText("Hi Lerato, how can we help?")), "the second member gets her own new chat");

  // Signing out forgets the chat cookie.
  await ctxA.clearCookies();
  await ctxA.addCookies([chatCookie]);
  await signIn(a, first);
  await a.goto(`${BASE}/dashboard`);
  await a.getByRole("button", { name: "Sign out" }).click();
  await a.waitForURL(`${BASE}/`, { timeout: 15000 }).catch(() => {});
  check(!(await ctxA.cookies()).some((c) => c.name === "inkqubo_chat"), "signing out removes the chat cookie");

  // ---- Response headers --------------------------------------------------------------
  const res = await fetch(`${BASE}/`);
  const h = (n) => res.headers.get(n) ?? "";
  check(h("x-frame-options") === "SAMEORIGIN", "pages cannot be framed by other sites");
  check(h("x-content-type-options") === "nosniff", "MIME sniffing is off");
  check(h("strict-transport-security").includes("max-age="), "HSTS header is sent");
  check(h("content-security-policy").includes("frame-ancestors 'self'") && h("content-security-policy").includes("object-src 'none'"), "CSP basics are sent");
  check(h("permissions-policy").includes("geolocation=()"), "unused browser features are switched off");
  check(!h("permissions-policy").includes("camera=()") && !h("permissions-policy").includes("microphone=()"), "camera and microphone stay available for the meeting room");
  check(!res.headers.has("x-powered-by"), "framework is not advertised");

  // ---- Keep-alive endpoint ---------------------------------------------------------
  const keep = await fetch(`${BASE}/api/keep-alive`);
  check(keep.status === 200 || keep.status === 401, "keep-alive answers", `HTTP ${keep.status}`);

  // ---- Open redirect -----------------------------------------------------------------
  const login = await browser.newPage();
  await login.goto(`${BASE}/login?next=${encodeURIComponent("//evil.example/steal")}`);
  await login.fill("[name=email]", second.email);
  await login.fill("[name=password]", second.password);
  await login.click("button[type=submit]");
  await login.waitForLoadState("load");
  await login.waitForTimeout(1500);
  check(new URL(login.url()).host === new URL(BASE).host, "login never redirects to another site", login.url());

  check(errors.length === 0, "no browser errors", errors.slice(0, 3).join(" | "));
  await browser.close();
  console.log(failures === 0 ? "\nALL SECURITY CHECKS PASSED" : `\n${failures} SECURITY CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => {
  console.error("\nSTOPPED:", err.message.split("\n").slice(0, 6).join("\n"));
  process.exit(1);
});
