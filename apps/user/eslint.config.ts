import { nextJsConfig } from "@cms/eslint-config/next-js";
import type { Linter } from "eslint";

const userConfig: Linter.Config[] = [
  ...nextJsConfig,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react/prop-types": "off",
      "react-hooks/exhaustive-deps": "off",
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "off",
    },
  },
];

export default userConfig as Linter.Config[];
