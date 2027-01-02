import type { Career, Project } from "@/types";

export interface Tech {
  name: string;
  /** その技術で絞り込んだ作品一覧。作品がなければ、使った最新の経歴 */
  href: string;
}

// 自分の軸にしている技術。使用回数では決められないので、ここだけ手で選ぶ（表示もこの順）
const MAIN_TECHS = ["TypeScript", "PHP", "Go", "React", "Cloudflare"];

/** main 以外は、よく使った順に並ぶ */
export interface TechStack {
  /** 手で選んだ技術 */
  main: Tech[];
  /** 直近 1 年で 2 回以上使った技術 */
  frequent: Tech[];
  /** 直近 1 年では少ないが、通算で 2 回以上使った技術 */
  experienced: Tech[];
  /** 一度だけ使った技術 */
  once: Tech[];
}

/** main 以外の技術を、作品と経歴の技術タグと日付から、使った頻度で分ける */
export function buildTechStack(
  projects: Project[],
  career: Career[],
  now: Date = new Date(),
): TechStack {
  // 日付は YYYY/MM/DD なので文字列のまま比較できる
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const today = jst.toISOString().slice(0, 10).replaceAll("-", "/");
  const since = `${jst.getUTCFullYear() - 1}${today.slice(4)}`;

  const entries = [
    ...projects.map((p) => ({
      careerHref: null,
      date: p.date,
      skills: p.skills,
    })),
    ...career.map((c) => ({
      careerHref: `/career/${c.id}`,
      date: c.endDate ?? c.date,
      skills: c.skills,
    })),
  ].toSorted((a, b) => b.date.localeCompare(a.date));

  // Express と express のような表記の違いは同じ技術として扱う
  const byKey = new Map<string, Tech & { recentUses: number; totalUses: number }>();
  for (const { careerHref, date, skills } of entries) {
    for (const name of skills) {
      const key = name.toLowerCase();
      const worksHref = `/production?skill=${encodeURIComponent(name)}`;
      const tech = byKey.get(key) ?? {
        name,
        href: careerHref ?? worksHref,
        recentUses: 0,
        totalUses: 0,
      };
      if (!careerHref) tech.href = worksHref;
      tech.totalUses += 1;
      if (date >= since) tech.recentUses += 1;
      byKey.set(key, tech);
    }
  }

  const techs = [...byKey.values()].toSorted(
    (a, b) => b.recentUses - a.recentUses || b.totalUses - a.totalUses,
  );
  const mainKeys = MAIN_TECHS.map((name) => name.toLowerCase());
  const stack: TechStack = {
    main: mainKeys.flatMap((key) => {
      const tech = byKey.get(key);
      return tech ? [{ name: tech.name, href: tech.href }] : [];
    }),
    frequent: [],
    experienced: [],
    once: [],
  };
  for (const { name, href, recentUses, totalUses } of techs) {
    if (mainKeys.includes(name.toLowerCase())) continue;
    const tier = recentUses >= 2 ? "frequent" : totalUses >= 2 ? "experienced" : "once";
    stack[tier].push({ name, href });
  }
  return stack;
}
