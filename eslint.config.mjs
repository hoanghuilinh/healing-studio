import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Thumbnails are data URLs drawn by our own WebGL renderer in the browser, and
  // tools show files of the person that never leave it: next/image has nothing to
  // optimise there.
  {
    files: ["src/components/**", "src/tools/**"],
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
  // Words people read have one spelling, that of CSS and Tailwind: color, gray, center. Names in the code
  // and single words that only the code reads ('colour') may stay. CSS and Material UI know a `grey` of their own.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/engine/**", "src/tools/color-converter/names.ts", "src/tools/design-kit/react-themes.ts"],
    rules: {
      "no-restricted-syntax": ["error", ...["Literal[value=/RE/]", "TemplateElement[value.raw=/RE/]", "JSXText[value=/RE/]"].map((selector) => ({
        selector: selector.replace("RE", String.raw`^(?![a-z]+$)[\s\S]*(?<![\w.#?&\x2f]|\x2f[\w-]+|keep-)([Cc]olour(s|ed|ful|less)?|[Rr]ecolour|[Gg]rey(s|er|ish)?|[Cc]entre[sd]?|[Ll]icence[sd]?|[Ff]avourites?|[Bb]ehaviours?)(?![\w=-])`),
        message: "Words people read are spelled as in CSS: color, gray, center.",
      }))],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
