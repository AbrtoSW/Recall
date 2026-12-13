import arrays from "./arrays";
import trees from "./trees";
import graphs from "./graphs";
import dp from "./dp";
import greedy from "./greedy";

export type CppExample = {
  approach: string;
  time: string;
  space: string;
  code: string;
};

// Only the current example crosses the server/client boundary.
const groups: Record<string, CppExample>[] = [arrays, trees, graphs, dp, greedy];
const examples = new Map(groups.flatMap(group => Object.entries(group)));

export function cppExample(slug: string) {
  return examples.get(slug);
}
