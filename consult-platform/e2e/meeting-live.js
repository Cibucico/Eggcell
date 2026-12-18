/**
 * Meeting room check: can two people really start and share a video meeting?
 *
 * Logs in twice as a host (two separate browsers, so two participants), opens
 * the first upcoming session's room, joins the Jitsi meeting in both, and
 * checks that each sees the other. Camera and microphone are faked.
 *
 *   HOST_EMAIL=... HOST_PASSWORD=... BASE=https://eggcell.vercel.app \
 *     NODE_PATH=$(npm root -g) node e2e/meeting-live.js
 *
 * Exit codes: 0 meeting works, 2 room not set up yet (no JaaS keys), 1 failed.
 * Never put real passwords in this file; pass them in the environment.
 */
const { chromium } = require("playwright");

const BASE = (process.env.BASE || "http://localhost:3000").replace(/\/$/, "");
const EMAIL = process.env.HOST_EMAIL;
const PASSWORD = process.env.HOST_PASSWORD;
if (!EMAIL || !PASSWORD) {
  console.error("Set HOST_EMAIL and HOST_PASSWORD (an admin or editor account).");
  process.exit(1);
}

const results = [];
function check(ok, label, detail = "") {
  results.push(ok);
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? ` (${detail})` : ""}`);
  return ok;
}

async function signIn(browser) {
  const context = await browser.newContext({ permissions: ["camera", "microphone"] });
  const page = await context.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill("input[type=email]", EMAIL);
  await page.fill("input[type=password]", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20000 });
  return page;
}

/** Finds the Jitsi frame and joins from its pre-join screen. Returns the frame. */
async function joinMeeting(page, name) {
  const handle = await page.waitForSelector("iframe[src*='8x8.vc'], iframe[src*='jitsi']", { timeout: 30000 });
  const frame = await handle.contentFrame();
  const joinButton = frame
    .locator("[data-testid='prejoin.joinMeeting'], [aria-label='Join meeting']")
    .or(frame.getByRole("button", { name: /join meeting/i }))
    .first();
  await joinButton.waitFor({ timeout: 30000 });
  await joinButton.click();
  // Once inside, the toolbar's leave button appears.
  await frame
    .locator("[aria-label='Leave the meeting'], [aria-label='Leave'], .hangup-button, [data-testid='toolbar.hangup']")
    .first()
    .waitFor({ timeout: 30000 });
  check(true, `${name} is inside the meeting`);
  return frame;
}

async function participantCount(frame) {
  return frame.evaluate(() => {
    const tiles = document.querySelectorAll("#remoteVideos .videocontainer, span.videocontainer");
    return tiles.length;
  });
}

(async () => {
  const browser = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
  });
  let code = 1;
  try {
    const host = await signIn(browser);
    check(true, "host signs in");

    await host.goto(`${BASE}/meeting-room`);
    const href = await host
      .locator("a[href^='/meeting-room/']:not([href*='consultation'])")
      .first()
      .getAttribute("href", { timeout: 15000 })
      .catch(() => null);
    if (!check(Boolean(href), "an upcoming session is listed", href ?? "none")) throw new Error("no session");

    await host.goto(`${BASE}${href}`);
    if (await host.getByText("The meeting room is being set up").isVisible({ timeout: 10000 }).catch(() => false)) {
      console.log("\nNOT READY: the video keys (JAAS_APP_ID, JAAS_API_KEY_ID, JAAS_PRIVATE_KEY) are not added yet.");
      code = 2;
      return;
    }
    check(
      await host
        .getByText("You are hosting")
        .waitFor({ timeout: 15000 })
        .then(() => true, () => false),
      "host opens the room as moderator",
    );

    const hostFrame = await joinMeeting(host, "host");

    const guest = await signIn(browser);
    await guest.goto(`${BASE}${href}`);
    const guestFrame = await joinMeeting(guest, "second participant");

    // Give the meeting a moment to connect the two people.
    let hostSees = 0;
    let guestSees = 0;
    for (let i = 0; i < 20 && (hostSees < 1 || guestSees < 1); i++) {
      await host.waitForTimeout(1500);
      hostSees = await participantCount(hostFrame);
      guestSees = await participantCount(guestFrame);
    }
    check(hostSees >= 1, "host sees the second participant", `${hostSees} other tile(s)`);
    check(guestSees >= 1, "second participant sees the host", `${guestSees} other tile(s)`);
    await host.screenshot({ path: process.env.SHOT || "meeting-host.png" });

    code = results.every(Boolean) ? 0 : 1;
  } catch (error) {
    if (process.env.SHOT) {
      for (const [i, p] of browser.contexts().flatMap((c) => c.pages()).entries()) {
        await p.screenshot({ path: process.env.SHOT.replace(".png", `-fail${i}.png`) }).catch(() => {});
      }
    }
    check(false, "meeting check", error.message.split("\n")[0]);
    code = 1;
  } finally {
    await browser.close();
    console.log(code === 0 ? "\nMEETING WORKS" : code === 2 ? "" : "\nMEETING CHECK FAILED");
    process.exit(code);
  }
})();
