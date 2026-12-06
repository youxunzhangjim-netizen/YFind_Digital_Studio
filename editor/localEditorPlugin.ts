import type { Plugin } from "vite";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile, rename, access, readFile } from "node:fs/promises";
import path from "node:path";
import {
  parseSiteLayout,
  isLocalEditorHost,
  isWebp,
} from "../src/engine/siteLayout";
export function localEditorPlugin(): Plugin {
  const token = randomBytes(32).toString("hex");
  return {
    name: "yfind-loopback-editor",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
        // Vite caches the public file inventory; serve newly uploaded files immediately.
        if (
          /^\/media\/[a-f0-9-]+\.webp$/.test(pathname) &&
          (req.method === "GET" || req.method === "HEAD")
        ) {
          if (!isLocalEditorHost(req.headers.host ?? "")) {
            res.statusCode = 403;
            res.end();
            return;
          }
          try {
            const bytes = await readFile(
              path.join(server.config.root, "public", pathname.slice(1)),
            );
            res.setHeader("Content-Type", "image/webp");
            res.setHeader("Cache-Control", "no-store");
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.end(req.method === "HEAD" ? undefined : bytes);
          } catch (error) {
            res.statusCode = 404;
            res.end("Image unavailable");
            console.warn(
              "Local media unavailable",
              error instanceof Error ? error.name : "Unknown",
            );
          }
          return;
        }
        if (!pathname.startsWith("/__studio-editor/")) return next();
        const host = req.headers.host ?? "",
          origin = req.headers.origin;
        const reply = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.end(JSON.stringify(body));
        };
        if (
          !isLocalEditorHost(host) ||
          (origin && origin !== "http://" + host) ||
          (req.headers["sec-fetch-site"] &&
            !["same-origin", "none"].includes(
              String(req.headers["sec-fetch-site"]),
            ))
        )
          return reply(403, { error: "僅允許本機同來源編輯" });
        if (pathname === "/__studio-editor/session" && req.method === "GET")
          return reply(200, { token });
        const supplied = String(req.headers["x-studio-token"] ?? "");
        if (
          req.method !== "POST" ||
          !/^[a-f0-9]{64}$/.test(supplied) ||
          !timingSafeEqual(Buffer.from(supplied), Buffer.from(token))
        )
          return reply(403, { error: "編輯憑證不符，請重新整理" });
        const limit = pathname.endsWith("/image") ? 4000000 : 1000000;
        let size = 0;
        const chunks: Buffer[] = [];
        try {
          for await (const chunk of req) {
            const bytes = Buffer.from(chunk);
            size += bytes.length;
            if (size > limit) return reply(413, { error: "檔案超過大小限制" });
            chunks.push(bytes);
          }
          const bytes = Buffer.concat(chunks);
          if (pathname === "/__studio-editor/layout") {
            if (req.headers["content-type"] !== "application/json")
              return reply(415, { error: "需使用 JSON 版面檔" });
            const data = parseSiteLayout(JSON.parse(bytes.toString("utf8")));
            for (const block of data.content)
              if (block.type === "Story" && block.props.image)
                await access(
                  path.join(
                    server.config.root,
                    "public",
                    block.props.image.slice(1),
                  ),
                );
            const destination = path.join(
                server.config.root,
                "src/config/siteLayout.json",
              ),
              temporary = destination + "." + randomUUID() + ".tmp";
            await writeFile(
              temporary,
              JSON.stringify(data, null, 2) + "\n",
              "utf8",
            );
            await rename(temporary, destination);
            return reply(200, { ok: true });
          }
          if (pathname === "/__studio-editor/image") {
            if (req.headers["content-type"] !== "image/webp" || !isWebp(bytes))
              return reply(415, { error: "只接受轉換後的 WebP 圖片" });
            const directory = path.join(server.config.root, "public/media");
            await mkdir(directory, { recursive: true });
            const filename = randomUUID() + ".webp";
            await writeFile(path.join(directory, filename), bytes, {
              flag: "wx",
            });
            return reply(200, { path: "/media/" + filename });
          }
          return reply(404, { error: "沒有此編輯操作" });
        } catch (error) {
          console.warn(
            "Local studio editor request failed",
            error instanceof Error ? error.name : "Unknown",
          );
          return reply(400, {
            error: error instanceof Error ? error.message : "無法儲存",
          });
        }
      });
    },
  };
}
