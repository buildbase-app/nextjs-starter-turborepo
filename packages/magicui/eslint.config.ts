import { config } from "@cms/eslint-config/react-internal";
import type { Linter } from "eslint";

const magicuiConfig: Linter.Config[] = [
  ...config,
  {
    rules: {
      "react/prop-types": "off",
      "react-hooks/exhaustive-deps": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "react/no-unknown-property": "off",
      "@next/next/no-img-element": "off",
    },
  },
];

export default magicuiConfig satisfies Linter.Config[];
