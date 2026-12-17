import { describe, it, expect } from "vite-plus/test";
import { truncateText } from "@/lib/ogImage";

describe("truncateText()", () => {
  it("上限以下の文字列は改行や連続空白を正規化してそのまま返す", () => {
    expect(truncateText("  Hello\n  World  ", 20)).toBe("Hello World");
  });

  it("上限を超える文字列は省略記号付きで切り詰める", () => {
    expect(truncateText("あいうえおかきくけこ", 6)).toBe("あいうえお…");
  });

  it("上限境界にサロゲートペアの絵文字があっても途中で分断せず URI エンコード可能", () => {
    const title = `${"あ".repeat(46)}🚀リリース`;
    const result = truncateText(title, 48);

    expect(result).toBe(`${"あ".repeat(46)}🚀…`);
    expect(() => encodeURIComponent(result)).not.toThrow();
  });

  it("絵文字が上限直後に来る場合も壊れたサロゲートを残さない", () => {
    const title = "abc🚀def";
    const result = truncateText(title, 4);

    expect(result).toBe("abc…");
    expect(() => encodeURIComponent(result)).not.toThrow();
  });
});
