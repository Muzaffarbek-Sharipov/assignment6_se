import { elapsedHours } from "./time.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  return elapsedHours(createdAt, nowText) >= 24;
}
