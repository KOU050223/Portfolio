import { describe, it, expect } from "vitest";
import { truncateText } from "@/lib/ogImage";

describe("truncateText()", () => {
  it("上限以下の文字列は改行や連続空白を正規化してそのまま返す", () => {
    expect(truncateText("  Hello\n  World  ", 20)).toBe("Hello World");
  });

  it("上限を超える文字列は省略記号付きで切り詰める", () => {
    expect(truncateText("あいうえおかきくけこ", 6)).toBe("あいうえお…");
  });
});
