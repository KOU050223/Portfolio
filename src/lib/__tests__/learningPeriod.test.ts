import { describe, expect, it } from "vite-plus/test";
import { formatLearningPeriod } from "@/lib/learningPeriod";

describe("formatLearningPeriod", () => {
  it("2023年4月1日からの年月を返す", () => {
    expect(formatLearningPeriod(new Date("2027-01-02T12:00:00+09:00"))).toBe("3年9か月");
  });

  it("ちょうど n 年なら月を省き、月の切り替わりは日本時間で判定する", () => {
    expect(formatLearningPeriod(new Date("2027-03-31T23:59:59+09:00"))).toBe("3年11か月");
    expect(formatLearningPeriod(new Date("2027-04-01T00:00:00+09:00"))).toBe("4年");
  });
});
