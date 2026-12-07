import { CLOSED_STATUS, OVERDUE_AFTER_HOURS } from "./policy.js";
import { elapsedHours } from "./time.js";

export function isOverdue(request, nowText) {
  if (request.status === CLOSED_STATUS) {
    return false;
  }

  return elapsedHours(request.createdAt, nowText) >= OVERDUE_AFTER_HOURS;
}
