import { formatAge, hoursSince } from "./format.js";
import {
  DEFAULT_STATUS_LABEL,
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY,
  PRIORITY_RANK,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return Object.hasOwn(STATUS_LABELS, st) ? STATUS_LABELS[st] : DEFAULT_STATUS_LABEL;
}

function countRequests(requests, nowText) {
  const byStatus = Object.fromEntries(Object.keys(STATUS_LABELS).map((st) => [st, 0]));
  let n = 0;
  let overdue = 0;

  for (const item of requests) {
    n += 1;
    if (Object.hasOwn(byStatus, item.status)) {
      byStatus[item.status] += 1;
    }
    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      overdue += 1;
    }
  }

  return { total: n, byStatus, overdue };
}

function priorityFor(item, age) {
  let x;
  if (item.impact === "high") {
    x = PRIORITY.HIGH;
  } else if (age >= HIGH_PRIORITY_AGE_HOURS) {
    x = PRIORITY.HIGH;
  } else if (item.impact === "medium" || age >= MEDIUM_PRIORITY_AGE_HOURS) {
    x = PRIORITY.MEDIUM;
  } else {
    x = PRIORITY.LOW;
  }
  return x;
}

function toReportRow(item, nowText) {
  const age = hoursSince(item.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${item.id}`);
  }

  const x = priorityFor(item, age);
  return {
    id: item.id,
    priority: x,
    priorityRank: PRIORITY_RANK[x],
    age,
    status: item.status,
    title: item.title,
  };
}

function compareRows(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function sortRows(rows) {
  return [...rows].sort(compareRows);
}

function formatRow(row) {
  return [
    row.id,
    row.priority,
    statusLabel(row.status),
    formatAge(row.age),
    row.title,
  ].join(" | ");
}

function formatReport(counts, rows) {
  const statusLines = Object.entries(STATUS_LABELS).map(
    ([st, label]) => `${label}: ${counts.byStatus[st]}`,
  );
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    ...statusLines,
    `Overdue: ${counts.overdue}`,
    "--",
    ...rows.map(formatRow),
  ];
  return lines.join("\n").trimEnd();
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = requests.map((item) => toReportRow(item, nowText));
  const counts = countRequests(requests, nowText);
  return formatReport(counts, sortRows(d));
}
