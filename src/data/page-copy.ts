/** The words that every page about one use of a tool has, at /tools/<tool>/<slug>. */
export interface PageCopy {
  slug: string;
  /** What people call it: "glass card". */
  name: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: { q: string; a: string }[];
}
