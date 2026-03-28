import { nextJsConfig } from "@cms/eslint-config/next-js";
import type { Linter } from "eslint";

const publicConfig: Linter.Config[] = [
  ...nextJsConfig,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react/prop-types": "off",
      "react-hooks/exhaustive-deps": "off",
      "@next/next/no-img-element": "off",
    },
  },
];

export default publicConfig as Linter.Config[];
