import next from "eslint-config-next/core-web-vitals";

// Baseline: the rules below flag patterns already in the code on the day lint was added (6 Dec 2026).
// They are warnings so the build stays green; turn each back to "error" once its findings are cleared.
const config = [
  { ignores: [".next/**", "node_modules/**", "test-output/**", "next-env.d.ts", "public/**"] },
  ...next,
  {
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/rules-of-hooks": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
      "@next/next/no-html-link-for-pages": "warn",
    },
  },
];
export default config;
