import { describe, expect, it } from "vite-plus/test";
import { resolveDownloadUrl, sha256Hex } from "@/lib/gatedDownload";

const folder = await sha256Hex("sample:open-sesame");
const download = {
  baseUrl: "https://files.example.com",
  id: "sample",
  file: "sample.zip",
  check: await sha256Hex(folder),
};

describe("resolveDownloadUrl", () => {
  it("正しいパスワードなら配布ファイルの URL を返す", async () => {
    expect(await resolveDownloadUrl(download, "open-sesame")).toBe(
      `https://files.example.com/${folder}/sample.zip`,
    );
  });

  it("コピー時に付いた前後の空白は無視する", async () => {
    expect(await resolveDownloadUrl(download, " open-sesame\n")).not.toBeNull();
  });

  it("違うパスワードなら null を返す", async () => {
    expect(await resolveDownloadUrl(download, "wrong")).toBeNull();
    expect(await resolveDownloadUrl(download, "")).toBeNull();
  });
});
