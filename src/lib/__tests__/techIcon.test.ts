import { describe, expect, it } from "vite-plus/test";
import { getTechIcon } from "@/lib/techIcon";

describe("getTechIcon", () => {
  it.each(["TypeScript", "Next.js", "Go", "Hono", "ReactThreeFiber", "GeminiAPI"])(
    "%s のアイコンを返す",
    (tag) => {
      expect(getTechIcon(tag)?.body).toBeTruthy();
    },
  );

  it("C# に C のアイコンを使わない", () => {
    expect(getTechIcon("C#")).not.toBeNull();
    expect(getTechIcon("C#")).not.toEqual(getTechIcon("C"));
  });

  it("アイコンのない技術や、一部だけ一致するタグでは null を返す", () => {
    expect(getTechIcon("オンプレ")).toBeNull();
    expect(getTechIcon("Googleスライド")).toBeNull();
    expect(getTechIcon("AI")).toBeNull();
  });
});
