// Files on their way from a page to its tool, while the site goes from one to the other. They stay in the memory of this tab, and only until the tool has them.
export interface Passed {
  files: File[];
  /** What the address of the tool ends with: "?template=compress-png". On the way it is not in the bar yet. */
  query: string;
}
let passed: Passed | null = null;
export const passFiles = (files: File[], query: string) => { passed = { files, query }; };
/** What is on its way, still. */
export const passedFiles = () => passed;
export function takePassedFiles(): Passed | null {
  const had = passed;
  passed = null;
  return had;
}
