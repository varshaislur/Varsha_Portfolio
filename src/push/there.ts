// The time in Mumbai and Pune (they share one), and where the sun is over Pune.
const LAT = (18.52 * Math.PI) / 180, LON = 73.86, IST = 5.5;

export const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** `u` runs from 0 at sunrise to 1 at sunset, or from 0 at sunset to 1 at sunrise when `day` is false. */
export function sky(date = new Date()) {
  const local = new Date(date.getTime() + IST * 36e5), n = (Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - Date.UTC(local.getUTCFullYear(), 0, 0)) / 864e5;
  const b = (2 * Math.PI * (n - 81)) / 365, late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), tilt = ((23.45 * Math.PI) / 180) * Math.sin(b);
  const solar = local.getUTCHours() + local.getUTCMinutes() / 60 + (4 * (LON - IST * 15) + late) / 60, half = (Math.acos(-Math.tan(LAT) * Math.tan(tilt)) * 12) / Math.PI;
  const since = solar - (12 - half), day = since >= 0 && since <= half * 2;
  return { day, u: day ? since / (half * 2) : (((solar - (12 + half)) % 24) + 24) % 24 / (24 - half * 2) };
}
