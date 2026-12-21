import { describe, it, expect } from "vite-plus/test";
import { renderMarkdown } from "@/lib/markdown";

describe("renderMarkdown", () => {
  it("見出し代わりの行とリストを描画する", () => {
    const html = renderMarkdown("【担当・貢献内容】\n- 設計\n- 実装");
    expect(html).toContain("<p>【担当・貢献内容】</p>");
    expect(html).toContain("<li>設計</li>");
    expect(html).toContain("<li>実装</li>");
  });

  it("単一の改行を <br> にする", () => {
    expect(renderMarkdown("一行目\n二行目")).toContain("一行目<br>二行目");
  });

  it("鉤括弧で囲まれた URL は 」 を含めずにリンクする", () => {
    const html = renderMarkdown("記事「https://topaz.dev/projects/6dd6」");
    expect(html).toContain('href="https://topaz.dev/projects/6dd6"');
    expect(html).toContain("</a>」");
  });

  it("全角スペースの手前で URL を終える", () => {
    expect(renderMarkdown("https://example.com/a　続き")).toContain('href="https://example.com/a"');
  });

  it("Markdown のリンク記法はそのまま使える", () => {
    const html = renderMarkdown("[参加レポート](https://note.com/x)");
    expect(html).toContain('href="https://note.com/x"');
    expect(html).toContain(">参加レポート</a>");
  });

  it("リンクは別タブで開く", () => {
    expect(renderMarkdown("https://example.com")).toContain(
      'target="_blank" rel="noopener noreferrer"',
    );
  });
});
