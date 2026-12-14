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
