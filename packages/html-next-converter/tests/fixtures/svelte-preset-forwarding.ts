import type { ConformanceCase } from "../../../html-next/tests/conformance/cases.js";
import { acceptedChildLineageCase } from "../../../html-next/tests/fixtures/accepted-child-lineage.js";

const direct = acceptedChildLineageCase;
const forwarded = {
  ...direct.expect.result,
  list: ["direct", "forwardedPreset detail", "conditional"],
  roots: ["direct", "forwarded", "conditional"],
};

export const orderedPresetForwardingCase = {
  name: "a preset's late forwarding supplies the accepted entry before its outlet",
  source: direct.source
    .replace('<template component="x-preset">', '<template component="x-preset" noforward>')
    .replace('<x-column from:field="$label">', '<x-column from:field="$label" $attributes>')
    .replace('<x-preset from:label="$label">', '<x-preset from:label="$label" field="forwarded">'),
  expect: {
    probe: direct.expect.probe,
    result: forwarded,
    after: [{
      action: direct.expect.after[0]!.action,
      result: { ...forwarded, defaultSlot: [["strong", "Edited"]] },
    }],
  },
} satisfies ConformanceCase;

function typedResult(first: number, input = "Original", retainedRoots = 0) {
  const counts = [first, 2, 2, 3, 40, 5, 7, 61];
  return {
    list: counts.map(count => String(count + 1)),
    roots: counts.map(String),
    named: ["li", "li", "li", "li"],
    inputs: [["strong", input], ...Array.from({ length: 3 }, () => ["strong", "Original"])],
    retainedRoots,
  };
}

const clickChange = `document.querySelector("button").click();`;

export const typedPresetForwardingCase = {
  name: "accepted preset chains honor typed forwarding, precedence and consumed inputs",
  source: `<template component="x-meter">
  <defs><prop name="itemCount" type="integer" default="7">Count.</prop><slot name="detail"></slot><slot></slot></defs>
  <strong>{$itemCount}<slot name="detail"></slot><slot></slot></strong>
</template>
<template component="x-late" noforward>
  <defs><prop name="authored" type="integer" default="2">Count.</prop></defs>
  <x-meter from:item-count="$authored" $attributes><em slot="detail">Note</em><input value="Original"></x-meter>
</template>
<template component="x-early">
  <x-meter item-count="3"></x-meter>
</template>
<template component="x-explicit">
  <x-meter item-count="4" $attributes></x-meter>
</template>
<template component="x-closed" noforward>
  <x-meter item-count="5"></x-meter>
</template>
<template component="x-default" noforward>
  <x-meter $attributes></x-meter>
</template>
<template component="x-pass">
  <x-late></x-late>
</template>
<template component="x-consumes">
  <defs><prop name="itemCount" type="integer">Consumed count.</prop></defs>
  <x-late from:authored="$itemCount + 1"></x-late>
</template>
<template component="x-list">
  <defs><slot accepts="x-meter" as="meters"></slot></defs>
  <section><ol><li $each="meter of $meters" $key="$meter"><b>{$meter.itemCount + 1}</b><slot of="$meter" name="detail"></slot></li></ol><slot></slot></section>
</template>
<template component="x-page">
  <defs><state name="step" type="integer" value="0"></state>
    <handler name="change"><set name="step" expr:value="$step + 1"></set></handler>
  </defs>
  <article><button type="button" on:click="change">Change</button><x-list>
    <x-pass from:item-count="$step = 0 ? '6' : $step = 1 ? '9' : $step = 2 ? 'bad' : null"></x-pass>
    <x-late item-count="bad"></x-late>
    <x-late></x-late>
    <x-early item-count="30"></x-early>
    <x-explicit item-count="40"></x-explicit>
    <x-closed item-count="50"></x-closed>
    <x-default item-count="bad"></x-default>
    <x-consumes item-count="60"></x-consumes>
  </x-list></article>
</template>
<x-page></x-page>`,
  expect: {
    probe: `return {
      list: qa("li b").map(node => node.textContent),
      roots: qa("strong").map(node => node.textContent),
      named: qa("em").map(node => node.closest("li, strong").localName),
      inputs: qa("input").map(node => [node.closest("li, strong").localName, node.value]),
      retainedRoots: qa("strong").filter(node => node.forwardingProbe === true).length,
    };`,
    result: typedResult(6),
    after: [{
      action: `document.querySelectorAll("strong").forEach(node => { node.forwardingProbe = true; }); document.querySelector("input").value = "Edited"; ${clickChange}`,
      result: typedResult(9, "Edited", 8),
    }, ...[2, 3].map(() => ({
      action: clickChange,
      result: typedResult(2, "Edited", 8),
    }))],
  },
} satisfies ConformanceCase;
