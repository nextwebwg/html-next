import { acceptedChildLineageCase, borrowedChildAuthor, borrowedChildSource } from "./accepted-child-lineage.js";

/** The same invocation with either a prop-only delegate or a binding that reads its instance. */
export function presetPreviewDefinitions(readsLocalState: boolean): string {
  const expression = readsLocalState ? "$local ? $label : 'state-selected'" : "$label";
  return `${borrowedChildSource
    .replace('<prop name="label" type="string">Label.</prop>', '<prop name="label" type="string">Label.</prop><state name="local" type="boolean" value="false"></state>')
    .replace('from:field="$label"', `from:field="${expression}"`)}\n${borrowedChildAuthor}`;
}

export const independentPresetPreviewCase = {
  ...acceptedChildLineageCase,
  name: "preset preview resolves before unrelated local state mounts",
  source: `${presetPreviewDefinitions(false)}\n<x-page></x-page>`,
};
