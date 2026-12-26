import path from "node:path";
import { defineConfig } from "vitest/config";

const at = (p: string) => path.resolve(import.meta.dirname, p);
export default defineConfig({
  resolve: { alias: { "@": at("src"), "server-only": at("tests/support/empty.ts") } },
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/support/setup.ts"],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/server/**"],
      exclude: ["src/lib/types.ts"],
      reporter: ["text", "html", "json-summary"],
      reportsDirectory: "coverage",
      thresholds: { statements: 85, branches: 75, functions: 85, lines: 85 },
    },
  },
});
