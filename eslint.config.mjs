import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Pictures of the site and links inside it go through two components of our own, which say why. Thumbnails are
  // drawn in the browser and tools show files of the person that never leave it: those are plain <img>.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/link.tsx"],
    rules: {
      "@next/next/no-img-element": "off",
      "no-restricted-imports": ["error", { paths: [
        { name: "next/image", message: "Use Picture from src/components/picture.tsx." },
        { name: "next/link", message: "Use Link from src/components/link.tsx." },
      ] }],
    },
  },
  // Words people read have one spelling, that of CSS and Tailwind: color, gray, center. Names in the code
  // and single words that only the code reads ('colour') may stay. CSS and Material UI know a `grey` of their own.
  // And a button that is `disabled` while the keyboard is on it loses the keyboard: src/lib/off.ts.
  // And what the button in a message does would be held as long as the page is open: src/lib/toast-with.ts.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/engine/**", "src/tools/color-converter/names.ts", "src/tools/design-kit/react-themes.ts"],
    rules: {
      "no-restricted-syntax": ["error", ...["Literal[value=/RE/]", "TemplateElement[value.raw=/RE/]", "JSXText[value=/RE/]"].map((selector) => ({
        selector: selector.replace("RE", String.raw`^(?![a-z]+$)[\s\S]*(?<![\w.#?&\x2f]|\x2f[\w-]+|keep-)([Cc]olour(s|ed|ful|less)?|[Rr]ecolour|[Gg]rey(s|er|ish)?|[Cc]entre[sd]?|[Ll]icence[sd]?|[Ff]avourites?|[Bb]ehaviours?)(?![\w=-])`),
        message: "Words people read are spelled as in CSS: color, gray, center.",
      })), { selector: "JSXOpeningElement[name.name='button'] > JSXAttribute[name.name='disabled']", message: "Use {...off(when)} from src/lib/off.ts." },
        { selector: "CallExpression[callee.name='toast'] Property[key.name='action']", message: "Use toastWith() from src/lib/toast-with.ts." }],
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
