/** Components and cases rendered by Node and hydrated in a browser, by the live runtime and by compiled modules. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

import { generateComponent } from "../src/generate.js";
import { parseComponent } from "../src/source-parser.js";
import type { ComponentDefinition } from "../src/template.js";

import { formattingSource } from "./formatting-fixture.js";

export const definitions = [
  formattingSource,
  readFileSync(new URL("./fixtures/keyed-input.html", import.meta.url), "utf8"),
  `<template component="ssr-inline"><defs>
    <state name="count" type="number" value="0"></state>
    <handler name="increment"><set name="count" expr:value="$count + 1"></set></handler>
    </defs><section $attributes><button type="button" on:click="increment">Next</button><p>Total: {$count} due today <b>Kept</b>!</p></section></template>`,
  `<template component="ssr-counter"><defs>
    <prop name="label" type="string" default="Visits">Label.</prop>
    <state name="count" type="number" value="0"></state>
    <state name="open" type="boolean" value="false"></state>
    <handler name="increment"><set name="count" expr:value="$count + 1"></set><set name="open" expr:value="true"></set></handler>
    </defs><section from:data-label="$label" $attributes><button type="button" on:click="increment"><span $value="$count"></span></button>
    <header><slot name="title">Untitled</slot></header><p>Hello <slot></slot>!</p>
    <aside $if="$open"><slot name="extra">Fallback</slot></aside></section></template>`,
  `<template component="ssr-list"><defs>
    <state name="rows" type="list(string)" value="['Ada']"></state>
    <handler name="change"><set name="rows" expr:value="['Bea', 'Ada', 'Cy']"></set></handler>
    </defs><section $attributes><button type="button" on:click="change">Change</button>
    <ul><li $each="row of $rows" $key="$row"><b $value="$row"></b></li></ul></section></template>`,
  `<template component="ssr-reader"><defs><context name="current" from="ssr-provider"></context></defs>
    <output $value="$current"></output></template>`,
  `<template component="ssr-bound-button"><defs><prop name="count" type="number" default="0">Count</prop></defs>
    <template $match><button $when="$count < 6" type="button" $attributes><slot></slot><span $value="$count"></span></button>
    <a $else href="#kept" $attributes><slot></slot><span $value="$count"></span></a></template></template>`,
  `<template component="ssr-bound-parent"><defs><state name="count" type="number" value="0"></state>
    <handler name="increment"><set name="count" expr:value="$count + 1"></set></handler></defs>
    <section $attributes><ssr-bound-button $ref="action" from:count="$count" from:aria-expanded="$count > 4"
    class:active="$count > 4" style:opacity="$count > 4 ? '0.5' : '1'" on:click="increment"><strong>Next</strong></ssr-bound-button></section></template>`,
  `<template component="ssr-provider"><defs><state name="current" type="number" value="1"></state>
    <handler name="increment"><set name="current" expr:value="$current + 1"></set></handler></defs>
    <section $attributes><button type="button" on:click="increment">Next</button><ssr-reader></ssr-reader><slot></slot></section></template>`,
  `<template component="ssr-control"><defs><state name="text" type="string" value="'initial'"></state></defs>
    <input bind:value="text" value="authored" $attributes></template>`,
  `<template component="ssr-number-control"><input type="number" value="12"></template>`,
  `<template component="ssr-delegate"><ssr-counter $attributes><slot></slot></ssr-counter></template>`,
  `<template component="ssr-props"><defs>
    <prop name="items" type="list(string)" default="[]">Items.</prop>
    <prop name="amount" type="number" default="2">Amount.</prop>
    <prop name="enabled" type="boolean" default="false">Enabled.</prop>
    </defs><output from:data-items="$items" $value="$amount" $attributes></output></template>`,
  `<template component="ssr-alias"><defs>
    <state name="first" type="unknown" value="{ count: 1 }"></state>
    <state name="second" type="unknown" value="first"></state>
    <handler name="increment"><set name="first.count" expr:value="$first.count + 1"></set></handler>
    </defs><section $attributes><button type="button" on:click="increment">Next</button><output $value="$second.count"></output></section></template>`,
  `<template component="ssr-match"><defs><state name="open" type="boolean" value="false"></state>
    <handler name="toggle"><set name="open" expr:value="not $open"></set></handler></defs>
    <template $match><article $when="$open" $attributes><button type="button" on:click="toggle">Close</button><slot></slot></article>
    <div $else $attributes><button type="button" on:click="toggle">Open</button><slot></slot></div></template></template>`,
  `<template component="ssr-table"><table $attributes><tbody><tr><td>Cell <slot></slot> end</td></tr></tbody></table></template>`,
  `<template component="ssr-classed"><defs><state name="count" type="number" value="0"></state></defs>
    <section class="card own" style="color: red" title="own" $attributes><output $value="$count"></output></section></template>`,
  `<template component="ssr-scoped"><defs><slot name="row"><prop name="item" type="string" required>The item.</prop></slot>
    <state name="rows" type="list(string)" value="['Ada']"></state>
    <handler name="change"><set name="rows" expr:value="['Bea', 'Ada', 'Cy']"></set></handler>
    </defs><section $attributes><button type="button" on:click="change">Change</button><ul>
    <slot $each="row of $rows" $key="$row" name="row" from:item="$row"><li $value="$row"></li></slot>
    </ul></section></template>`,
  `<template component="ssr-scoped-page"><article $attributes><ssr-scoped><template slot="row"><li><b $value="$item"></b></li></template></ssr-scoped></article></template>`,
  `<template component="ssr-assorted"><defs>
    <state name="markup" type="string" value="<em>first</em>"></state>
    <state name="choice" type="string" value="b"></state>
    <state name="pairs" type="list(string)" value="['x', 'y']"></state>
    <state name="detail" type="object({ label: string })" value="{ label: 'kept' }"></state>
    <handler name="change"><set name="markup" expr:value="'<em>second</em>'"></set><set name="choice" expr:value="'a'"></set>
    <set name="pairs" expr:value="['y', 'z', 'x']"></set><set name="detail.label" expr:value="'changed'"></set></handler>
    </defs><section $attributes><button type="button" on:click="change">Change</button><div $html="$markup"></div><p><template $html="$markup"></template></p>
    <select bind:value="choice"><option value="a">A</option><option value="b">B</option></select>
    <dl><template $each="pair of $pairs" $key="$pair"><dt $value="$pair"></dt><dd>{$pair}!</dd></template></dl>
    <p $with="$detail as shown"><span $value="$shown.label"></span></p></section></template>`,
  `<template component="ssr-lazy-toggle"><defs><state name="open" type="boolean" value="false"></state>
    <handler name="toggle"><set name="open" expr:value="not $open"></set></handler></defs>
    <section><button type="button" on:click="toggle">More</button><div $if="$open"><slot name="details"></slot></div></section></template>`,
  `<template component="ssr-lazy-page"><defs><state name="label" type="string" value="first"></state></defs>
    <article $attributes><ssr-lazy-toggle><template slot="details"><img alt="" src="https://assets.example/lazy.png"><b $value="$label"></b></template></ssr-lazy-toggle></article></template>`,
  `<template component="ssr-forward-panel"><defs><prop name="open" type="boolean" default="false">Open.</prop></defs>
    <div $attributes><section $if="$open"><slot name="details"></slot></section></div></template>`,
  `<template component="ssr-forward"><defs><state name="open" type="boolean" value="false"></state>
    <handler name="toggle"><set name="open" expr:value="not $open"></set></handler></defs>
    <article $attributes><button type="button" on:click="toggle">Toggle</button><ssr-forward-panel from:open="$open"><template slot="details"><slot name="details"></slot></template></ssr-forward-panel></article></template>`,
  `<template component="ssr-scoped-forward"><defs><slot name="row"><prop name="item" type="string" required>The item.</prop></slot></defs>
    <div><ssr-scoped><template slot="row"><slot name="row" from:item="$item"></slot></template></ssr-scoped></div></template>`,
  `<template component="ssr-scoped-forward-page"><article $attributes><ssr-scoped-forward><template slot="row"><li><b $value="$item"></b></li></template></ssr-scoped-forward></article></template>`,
  `<template component="ssr-scoped-relay"><defs><slot name="row"><prop name="item" type="string" required>The item.</prop></slot></defs>
    <ssr-scoped><template slot="row"><slot name="row" from:item="$item"></slot></template></ssr-scoped></template>`,
  `<template component="ssr-scoped-relay-page"><article $attributes><ssr-scoped-relay><template slot="row"><li><b $value="$item"></b></li></template></ssr-scoped-relay></article></template>`,
  `<template component="ssr-eager-forward"><defs><state name="open" type="boolean" value="false"></state>
    <handler name="toggle"><set name="open" expr:value="not $open"></set></handler></defs>
    <article $attributes><button type="button" on:click="toggle">Toggle</button><ssr-forward-panel from:open="$open"><div slot="details"><slot name="details"></slot></div></ssr-forward-panel></article></template>`,
  `<template component="ssr-eager-relay"><ssr-forward-panel $attributes><div slot="details"><slot name="details"></slot></div></ssr-forward-panel></template>`,
  `<template component="ssr-row-flows"><defs>
    <state name="items" type="list(object({ label: string, href: string, tags: list(string) }))" value="[]"></state>
    <handler name="change"><set name="items" expr:value="[{ label: 'group', href: '', tags: [] }, { label: 'link', href: '/a/', tags: ['x'] }]"></set></handler>
    </defs><section $attributes><button type="button" on:click="change">Change</button>
    <ul><li $each="item of $items"><template $match><a $when="$item.href" from:href="$item.href">{$item.label}</a><span $else>{$item.label}</span></template></li></ul>
    <ol><li $each="item of $items"><template $match><a $when="$item.href != ''">{$item.label}</a><span $else>{$item.label}</span></template></li></ol>
    <dl><template $each="item of $items"><dt $if="$item.href">{$item.label}</dt><dd $if="not $item.href">{$item.label}</dd>
    <dd $each="tag of $item.tags"><template $match><b $when="$item.href">{$tag}</b><i $else>{$tag}</i></template></dd></template></dl></section></template>`,
  `<template component="ssr-whitespace"><defs>
    <state name="rows" type="list(string)" value="['a', 'b']"></state>
    <handler name="change"><set name="rows" expr:value="['c', 'a', 'b']"></set></handler>
    </defs><section $attributes><button type="button" on:click="change">Change</button>
    <p><strong>Package:</strong> <code>x</code> <!-- note --> and <em>a</em>
      <em>b</em><template $if="true"> <i>c</i></template></p>
    <p style="white-space: pre"><b>1</b>  <b>2</b>
    <template $each="row of $rows" $key="$row"><i $value="$row"></i> </template></p></section></template>`,
  `<template component="ssr-phrasing"><defs>
    <state name="open" type="boolean" value="false"></state>
    <state name="label" type="string" value="'a'"></state>
    <state name="rows" type="list(string)" value="['r']"></state>
    <handler name="toggle"><set name="open" expr:value="not $open"></set><set name="label" expr:value="'b'"></set>
    <set name="rows" expr:value="['s', 'r']"></set></handler>
    </defs><section $attributes><button type="button" on:click="toggle">Toggle <template $if="$open"><i>open</i></template></button>
    <p>If <template $if="$open"><i>if</i> <b>p</b></template> end</p>
    <span>Arm <template $match><template $when="$open"><i>match</i> <b>span</b></template><template $else><s>closed</s></template></template> end</span>
    <a href="#kept">With <template $with="$label as shown"><i>{$shown}</i> <b>a</b></template> end</a>
    <label>Rows <template $each="row of $rows" $key="$row"><i>{$row}</i> <b>label</b></template> end</label>
    <p>Plain <template><i>plain</i> <b>p</b></template> end</p>
    <span><template $if="$open"><template $if="$open"><i>nested</i></template></template></span></section></template>`,
  `<template component="ssr-slot-row"><div><span class="meta"><slot name="meta">No meta</slot></span>
    <span class="leading"><slot name="leading">None</slot></span><span class="body"><slot></slot></span></div></template>`,
  `<template component="ssr-slot-form"><defs>
    <state name="open" type="boolean" value="false"></state>
    <state name="tags" type="list(string)" value="[]"></state>
    <handler name="toggle"><set name="open" expr:value="not $open"></set><set name="tags" expr:value="$open ? [] : ['docs', 'guide']"></set></handler>
    </defs><section $attributes><button type="button" on:click="toggle">Toggle</button>
    <ssr-slot-row><b slot="meta" $if="$open">Opened</b><i slot="leading" $each="tag of $tags">#{$tag}</i>Body</ssr-slot-row></section></template>`,
  `<template component="ssr-slot-text"><defs>
    <state name="label" type="string" value="Bold"></state>
    <state name="shortcut" type="string" value="Mod-b"></state>
    <handler name="toggle"><set name="shortcut" expr:value="$shortcut = '' ? 'Mod-b' : ''"></set></handler>
    </defs><section $attributes><button type="button" on:click="toggle">Toggle</button>
    <ssr-slot-row>{$label}<kbd slot="meta" $if="$shortcut">{$shortcut}</kbd></ssr-slot-row></section></template>`,
  // `<template $slot>` outlets in table parts, where the HTML parser would move a `<slot>` out of the table.
  `<template component="ssr-grid"><defs><slot name="row"><prop name="item" type="string" required>The row.</prop></slot>
    <state name="rows" type="list(string)" value="['Ada']"></state>
    <handler name="change"><set name="rows" expr:value="['Bea', 'Ada', 'Cy']"></set></handler>
    </defs><section $attributes><button type="button" on:click="change">Change</button><table>
    <thead><tr><template $slot><th>Name</th></template></tr></thead>
    <tbody><template $slot="row" $each="row of $rows" $key="$row" from:item="$row"><tr><td><i $value="$row"></i></td></tr></template></tbody>
    <tfoot><tr><template $slot="total" $if="$rows.length > 1"><td><span>Many</span></td></template></tr></tfoot></table></section></template>`,
  `<template component="ssr-grid-page"><article $attributes><ssr-grid><template slot=""><th>Who</th></template>
    <template slot="row"><tr><td><b $value="$item"></b></td></tr></template></ssr-grid></article></template>`,
  // Columns as markup (components#columns-as-markup): a table reads its accepted columns as a list,
  // and each cell places its column's slot. A table-part root comes before its <defs>.
  `<template component="ssr-column"><th scope="col"><slot name="header">{$header}</slot></th><defs>
    <prop name="field" type="string">The row field a cell shows when no cell content is given.</prop>
    <prop name="header" type="string">The header text.</prop>
    <state name="tone" type="string" value="quiet"></state>
    <slot name="header"></slot><slot name="note"></slot>
    <slot name="cell"><prop name="row" type="object" required>The row this cell shows.</prop></slot></defs></template>`,
  `<template component="ssr-datatable"><defs>
    <prop name="rows" type="list(object({ id: number, name: string, price: number }))" required>One entry per table row.</prop>
    <state name="density" type="string" value="compact"></state>
    <slot accepts="ssr-column" as="columns"></slot></defs>
    <table><caption>{$columns.length} columns</caption><thead><tr><template $slot></template></tr></thead>
    <tbody><tr $each="row of $rows" $key="$row.id"><td $each="column of $columns" $key="$column"><slot of="$column" name="cell" from:row="$row">{$row[$column.field]}</slot></td></tr></tbody>
    <tfoot><tr><td $each="column of $columns" $key="$column"><slot of="$column" name="note">-</slot></td></tr></tfoot></table></template>`,
  `<template component="ssr-badge"><defs><prop name="text" type="string">Text.</prop>
    <context name="tone" from="ssr-column"></context><context name="density" from="ssr-datatable"></context></defs>
    <b>{$text}:{$tone}:{$density}</b></template>`,
  `<template component="ssr-products"><defs>
    <state name="products" type="list(object({ id: number, name: string, price: number }))"
      value="[{ id: 1, name: 'Desk lamp', price: 49 }, { id: 2, name: 'Notebook', price: 6.5 }]"></state>
    <state name="showId" type="boolean" value="false"></state>
    <state name="extra" type="list(object({ key: string, label: string }))" value="[{ key: 'name', label: 'N' }, { key: 'price', label: 'P' }]"></state>
    <handler name="change"><set name="showId" expr:value="not $showId"></set>
    <set name="extra" expr:value="[{ key: 'price', label: 'P' }, { key: 'name', label: 'N' }]"></set>
    <set name="products" expr:value="[{ id: 2, name: 'Notebook', price: 6.5 }, { id: 1, name: 'Lamp', price: 49 }]"></set></handler>
    </defs><main $attributes><button type="button" on:click="change">Change</button><ssr-datatable from:rows="$products">
      <ssr-column $if="$showId" field="id" header="Id"></ssr-column>
      <ssr-column field="name" header="Name"><i slot="note">kept</i></ssr-column>
      <ssr-column class="numeric"><abbr slot="header" title="Price in US dollars">Price</abbr>
        <template slot="cell"><span><ssr-badge from:text="$row.name"></ssr-badge></span>{$row.price}</template></ssr-column>
      <ssr-column $each="column of $extra" $key="$column.key" from:field="$column.key" from:header="$column.label"></ssr-column>
    </ssr-datatable></main></template>`,
  // A column whose own template has no slot outlet: its projected cell content stays for the table's `<slot of>`.
  `<template component="ssr-bare-column"><th scope="col">{$header}</th><defs>
    <prop name="field" type="string">The row field a cell shows when no cell content is given.</prop>
    <prop name="header" type="string">The header text.</prop>
    <slot name="note"></slot>
    <slot name="cell"><prop name="row" type="object({ id: number, name: string, price: number })" required>The row this cell shows.</prop></slot></defs></template>`,
  `<template component="ssr-bare-table"><defs>
    <prop name="rows" type="list(object({ id: number, name: string, price: number }))" required>One entry per table row.</prop>
    <slot accepts="ssr-bare-column" as="columns"></slot></defs>
    <table><thead><tr><template $slot></template></tr></thead>
    <tbody><tr $each="row of $rows" $key="$row.id"><td $each="column of $columns" $key="$column"><slot of="$column" name="cell" from:row="$row">{$row[$column.field]}</slot></td></tr></tbody>
    <tfoot><tr><td $each="column of $columns" $key="$column"><slot of="$column" name="note">-</slot></td></tr></tfoot></table></template>`,
  `<template component="ssr-bare-products"><defs>
    <state name="products" type="list(object({ id: number, name: string, price: number }))" value="[{ id: 1, name: 'Lamp', price: 49 }]"></state>
    <handler name="change"><set name="products" expr:value="[{ id: 1, name: 'Lamp', price: 45 }, { id: 2, name: 'Pen', price: 2 }]"></set></handler>
    </defs><main $attributes><button type="button" on:click="change">Change</button><ssr-bare-table from:rows="$products">
      <ssr-bare-column field="name" header="Name"></ssr-bare-column>
      <ssr-bare-column header="Price"><template slot="cell"><span>{$row.price}</span></template><i slot="note">kept</i></ssr-bare-column>
    </ssr-bare-table></main></template>`,
].map((source) => parseComponent(source));

export const cases = [
  { name: "Intl text expressions and inferred declared types", html: '<x-formatting id="subject"></x-formatting>', state: {} },
  { name: "braced inline expressions with adjacent text and elements", html: '<ssr-inline id="subject"></ssr-inline>', state: { count: 7 } },
  { name: "changed state, implicit props, adjacent text and unrendered slots", html: '<ssr-counter id="subject"><b slot="title">T</b>world<i slot="extra">Hidden</i></ssr-counter>', state: { count: 7 } },
  { name: "keyed lists and retained row identity", html: '<ssr-list id="subject"></ssr-list>', state: { rows: ["Ada", "Bea"] } },
  { name: "nested components and shared state", html: '<ssr-provider id="subject"><strong>Projected</strong></ssr-provider>', state: { current: 5 } },
  { name: "parent bindings and events on nested native roots", html: '<ssr-bound-parent id="subject"></ssr-bound-parent>', state: { count: 5 } },
  { name: "parent bindings on nested native roots adopted in an earlier pass", html: '<ssr-bound-parent id="subject"></ssr-bound-parent>', state: { count: 5 }, earlierPass: "ssr-bound-button" },
  { name: "native form controls and edits before hydration", html: '<ssr-control id="subject"></ssr-control>', state: { text: "server" } },
  { name: "delegated roots and slot passthrough", html: '<ssr-delegate id="subject">Delegated</ssr-delegate>', state: {} },
  { name: "structured, boolean and rejected prop inputs", html: '<ssr-props id="subject" enabled items="[&quot;&lt;/script&gt;&amp;&quot;]" amount="invalid"></ssr-props>', state: {} },
  { name: "shared object state after nested writes", html: '<ssr-alias id="subject"></ssr-alias>', state: {} },
  { name: "state-selected native roots", html: '<ssr-match id="subject">Content</ssr-match>', state: { open: true } },
  { name: "slot ranges inside tables", html: '<ssr-table id="subject">Projected</ssr-table>', state: {} },
  { name: "a root's consumer class, style and attribute overrides", html: '<ssr-classed id="subject" class="mine" style="margin: 1px" title="theirs"></ssr-classed>', state: { count: 3 } },
  { name: "scoped slots and keyed projection", html: '<ssr-scoped id="subject"><template slot="row"><li><b $value="$item"></b></li></template></ssr-scoped>', state: { rows: ["Ada", "Bea"] } },
  { name: "a consumer component's scoped template and keyed projection", html: '<ssr-scoped-page id="subject"></ssr-scoped-page>', state: {} },
  { name: "$html, a bound select, rows of several nodes and $with", html: '<ssr-assorted id="subject"></ssr-assorted>', state: { choice: "a", pairs: ["y", "x"] } },
  { name: "a lazy slot forwarded to the inner slot of the same name, open", html: '<ssr-forward id="subject"><b slot="details">Forwarded</b></ssr-forward>', state: { open: true } },
  { name: "a lazy slot forwarded to the inner slot of the same name, closed", html: '<ssr-forward id="subject"><b slot="details">Forwarded</b></ssr-forward>', state: {} },
  { name: "a scoped slot forwarded to the inner slot of the same name", html: '<ssr-scoped-forward-page id="subject"></ssr-scoped-forward-page>', state: {} },
  { name: "a scoped slot forwarded by a component whose root is the receiving component", html: '<ssr-scoped-relay-page id="subject"></ssr-scoped-relay-page>', state: {} },
  { name: "a slot forwarded through an element into a closed slot of the same name", html: '<ssr-eager-forward id="subject"><b slot="details">Forwarded</b></ssr-eager-forward>', state: {} },
  { name: "a slot forwarded through an element into an open slot of the same name", html: '<ssr-eager-forward id="subject"><b slot="details">Forwarded</b></ssr-eager-forward>', state: { open: true } },
  { name: "a slot forwarded through an element into a closed slot on a shared root", html: '<ssr-eager-relay id="subject"><b slot="details">Forwarded</b></ssr-eager-relay>', state: {} },
  { name: "control flow in rows reading the row's item", html: '<ssr-row-flows id="subject"></ssr-row-flows>',
    state: { items: [{ label: "link", href: "/a/", tags: ["x", "y"] }, { label: "group", href: "", tags: ["z"] }] } },
  { name: "a closed slot's lazy consumer template", html: '<ssr-lazy-page id="subject"></ssr-lazy-page>', state: { label: "server" } },
  { name: "whitespace between inline content, in rows and under white-space: pre", html: '<ssr-whitespace id="subject"></ssr-whitespace>', state: {} },
  { name: "fragment bodies of $if, $match, $with, $each and plain templates in phrasing content", html: '<ssr-phrasing id="subject"></ssr-phrasing>', state: { open: true } },
  { name: "conditional and repeated content for named slots, shown after the server's fallback", html: '<ssr-slot-form id="subject"></ssr-slot-form>', state: {} },
  { name: "conditional and repeated content for named slots, replaced by their fallback", html: '<ssr-slot-form id="subject"></ssr-slot-form>',
    state: { open: true, tags: ["x"] } },
  { name: "dynamic text before a conditional named-slot region", html: '<ssr-slot-text id="subject"></ssr-slot-text>', state: {} },
  { name: "dynamic text before an empty conditional named-slot region", html: '<ssr-slot-text id="subject"></ssr-slot-text>', state: { shortcut: "" } },
  { name: "<template $slot> outlets in table parts, showing their fallback", html: '<ssr-grid id="subject"></ssr-grid>', state: { rows: ["Ada", "Bea"] } },
  { name: "<template $slot> outlets in table parts, rendering a consumer's rows and header cells", html: '<ssr-grid-page id="subject"></ssr-grid-page>', state: {} },
  { name: "columns as markup: a table's accepted columns, their cell templates, plain content and contexts", html: '<ssr-products id="subject"></ssr-products>', state: {} },
  { name: "columns as markup with a consumer $if column shown", html: '<ssr-products id="subject"></ssr-products>', state: { showId: true } },
  { name: "columns as markup with columns whose templates have no slot outlet", html: '<ssr-bare-products id="subject"></ssr-bare-products>', state: {} },
] as const;

/**
 * Components compiled for hydration (`create<Name>(options, html, root)` adopts a server root), each with
 * the others as its invocations, bundled behind an entry exporting `factories` by tag and `more`.
 * `files` supplies the modules they import by specifier, such as controllers.
 */
export async function compiledFixtures(format: "esm" | "iife", more = "", components: readonly ComponentDefinition[] = definitions,
  files: Readonly<Record<string, string>> = {}): Promise<string> {
  const source = fileURLToPath(new URL("../src/", import.meta.url));
  const invocations = new Map(components.map((definition) =>
    [definition.contract.tag, { module: `./${definition.contract.name}.js`, definition }]));
  const modules = new Map(components.map((definition) => [`./${definition.contract.name}.js`,
    generateComponent(definition, { invocations, hydrate: true }).find((artifact) => artifact.path === `vanilla/${definition.contract.name}.js`)!.content]));
  for (const [specifier, contents] of Object.entries(files)) modules.set(specifier, contents);
  const entry = [
    ...components.map((definition) => `import { create${definition.contract.name} } from "./${definition.contract.name}.js";`),
    `export const factories = { ${components.map((definition) => `${JSON.stringify(definition.contract.tag)}: create${definition.contract.name}`).join(", ")} };`,
    more,
  ].join("\n");
  const result = await build({
    stdin: { contents: entry, loader: "js", resolveDir: source },
    bundle: true, format, globalName: "HtmlCompiled", write: false, platform: "browser", target: ["es2022"],
    // A classic script has no module URL; the document's stands in for it.
    ...format === "iife" ? { define: { "import.meta.url": "document.baseURI" } } : {},
    alias: {
      "@nextwebwg/html-next/generated-runtime": `${source}generated-runtime.ts`,
      "@nextwebwg/html-next/runtime": `${source}runtime.ts`,
    },
    plugins: [{ name: "generated", setup(builder) {
      builder.onResolve({ filter: /\.css$/ }, (args) => ({ path: args.path, namespace: "styles" }));
      builder.onLoad({ filter: /.*/, namespace: "styles" }, () => ({ contents: "", loader: "js" }));
      builder.onResolve({ filter: /^\.\/[\w-]+\.js$/ }, (args) => modules.has(args.path) ? { path: args.path, namespace: "generated" } : undefined);
      builder.onLoad({ filter: /.*/, namespace: "generated" }, (args) => ({ contents: modules.get(args.path)!, loader: "js", resolveDir: source }));
    } }],
  });
  return result.outputFiles[0]!.text;
}
