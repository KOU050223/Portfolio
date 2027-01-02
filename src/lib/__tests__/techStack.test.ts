import { describe, expect, it } from "vite-plus/test";
import { buildTechStack } from "@/lib/techStack";
import type { Career, Project } from "@/types";

const now = new Date("2027-01-02T12:00:00+09:00");
const project = (id: string, date: string, skills: string[]) =>
  ({ id, title: id, date, skills }) as Project;
const career = (id: string, date: string, endDate: string | null, skills: string[]) =>
  ({ id, title: id, date, endDate, skills }) as Career;
const works = (count: number, date: string, skill: string) =>
  Array.from({ length: count }, (_, i) => project(`${skill}${i}`, date, [skill]));
const names = (techs: { name: string }[]) => techs.map((t) => t.name);

describe("buildTechStack", () => {
  it("メインは使用回数によらず決めた順に並び、ほかの段には重ねて出ない", () => {
    const stack = buildTechStack(
      [...works(3, "2026/06/01", "React"), ...works(1, "2024/06/01", "TypeScript")],
      [],
      now,
    );
    expect(names(stack.main)).toEqual(["TypeScript", "React"]);
    expect([...stack.frequent, ...stack.experienced, ...stack.once]).toEqual([]);
  });

  it("メイン以外を直近1年と通算の使用回数で分け、よく使った順に並べる", () => {
    const stack = buildTechStack(
      [
        ...works(2, "2026/06/01", "Hono"),
        ...works(4, "2026/06/01", "Unity"),
        ...works(5, "2025/06/01", "Python"),
        ...works(1, "2026/06/01", "Rust"),
      ],
      [],
      now,
    );
    expect(names(stack.frequent)).toEqual(["Unity", "Hono"]);
    expect(names(stack.experienced)).toEqual(["Python"]);
    expect(names(stack.once)).toEqual(["Rust"]);
  });

  it("使わないまま1年たつと、自動で下の段へ移る", () => {
    const projects = works(2, "2026/01/02", "Unity");
    expect(names(buildTechStack(projects, [], now).frequent)).toEqual(["Unity"]);
    const nextDay = new Date("2027-01-03T12:00:00+09:00");
    expect(names(buildTechStack(projects, [], nextDay).experienced)).toEqual(["Unity"]);
  });

  it("経歴は終了日で判定し、作品とあわせて数える", () => {
    const stack = buildTechStack(
      [project("a", "2026/05/01", ["Redux"])],
      [career("job", "2025/06/01", "2026/08/31", ["Redux"])],
      now,
    );
    expect(names(stack.frequent)).toEqual(["Redux"]);
  });

  it("作品があれば絞り込んだ作品一覧へ、なければ最新の経歴へリンクする", () => {
    const stack = buildTechStack(
      [project("a", "2024/01/01", ["C#"])],
      [
        career("new", "2025/02/01", null, ["C#", "CloudWatch"]),
        career("old", "2025/01/01", null, ["CloudWatch"]),
      ],
      now,
    );
    expect(stack.experienced).toEqual([
      { name: "C#", href: "/production?skill=C%23" },
      { name: "CloudWatch", href: "/career/new" },
    ]);
  });

  it("大文字小文字だけ違うタグを1つにまとめる", () => {
    const stack = buildTechStack(
      [project("a", "2024/02/01", ["Express"]), project("b", "2024/01/01", ["express"])],
      [],
      now,
    );
    expect(names(stack.experienced)).toEqual(["Express"]);
  });

  it("データがなければすべて空になる", () => {
    expect(buildTechStack([], [], now)).toEqual({
      main: [],
      frequent: [],
      experienced: [],
      once: [],
    });
  });
});
