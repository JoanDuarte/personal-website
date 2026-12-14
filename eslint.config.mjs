import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// three.js and the ElevenLabs client stay out of the first paint: they are
// only reached through lazy()/import(), which this rule does not see. Type
// imports are erased at build time, so they are allowed.
const lazyOnly = [
  { group: ["three", "three/*", "@react-three/*"], message: "three.js loads only inside the lazy modules (grid-background, voice-orb, ui/orb); reach them with lazy()/import()." },
  { group: ["**/voice-orb", "**/voice-orb.*", "**/grid-background", "**/grid-background.*", "**/ui/orb", "**/ui/orb.*"], message: "Load this module with lazy()/import(); a static import put 650 KB in front of the first paint." },
];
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
    rules: { "@typescript-eslint/no-restricted-imports": restrict([...lazyOnly, elevenLabsClient]) },
  },
  {
    files: ["src/components/ui/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/orb.tsx"],
    rules: {
      "@typescript-eslint/no-restricted-imports": restrict([
        ...lazyOnly,
        { group: ["./orb", "./orb.*"], message: "Load ui/orb from a lazy module; a static import pulls three.js into the first paint." },
        elevenLabsClient,
      ]),
    },
  },
  {
    // The lazy-loaded modules themselves, and what only they import.
    files: ["src/components/voice-orb.tsx", "src/components/grid-background.tsx", "src/components/ui/orb.tsx"],
    rules: { "@typescript-eslint/no-restricted-imports": restrict([elevenLabsClient]) },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Installed agent skills carry helper scripts and tests outside the app.
    ".agents/skills/**",
    ".claude/skills/**",
  ]),
]);

export default eslintConfig;
