import type { ConformanceCase } from "../conformance/cases.js";

export const acceptedChildSource = `<template component="x-column">
  <defs><prop name="field" type="string" default="default">Field.</prop><slot name="detail"></slot></defs>
  <strong>{$field}<slot name="detail"></slot></strong>
</template>
<template component="x-preset">
  <defs><prop name="label" type="string">Label.</prop></defs>
  <x-column from:field="$label"><em slot="detail">Preset detail</em></x-column>
</template>
<template component="x-list">
  <defs><slot accepts="x-column" as="columns"></slot><slot name="footer"></slot></defs>
  <section><ol><li $each="column of $columns" $key="$column">{$column.field}</li></ol><slot></slot><slot>Later</slot><footer><slot name="footer"></slot></footer></section>
</template>`;

export const directChildren = `<x-column field="direct"></x-column>
  <x-preset label="resolved"></x-preset>
  <template $if="true"><x-column field="conditional"></x-column></template>
  <div slot="footer">Footer</div>`;

export const childAuthor = (extra = "") => `<template component="x-page"><main><x-list>
  ${directChildren}
  ${extra}
</x-list></main></template>`;

export const borrowedChildSource = acceptedChildSource
  .replace('<slot name="detail"></slot></defs>', '<slot name="detail"></slot><slot></slot></defs>')
  .replace('<strong>{$field}<slot name="detail"></slot></strong>', '<strong>{$field}<slot name="detail"></slot><slot></slot></strong>')
  .replace('<em slot="detail">Preset detail</em>', '<em slot="detail">Preset detail</em><input value="Preset default">')
  .replace('{$column.field}</li>', '{$column.field}<slot of="$column" name="detail"></slot></li>');

export const borrowedChildAuthor = childAuthor()
  .replace("<main>", `<defs><state name="label" type="string" value="resolved"></state>
    <handler name="change"><set name="label" expr:value="'changed'"></set></handler></defs>
    <article><button type="button" on:click="change">Change</button>`)
  .replace("</main>", "</article>")
  .replace('label="resolved"', 'from:label="$label"');

export const acceptedChildLineageCase = {
  name: "direct presets list resolved delegate props and preserve slot ownership",
  source: `${borrowedChildSource}\n${borrowedChildAuthor}\n<x-page></x-page>`,
  expect: {
    probe: `return {
      list: qa("li").map((node) => node.textContent.trim()),
      roots: qa("strong").map((node) => node.textContent.trim()),
      namedSlot: qa("em").map((node) => node.closest("li, strong")?.localName),
      defaultSlot: qa("input").map((node) => [node.closest("li, strong")?.localName, node.value]),
      footer: q("footer").textContent.trim(),
    };`,
    result: {
      list: ["direct", "resolvedPreset detail", "conditional"], roots: ["direct", "resolved", "conditional"],
      namedSlot: ["li"], defaultSlot: [["strong", "Preset default"]], footer: "Footer",
    },
    after: [{
      action: `document.querySelector("input").value = "Edited"; document.querySelector("button").click();`,
      result: {
        list: ["direct", "changedPreset detail", "conditional"], roots: ["direct", "changed", "conditional"],
        namedSlot: ["li"], defaultSlot: [["strong", "Edited"]], footer: "Footer",
      },
    }],
  },
} satisfies ConformanceCase;

export const multiHopAcceptedChildLineageCase = {
  name: "delegating preset chains list the final delegate and preserve slot ownership",
  source: `${borrowedChildSource}
<template component="x-outer-preset">
  <defs><prop name="seed" type="string" default="middle">Seed.</prop></defs>
  <x-preset from:label="concat($seed, '!')"></x-preset>
</template>
${borrowedChildAuthor.replace('<x-preset from:label="$label"></x-preset>', '<x-outer-preset from:seed="$label"></x-outer-preset>')}
<x-page></x-page>`,
  expect: {
    probe: acceptedChildLineageCase.expect.probe,
    result: {
      list: ["direct", "resolved!Preset detail", "conditional"], roots: ["direct", "resolved!", "conditional"],
      namedSlot: ["li"], defaultSlot: [["strong", "Preset default"]], footer: "Footer",
    },
    after: [{
      action: acceptedChildLineageCase.expect.after[0]!.action,
      result: {
        list: ["direct", "changed!Preset detail", "conditional"], roots: ["direct", "changed!", "conditional"],
        namedSlot: ["li"], defaultSlot: [["strong", "Edited"]], footer: "Footer",
      },
    }],
  },
} satisfies ConformanceCase;
