import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

export interface TechIcon {
  viewBox: string;
  body: string;
  /** 背景を持たず、黒いロゴも含むため、ダークモードでは白い下地が要る */
  needsBackdrop: boolean;
}

interface IconSet {
  width?: number;
  height?: number;
  icons: Record<string, { body: string; width?: number; height?: number }>;
}

// バンドルに数 MB の JSON を含めないよう、import せずビルド時に読む
const require = createRequire(import.meta.url);
const loadIconSet = (name: string): IconSet =>
  JSON.parse(readFileSync(require.resolve(`@iconify-json/${name}/icons.json`), "utf8")) as IconSet;
const skillIcons = loadIconSet("skill-icons");
const logos = loadIconSet("logos");

// タグ名とアイコン名が違うものだけを書く。載っていないタグは名前で自動的に探す
const ICON_NAMES: Record<string, string | null> = {
  "c#": "cs",
  go: "golang",
  reactthreefiber: "threejs",
  cloudflareworkers: "workers",
  geminiapi: "google-gemini",
  ai: null, // 同名の製品ロゴが当たるため、アイコンなしにする
};

function findIcon(set: IconSet, names: string[]): Omit<TechIcon, "needsBackdrop"> | null {
  for (const name of names) {
    const icon = set.icons[name];
    if (!icon) continue;
    const width = icon.width ?? set.width ?? 16;
    const height = icon.height ?? set.height ?? 16;
    // 横長のロゴは小さくすると読めないので使わない
    if (width > height * 1.5) continue;
    return { viewBox: `0 0 ${width} ${height}`, body: icon.body };
  }
  return null;
}

/** 技術タグに合うアイコンを返す。見つからなければ null */
export function getTechIcon(tag: string): TechIcon | null {
  const key = tag.toLowerCase();
  const name = key in ICON_NAMES ? ICON_NAMES[key] : key.replace(/[\s.]/g, "");
  if (name === null) return null;
  const tile = findIcon(skillIcons, [`${name}-dark`, name]);
  if (tile) return { ...tile, needsBackdrop: false };
  const logo = findIcon(logos, [`${name}-icon`, name]);
  return logo && { ...logo, needsBackdrop: true };
}
