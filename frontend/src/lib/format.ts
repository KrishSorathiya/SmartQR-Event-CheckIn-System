export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatTimeOnly(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

/**
 * Converts backend LocalDateTime string ("2026-12-15T10:00:00") to `<input type="datetime-local">` value ("2026-12-15T10:00").
 */
export function toDateTimeLocalInput(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 16);
}

/**
 * Normalizes `<input type="datetime-local">` ("YYYY-MM-DDTHH:mm") to ISO LocalDateTime ("YYYY-MM-DDTHH:mm:00")
 * expected by Spring Boot `java.time.LocalDateTime`.
 */
export function toBackendLocalDateTime(value: string): string {
  if (!value) return value;
  return value.length === 16 ? `${value}:00` : value;
}

export function getMinDateTimeLocal(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export function isUpcomingEvent(eventDate: string): boolean {
  const date = new Date(eventDate);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() >= Date.now();
}

export function buildFrontendEnrollUrl(eventId: number | string): string {
  if (typeof window === 'undefined') {
    return `/enroll/${eventId}`;
  }
  return `${window.location.origin}/enroll/${eventId}`;
}

/**
 * Validates external redirect URLs, allowing only http/https without embedded credentials.
 */
export function getSafeExternalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.length > 0 &&
      !parsed.username &&
      !parsed.password
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function neutralizeCsvCell(raw: string): string {
  if (/^[=+\-@\t\r]/.test(raw)) {
    return `'${raw}`;
  }
  return raw;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  const escapeCell = (cell: string | number | boolean | null | undefined): string => {
    const raw = cell === null || cell === undefined ? '' : String(cell);
    const safe = neutralizeCsvCell(raw);
    const escaped = safe.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
