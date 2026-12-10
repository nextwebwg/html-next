import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "@formatjs/intl-durationformat/polyfill.js";

import { JSDOM } from "jsdom";
import { afterEach, beforeAll, describe, it, vi } from "vitest";

import { renderComponents } from "../src/server.js";
import type { ComponentHost } from "../src/runtime.js";
import { parseComponent, parseComponentResource } from "../src/source-parser.js";
import { acceptedChildLineageCase, multiHopAcceptedChildLineageCase } from "./fixtures/accepted-child-lineage.js";
import { presetPreviewDefinitions } from "./fixtures/preset-preview-dependencies.js";
import { cases, compiledFixtures, definitions } from "./hydration-fixtures.js";

interface Bundle {
  readonly factories: Readonly<Record<string, (options: object, html: undefined, root?: Element) => Element>>;
  getComponentHost(element: Element, tag?: string): Pick<ComponentHost, "state" | "refs" | "props"> | undefined;
  inspectInstance(element: Element): unknown;
  registerComponentDefinitions(definitions: readonly unknown[]): void;
  lowerDocument(): number;
  serializeRenderedForm(container: Element): string;
  attachComponent(element: Element, definition: unknown): () => void;
}

/** Every fixture compiled for hydration, beside the live runtime in one bundle. */
let code: string;
beforeAll(async () => {
  code = await compiledFixtures("esm", 'export { getComponentHost, inspectInstance, registerComponentDefinitions, lowerDocument, serializeRenderedForm, attachComponent } from "@nextwebwg/html-next/runtime";');
});

/** A fresh document holding `html` twice, and the bundle loaded against it. */
async function page(html: string, bundle = code): Promise<{ document: Document; runtime: Bundle }> {
  const { window } = new JSDOM(`<!doctype html><body><main id="compiled">${html}</main><main id="live">${html}</main></body>`);
  for (const key of Object.getOwnPropertyNames(window)) {
    if (key in globalThis && !["Event", "CustomEvent", "EventTarget", "document", "Node", "Element"].includes(key)) continue;
    try { vi.stubGlobal(key, (window as unknown as Record<string, unknown>)[key]); } catch { /* read-only global */ }
  }
  const runtime = await import(`data:text/javascript;base64,${Buffer.from(`${bundle}\n// ${Math.random()}`).toString("base64")}`) as Bundle;
  return { document: window.document, runtime };
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Compare DOM attributes by name/value; renderer write timing can change their serialized order. */
const comparable = (html: string): string => {
  const template = document.createElement("template");
  template.innerHTML = html.replaceAll(/<!--html-next:item-(?:start|end)-->/g, "");
  for (const element of template.content.querySelectorAll("*")) {
    const attributes = Array.from(element.attributes).sort((left, right) => left.name.localeCompare(right.name));
    for (const attribute of attributes) element.removeAttribute(attribute.name);
    for (const attribute of attributes) element.setAttribute(attribute.name, attribute.value);
  }
  return template.innerHTML;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("compiled hydration of Node output", () => {
  it.each(["live", "compiled"] as const)("preserves a pre-hydration backward selection in a keyed row (%s)", async (mode) => {
    const rendered = await renderComponents("<x-keyed-list></x-keyed-list>", { definitions });
    const { document, runtime } = await page(`<form>${rendered.html}</form>`);
    const form = document.querySelector<HTMLFormElement>(`#${mode} form`)!;
    const root = form.firstElementChild!;
    const input = root.querySelector<HTMLInputElement>('li[data-id="c"] input')!;
    input.value = "Edited";
    input.focus();
    input.setSelectionRange(1, 4, "backward");

    if (mode === "compiled") runtime.factories["x-keyed-list"]!({}, undefined, root);
    else {
      runtime.registerComponentDefinitions(definitions);
      runtime.lowerDocument();
    }
    await flush();

    assert.equal(form.querySelector('li[data-id="c"] input'), input);
    assert.equal(document.activeElement, input);
    assert.equal(input.value, "Edited");
    assert.equal(input.defaultValue, "Authored");
    assert.deepEqual([input.selectionStart, input.selectionEnd, input.selectionDirection], [1, 4, "backward"]);
    form.reset();
    assert.equal(input.value, "Authored");
  });

  it.each(["live", "compiled"] as const)("adopts an edited number input without a text selection (%s)", async (mode) => {
    const rendered = await renderComponents("<ssr-number-control></ssr-number-control>", { definitions });
    const { document, runtime } = await page(`<form>${rendered.html}</form>`);
    const form = document.querySelector<HTMLFormElement>(`#${mode} form`)!;
    const input = form.querySelector("input")!;
    input.value = "34";
    input.focus();

    if (mode === "compiled") runtime.factories["ssr-number-control"]!({}, undefined, input);
    else {
      runtime.registerComponentDefinitions(definitions);
      runtime.lowerDocument();
    }
    await flush();

    assert.equal(form.querySelector("input"), input);
    assert.equal(document.activeElement, input);
    assert.equal(input.value, "34");
    assert.equal(input.defaultValue, "12");
    assert.deepEqual([input.selectionStart, input.selectionEnd, input.selectionDirection], [null, null, null]);
    form.reset();
    assert.equal(input.value, "12");
  });

  it.each([false, true])("keeps preset entry and projection through input changes (reads local state: %s)", async (readsLocalState) => {
    const components = parseComponentResource(presetPreviewDefinitions(readsLocalState), "preset-preview.html").definitions;
    const bundle = await compiledFixtures("esm", 'export { getComponentHost, registerComponentDefinitions, lowerDocument } from "@nextwebwg/html-next/runtime";', components);
    const rendered = await renderComponents("<x-page></x-page>", { definitions: components });
    const initial = readsLocalState ? "state-selected" : "resolved";
    for (const hydrate of [false, true]) {
      const { document, runtime } = await page(hydrate ? rendered.html : "<x-page></x-page>", bundle);
      const compiled = document.querySelector("#compiled")!;
      const live = document.querySelector("#live")!;
      if (hydrate) for (const container of [compiled, live]) {
        assert.equal(container.querySelectorAll("li")[1]!.textContent, `${initial}Preset detail`);
        assert.equal(container.querySelector("em")!.closest("li"), container.querySelectorAll("li")[1]);
        assert.equal(container.querySelector("input")!.closest("strong")!.textContent, initial);
      }
      const root = runtime.factories["x-page"]!({}, undefined, hydrate ? compiled.firstElementChild! : undefined);
      if (!hydrate) compiled.replaceChildren(root);
      runtime.registerComponentDefinitions(components);
      runtime.lowerDocument();
      await flush();
      for (const container of [compiled, live]) {
        const item = container.querySelectorAll("li")[1]!;
        const input = container.querySelector("input")!;
        const delegate = input.closest("strong")!;
        const table = runtime.getComponentHost(container.querySelector("section")!, "x-list");
        const child = runtime.getComponentHost(delegate, "x-preset");
        const entry = () => (table?.state.columns as { field: string }[] | undefined)?.[1];
        const original = entry();
        assert.ok(original);
        assert.equal(original.field, initial);
        assert.equal(delegate.textContent, initial);
        assert.equal(item.textContent, `${initial}Preset detail`);
        assert.equal(container.querySelector("em")!.closest("li"), item);
        input.value = "Edited";
        container.querySelector("button")!.click();
        await flush();
        assert.equal(entry(), original);
        assert.equal(original.field, readsLocalState ? "state-selected" : "changed");
        assert.ok(child);
        child.state.local = true;
        await flush();
        assert.equal(entry(), original);
        assert.equal(original.field, "changed");
        assert.equal(container.querySelectorAll("li")[1], item);
        assert.equal(item.textContent, "changedPreset detail");
        assert.equal(container.querySelector("input"), input);
        assert.equal(delegate.textContent, "changed");
        assert.equal(input.value, "Edited");
      }
      vi.unstubAllGlobals();
    }
  });

  it("checks accepted preset values against the late forwarded selector", async () => {
    const file = new URL("./fixtures/accepted-selected-forwarding.html", import.meta.url);
    const definitions = parseComponentResource(readFileSync(file, "utf8"), file.pathname).definitions;
    const bundle = await compiledFixtures("esm", 'export { getComponentHost, registerComponentDefinitions, lowerDocument } from "./live.ts";', definitions);
    const initial = await renderComponents("<x-page></x-page>", { definitions });
    const accepted = await renderComponents("<x-page></x-page>", { definitions, state: { '[component~="x-page"]': { step: 1 } } });
    const read = (container: ParentNode) => ["#count", "#list span", "#delegate strong", "#list em", "#delegate em"]
      .map(selector => container.querySelector(selector)?.textContent);
    const texts = (kind: string, value: string | number) => ["1", `${kind}:${value}`, `${kind}:${value}`, `Borrowed ${value}`, `Owned ${value}`];
    assert.deepEqual(read(new JSDOM(accepted.html).window.document), texts("number", 7));
    const warn = vi.spyOn(console, "warn");
    for (const hydrate of [false, true]) {
      const { document, runtime } = await page(hydrate ? initial.html : "<x-page></x-page>", bundle);
      const compiled = document.querySelector("#compiled")!;
      const live = document.querySelector("#live")!;
      const inputs = [compiled, live].map(container => container.querySelector("input"));
      if (hydrate) for (const input of inputs) input!.value = "Before hydration";
      const root = runtime.factories["x-page"]!({}, undefined, hydrate ? compiled.firstElementChild! : undefined);
      if (!hydrate) compiled.replaceChildren(root);
      runtime.registerComponentDefinitions(definitions);
      runtime.lowerDocument();
      await flush();
      for (const [index, container] of [compiled, live].entries()) {
        const input = container.querySelector("input")!;
        const row = container.querySelector("#list > p")!;
        const delegate = container.querySelector("#delegate")!;
        const list = runtime.getComponentHost(container.querySelector("section")!, "x-list")!;
        const prop = runtime.getComponentHost(delegate, "x-column")!.props.value!;
        const currentEntry = () => (list.state.columns as readonly object[])[0];
        const entry = currentEntry();
        assert.ok(entry);
        assert.deepEqual(read(container), texts("text", "seed"));
        if (hydrate) {
          assert.equal(input, inputs[index]);
          assert.equal(input.value, "Before hydration");
        }
        input.value = "Edited";
        for (const action of ["accept", "reject"]) {
          container.querySelector<HTMLButtonElement>(`#${action}`)!.click();
          await flush();
          assert.deepEqual(read(container), texts("number", 7), `${container.id} ${hydrate} ${action}`);
          assert.equal(prop.value, 7);
          assert.equal(prop.inputValue, 7);
          assert.equal(prop.validity.valid, true);
          assert.equal(delegate.getAttribute("aria-invalid"), null);
          assert.equal(delegate.getAttribute("data-x-column-prop-value"), "7");
          assert.equal(currentEntry(), entry);
          assert.equal(container.querySelector("#list > p"), row);
          assert.equal(container.querySelector("#delegate"), delegate);
          assert.equal(delegate.querySelector("input"), input);
          assert.equal(container.querySelectorAll("input").length, 1);
          assert.equal(input.value, "Edited");
        }
      }
      vi.unstubAllGlobals();
    }
    assert.deepEqual(warn.mock.calls, []);
  });

  it.each([acceptedChildLineageCase, multiHopAcceptedChildLineageCase])("$name in native, live and hydrated output", async ({ source, expect }) => {
    const components = parseComponentResource(source.replace(/<x-page><\/x-page>\s*$/, ""), "accepted-child-lineage.html").definitions;
    const bundle = await compiledFixtures("esm", 'export { getComponentHost, registerComponentDefinitions, lowerDocument } from "@nextwebwg/html-next/runtime";', components);
    const rendered = await renderComponents("<x-page></x-page>", { definitions: components });
    const probe = Function("q", "qa", expect.probe);
    const read = (container: Element): unknown => probe(
      (selector: string) => container.querySelector(selector),
      (selector: string) => Array.from(container.querySelectorAll(selector)),
    );
    for (const hydrate of [false, true]) {
      const { document, runtime } = await page(hydrate ? rendered.html : "<x-page></x-page>", bundle);
      const compiled = document.querySelector("#compiled")!;
      const live = document.querySelector("#live")!;
      if (hydrate) assert.deepEqual(read(compiled), expect.result, "Node SSR");
      const root = runtime.factories["x-page"]!({}, undefined, hydrate ? compiled.firstElementChild! : undefined);
      if (!hydrate) compiled.replaceChildren(root);
      runtime.registerComponentDefinitions(components);
      runtime.lowerDocument();
      await flush();
      for (const container of [compiled, live]) {
        const context = `${container.id}, ${hydrate ? "hydrated" : "fresh"}`;
        assert.deepEqual(read(container), expect.result, context);
        for (const step of expect.after) {
          Function("document", step.action)(container);
          await flush();
          if (container === live) assert.equal(runtime.getComponentHost(container.firstElementChild!)?.state.label, "changed", context);
          assert.deepEqual(read(container), step.result, context);
        }
      }
      vi.unstubAllGlobals();
    }
  });
  for (const [props, label] of [[{}, "Server"], [{ label: "Client" }, "Client"], [{ label: null }, "Visits"], [{ label: undefined }, "Visits"]] as const) {
    it(`retains server state while hydrating current caller props ${JSON.stringify(props)} as ${label}`, async () => {
      const rendered = await renderComponents('<ssr-counter id="subject" label="Server"></ssr-counter>', {
        definitions, state: { "#subject": { count: 7 } },
      });
      const { document, runtime } = await page(rendered.html);
      const root = document.querySelector("#compiled #subject")!;
      assert.equal(runtime.factories["ssr-counter"]!(props, undefined, root), root);
      await flush();
      assert.equal(root.getAttribute("data-label"), label);
      assert.equal(root.querySelector("button span")!.textContent, "7");
    });
  }

  for (const attribute of ["component", "data-component"]) {
    it(`adopts ${attribute} roots without mirroring identity`, async () => {
      const rendered = await renderComponents('<ssr-delegate id="subject">Kept</ssr-delegate>', { definitions });
      assert.match(rendered.html, /component="ssr-delegate ssr-counter"/);
      assert.doesNotMatch(rendered.html, /data-component=/);
      const html = attribute === "component" ? rendered.html : rendered.html.replaceAll('component="', 'data-component="');
      const { document, runtime } = await page(html);
      const compiled = document.querySelector("#compiled #subject")!;
      const live = document.querySelector("#live #subject")!;
      runtime.factories["ssr-delegate"]!({}, undefined, compiled);
      runtime.registerComponentDefinitions(definitions);
      runtime.lowerDocument();
      await flush();
      for (const [container, root] of [["compiled", compiled], ["live", live]] as const) {
        assert.equal(document.querySelector(`#${container} #subject`), root);
        assert.equal(root.getAttribute(attribute), "ssr-delegate ssr-counter");
        assert.equal(root.hasAttribute(attribute === "component" ? "data-component" : "component"), false);
        root.querySelector("button")!.click();
      }
      await flush();
      assert.equal(compiled.querySelector("button span")!.textContent, "1");
      assert.equal(live.querySelector("button span")!.textContent, "1");
      const serialized = runtime.serializeRenderedForm(document.querySelector("#live")!);
      assert.match(serialized, /component="ssr-delegate ssr-counter"/);
      assert.doesNotMatch(serialized, /data-component=/);
      assert.equal(live.getAttribute(attribute), "ssr-delegate ssr-counter");
    });
  }

  it("adopts accepted children after rejected siblings without losing their consumer templates", async () => {
    const components = [
      `<template component="x-accepted"><defs><prop name="label" type="string">Label.</prop>
        <slot name="note"><prop name="text" type="string">Text.</prop></slot></defs><b><slot name="note" from:text="$label"></slot></b></template>`,
      `<template component="x-filter"><defs><slot accepts="x-accepted"></slot></defs><section><slot></slot></section></template>`,
      `<template component="x-page"><main><x-filter>rejected text<p>Rejected element</p><x-accepted label="Kept"><template slot="note"><em>{$text}</em></template></x-accepted></x-filter></main></template>`,
    ].map(source => parseComponent(source));
    const rendered = await renderComponents("<x-page></x-page>", { definitions: components });
    const bundle = await compiledFixtures("esm", 'export { registerComponentDefinitions, lowerDocument } from "@nextwebwg/html-next/runtime";', components);
    const { document, runtime } = await page(rendered.html, bundle);
    const originals = Array.from(document.querySelectorAll("b, em"));
    runtime.registerComponentDefinitions(components);
    runtime.lowerDocument();
    await flush();
    assert.equal(document.querySelectorAll("em").length, 2);
    assert.ok(Array.from(document.querySelectorAll("em")).every(element => element.textContent === "Kept"));
    assert.ok(originals.every(element => document.body.contains(element)));
    assert.equal(document.querySelector("p"), null);
  });

  it("attaches a framework-owned legacy root without adding a canonical mirror", async () => {
    const rendered = await renderComponents('<ssr-inline id="subject"></ssr-inline>', { definitions });
    const { document, runtime } = await page(rendered.html.replaceAll('component="', 'data-component="'));
    const root = document.querySelector("#live #subject")!;
    const release = runtime.attachComponent(root, definitions.find(definition => definition.contract.tag === "ssr-inline"));
    assert.ok(runtime.getComponentHost(root));
    assert.equal(root.getAttribute("data-component"), "ssr-inline");
    assert.equal(root.hasAttribute("component"), false);
    release();
  });

  it("uses canonical identity instead of merging a conflicting or empty fallback during discovery", async () => {
    const rendered = await renderComponents('<ssr-inline id="subject"></ssr-inline>', { definitions });
    const canonical = rendered.html.replace(/(?:data-)?component="ssr-inline"/, 'component="ssr-inline" data-component="ssr-counter"');
    const { document, runtime } = await page(canonical);
    const root = document.querySelector("#live #subject")!;
    runtime.registerComponentDefinitions(definitions);
    runtime.lowerDocument();
    assert.ok(runtime.getComponentHost(root));
    assert.equal(runtime.getComponentHost(root, "ssr-counter"), undefined);
    assert.equal(root.getAttribute("component"), "ssr-inline");
    assert.equal(root.getAttribute("data-component"), "ssr-counter");
    const empty = document.createElement("section");
    empty.innerHTML = root.innerHTML;
    empty.setAttribute("component", "");
    empty.setAttribute("data-component", "ssr-inline");
    document.body.append(empty);
    runtime.lowerDocument();
    assert.equal(runtime.getComponentHost(empty), undefined);
    assert.equal(empty.getAttribute("component"), "");
    empty.removeAttribute("component");
    runtime.lowerDocument();
    assert.ok(runtime.getComponentHost(empty));
    assert.equal(empty.hasAttribute("component"), false);
  });

  it("keeps structured prop hydration data while rendering current content in live and compiled components", async () => {
    const components = [
      `<template component="snapshot-value"><defs><prop name="content" type="object({ text: string })">The current document content.</prop></defs><p>{$content.text}</p></template>`,
      `<template component="snapshot-page"><defs><state name="content" type="object({ text: string })" value="{ text: 'First' }"></state>
        <handler name="change"><set name="content" expr:value="{ text: 'Changed' }"></set></handler></defs>
        <section><button on:click="change">Change</button><snapshot-value from:content="$content"></snapshot-value></section></template>`,
    ].map(source => parseComponent(source));
    const rendered = await renderComponents('<snapshot-page id="subject"></snapshot-page>', { definitions: components });
    const code = await compiledFixtures("esm", 'export { registerComponentDefinitions, lowerDocument } from "@nextwebwg/html-next/runtime";', components);
    const { document, runtime } = await page(rendered.html, code);
    runtime.factories["snapshot-page"]!({}, undefined, document.querySelector("#compiled #subject")!);
    runtime.registerComponentDefinitions(components);
    runtime.lowerDocument();
    await flush();
    for (const box of document.querySelectorAll("main")) {
      const child = box.querySelector("p")!;
      const initial = child.getAttribute("data-snapshot-value-prop-content");
      box.querySelector<HTMLButtonElement>("button")!.click();
      await flush();
      assert.equal(child.textContent, "Changed");
      assert.equal(child.getAttribute("data-snapshot-value-prop-content"), initial);
    }
  });

  it("moves a column's plain content to the next row's outlet when its row goes, in live and compiled components", async () => {
    const components = [
      `<template component="x-note"><th>Note</th><defs><slot name="detail"></slot></defs></template>`,
      `<template component="x-notes"><defs><prop name="rows" type="list(number)">Row ids.</prop><slot accepts="x-note" as="notes"></slot></defs><table><thead><tr><template $slot></template></tr></thead>
        <tbody><tr $each="row of $rows" $key="$row"><td $each="note of $notes" $key="$note"><slot of="$note" name="detail">none</slot></td></tr></tbody></table></template>`,
      `<template component="x-page"><defs><state name="rows" type="list(number)" value="[1, 2, 3]"></state>
        <handler name="drop"><set name="rows" expr:value="$rows.length = 3 ? [2, 3] : [3]"></set></handler></defs>
        <main $attributes><button class="drop" on:click="drop">Drop</button><x-notes from:rows="$rows"><x-note><b slot="detail">kept</b></x-note></x-notes></main></template>`,
    ].map(source => parseComponent(source));
    const rendered = await renderComponents('<x-page id="subject"></x-page>', { definitions: components });
    const code = await compiledFixtures("esm", 'export { registerComponentDefinitions, lowerDocument } from "@nextwebwg/html-next/runtime";', components);
    const { document, runtime } = await page(rendered.html, code);
    runtime.factories["x-page"]!({}, undefined, document.querySelector("#compiled #subject")!);
    runtime.registerComponentDefinitions(components);
    runtime.lowerDocument();
    await flush();
    for (const box of document.querySelectorAll("main#compiled, main#live")) {
      const kept = box.querySelector("b");
      const cells = (): string[] => Array.from(box.querySelectorAll("td"), (cell) => cell.textContent!.trim());
      assert.deepEqual(cells(), ["kept", "none", "none"], box.id);
      for (const expected of [["kept", "none"], ["kept"]]) {
        box.querySelector<HTMLButtonElement>("button.drop")!.click();
        await flush();
        assert.deepEqual(cells(), expected, box.id);
        assert.equal(box.querySelector("b"), kept, box.id);
      }
    }
  });

  it("hydrates native attributes on repeated roots projected through a named slot", async () => {
    const components = [
      `<template component="x-result"><defs><prop name="selected" type="boolean" default="false">Whether selected.</prop></defs><button from:aria-current="$selected"><slot name="title"></slot></button></template>`,
      `<template component="x-results"><section><slot name="body"></slot></section></template>`,
      `<template component="x-page"><defs>
        <state name="items" type="list(object({ href: string, label: string }))" value="[]"></state><state name="selected" type="string" value="''"></state>
        <handler name="load"><set name="items" expr:value="[{ href: '/first', label: 'First' }]"></set><set name="selected" expr:value="'/first'"></set></handler>
        </defs><article><button class="load" on:click="load">Load</button><x-results><div slot="body">
        <div $each="item of $items" from:data-href="$item.href"><x-result from:selected="$item.href = $selected"><span slot="title">{$item.label}</span></x-result></div>
        </div></x-results></article></template>`,
    ].map(source => parseComponent(source));
    const rendered = await renderComponents('<x-page id="subject"></x-page>', { definitions: components });
    const code = await compiledFixtures("esm", 'export { registerComponentDefinitions, lowerDocument } from "@nextwebwg/html-next/runtime";', components);
    const { document, runtime } = await page(rendered.html, code);
    runtime.factories["x-page"]!({}, undefined, document.querySelector("#compiled #subject")!);
    runtime.registerComponentDefinitions(components);
    runtime.lowerDocument();
    await flush();
    for (const box of document.querySelectorAll("main")) {
      box.querySelector<HTMLButtonElement>("button.load")!.click();
      await flush();
      runtime.lowerDocument();
      await flush();
      const row = box.querySelector('[component="x-result"]');
      assert.ok(row, box.outerHTML);
      assert.equal(row.textContent, "First");
      assert.equal(row.getAttribute("aria-current"), "true");
      assert.equal(row.parentElement!.getAttribute("data-href"), "/first", box.id);
    }
  });

  // A <template slot> written in the document needs the live delivery's parser; compiled consumers project their own.
  for (const fixture of cases.filter((candidate) => !candidate.html.includes("<template slot"))) {
    it(`adopts ${fixture.name} in place, as the live runtime does`, async () => {
      const rendered = await renderComponents(fixture.html, { definitions, state: { "#subject": fixture.state } });
      const { document, runtime } = await page(rendered.html);
      const compiled = document.querySelector("#compiled")!;
      const live = document.querySelector("#live")!;
      const root = compiled.querySelector("#subject")!;
      const originalNodes = Array.from(compiled.querySelectorAll("button, span, li, b, i, output, input, strong"));
      for (const box of [live, compiled]) {
        const input = box.querySelector("#subject");
        if (!(input instanceof window.HTMLInputElement)) continue;
        input.value = "edited before hydration";
        input.focus();
        input.setSelectionRange(2, 6);
      }

      // A component an earlier pass adopted is the one its parent then binds.
      const earlier = "earlierPass" in fixture ? fixture.earlierPass : undefined;
      if (earlier !== undefined) for (const nested of compiled.querySelectorAll(`[component~="${earlier}"]`)) runtime.factories[earlier]!({}, undefined, nested);
      const tag = root.getAttribute("component")!.split(/\s+/)[0]!;
      assert.equal(runtime.factories[tag]!({}, undefined, root), root, "the factory adopts the server root");
      runtime.registerComponentDefinitions(definitions);
      runtime.lowerDocument();
      await flush();

      const inspect = (box: Element): unknown[] => Array.from(box.querySelectorAll("[component]"), (element) => runtime.inspectInstance(element));
      assert.deepEqual(inspect(compiled), inspect(live));
      assert.ok(originalNodes.every((node) => compiled.contains(node)), "existing nodes stay in place");
      assert.equal(compiled.querySelector("[data-html-next-instance], [data-html-next-form-defaults]"), null, "hydration metadata is consumed");
      assert.equal(comparable(compiled.innerHTML), comparable(live.innerHTML));

      if (root instanceof window.HTMLInputElement) {
        assert.deepEqual({ value: root.value, defaultValue: root.defaultValue, focused: document.activeElement === root,
          selection: [root.selectionStart, root.selectionEnd] }, { value: "edited before hydration", defaultValue: "authored", focused: true, selection: [2, 6] });
        for (const input of [root, live.querySelector<HTMLInputElement>("#subject")!]) {
          input.value = "next";
          input.dispatchEvent(new window.Event("input", { bubbles: true }));
        }
        await flush();
        assert.equal(runtime.getComponentHost(root)!.state.text, "next");
      }

      const retained = compiled.querySelector("li");
      for (const box of [compiled, live]) box.querySelector<HTMLButtonElement>("button")?.click();
      await flush();
      // Components a change adds are lowered by the live runtime's next pass, as its document observer runs one.
      runtime.lowerDocument();
      await flush();
      const nested = compiled.querySelector<HTMLElement>('[component~="ssr-bound-button"]');
      if (nested !== null) {
        for (const box of [compiled, live]) box.querySelector<HTMLElement>('[component~="ssr-bound-button"]')!.click();
        await flush();
        assert.deepEqual({
          tag: nested.localName, count: nested.querySelector("span")!.textContent, expanded: nested.getAttribute("aria-expanded"),
          active: nested.classList.contains("active"), opacity: nested.style.opacity,
          refFollowsRoot: runtime.getComponentHost(root)!.refs.action === nested,
          projectionKept: originalNodes.filter((node) => node.localName === "strong").every((node) => nested.contains(node)),
        }, { tag: "a", count: "7", expanded: "true", active: true, opacity: "0.5", refFollowsRoot: true, projectionKept: true });
      }
      assert.deepEqual(inspect(compiled), inspect(live));
      assert.equal(comparable(compiled.innerHTML), comparable(live.innerHTML));
      assert.ok(retained === null || Array.from(compiled.querySelectorAll("li")).includes(retained), "a retained row keeps its node");
    });
  }

  it("keeps a closed slot's <template slot> lazy until the slot opens", async () => {
    const rendered = await renderComponents('<ssr-lazy-page id="subject"></ssr-lazy-page>', { definitions, state: { "#subject": { label: "server" } } });
    const { document, runtime } = await page(rendered.html);
    const root = document.querySelector("#compiled #subject")!;
    runtime.factories["ssr-lazy-page"]!({}, undefined, root);
    await flush();
    assert.equal(root.querySelector("b"), null);
    assert.equal(root.querySelectorAll("template").length, 0, "the carrier is consumed");
    root.querySelector("button")!.click();
    await flush();
    assert.equal(root.querySelector("b")?.textContent, "server", "the template renders with the consumer's hydrated state");
  });

  it("runs a controller once, on its adopted root, after the whole tree is adopted", async () => {
    const controlled = { ...parseComponent(`<template component="ssr-controlled" controller="./controlled.js"><defs>
      <state name="count" type="number" value="0"></state></defs>
      <section $attributes><button type="button" $ref="increment">Add</button><output $value="$count"></output><ssr-classed></ssr-classed></section></template>`),
    controller: "./controlled.js" };
    const nested = definitions.find((definition) => definition.contract.tag === "ssr-classed")!;
    const bundle = await compiledFixtures("esm", "", [controlled, nested], { "./controlled.js": `export default function (host) {
      globalThis.controllerCalls.push({ root: host.root, increment: host.refs.increment, count: host.state.count });
      const click = () => { host.state.count += 1; };
      host.refs.increment.addEventListener("click", click);
      return () => host.refs.increment.removeEventListener("click", click);
    }` });
    const rendered = await renderComponents('<ssr-controlled id="subject"></ssr-controlled>',
      { definitions: [controlled, nested], state: { "#subject": { count: 3 } } });
    const { document, runtime } = await page(rendered.html, bundle);
    const calls: { root: Element; increment: Element; count: number }[] = [];
    vi.stubGlobal("controllerCalls", calls);
    const root = document.querySelector("#compiled #subject")!;
    const [button, output] = [root.querySelector("button")!, root.querySelector("output")!];
    runtime.factories["ssr-controlled"]!({}, undefined, root);
    await flush();
    assert.deepEqual(calls.map(({ root: element, increment, count }) => ({ root: element === root, increment: increment === button, count })),
      [{ root: true, increment: true, count: 3 }]);
    button.click();
    await flush();
    assert.equal(output.textContent, "4");
    assert.equal(root.querySelector("output"), output);
    assert.equal(root.querySelector('[component="ssr-classed"] output')?.textContent, "0", "the nested root renders its own state");
  });

  it("creates a block afresh where the server markup does not match its template", async () => {
    const rendered = await renderComponents('<ssr-list id="subject"></ssr-list>', { definitions, state: { "#subject": { rows: ["Ada", "Bea"] } } });
    const { document, runtime } = await page(rendered.html);
    const root = document.querySelector("#compiled #subject")!;
    // A tool rewrote the first row's markup before startup.
    root.querySelector("li")!.replaceWith(document.createElement("p"));
    const second = root.querySelectorAll("li")[0]!;
    runtime.factories["ssr-list"]!({}, undefined, root);
    await flush();
    assert.deepEqual(Array.from(root.querySelectorAll("li"), (row) => row.textContent), ["Ada", "Bea"]);
    assert.equal(root.querySelector("p"), null);
    assert.equal(root.querySelectorAll("li")[1], second, "a matching row is still adopted");
  });
});
