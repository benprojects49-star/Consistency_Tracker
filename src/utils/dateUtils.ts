export interface MonthDay {
  date: Date;
  key: string;
  dayNum: number;
  weekdayShort: string;
  weekdayNarrow: string;
  isWeekend: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NARROW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function getMonthLabel(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

export function getShortMonthLabel(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex].slice(0, 3)} ${year}`;
}

export function addMonths(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

export function getMonthDays(year: number, monthIndex: number): MonthDay[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const todayKey = toDateKey(today);

  const result: MonthDay[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, monthIndex, day);
    const dow = date.getDay();
    const key = toDateKey(date);
    result.push({
      date,
      key,
      dayNum: day,
      weekdayShort: WEEKDAY_SHORT[dow],
      weekdayNarrow: WEEKDAY_NARROW[dow],
      isWeekend: dow === 0 || dow === 6,
      isToday: key === todayKey,
      isFuture: date.getTime() > todayMidnight,
    });
  }
  return result;
}

export function getLastNDaysKeys(count: number, endDate: Date = new Date()): string[] {
  const keys: string[] = [];
  const base = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}

export function formatReadableDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
