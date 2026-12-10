import type { ConformanceCase } from "../../../html-next/tests/conformance/cases.js";

const result = (kind: string, value: string, edited = "Original") => ({
  count: "1", list: kind + ":" + value, delegate: kind + ":" + value,
  borrowed: "Borrowed " + value, owned: "Owned " + value, edited, invalid: null,
});

export const selectedPresetCase = {
  name: "accepted presets read the delegate's checked selected input in borrowed slots",
  source: `<template component="x-column"><defs>
    <prop name="value">Value.<type from="kind"><option value="text" type="string"></option><option value="number" type="integer"></option></type></prop>
    <prop name="kind" type="keyword" values="text, number" default="text">Kind.</prop>
    <slot name="detail"><prop name="outlet" type="string" required>Outlet.</prop><prop name="reading" type="unknown">Reading.</prop></slot>
  </defs><article id="delegate"><strong>{$kind}:{$value}</strong><slot name="detail" outlet="Owned" from:reading="$value"></slot><slot></slot></article></template>
  <template component="x-preset" noforward><defs><prop name="step" type="integer">Step.</prop></defs>
    <x-column from:kind="$step = 0 ? 'text' : 'number'" from:value="$step = 1 ? 7 : ($step = 2 ? 'bad' : 'seed')"><template slot="detail"><em>{$outlet} {$reading}</em></template><slot></slot></x-column>
  </template>
  <template component="x-list"><defs><slot accepts="x-column" as="columns"></slot></defs><section>
    <p id="count">{$columns.length}</p>
    <div id="list"><p $each="column of $columns" $key="$column"><span>{$column.kind}:{$column.value}</span>
      <slot of="$column" name="detail" outlet="Borrowed" from:reading="$column.value"></slot></p></div>
    <slot></slot>
  </section></template>
  <template component="x-page"><defs>
    <state name="step" type="integer" value="0"></state>
    <handler name="accept"><set name="step" expr:value="1"></set></handler>
    <handler name="reject"><set name="step" expr:value="2"></set></handler>
  </defs><main>
    <button id="accept" on:click="accept">Accept</button><button id="reject" on:click="reject">Reject</button>
    <x-list><x-preset from:step="$step"><input value="Original"></x-preset></x-list>
  </main></template><x-page></x-page>`,
  expect: {
    probe: `return {
      count: q("#count")?.textContent, list: q("#list span")?.textContent ?? null,
      delegate: q("#delegate strong")?.textContent, borrowed: q("#list em")?.textContent ?? null,
      owned: q("#delegate em")?.textContent, edited: q("#delegate input")?.value,
      invalid: q("#delegate")?.getAttribute("aria-invalid")
    };`,
    result: result("text", "seed"),
    after: [
      { action: `document.querySelector("#delegate input").value = "Edited"; document.querySelector("#accept").click();`, result: result("number", "7", "Edited") },
      { action: `document.querySelector("#reject").click();`, result: result("number", "7", "Edited") },
    ],
  },
} satisfies ConformanceCase;

export const coldSelectedPresetCase = {
  ...selectedPresetCase,
  name: "cold invalid selected presets expose raw validity and keep the checked list value empty",
  source: selectedPresetCase.source.replace('name="step" type="integer" value="0"', 'name="step" type="integer" value="2"'),
  expect: {
    ...selectedPresetCase.expect,
    result: { ...result("number", ""), invalid: "true" },
  },
} satisfies ConformanceCase;
