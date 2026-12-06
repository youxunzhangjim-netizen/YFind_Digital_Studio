import { z } from "zod";
const Session = z.object({ token: z.string().min(32).max(128) }),
  Upload = z.object({ path: z.string().regex(/^\/media\/[a-f0-9-]+\.webp$/) });
let session: Promise<string> | undefined;
export async function editorToken() {
  session ??= fetch("/__studio-editor/session", {
    credentials: "same-origin",
    cache: "no-store",
  }).then(async (response) => {
    if (!response.ok) throw new Error("請使用 npm run edit 開啟本機編輯器");
    return Session.parse(await response.json()).token;
  });
  return session;
}
export async function saveLayout(data: unknown) {
  const response = await fetch("/__studio-editor/layout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Studio-Token": await editorToken(),
    },
    body: JSON.stringify(data),
  });
  const result = z
    .object({ ok: z.boolean().optional(), error: z.string().optional() })
    .parse(await response.json());
  if (!response.ok || !result.ok) throw new Error(result.error || "儲存失敗");
}
export async function uploadImage(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 8000000
  )
    throw new Error("請選擇 8 MB 內的 PNG、JPEG 或 WebP 圖片");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 40000000)
      throw new Error("圖片尺寸過大，請先縮至 4,000 萬像素內");
    const ratio = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height)),
      canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("瀏覽器不支援圖片處理");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error("無法轉換圖片"))),
        "image/webp",
        0.88,
      ),
    );
    if (blob.size > 4000000) throw new Error("轉換後仍超過 4 MB，請縮小圖片");
    const response = await fetch("/__studio-editor/image", {
      method: "POST",
      headers: {
        "Content-Type": "image/webp",
        "X-Studio-Token": await editorToken(),
      },
      body: blob,
    });
    if (!response.ok) throw new Error("圖片儲存失敗");
    return Upload.parse(await response.json()).path;
  } finally {
    bitmap.close();
  }
}
