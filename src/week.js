import { CLOSED_STATUS, OVERDUE_AFTER_HOURS } from "./policy.js";
import { elapsedHours } from "./time.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === CLOSED_STATUS) {
    return false;
  }

  return elapsedHours(createdAt, nowText) >= OVERDUE_AFTER_HOURS;
}
