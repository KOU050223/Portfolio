import { Marked, Tokenizer } from "marked";

// 和文の約物（「」。、など）と全角スペース・全角記号。GFM の自動リンクはここで止まらないので手前で切る。
const CJK_PUNCTUATION = /[　-〿＀-￯]/;
const SAFE_HREF = /^(https?:|mailto:|\/|#)/i;

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const marked = new Marked({
  gfm: true,
  breaks: true,
  tokenizer: {
    url(src) {
      const end = src.search(CJK_PUNCTUATION);
      return Tokenizer.prototype.url.call(this, end === -1 ? src : src.slice(0, end));
    },
  },
  renderer: {
    html: ({ text }) => escapeHtml(text),
  },
  walkTokens(token) {
    if (token.type === "link" && !SAFE_HREF.test(token.href)) token.href = "#";
  },
  hooks: {
    postprocess: (html) =>
      html.replaceAll("<a href=", '<a target="_blank" rel="noopener noreferrer" href='),
  },
});

export function renderMarkdown(text: string): string {
  return marked.parse(text, { async: false });
}
