import { localEditorPlugin } from "./editor/localEditorPlugin";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), localEditorPlugin()],
  server: {
    host: "127.0.0.1",
    port: 5176,
    strictPort: true,
    watch: { ignored: ["**/public/media/**"] },
  },
  build: {
    target: "es2022",
    sourcemap: false,
  },
});
