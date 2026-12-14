import test from "node:test";
import assert from "node:assert/strict";
import { needsOnboarding, onboardingPath } from "./onboarding";

test("Clerk identity alone does not complete marketplace setup", () => {
  assert.equal(needsOnboarding({ role: "TALENT", clientProfile: null, talentProfile: null }), true);
});
test("existing clients, freelancers and administrators retain their access", () => {
  for (const user of [
    { role: "CLIENT", clientProfile: {}, talentProfile: null },
    { role: "TALENT", clientProfile: null, talentProfile: {} },
    { role: "ADMIN", clientProfile: null, talentProfile: null },
  ])
    assert.equal(needsOnboarding(user), false);
});
test("only known roles and project intent are carried forward", () => {
  assert.equal(onboardingPath("post", "client"), "/onboarding?intent=post&role=client");
  assert.equal(onboardingPath("https://example.com", "admin"), "/onboarding");
});

test("public usernames are normalized and refuse path characters", async () => {
  const { usernameSchema } = await import("./username");
  assert.equal(usernameSchema.parse(" Morgan-Lee "), "morgan-lee");
  assert.equal(usernameSchema.safeParse("../morgan").success, false);
});

test("social labels use exact platform domains", async () => {
  const { portfolioLinkLabel } = await import("./social");
  assert.equal(portfolioLinkLabel("https://www.tiktok.com/@morgan/video/1"), "Watch on TikTok");
  assert.equal(portfolioLinkLabel("https://tiktok.com.other.example/work"), "View project");
});

test("only canonical TikTok video links can load a player", async () => {
  const { tiktokVideoId } = await import("./social");
  assert.equal(
    tiktokVideoId("https://www.tiktok.com/@morgan/video/1234567890123456789?shared=1"),
    "1234567890123456789",
  );
  assert.equal(
    tiktokVideoId("https://www.tiktok.com.example.net/@morgan/video/1234567890123456789"),
    null,
  );
  assert.equal(tiktokVideoId("https://www.tiktok.com/@morgan/photo/1234567890123456789"), null);
});
