import test from "node:test";
import assert from "node:assert/strict";
import { data, formatBrief, plan } from "./services.ts";

for (const [index, [name, , example, scope]] of data.entries()) {
  test(name, () => {
    const project = plan(example);
    assert.equal(project.index, index);
    assert.ok(formatBrief(project).includes(scope));
  });
}

test("keeps the original request and recognises common details", () => {
  const text = "Photographer in London next Friday for £900.";
  const draft = plan(text);
  assert.deepEqual([draft.place, draft.timing, draft.budget], ["London", "next Friday", "£900"]);
  assert.ok(formatBrief(draft).includes(text));
});

test("does not invent a budget or city for unfamiliar requests", () => {
  const draft = plan("Repair an antique clock");
  assert.equal(draft.index, data.length - 1);
  assert.equal(draft.place + draft.budget, "");
});

test("quick tasks omit the long service checklist", () => {
  const p = plan("Edit my video by tomorrow", undefined, true);
  assert.equal(p.scope, "");
  assert.match(formatBrief(p), /fixed price/);
});
test("AI handoff omits unrelated budget metadata", async () => {
  const { aiPrompt } = await import("./services.ts");
  const p = plan("Check my draft");
  p.budget = "£1234";
  assert.ok(!aiPrompt(p).includes(p.budget));
  assert.match(aiPrompt(p), /acceptance checklist/);
});
