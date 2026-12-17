/**
 * End-to-end checks for a community brand (iNkqubo) against the local stack.
 *   NEXT_PUBLIC_BRAND=inkqubo ./supabase/local/start.sh --reset
 *   npm run build && npm start
 *   node e2e/inkqubo.js
 * Set E2E_JAAS=1 when the server runs with (test) JaaS keys to check the
 * video room loads.
 */
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const DB = process.env.LOCAL_DB ?? "consult_local";
const PSQL = (process.env.PSQL_SUPER ?? "sudo -u postgres psql").split(" ");
const sql = (q) => execFileSync(PSQL[0], [...PSQL.slice(1), "-d", DB, "-tAc", q]).toString().trim();

const stamp = Date.now();
const admin = { name: "Ada Admin", email: `ada+${stamp}@example.test`, password: "correct horse 42" };
const member = { name: "Naledi Dlamini", email: `naledi+${stamp}@example.test`, password: "battery staple 77" };
const other = { name: "Zola Other", email: `zola+${stamp}@example.test`, password: "another pass 99" };

let failures = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok || !detail ? "" : ` -> ${detail}`}`);
};
const path = (page) => new URL(page.url()).pathname;
const seen = (locator, timeout = 10000) =>
  locator.first().waitFor({ state: "visible", timeout }).then(() => true, () => false);
async function until(fn, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (fn()) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function register(page, user, gender = "woman") {
  await page.goto(`${BASE}/register`);
  await page.fill("[name=full_name]", user.name);
  await page.fill("[name=email]", user.email);
  await page.fill("[name=password]", user.password);
  await page.selectOption("[name=gender]", gender);
  await page.check("[name=consent]");
  await page.click("button[type=submit]");
}

async function signIn(page, user) {
  await page.goto(`${BASE}/login`);
  await page.fill("[name=email]", user.email);
  await page.fill("[name=password]", user.password);
  await page.click("button[type=submit]");
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (viewport = { width: 1280, height: 900 }) => {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(String(e)));
    return page;
  };

  // ---- Public site: the introduction only -------------------------------------
  const v = await newPage();
  await v.goto(`${BASE}/`);
  check(await seen(v.getByRole("heading", { level: 1, name: /A space for women/ })), "home shows the headline");
  check(!(await v.locator('img[alt^="Painting"]').count()), "home shows no painting until the new one arrives");
  check(await seen(v.getByText(/they deserve the opportunity to build the table/)), "home shows the About Us text");
  for (const t of ["Our Vision and Mission", "Our Mission", "Our Vision", "Our Purpose", "Who We Serve"]) {
    check(await seen(v.getByText(t, { exact: true })), `home shows ${t}`);
  }
  check(await seen(v.getByText("Why we")), "home shows why we exist");
  check(await seen(v.getByRole("link", { name: "Log in" })), "home offers a log in");
  check(await seen(v.getByRole("link", { name: /Become a member/ })), "home offers membership");
  check(await seen(v.locator("#contact form")), "home ends with the public contact form");
  check(!(await v.locator('a[href^="/toolkit"], a[href^="/meeting-room"], a[href^="/investors"], a[href^="/book"]').count()), "home links to no members-only page");
  check(!(await v.getByRole("button", { name: "Chat with us" }).isVisible().catch(() => false)), "visitors see no chat button");
  check(await seen(v.getByRole("link", { name: "iNkqubo Consultancy home" })), "logo links home");

  await v.getByRole("button", { name: "Open menu" }).click();
  const menu = v.locator("#site-menu");
  check(await seen(menu.getByRole("link", { name: "About Us", exact: true })), "visitor menu lists About Us");
  check(await seen(menu.getByRole("link", { name: "Contact", exact: true })), "visitor menu lists Contact");
  check(!(await menu.getByRole("link", { name: "Business Resources" }).count()), "visitor menu hides members pages");

  for (const p of ["/toolkit", "/toolkit/finance", "/meeting-room", "/investors", "/book", "/live/anything"]) {
    await v.goto(`${BASE}${p}`);
    check(path(v) === "/login", `visitors are sent to log in from ${p}`, v.url());
  }

  await v.goto(`${BASE}/about`);
  check(await seen(v.locator('img[alt^="iNkqubo Consultancy logo"]')), "about shows the full logo");
  check(await seen(v.locator("#contact form")), "about ends with the contact form");
  await v.goto(`${BASE}/contact`);
  check(path(v) === "/contact", "contact page is public");

  // Visitors can send an enquiry from the home page.
  await v.goto(`${BASE}/`);
  const form = v.locator("#contact form");
  await form.locator("[name=name]").fill("Thembi Visitor");
  await form.locator("[name=email]").fill(`thembi+${stamp}@example.test`);
  await form.locator("[name=company]").fill("Thembi's Kitchen");
  await form.locator("[name=service_id]").selectOption({ label: "Marketing" });
  await form.locator("[name=message]").fill("I need help finding customers for my catering business.");
  await form.locator("[name=consent]").check();
  await form.getByRole("button", { name: "Send enquiry" }).click();
  check(await seen(v.getByText("Your enquiry has been received")), "visitor's enquiry is received");
  check(
    sql(`select e.company || '|' || s.title from enquiries e join services s on s.id = e.service_id where e.email='thembi+${stamp}@example.test'`) === "Thembi's Kitchen|Marketing",
    "enquiry saved with business name and topic",
  );
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  check(!sitemap.includes("/toolkit") && sitemap.includes("/about") && sitemap.includes("/contact"), "sitemap lists only public pages");

  // ---- Sign-up with the gender question -------------------------------------
  const m = await newPage();
  await register(m, { ...other, email: `man+${stamp}@example.test` }, "man");
  check(await seen(m.getByText("Membership is for women")), "choosing Man is refused");
  check(sql(`select count(*) from auth.users where email='man+${stamp}@example.test'`) === "0", "no account is made for a refused sign-up");

  await register(m, member, "woman");
  await m.waitForURL("**/dashboard", { timeout: 15000 }).catch(() => {});
  check(path(m) === "/dashboard", "a woman can sign up", m.url());
  check(await seen(m.getByText("Your membership is being reviewed")), "dashboard says the membership is being reviewed");
  check(
    sql(`select verification_status || '|' || coalesce(verification_note,'') from profiles where email='${member.email}'`) ===
      "pending|Chose 'Woman' at sign-up",
    "membership waits for approval",
  );
  for (const p of ["/toolkit", "/meeting-room", "/investors"]) {
    await m.goto(`${BASE}${p}`);
    check(path(m) === "/dashboard" && (await seen(m.getByText("That page is for approved members"))), `${p} stays locked until approval`, m.url());
  }
  check(!(await m.getByRole("button", { name: "Chat with us" }).isVisible().catch(() => false)), "no chat before approval");

  // ---- Admin ---------------------------------------------------------------
  const a = await newPage();
  await register(a, admin, "woman");
  await a.waitForURL("**/dashboard", { timeout: 15000 }).catch(() => {});
  sql(`update profiles set role='admin' where email='${admin.email}'`);
  await a.goto(`${BASE}/admin`);
  check(await seen(a.getByText("Members to approve")), "admin dashboard shows members to approve");
  check(await seen(a.getByText("Unanswered chats")), "admin dashboard shows unanswered chats");
  check(await seen(a.getByRole("link", { name: "Business resources" })), "admin menu says Business resources");

  await a.goto(`${BASE}/admin/users`);
  check(await seen(a.getByText(/waiting for approval/)), "members page lists members waiting");
  const row = a.locator("tr", { hasText: member.email });
  check(await seen(row.getByText("Chose 'Woman' at sign-up")), "members page shows how she was checked");
  await row.getByRole("button", { name: "Approve" }).click();
  await a.waitForURL("**/admin/users?saved=1");
  check(sql(`select verification_status from profiles where email='${member.email}'`) === "approved", "admin approves the member");

  // ---- Approved member: the members area -------------------------------------
  await m.goto(`${BASE}/dashboard`);
  check(await seen(m.getByText("Your membership is approved")), "member sees she is approved");
  check(await seen(m.getByText("Your members area")), "dashboard shows the members area");
  await m.getByRole("button", { name: "Open menu" }).click();
  const mmenu = m.locator("#site-menu");
  for (const label of ["About", "Business Resources", "Operations", "Marketing", "Finance", "Meeting room", "Investors", "Contact"]) {
    check(await seen(mmenu.getByRole("link", { name: label, exact: true })), `member menu lists ${label}`);
  }
  await mmenu.getByRole("link", { name: "Finance", exact: true }).click();
  await m.waitForURL("**/toolkit/finance");
  check(await seen(m.getByRole("link", { name: /Separate your business and personal money/ })), "finance lists its guides in order");
  await m.getByRole("link", { name: /Separate your business and personal money/ }).click();
  check(await seen(m.getByRole("heading", { level: 1, name: /Separate your business/ })), "a guide opens");
  check(await seen(m.getByText("Next guide")), "a guide links to the next one");
  await m.goto(`${BASE}/investors`);
  check(path(m) === "/investors", "approved member opens investor opportunities");

  // Contact form, for members.
  await m.goto(`${BASE}/contact`);
  await m.fill("[name=name]", member.name);
  await m.fill("[name=email]", member.email);
  await m.selectOption("[name=service_id]", { label: "Marketing" });
  await m.fill("[name=message]", "I need help finding customers for my catering business.");
  await m.check("[name=consent]");
  await m.getByRole("button", { name: "Send enquiry" }).click();
  check(await seen(m.getByText("Your enquiry has been received")), "contact form confirms");
  check(sql(`select count(*) from enquiries where email='${member.email}'`) === "1", "enquiry is saved");

  // Book an online consultation.
  await m.goto(`${BASE}/book`);
  await m.fill("[name=name]", member.name);
  await m.fill("[name=email]", member.email);
  await m.fill("[name=preferred_date]", await m.getAttribute("[name=preferred_date]", "min"));
  await m.selectOption("[name=preferred_time]", "10:00");
  await m.check("[name=consent]");
  await m.click("button[type=submit]");
  check(await seen(m.getByText("Your request has been received")), "member requests a consultation");

  // ---- Chat: members just type, no form ---------------------------------------
  const chat = await newPage({ width: 390, height: 844 });
  await signIn(chat, member);
  await chat.waitForURL("**/dashboard");
  await chat.getByRole("button", { name: "Chat with us" }).click();
  const panel = chat.locator("#chat-panel");
  check(await seen(panel.getByText("Hi Naledi, how can we help?")), "chat greets the member by name");
  check(!(await panel.locator("[name=email], [name=name], [name=consent]").count()), "chat asks for no details");
  await panel.locator("#chat-first").fill("Hello, do you help with registering a company?");
  await panel.locator("#chat-first").press("Enter");
  check(await seen(panel.getByText("do you help with registering a company")), "member starts a chat by typing");
  await panel.locator("#chat-body").fill("I am in Soweto.");
  await panel.locator("#chat-body").press("Enter");
  check(await seen(panel.getByText("I am in Soweto.")), "member sends a second message");
  check(
    sql(`select c.visitor_name || '|' || count(*) from chat_messages m join chat_conversations c on c.id = m.conversation_id join profiles p on p.id = c.user_id where p.email='${member.email}' group by c.visitor_name`) === `${member.name}|2`,
    "chat is saved under her account",
  );
  const overflow = await chat.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check(!overflow, "chat panel fits on a phone");

  await a.goto(`${BASE}/admin/chat`);
  check(await seen(a.getByText(member.name)), "chat inbox lists the conversation");
  await a.getByRole("link", { name: new RegExp(member.name) }).click();
  check(await seen(a.getByText("I am in Soweto.")), "admin reads the chat");
  await a.fill("#reply", "Yes, we can help. Book a consultation and we will walk you through CIPC registration.");
  await a.getByRole("button", { name: "Send" }).click();
  await a.waitForLoadState("load");
  check(
    await until(() => sql(`select c.status || '|' || c.unread_for_staff from chat_conversations c join profiles p on p.id = c.user_id where p.email='${member.email}'`) === "in_progress|false"),
    "reply marks the chat answered",
  );
  check(await seen(panel.getByText("walk you through CIPC registration"), 15000), "member sees the reply in her chat");
  // On another device (no chat cookie) her conversation is still there.
  await m.goto(`${BASE}/dashboard`);
  await m.getByRole("button", { name: "Chat with us" }).click();
  check(await seen(m.locator("#chat-panel").getByText("walk you through CIPC registration")), "chat follows her to another device");

  // Business resource written in the admin area
  await a.goto(`${BASE}/admin/content/toolkit/new`);
  await a.fill("#title", `Cash flow basics ${stamp}`);
  await a.selectOption("#category", "finance");
  await a.fill("#summary", "Keep enough cash to pay the bills.");
  await a.getByRole("button", { name: "Text", exact: true }).click();
  await a.locator("ol > li").last().locator("textarea").fill("Cash flow is the money moving **in and out** of your business.");
  await a.getByRole("button", { name: "Video", exact: true }).click();
  await a.locator("ol > li").last().locator("input").first().fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await a.check("#published");
  await a.getByRole("button", { name: "Create" }).click();
  await a.waitForURL("**/admin/content/toolkit/*?saved=1");
  check(true, "admin creates a business resource with text and video");
  let listed = false;
  for (let tries = 0; tries < 3 && !listed; tries += 1) {
    await m.goto(`${BASE}/toolkit/finance`);
    listed = await seen(m.getByText(`Cash flow basics ${stamp}`), 4000);
  }
  check(listed, "new resource appears for members");
  await m.getByText(`Cash flow basics ${stamp}`).click();
  check(await seen(m.locator('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]')), "resource shows the embedded video");

  // Consultation in the meeting room
  await a.goto(`${BASE}/admin/bookings`);
  const booking = a.locator("div", { hasText: member.email }).filter({ has: a.locator("form") }).last();
  await booking.locator("select[name=status]").selectOption("confirmed");
  await booking.locator("[name=use_room]").check();
  await booking.getByRole("button", { name: "Save" }).click();
  await a.waitForURL("**/admin/bookings?saved=1");
  const link = sql(`select meeting_link from bookings where email='${member.email}'`);
  check(/\/meeting-room\/consultation\/[0-9a-f-]{36}$/.test(link), "admin puts the consultation in the meeting room", link);

  await m.goto(`${BASE}/dashboard`);
  check(await seen(m.getByRole("link", { name: "Join meeting" })), "member sees the consultation room link");
  await m.goto(`${BASE}/meeting-room`);
  check(await seen(m.getByText("Upcoming webinars and meetings")), "approved member sees the sessions");
  check(await seen(m.getByText("Opens 30 minutes before the start")), "future sessions show when they open");
  await m.goto(`${BASE}${new URL(link).pathname}`);
  check(await seen(m.getByRole("heading", { name: /Your consultation with/ })), "member opens her consultation room");
  const jaas = process.env.E2E_JAAS === "1";
  if (jaas) {
    check(await seen(m.locator("text=Opening the meeting room…").or(m.locator("iframe"))), "video room starts loading");
  } else {
    check(await seen(m.getByText("The meeting room is being set up")), "room shows set-up notice until keys are added");
  }

  // A member needs a seat before entering a session room that is open now.
  const session = sql("select slug from live_sessions order by starts_at limit 1");
  const sessionId = sql(`select id from live_sessions where slug='${session}'`);
  const soon = new Date(Date.now() + 10 * 60_000 + 2 * 60 * 60_000).toISOString().slice(0, 16);
  await a.goto(`${BASE}/admin/content/live-sessions/${sessionId}`);
  await a.fill("[name=starts_at]", soon);
  await a.getByRole("button", { name: "Save changes" }).click();
  check(await seen(a.getByText("Saved.")), "admin moves the session to start soon");
  sql(`delete from live_registrations where session_id = '${sessionId}' and user_id = (select id from profiles where email='${member.email}')`);
  await m.goto(`${BASE}/meeting-room/${session}`);
  check(await seen(m.getByRole("button", { name: "Join this session" })), "an open room asks the member to take a seat first");
  check(!(await m.getByText(jaas ? "Opening the meeting room" : "The meeting room is being set up").isVisible().catch(() => false)), "the room does not open before she has a seat");
  await m.getByRole("button", { name: "Join this session" }).click();
  await m.waitForURL(`**/meeting-room/${session}`);
  check(await seen(m.getByText(jaas ? "Opening the meeting room" : "The meeting room is being set up")), "after taking a seat she enters the room");
  check(sql(`select count(*) from live_registrations where session_id = '${sessionId}' and user_id = (select id from profiles where email='${member.email}')`) === "1", "her seat is recorded");

  // Admins host any session at any time.
  await a.goto(`${BASE}/meeting-room/${session}`);
  check(await seen(a.getByText(jaas ? "You are hosting" : "The meeting room is being set up")), "admin can open a session room early");

  // Another approved member cannot open her consultation room.
  const o = await newPage();
  await register(o, other, "woman");
  await o.waitForURL("**/dashboard", { timeout: 15000 }).catch(() => {});
  sql(`update profiles set verification_status='approved' where email='${other.email}'`);
  const res = await o.goto(`${BASE}${new URL(link).pathname}`);
  check(res.status() === 404 || (await seen(o.getByText("We could not find that page"))), "another member cannot open her consultation room");

  // Installable app
  const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
  check(manifest.name === "iNkqubo Consultancy" && manifest.icons.length >= 2, "site can be installed as an app");

  check(errors.length === 0, "no browser errors", errors.slice(0, 3).join(" | "));
  await browser.close();
  console.log(failures === 0 ? "\nALL INKQUBO CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => {
  console.error("\nSTOPPED:", err.message.split("\n").slice(0, 6).join("\n"));
  process.exit(1);
});
