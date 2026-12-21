import { Marked } from "marked";

// URL として許される ASCII 文字だけを拾う。「」や全角スペースで URL が終わる。
// [label](url)・<url>・[url] の中にある URL は Markdown 側に任せる。
const BARE_URL = /(?<![(<[])https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/g;

const marked = new Marked({
  gfm: true,
  breaks: true,
  hooks: {
    postprocess: (html) =>
      html.replaceAll("<a href=", '<a target="_blank" rel="noopener noreferrer" href='),
  },
});

export function renderMarkdown(text: string): string {
  return marked.parse(text.replace(BARE_URL, "<$&>"), { async: false });
}
