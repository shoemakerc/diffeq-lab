import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset paths, so the build works from any folder (a GitHub Pages
  // project site, for one) without knowing its address.
  base: "./",
  plugins: [react()],
  server: { port: 5191, strictPort: true },
});
