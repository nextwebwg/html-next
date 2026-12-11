import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

import { generateComponent } from "../src/generate.js";
import { parseComponent } from "../src/source-parser.js";

/**
 * A compiled page whose `<ui-panel>` module is evaluated a second time with a changed template, as a
 * development server's hot update does. `/first.js` defines the page's components, `/second.js` the
 * changed panel, and `/scenario.js` exports `run(replace)`, which renders the page, changes state,
 * calls `replace` to import `/second.js`, and reports what the replaced instance shows. Every module
 * shares one generated runtime, as a page's modules do.
 */
const source = fileURLToPath(new URL("../src/", import.meta.url));

const count = `<template component="x-count"><defs><state name="n" type="number" value="0"></state>
  <handler name="add"><set name="n" expr:value="$n + 1"></set></handler></defs><button $attributes on:click="add">{$n}</button></template>`;
const panel = (root: string, extra: string) => `<template component="ui-panel"><defs>
  <prop name="title" type="string" default="Untitled">Title.</prop>
  <state name="count" type="number" value="0"></state>${extra}</defs>${root}</template>`;
const before = panel(`<section $attributes class:panel="true" title="Old"><h2>{$title}</h2><x-count></x-count><slot></slot></section>`,
  '<state name="open" type="boolean" value="false"></state>');
const after = panel(`<article $attributes class:panel2="true"><h3>{$title}: {$count} {$label}</h3><x-count></x-count><slot></slot></article>`,
  '<state name="label" type="string" value="new"></state>');
const outer = `<template component="ui-outer"><defs><state name="label" type="string" value="one"></state></defs>
  <div><ui-panel id="p" class="mine" from:title="$label"><x-count data-slotted=""></x-count></ui-panel></div></template>`;

const replacementProps = '<prop name="label" type="string" default="one">Label.</prop><prop name="values" type="list(number)" default="[0]">Values.</prop>';
const leaf = (tag: string, attributes: string): string => `<template component="x-replace-leaf"><defs>${replacementProps}
  <state name="count" type="integer" value="0"></state><state name="disconnects" type="integer" value="0"></state>
  <handler name="bump"><set name="count" expr:value="$count + 1"></set></handler>
  <handler name="initialize"><set name="count" expr:value="100"></set></handler>
  <handler name="dispose"><set name="disconnects" expr:value="$disconnects + 1"></set></handler></defs>
  <${tag} ${attributes} on:disconnect="dispose"><output>{$label} / {$values[0]} / {$count}</output>
    <button type="button" data-bump on:click="bump">Bump</button><input data-owned value="template"><slot></slot></${tag}></template>`;
export const delegatedReplacement = {
  before: leaf("section", 'title="Old template"'),
  after: leaf("article", 'class="new-template" on:connect="initialize"'),
  control: `<template component="x-replace-control"><defs>
    <state name="connected" type="integer" value="0"></state><state name="disconnected" type="integer" value="0"></state>
    <handler name="connect"><set name="connected" expr:value="$connected + 1"></set></handler>
    <handler name="disconnect"><set name="disconnected" expr:value="$disconnected + 1"></set></handler></defs>
    <span data-control on:connect="connect" on:disconnect="disconnect"><slot></slot></span></template>`,
  outer: `<template component="x-replace-outer"><defs>${replacementProps}<state name="visits" type="integer" value="0"></state></defs>
    <x-replace-leaf from:label="$label" from:values="$values"><slot></slot></x-replace-leaf></template>`,
  page: `<template component="x-replace-page"><defs><state name="label" type="string" value="one"></state>
    <state name="clicks" type="integer" value="0"></state>
    <handler name="rename"><set name="label" expr:value="'two'"></set></handler>
    <handler name="click"><set name="clicks" expr:value="$clicks + 1"></set></handler></defs>
    <div><button type="button" data-rename on:click="rename">Rename</button><x-replace-outer id="replacement" from:label="$label" on:click="click">
      <x-replace-control><input data-projected value="authored"></x-replace-control></x-replace-outer><output data-clicks>{$clicks}</output></div></template>`,
};

type ReplacementRegistry = Pick<typeof import("../src/component-registry.js").componentRegistry, "create" | "update">;
type ReplacementHost = (root: Element, tag?: string) => { readonly state: Record<string, unknown> } | undefined;

/** One probe for live registration and compiled module re-evaluation, in jsdom and in browsers. */
export async function runDelegatedReplacement(
  registry: ReplacementRegistry, host: ReplacementHost, replace: () => Promise<unknown> | void, focusOwned = false,
) {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const page = registry.create("x-replace-page");
  document.querySelector("main")!.append(page);
  const detached = registry.create("x-replace-outer");
  await settle();
  const old = page.querySelector("#replacement")!;
  const oldLeaf = host(old, "x-replace-leaf")!;
  const oldButton = old.querySelector<HTMLButtonElement>("[data-bump]")!;
  const projected = old.querySelector<HTMLInputElement>("[data-projected]")!;
  const control = old.querySelector("[data-control]")!;
  const controlHost = host(control)!;
  const template = old.querySelector<HTMLInputElement>("[data-owned]")!;
  old.setAttribute("data-external", "kept");
  oldButton.click();
  host(old)!.state.visits = 4;
  registry.update(old, { values: [7, 8] });
  await settle();
  const input = focusOwned ? template : projected;
  input.value = "edited";
  input.focus({ preventScroll: true });
  input.setSelectionRange(1, 4, "backward");
  input.style.width = "3ch";
  input.scrollLeft = 2;
  const initialControlScroll = input.scrollLeft;
  const blur: string[] = [];
  input.addEventListener("blur", () => blur.push("blur"));
  input.addEventListener("focusout", () => blur.push("focusout"));
  const before = { text: old.querySelector("output")!.textContent, focused: document.activeElement === input, scroll: window.scrollY };
  await replace();
  await settle();
  const root = page.querySelector("#replacement")!;
  const replacement = root.querySelector<HTMLInputElement>("[data-owned]")!;
  const replaced = {
    changed: root !== old && !old.isConnected, tag: root.localName, title: root.getAttribute("title"), lineage: root.getAttribute("component"),
    text: root.querySelector("output")?.textContent, visits: host(root)?.state.visits, external: root.getAttribute("data-external"),
    projected: root.querySelector("[data-projected]") === projected, projectedValue: projected.value,
    projectedOwner: root.querySelector("[data-control]") === control,
    projectedLifecycle: [controlHost.state.connected, controlHost.state.disconnected],
    focused: document.activeElement === input ? "original" : document.activeElement === replacement ? "replacement" : document.activeElement?.localName,
    selection: [projected.selectionStart, projected.selectionEnd, projected.selectionDirection],
    templateReplaced: replacement !== template, templateValue: replacement.value,
    templateSelection: [template, replacement].map(node => [node.selectionStart, node.selectionEnd, node.selectionDirection]),
    scroll: window.scrollY, controlScroll: [initialControlScroll, input.scrollLeft, replacement.scrollLeft], blur,
    disconnected: oldLeaf.state.disconnects, detached: detached.localName, registered: registry.create("x-replace-outer").localName,
  };
  oldButton.click();
  root.querySelector<HTMLButtonElement>("[data-bump]")!.click();
  page.querySelector<HTMLButtonElement>("[data-rename]")!.click();
  await settle();
  return { before, replaced, text: root.querySelector("output")?.textContent, clicks: page.querySelector("[data-clicks]")?.textContent, oldCount: oldLeaf.state.count };
}

export const delegatedReplacementResult = {
  changed: true, tag: "article", title: null, lineage: "x-replace-outer x-replace-leaf",
  text: "one / 7 / 1", visits: 4, external: "kept", projected: true, projectedValue: "edited", focused: "original",
  projectedOwner: true, projectedLifecycle: [1, 0],
  selection: [1, 4, "backward"], templateReplaced: true, templateValue: "template",
  disconnected: 1, detached: "section", registered: "article",
};

const scenario = `import { createUiOuter } from "./outer.js";
import { generatedHost } from "@nextwebwg/html-next/generated-runtime";
export async function run(replace) {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const main = document.querySelector("main");
  const page = createUiOuter();
  main.append(page);
  await settle();
  const slotted = page.querySelector("[data-slotted]");
  slotted.click();
  slotted.click();
  page.querySelector("#p button:not([data-slotted])").click();
  generatedHost(page.querySelector("#p")).state.count = 5;
  await settle();
  await replace();
  await settle();
  const root = page.querySelector("#p");
  const nested = root.querySelector("button:not([data-slotted])");
  const replaced = { tag: root.localName, className: root.getAttribute("class"), title: root.getAttribute("title"),
    heading: root.querySelector("h3")?.textContent, slotted: page.querySelector("[data-slotted]") === slotted,
    counts: [nested.textContent, slotted.textContent], open: generatedHost(root).state.open };
  nested.click();
  slotted.click();
  generatedHost(page).state.label = "two";
  await settle();
  return { replaced, counts: [nested.textContent, slotted.textContent], heading: root.querySelector("h3").textContent };
}
`;

/** The scenario's modules, by URL path. */
export async function hotReplacementFiles(delegated = false): Promise<Record<string, string>> {
  const inputs = delegated ? { leaf: delegatedReplacement.before, outer: delegatedReplacement.outer, page: delegatedReplacement.page, control: delegatedReplacement.control }
    : { count, panel: before, outer };
  const definitions = Object.entries(inputs).map(([name, html]) => [name, parseComponent(html, `https://hot.example/${name}.html`)] as const);
  const invocations = new Map(definitions.map(([name, definition]) => [definition.contract.tag, { module: `./${name}.js`, definition }]));
  const vanilla = (definition: ReturnType<typeof parseComponent>) => generateComponent(definition, { invocations, hot: true })
    .find((artifact) => artifact.path.startsWith("vanilla/") && artifact.path.endsWith(".js"))!.content;
  const updated = parseComponent(delegated ? delegatedReplacement.after : after, delegated ? "https://hot.example/leaf.html" : "https://hot.example/panel.html");
  const modules: Record<string, string> = {
    ...Object.fromEntries(definitions.map(([name, definition]) => [`${name}.js`, vanilla(definition)])),
    "replacement.js": vanilla(updated),
    "first.js": delegated ? 'import "./page.js";' : 'import "./outer.js";', "second.js": 'import "./replacement.js";',
    "scenario.js": delegated ? `import { componentRegistry, generatedHost } from "@nextwebwg/html-next/generated-runtime";
      export const probe = ${runDelegatedReplacement.toString()};
      export const run = (replace, focusOwned) => probe(componentRegistry, generatedHost, replace, focusOwned);` : scenario,
  };
  const outdir = resolve("out");
  const result = await build({
    entryPoints: ["first.js", "second.js", "scenario.js"], outdir, entryNames: "[name]", splitting: true,
    bundle: true, format: "esm", write: false, platform: "browser", target: ["es2022"],
    alias: { "@nextwebwg/html-next/generated-runtime": `${source}generated-runtime.ts` },
    plugins: [{ name: "modules", setup(builder) {
      builder.onResolve({ filter: /\.css$/ }, (args) => ({ path: args.path, namespace: "styles" }));
      builder.onLoad({ filter: /.*/, namespace: "styles" }, () => ({ contents: "", loader: "js" }));
      builder.onResolve({ filter: /^\.?\/?[a-z0-9]+\.js$/ }, (args) => {
        const path = args.path.replace(/^\.?\//, "");
        return Object.hasOwn(modules, path) ? { path, namespace: "modules" } : undefined;
      });
      builder.onLoad({ filter: /.*/, namespace: "modules" }, (args) => ({ contents: modules[args.path]!, loader: "js", resolveDir: source }));
    } }],
  });
  return Object.fromEntries(result.outputFiles.map((file) => [relative(outdir, file.path), file.text]));
}

/** What `run` reports when the replacement keeps state, props, attributes, slotted children and bindings. */
export const hotReplacementResult = {
  replaced: { tag: "article", className: "mine panel2", title: null, heading: "one: 5 new", slotted: true, counts: ["1", "2"], open: undefined },
  counts: ["2", "3"],
  heading: "two: 5 new",
};
