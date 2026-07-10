import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { execSync } from "node:child_process";

const releaseVersion = "0.1";
const buildDate = new Date().toISOString().slice(0, 10);
const commitHash = readCommitHash();

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      ignored: [
        "**/src-tauri/**",
        "**/public/assets/combinada/raw-lotes-1-7/**",
        "**/public/assets/combinada/**/*.zip"
      ]
    }
  },
  define: {
    __COMBINADA_RELEASE__: JSON.stringify(releaseVersion),
    __COMBINADA_BUILD_DATE__: JSON.stringify(buildDate),
    __COMBINADA_COMMIT__: JSON.stringify(commitHash)
  },
  test: {
    css: true,
    environment: "jsdom",
    globals: true,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"]
  }
});

function readCommitHash(): string {
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"]
    })
      .toString()
      .trim();
  } catch {
    return "";
  }
}
