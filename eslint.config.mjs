import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const elevenLabsClient = {
  group: ["@elevenlabs/client", "@elevenlabs/react"],
  message: "Load the ElevenLabs client with import() when the visitor starts a session.",
};
const restrict = (patterns) => ["error", { patterns: patterns.map((p) => ({ ...p, allowTypeImports: true })) }];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": restrict([elevenLabsClient]),
      // Logos are 54px PNGs already; the image optimizer adds nothing.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".agents/skills/**",
    ".claude/skills/**",
  ]),
]);

export default eslintConfig;
