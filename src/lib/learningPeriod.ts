// 大学入学の月から数える
const START = { year: 2023, month: 4 };

/** 日本時間の now までの学習期間を「3年9か月」の形で返す */
export function formatLearningPeriod(now: Date = new Date()): string {
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const months = (jst.getUTCFullYear() - START.year) * 12 + jst.getUTCMonth() + 1 - START.month;
  const rest = months % 12;
  return `${Math.floor(months / 12)}年${rest > 0 ? `${rest}か月` : ""}`;
}
