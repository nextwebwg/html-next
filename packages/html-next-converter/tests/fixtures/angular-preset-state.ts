import type { ConformanceCase } from "../../../html-next/tests/conformance/cases.js";
import { acceptedChildLineageCase } from "../../../html-next/tests/fixtures/accepted-child-lineage.js";

const direct = acceptedChildLineageCase;

/** The exact readonly Vue SSR input, with an edit that verifies the local literal stays independent. */
export const literalPresetStateCase = {
  name: "accepted presets resolve seeded local state before the borrowed outlet",
  source: direct.source
    .replace('<prop name="label" type="string">Label.</prop></defs>', '<prop name="label" type="string">Label.</prop><state name="prepared" type="string" value="resolved"></state></defs>')
    .replace('from:field="$label"', 'from:field="$prepared"')
    .replace('<article>', '<main>')
    .replace('</article>', '</main>'),
  expect: {
    ...direct.expect,
    after: [{
      action: direct.expect.after[0]!.action,
      result: { ...direct.expect.result, defaultSlot: [["strong", "Edited"]] },
    }],
  },
} satisfies ConformanceCase;

/** The shared React and Preact state expressions, activated by an authored handler. */
export const reactivePresetStateCase = {
  name: "accepted presets update their delegated props and borrowed detail from the same local state",
  source: direct.source
    .replace('<prop name="label" type="string">Label.</prop>', `<prop name="label" type="string">Label.</prop>
      <state name="local" type="boolean" value="false"></state>
      <handler name="activate"><set name="local" expr:value="true"></set></handler>`)
    .replace('from:field="$label"', `from:field="$local ? $label : 'state-selected'"`)
    .replace('<em slot="detail">Preset detail</em>', `<em slot="detail" from:title="$local ? 'Active' : 'Initial'">Preset detail</em>`)
    .replace('<input value="Preset default">', '<input value="Preset default"><button type="button" aria-label="Activate preset" on:click="activate"></button>'),
  expect: {
    probe: direct.expect.probe.replace("return {", `return { detailTitle: q("em").getAttribute("title"),`),
    result: {
      ...direct.expect.result, detailTitle: "Initial",
      list: ["direct", "state-selectedPreset detail", "conditional"], roots: ["direct", "state-selected", "conditional"],
    },
    after: [{
      action: `document.querySelector("input").value = "Edited"; document.querySelector('[aria-label="Activate preset"]').click();`,
      result: { ...direct.expect.result, detailTitle: "Active", defaultSlot: [["strong", "Edited"]] },
    }, {
      action: `document.querySelector("article > button").click();`,
      result: { ...direct.expect.after[0]!.result, detailTitle: "Active" },
    }],
  },
} satisfies ConformanceCase;

export const forwardedPresetStateCase = {
  name: "a rejected late forwarded input leaves the accepted preset's stateful write in place",
  source: `<template component="x-meter">
  <defs><prop name="amount" type="integer" default="7">Amount.</prop><slot name="detail"></slot><slot></slot></defs>
  <strong>{$amount}<slot name="detail"></slot><slot></slot></strong>
</template>
<template component="x-preset" noforward>
  <defs><state name="local" type="integer" value="2"></state>
    <handler name="update"><set name="local" expr:value="4"></set></handler></defs>
  <x-meter from:amount="$local" $attributes><em slot="detail">{$local}</em><input value="Original"><button type="button" on:click="update" aria-label="Update preset"></button></x-meter>
</template>
<template component="x-list">
  <defs><slot accepts="x-meter" as="meters"></slot></defs>
  <section><ol><li $each="meter of $meters" $key="$meter"><b>{$meter.amount + 1}</b><slot of="$meter" name="detail"></slot></li></ol><slot></slot></section>
</template>
<template component="x-page">
  <article><x-list><x-preset amount="bad"></x-preset><x-preset amount="12"></x-preset><x-preset></x-preset></x-list></article>
</template>
<x-page></x-page>`,
  expect: {
    probe: `return {
      list: qa("li b").map(node => node.textContent),
      roots: qa("strong").map(node => node.textContent),
      detail: qa("em").map(node => [node.textContent, node.closest("li, strong").localName]),
      inputs: qa("input").map(node => [node.value, node.closest("li, strong").localName]),
    };`,
    result: {
      list: ["3", "13", "3"], roots: ["2", "12", "2"],
      detail: [["2", "li"], ["2", "li"], ["2", "li"]],
      inputs: [["Original", "strong"], ["Original", "strong"], ["Original", "strong"]],
    },
    after: [{
      action: `document.querySelector("input").value = "Edited"; document.querySelector('[aria-label="Update preset"]').click();`,
      result: {
        list: ["5", "13", "3"], roots: ["4", "12", "2"],
        detail: [["4", "li"], ["2", "li"], ["2", "li"]],
        inputs: [["Edited", "strong"], ["Original", "strong"], ["Original", "strong"]],
      },
    }],
  },
} satisfies ConformanceCase;
