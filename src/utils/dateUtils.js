// dateUtils.js - Timezone-safe local date formatting helpers

/**
 * Returns YYYY-MM-DD in the user's local timezone (avoids UTC midnight shift).
 */
export function getLocalTodayIso(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
