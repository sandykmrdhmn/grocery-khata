import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const pagesBase = process.env.GITHUB_PAGES === "true" && repoName ? `/${repoName}/` : "./";

export default defineConfig({
  plugins: [react()],
  base: pagesBase,
  build: {
    sourcemap: true,
  },
});
