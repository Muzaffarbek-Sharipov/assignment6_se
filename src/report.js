import { formatAge, hoursSince } from "./format.js";
import { isOverdue } from "./overdue.js";
import {
  DEFAULT_STATUS_LABEL,
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY,
  PRIORITY_RANK,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";

function statusLabel(status) {
  return Object.hasOwn(STATUS_LABELS, status)
    ? STATUS_LABELS[status]
    : DEFAULT_STATUS_LABEL;
}

function countRequests(requests, nowText) {
  const byStatus = Object.fromEntries(
    Object.keys(STATUS_LABELS).map((status) => [status, 0]),
  );
  for (const request of requests) {
    if (Object.hasOwn(byStatus, request.status)) {
      byStatus[request.status] += 1;
    }
  }

  const overdue = requests.filter((request) => isOverdue(request, nowText));
  return { total: requests.length, byStatus, overdue: overdue.length };
}

function isHighPriority(request, ageHours) {
  return request.impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(request, ageHours) {
  return request.impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}

function priorityFor(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITY.HIGH;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITY.MEDIUM;
  }
  return PRIORITY.LOW;
}

function toReportRow(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const priority = priorityFor(request, ageHours);
  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    ageHours,
    status: request.status,
    title: request.title,
  };
}

function compareRows(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.ageHours !== right.ageHours) {
    return right.ageHours - left.ageHours;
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
    formatAge(row.ageHours),
    row.title,
  ].join(" | ");
}

function formatReport(counts, rows) {
  const statusLines = Object.entries(STATUS_LABELS).map(
    ([status, label]) => `${label}: ${counts.byStatus[status]}`,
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

  const rows = requests.map((request) => toReportRow(request, nowText));
  const counts = countRequests(requests, nowText);
  return formatReport(counts, sortRows(rows));
}
