const MS_PER_HOUR = 3_600_000;

export function elapsedHours(fromText, toText) {
  const from = new Date(fromText).getTime();
  const to = new Date(toText).getTime();

  if (Number.isNaN(from) || Number.isNaN(to)) {
    return Number.NaN;
  }

  return (to - from) / MS_PER_HOUR;
}
