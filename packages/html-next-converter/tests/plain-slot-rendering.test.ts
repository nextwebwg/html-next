import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { it } from "vitest";
import { parseFragment, type DefaultTreeAdapterMap } from "parse5";
import { plainSlotExpected } from "../../html-next/tests/fixtures/plain-slot-ownership.js";
import { borrowedChildAuthor, borrowedChildSource } from "../../html-next/tests/fixtures/accepted-child-lineage.js";
import { presetPreviewDefinitions } from "../../html-next/tests/fixtures/preset-preview-dependencies.js";
import { plainSlotRendering } from "./fixtures/plain-slot-rendering.js";

type Node = DefaultTreeAdapterMap["node"];
type Element = DefaultTreeAdapterMap["element"];
const elements = (node: Node): Element[] => "childNodes" in node ? node.childNodes.flatMap(child => "tagName" in child ? [child, ...elements(child)] : []) : [];
const text = (node: Node): string => "value" in node ? node.value : "childNodes" in node ? node.childNodes.map(text).join("") : "";
const attribute = (element: Element, name: string): boolean => element.attrs.some(attribute => attribute.name === name);

const forwardedPresetSource = `<template component="x-number">
  <defs><prop name="count" type="integer" default="1">Count.</prop><slot name="detail"></slot></defs>
  <strong>{$count}<slot name="detail"></slot></strong>
</template>
<template component="x-number-preset"><defs><slot></slot></defs>
  <x-number count="2" $attributes><span slot="detail"><slot></slot></span></x-number>
</template>
<template component="x-number-list">
  <defs><slot accepts="x-number" as="numbers"></slot></defs>
  <section><ol><li $each="number of $numbers">{$number.count + 1}<slot of="$number" name="detail"></slot></li></ol><slot></slot></section>
</template>
<template component="x-number-page"><main><x-number-list><x-number-preset count="4"><em>Forwarded detail</em></x-number-preset></x-number-list></main></template>`;

for (const target of ["react", "preact"] as const) for (const consumer of ["authored", "public"] as const) {
  it(`${target} ${consumer} renders a preset's borrowed slots and props before its root`, async () => {
    const { directory, html } = await plainSlotRendering(target, (entry) => `
      import { XPage, XList, XPreset, XColumn } from ${JSON.stringify(entry)};
      function App() { return ${consumer === "authored" ? "<XPage />" : '<XList><XColumn field="direct" /><XPreset label="resolved" /><b>Rejected</b> stray <XColumn field="conditional" /></XList>'}; }
    `, { "lineage.html": `${borrowedChildSource}\n${borrowedChildAuthor}` });
    try {
      const all = elements(parseFragment(html));
      assert.deepEqual(all.filter((element) => element.tagName === "li").map((element) => text(element).trim()), ["direct", "resolvedPreset detail", "conditional"]);
      const roots = all.filter((element) => element.tagName === "strong");
      assert.deepEqual(roots.map((element) => text(element).trim()), ["direct", "resolved", "conditional"]);
      assert.equal(elements(roots[1]!).filter((element) => element.tagName === "input").length, 1);
      assert.equal(all.filter((element) => element.tagName === "em").length, 1);
      assert.doesNotMatch(html, /Rejected|stray/);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });

  it(`${target} ${consumer} prepares ordered forwarded inputs and projected content through a preset`, async () => {
    const { directory, html } = await plainSlotRendering(target, (entry) => `
      import { XNumberPage, XNumberList, XNumberPreset } from ${JSON.stringify(entry)};
      function App() { return ${consumer === "authored" ? "<XNumberPage />" : '<XNumberList><XNumberPreset count="4"><em>Forwarded detail</em></XNumberPreset></XNumberList>'}; }
    `, { "forwarded-preset.html": forwardedPresetSource });
    try {
      const all = elements(parseFragment(html));
      assert.deepEqual(all.filter(({ tagName }) => tagName === "li").map(text), ["5Forwarded detail"]);
      assert.deepEqual(all.filter(({ tagName }) => tagName === "strong").map(text), ["4"]);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });

  it(`${target} ${consumer} resolves a preset with unrelated local state before rendering`, async () => {
    const { directory, html } = await plainSlotRendering(target, (entry) => `
      import { XPage, XList, XPreset } from ${JSON.stringify(entry)};
      function App() { return ${consumer === "authored" ? "<XPage />" : '<XList><XPreset label="resolved" /></XList>'}; }
    `, { "preview.html": presetPreviewDefinitions(false) });
    try {
      const all = elements(parseFragment(html));
      const selected = consumer === "authored" ? ["direct", "resolvedPreset detail", "conditional"] : ["resolvedPreset detail"];
      assert.deepEqual(all.filter(({ tagName }) => tagName === "li").map(text), selected);
      assert.deepEqual(all.filter(({ tagName }) => tagName === "strong").map(text),
        consumer === "authored" ? ["direct", "resolved", "conditional"] : ["resolved"]);
      assert.equal(all.filter(({ tagName }) => tagName === "input").length, 1);
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
}

const mountedPresetSources = [
  { name: "conditional input", source: presetPreviewDefinitions(true), field: "state-selected", title: undefined },
  { name: "match wrapper", field: "resolved", title: "on", source: presetPreviewDefinitions(false)
    .replace('type="boolean" value="false"', 'type="boolean" value="true"')
    .replace('<em slot="detail">Preset detail</em>', `<em slot="detail" $match="$label as local" from:title="$local ? 'on' : 'off'"><b $else>Preset detail</b></em>`) },
];

for (const target of ["react", "preact"] as const) {
  for (const consumer of ["authored", "public"] as const) {
    it.each(mountedPresetSources)(`${target} ${consumer} prepares seeded preset state for $name`, async ({ source, field, title }) => {
      const { directory, html } = await plainSlotRendering(target, (entry) => `
        import { XPage, XList, XPreset } from ${JSON.stringify(entry)};
        function App() { return ${consumer === "authored" ? "<XPage />" : '<XList><XPreset label="resolved" /></XList>'}; }
      `, { "preview.html": source });
      try {
        const all = elements(parseFragment(html));
        assert.deepEqual(all.filter(({ tagName }) => tagName === "li").map(text),
          consumer === "authored" ? ["direct", field + "Preset detail", "conditional"] : [field + "Preset detail"]);
        const detail = all.find(({ tagName }) => tagName === "em")!;
        assert.equal(detail.parentNode?.nodeName, "li");
        assert.equal(detail.attrs.find(({ name }) => name === "title")?.value, title);
        const input = all.find(({ tagName }) => tagName === "input")!;
        assert.equal(input.parentNode?.nodeName, "strong");
        assert.equal(text(input.parentNode!), field);
      } finally { await rm(directory, { recursive: true, force: true }); }
    });
  }
}

for (const target of ["react", "preact"] as const) it(`${target} server output shares plain nodes and repeats lazy templates`, async () => {
  const { directory, html } = await plainSlotRendering(target);
  try {
    const tree = parseFragment(html);
    const articles = elements(tree).filter(element => attribute(element, "data-plain-case"));
    assert.deepEqual(articles.map(article => {
      const section = article.childNodes.find((node): node is Element => "tagName" in node && node.tagName === "section")!;
      return section.childNodes.flatMap(node => "tagName" in node ? [[node.tagName, text(node)]] : []);
    }), plainSlotExpected);
    assert.equal(elements(tree).filter(element => element.tagName === "i" && text(element) === "Plain").length, 5);
    for (const [name, expected] of [["data-repeated-lazy", "Fresh"], ["data-default-lazy", "DefaultFresh"]]) {
      const section = elements(tree).find(element => attribute(element, name!))!;
      assert.deepEqual(elements(section).filter(element => element.tagName === "i").map(text), [expected, expected]);
    }
  } finally { await rm(directory, { recursive: true, force: true }); }
});
