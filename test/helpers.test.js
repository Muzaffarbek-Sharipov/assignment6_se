import assert from "node:assert/strict";
import test from "node:test";
import { hoursSince } from "../src/format.js";
import { isOverdue } from "../src/overdue.js";
import { buildMaintenanceReport } from "../src/report.js";
import { elapsedHours } from "../src/time.js";

const now = "2026-11-24T12:00:00Z";

function requestCreatedAt(createdAt, extra = {}) {
  return { id: "MR-1", title: "Test", createdAt, status: "open", impact: "low", ...extra };
}

test("elapsedHours returns NaN for an invalid date", () => {
  assert.ok(Number.isNaN(elapsedHours("not-a-date", now)));
  assert.ok(Number.isNaN(elapsedHours(now, "not-a-date")));
});

test("hoursSince rounds down and never goes negative", () => {
  assert.equal(hoursSince("2026-11-24T10:30:00Z", now), 1);
  assert.equal(hoursSince("2026-11-25T12:00:00Z", now), 0);
});

test("a request becomes overdue at exactly 24 hours unless it is done", () => {
  assert.equal(isOverdue(requestCreatedAt("2026-11-23T12:00:01Z"), now), false);
  assert.equal(isOverdue(requestCreatedAt("2026-11-23T12:00:00Z"), now), true);
  assert.equal(
    isOverdue(requestCreatedAt("2026-11-01T12:00:00Z", { status: "done" }), now),
    false,
  );
});

test("age thresholds raise the priority at 24 and 72 hours", () => {
  const priorityOf = (createdAt) =>
    buildMaintenanceReport([requestCreatedAt(createdAt)], now).split("\n").at(-1).split(" | ")[1];

  assert.equal(priorityOf("2026-11-23T12:00:01Z"), "LOW");
  assert.equal(priorityOf("2026-11-23T12:00:00Z"), "MEDIUM");
  assert.equal(priorityOf("2026-11-21T12:00:01Z"), "MEDIUM");
  assert.equal(priorityOf("2026-11-21T12:00:00Z"), "HIGH");
});
