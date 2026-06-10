export function formatLocalDatetime(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16);
  }

  const offset = date.getTimezoneOffset();
  const localTime = new Date(date.getTime() - offset * 60_000);
  return localTime.toISOString().slice(0, 16);
}

export function toApiInstant(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toISOString();
}

export function isValidLocalDatetimeRange(startTime: string, endTime: string) {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();

  return Number.isFinite(start) && Number.isFinite(end) && start < end;
}
