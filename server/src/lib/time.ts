/**
 * Time formatting.
 *
 * The curated dataset carries human strings ("2 hours ago", "14 Aug 2026")
 * because that is what the screens display. Those cannot be sorted or compared,
 * so on the way into the database they are converted to real timestamps, and on
 * the way out they are rendered back into the same human phrasing.
 */

const UNIT_MS: Record<string, number> = {
  second: 1000,
  minute: 60_000,
  hour: 3600_000,
  day: 86_400_000,
  week: 604_800_000,
  month: 2_592_000_000,   // 30 days
  year: 31_536_000_000,   // 365 days
};

/**
 * Turn "2 hours ago" / "1 day ago" / "3 weeks ago" into an ISO timestamp that
 * far before `base`. Falls back to parsing an absolute date ("14 Aug 2026"),
 * then to `base` itself.
 */
export const parseRelative = (text: string, base = new Date()): string => {
  const match = /^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i.exec(text.trim());
  if (match) {
    const amount = Number(match[1]);
    const unit = UNIT_MS[match[2].toLowerCase()] ?? UNIT_MS.day;
    return new Date(base.getTime() - amount * unit).toISOString();
  }

  const absolute = Date.parse(text);
  if (Number.isFinite(absolute)) return new Date(absolute).toISOString();

  return base.toISOString();
};

/** The inverse: an ISO timestamp rendered as "2 hours ago". */
export const relativeTime = (iso: string, now = Date.now()): string => {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return iso || 'just now';

  const diff = now - ts;
  if (diff < 60_000) return 'just now';

  const scale: [number, string][] = [
    [UNIT_MS.year, 'year'],
    [UNIT_MS.month, 'month'],
    [UNIT_MS.week, 'week'],
    [UNIT_MS.day, 'day'],
    [UNIT_MS.hour, 'hour'],
    [UNIT_MS.minute, 'minute'],
  ];

  for (const [ms, unit] of scale) {
    const n = Math.floor(diff / ms);
    if (n >= 1) return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
  }
  return 'just now';
};

/**
 * Month names are pinned rather than taken from `toLocaleDateString`: both en-IN
 * and en-GB render September as "Sept", which does not match the "14 Aug 2026"
 * format the rest of the dataset uses.
 */
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** "14 Aug 2026" */
export const formatDate = (d: Date) =>
  `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/** "14 Aug, 10:24" */
export const formatStamp = (d: Date) =>
  `${pad(d.getDate())} ${MONTHS[d.getMonth()]}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
