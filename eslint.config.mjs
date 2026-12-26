import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "reference/**", "coverage/**", "playwright-report/**", "test-results/**", "next-env.d.ts", "data/**"] },
  ...next,
  ...typescript,
  { rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  { files: ["src/components/admin/**"], rules: { "@next/next/no-img-element": "off" } }, // staff previews of uploads need no optimiser
];
export default config;
