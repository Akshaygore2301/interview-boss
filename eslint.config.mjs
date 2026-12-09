import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  {
    // Anatomy figures write to refs every frame instead of re-rendering, as the
    // anatomy skill and Emil Kowalski's performance rules ask.
    files: ["src/analogies/**"],
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".claude/**",
    // Vendored from the anatomy skill (MIT); kept as shipped so it can be updated.
    "src/components/analogy/iso/**",
  ]),
]);

export default eslintConfig;
