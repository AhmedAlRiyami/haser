import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Turn off stylistic rules that would fight Prettier.
  prettier,
  {
    rules: {
      // The React Compiler rules flag existing mount/fetch-on-effect patterns
      // across many pages. Reported as warnings until those components are
      // refactored, so lint can gate CI without changing behavior now.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Local, untracked tool output:
    "graphify-out/**",
    "brag-output*/**",
  ]),
]);

export default eslintConfig;
