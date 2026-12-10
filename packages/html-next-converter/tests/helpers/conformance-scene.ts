import assert from "node:assert/strict";
import { parseFragment } from "parse5";

/** Split a fixture's component definitions from the page that invokes its final definition. */
export function conformanceScene(source: string) {
  const nodes = parseFragment(source, { sourceCodeLocationInfo: true }).childNodes;
  const carriers = nodes.flatMap((node) => {
    if (!("tagName" in node) || node.tagName !== "template" || node.sourceCodeLocation == null) return [];
    const tag = node.attrs.find((attribute) => attribute.name === "component")?.value;
    return tag === undefined ? [] : [{ tag, ...node.sourceCodeLocation }];
  });
  const first = carriers[0];
  const last = carriers.at(-1);
  assert.ok(first && last, "the shared case must contain a component definition");
  return {
    definition: source.slice(first.startOffset, last.endOffset),
    entryDefinition: source.slice(last.startOffset, last.endOffset),
    invocation: source.slice(last.endOffset),
    tags: carriers.map(({ tag }) => tag),
  };
}
