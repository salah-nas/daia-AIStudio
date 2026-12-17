import js from "@eslint/js";
import globals from "globals";
export default [{
  files: ["src/**/*.js","tests/**/*.js","experiments/*.js","scripts/*.{js,mjs}","playwright.config.js"],
  languageOptions: {globals:{...globals.browser, ...globals.node}},
  rules: {...js.configs.recommended.rules, "no-empty":["error",{"allowEmptyCatch":true}]}
}];
