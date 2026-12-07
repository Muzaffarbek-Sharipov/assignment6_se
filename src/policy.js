export const HIGH_PRIORITY_AGE_HOURS = 72;
export const MEDIUM_PRIORITY_AGE_HOURS = 24;
export const OVERDUE_AFTER_HOURS = 24;

export const CLOSED_STATUS = "done";

export const PRIORITY = {
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
};

export const PRIORITY_RANK = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export const STATUS_RANK = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

export const STATUS_LABELS = {
  open: "Open",
  "in-progress": "In progress",
  blocked: "Blocked",
  review: "Review",
  done: "Done",
};

export const DEFAULT_STATUS_LABEL = STATUS_LABELS.open;
