import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { getLaprasScore } from "@/lib/lapras";

const respond = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("getLaprasScore", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("技術力スコアと上位パーセントを返す", async () => {
    const body = {
      e_score: 3.61,
      e_score_details: { invert_e_score_percentile: 10.87 },
    };
    await expect(getLaprasScore(respond(body))).resolves.toEqual({
      techScore: 3.61,
      topPercent: 10.87,
    });
  });

  it("仕様書にない内訳が消えてもスコアは返す", async () => {
    await expect(getLaprasScore(respond({ e_score: 3.61 }))).resolves.toEqual({
      techScore: 3.61,
      topPercent: null,
    });
  });

  it("計算不可の 0 や想定外の形なら null を返す", async () => {
    await expect(getLaprasScore(respond({ e_score: 0 }))).resolves.toBeNull();
    await expect(getLaprasScore(respond(null))).resolves.toBeNull();
  });

  it("取得に失敗しても例外を投げず null を返す", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(getLaprasScore(respond({}, 503))).resolves.toBeNull();
    const offline = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(getLaprasScore(offline)).resolves.toBeNull();
  });
});
