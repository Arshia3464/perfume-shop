export type SeasonKey = "spring" | "summer" | "autumn" | "winter";

export type SeasonInfo = {
  key: SeasonKey;
  label: string;
};

/**
 * Maps a JS Date to the Northern Hemisphere / Iran calendar season.
 * - Mar–May: spring (بهار)
 * - Jun–Aug: summer (تابستان)
 * - Sep–Nov: autumn (پاییز)
 * - Dec–Feb: winter (زمستان)
 */
export function getCurrentSeason(date: Date = new Date()): SeasonInfo {
  const month = date.getMonth() + 1; // 1..12
  if (month >= 3 && month <= 5) return { key: "spring", label: "بهار" };
  if (month >= 6 && month <= 8) return { key: "summer", label: "تابستان" };
  if (month >= 9 && month <= 11) return { key: "autumn", label: "پاییز" };
  return { key: "winter", label: "زمستان" };
}
