/* Ember Reach: the discovery log — every find, stamped with mission time. */

export const LOG_MAX_ENTRIES = 6;

/** A fresh, empty log. */
export function createLog() {
  return [];
}

/** Format mission time as T+MM:SS. */
export function missionClock(elapsedSeconds) {
  const total = Math.max(0, Math.floor(elapsedSeconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `T+${mm}:${ss}`;
}

/** Add one entry; keep only the most recent few. */
export function addLogEntry(log, elapsedSeconds, text) {
  log.push({ time: missionClock(elapsedSeconds), text });
  while (log.length > LOG_MAX_ENTRIES) log.shift();
  return log;
}
