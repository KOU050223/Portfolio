export interface GatedDownload {
  baseUrl: string;
  id: string;
  file: string;
  /** 保存先フォルダ名をさらに SHA-256 した値 */
  check: string;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * パスワードから配布ファイルの URL を求める。違う場合は null を返す。
 * 保存先フォルダ名をパスワードから導くため、公開ソースにはパスワードも URL も現れない。
 */
export async function resolveDownloadUrl(
  { baseUrl, id, file, check }: GatedDownload,
  password: string,
): Promise<string | null> {
  const folder = await sha256Hex(`${id}:${password.trim()}`);
  if ((await sha256Hex(folder)) !== check) return null;
  return `${baseUrl}/${folder}/${file}`;
}
