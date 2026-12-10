import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "vitest";
import { parseComponentResource } from "../src/source-parser.js";
import { renderComponents } from "../src/server.js";
import { acceptedChildSource, childAuthor } from "./fixtures/accepted-child-lineage.js";
import { visibleComponentHtml } from "./server-visible-html.js";

const fixtures = JSON.parse(await readFile(new URL("../../html-next-dotnet/tests/fixtures/accepted-children.json", import.meta.url), "utf8")) as readonly {
  name: string; source: string; expected: string; diagnostics: number;
}[];

describe("native and Node accepted child projection", () => {
  it("lists direct children and accepted preset props in projection order", async () => {
    const source = `${acceptedChildSource}\n${childAuthor('<b>Rejected direct child</b>')}`;
    const { html } = await renderComponents("<x-page></x-page>", { definitions: parseComponentResource(source, "accepted-child-lineage.html").definitions });
    const visible = visibleComponentHtml(html);
    assert.match(visible, /<ol><li>direct<\/li><li>resolved<\/li><li>conditional<\/li><\/ol>/);
    assert.match(visible, /<strong>direct<\/strong>\s*<strong>resolved<em slot="detail">Preset detail<\/em><\/strong>\s*<strong>conditional<\/strong>Later/);
    assert.match(visible, /<footer><div slot="footer">Footer<\/div><\/footer>/);
    assert.doesNotMatch(visible, /Rejected direct child/);
  });

  it("resolves typed Node inputs before reading accepted children", async () => {
    const { html } = await renderComponents('<x-list><x-column id="direct"></x-column><x-preset id="preset" label="literal"></x-preset></x-list>', {
      definitions: parseComponentResource(acceptedChildSource, "accepted-child-lineage.html").definitions,
      props: { "#direct": { field: "typed direct" }, "#preset": { label: "typed preset" } },
    });
    const visible = visibleComponentHtml(html);
    assert.match(visible, /<ol><li>typed direct<\/li><li>typed preset<\/li><\/ol>/);
    assert.match(visible, /<strong id="preset">typed preset<em slot="detail">Preset detail<\/em><\/strong>/);
  });

  it.each(fixtures)("projects $name without requiring a child list", async ({ name, source, expected }) => {
    const { html } = await renderComponents("<x-page></x-page>", { definitions: parseComponentResource(source, name + ".html").definitions });
    assert.equal(visibleComponentHtml(html), expected);
    assert.doesNotMatch(html, /<template carrier="/);
  });

  it("keeps an unplaced accepted component deferred without an as list", async () => {
    const source = `<template component="x-column"><defs><prop name="label" type="string" required>Label.</prop></defs><b>{$label}</b></template>
      <template component="x-list"><defs><slot accepts="x-column"></slot></defs><section></section></template>
      <template component="x-page"><main><x-list><x-column></x-column></x-list></main></template>`;
    const { html } = await renderComponents("<x-page></x-page>", { definitions: parseComponentResource(source, "unplaced-accepted.html").definitions });
    assert.match(html, /<template carrier="x-list"><x-column><\/x-column><\/template>/);
    assert.doesNotMatch(html, /data-x-column|<b/);
  });
});
