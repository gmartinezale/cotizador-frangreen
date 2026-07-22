import prettierConfig from "eslint-config-prettier";
import prettierPlugin from "eslint-plugin-prettier";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default [
  ...nextVitals,
  ...nextTypeScript,
  prettierConfig,
  {
    name: "cotizador/project-rules",
    plugins: {
      prettier: prettierPlugin,
    },
    rules: {
      "prettier/prettier": "error",
      "no-await-in-loop": "warn",
      "no-extend-native": "error",
      "no-use-before-define": "warn",
      "no-void": "error",
      "vars-on-top": "warn",
      "prefer-spread": "warn",
      "no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    name: "cotizador/ignores",
    ignores: [".agents/**", "coverage/**"],
  },
];
