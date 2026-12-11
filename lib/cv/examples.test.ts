import assert from "node:assert/strict";
import { test } from "node:test";
import { clearExamples, exampleCount, exampleCv, isExampleText } from "./examples.ts";
import { parseCvData, readCvData } from "./schema.ts";
import { TEMPLATES, templateOf } from "./templates.ts";

test("the example CV is valid, keeps the person's name and email, and remembers its design", () => {
  const cv = exampleCv({ name: "Jane Doe", email: "jane@example.com" }, "modern");
  const r = parseCvData(cv);
  assert.ok(r.ok, r.ok ? "" : r.error);
  assert.equal(cv.basics.name, "Jane Doe");
  assert.equal(cv.basics.email, "jane@example.com");
  assert.equal(cv.template, "modern");
});

test("example text is found, and the person's own text isn't", () => {
  const cv = exampleCv({ name: "Jane" });
  assert.ok(exampleCount(cv) > 10);
  assert.ok(isExampleText(cv.basics.summary));
  assert.ok(isExampleText(cv.work[0].highlights));
  assert.equal(isExampleText("Built a payments service in Go"), false);
  assert.equal(isExampleText(""), false);
  assert.equal(isExampleText(["Built a payments service in Go", cv.work[0].highlights[0]]), false);
  // generic values people may keep aren't flagged
  assert.equal(isExampleText("Dhaka"), false);
  assert.equal(isExampleText("Software Engineer"), false);
});

test("replacing text lowers the count; clearing removes all example text and keeps the rest", () => {
  const cv = exampleCv({ name: "Jane", email: "jane@example.com" });
  const before = exampleCount(cv);
  cv.basics.summary = "My own summary";
  cv.work[0].name = "Bkash";
  assert.equal(exampleCount(cv), before - 2);
  const clean = clearExamples(cv);
  assert.equal(exampleCount(clean), 0);
  assert.equal(clean.basics.summary, "My own summary");
  assert.equal(clean.work.length, 1);
  assert.equal(clean.work[0].name, "Bkash");
  assert.deepEqual(clean.work[0].highlights, []);
  assert.deepEqual(clean.projects, []);
  assert.deepEqual(clean.skills, []);
  assert.equal(clean.basics.name, "Jane");
  assert.ok(parseCvData(clean).ok);
});

test("an unknown design falls back to classic instead of breaking the CV", () => {
  const cv = { ...exampleCv({ name: "Jane" }), template: "retro" };
  const r = parseCvData(cv);
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.data.template, undefined);
  assert.equal(readCvData(cv).basics.name, "Jane");
  assert.equal(templateOf("retro").id, "classic");
  assert.equal(templateOf(undefined).id, "classic");
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
});
