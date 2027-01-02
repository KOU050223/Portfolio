export const LAPRAS_PROFILE_URL = "https://lapras.com/public/TMJAG3P";

export interface LaprasScore {
  techScore: number;
  /** 上位何 % か。公式仕様書にない項目なので、なければ null */
  topPercent: number | null;
}

export function parseLaprasScore(data: unknown): LaprasScore | null {
  const body = (data ?? {}) as {
    e_score?: unknown;
    e_score_details?: Record<string, unknown> | null;
  };
  const techScore = body.e_score;
  // LAPRAS はスコアを計算できないとき 0 を返す
  if (typeof techScore !== "number" || techScore <= 0) return null;

  const details = body.e_score_details ?? {};
  const topPercent = details.invert_e_score_percentile;
  return { techScore, topPercent: typeof topPercent === "number" ? topPercent : null };
}

/** 外部サービスの都合でビルドを止めないよう、取得できなければ null を返す */
export async function getLaprasScore(fetcher: typeof fetch = fetch): Promise<LaprasScore | null> {
  try {
    const res = await fetcher(`${LAPRAS_PROFILE_URL}.json`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return parseLaprasScore(await res.json());
  } catch (error) {
    console.warn("LAPRAS スコアを取得できませんでした:", error);
    return null;
  }
}
