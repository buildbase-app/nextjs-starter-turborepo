import { config } from "@cms/eslint-config/react-internal";
import type { Linter } from "eslint";

const componentsConfig: Linter.Config[] = [
  ...config,
  {
    rules: {
      "react/prop-types": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/exhaustive-deps": "off",
      "react/no-unescaped-entities": "off",
    },
  },
];

export default componentsConfig;
