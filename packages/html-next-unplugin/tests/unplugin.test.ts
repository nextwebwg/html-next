import assert from "node:assert/strict";
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { afterEach, describe, it, vi } from "vitest";
import { build, createBuilder } from "vite";
import { JSDOM } from "jsdom";
import { parseComponent, parseComponentResource } from "@nextwebwg/html-next";
import { renderComponents } from "@nextwebwg/html-next/server";

import {
  componentModule,
  componentsModule,
  htmlNext,
  hydrationModule,
  preparationModule,
  supportModule,
} from "../src/index.js";

import { installSourcePackage } from "./source-package.js";

const temporary: string[] = [];
/** Generated modules resolve the helpers from source, never from a stale local build. */
const generatedRuntimeAlias = { "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname };

// A build is compiled for its entries. Only the live browser runtime watches the document for
// component links and later definitions, so none of that machinery may reach a build.
function assertClosedOverEntries(output: string): void {
  assert.doesNotMatch(output, /link\[rel="component"\]/);
  assert.doesNotMatch(output, /function (?:observeDocument|startBrowserComponents|loadBrowserComponents)\b/);
  assert.doesNotMatch(output, /\.rescan\b|\bonAdded\b/);
}

afterEach(async () => {
  await Promise.all(temporary.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("HTML Next unplugin", () => {
  it("emits a CSS-preserving static hydration entry without the component runtime", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-static-client-")); temporary.push(root);
    const source = '<template component="ui-poster"><defs><prop name="title" type="string" default="Hello">Title.</prop><state name="active" type="boolean" value="true"></state></defs><article>{$title}</article><style>:host(:state(active)) { color: rebeccapurple; }</style></template>';
    await writeFile(join(root, "poster.html"), source);
    await writeFile(join(root, "main.js"), `export { hydrate } from ${JSON.stringify(hydrationModule)};`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["poster.html"], hydrate: true })],
      resolve: { alias: generatedRuntimeAlias }, build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } } });
    const bundle = await readFile(join(root, "dist/app.js"), "utf8");
    assert.doesNotMatch(bundle, /attachGeneratedController|createElement|MutationObserver|parse5/);
    assert.match(await readFile(join(root, "dist/components.css"), "utf8"), /rebeccapurple|#639/);
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8"));
    assert.deepEqual(manifest.client.adoption, []);
    assert.deepEqual(manifest.client.creation, []);
    assert.equal(manifest.client.module, hydrationModule);
    assert.equal(manifest.server?.version, 1);
    assert.equal(manifest.server.hasStyles, true);
    assert.deepEqual(manifest.server.stylesheets, ["components.css"]);
    assert.deepEqual(manifest.server.stateNames, { "ui-poster": ["active"] });
    assert.deepEqual(manifest.server.preparedModules, []);
    assert.deepEqual(manifest.server.sources, [{ source: "poster.html", kind: "component", sha256: createHash("sha256").update(source).digest("hex") }]);
  });

  it("records one physical stylesheet fingerprint across import queries", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-server-style-sources-")); temporary.push(root);
    const css = ':host { color: rebeccapurple; }';
    await writeFile(join(root, "shared.css"), css);
    for (const name of ["a", "b"]) await writeFile(join(root, `${name}.html`), `<template component="x-${name}"><div></div><style>@import "./shared.css?v=${name}";</style></template>`);
    await writeFile(join(root, "main.js"), `export { hydrate } from ${JSON.stringify(hydrationModule)};`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["a.html", "b.html"], hydrate: true })],
      resolve: { alias: generatedRuntimeAlias }, build: { lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } } });
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8"));
    assert.deepEqual(manifest.server.sources.filter((source: { kind: string }) => source.kind === "stylesheet"),
      [{ source: "shared.css", kind: "stylesheet", sha256: createHash("sha256").update(css).digest("hex") }]);
    assert.deepEqual(manifest.server.stylesheets, ["components.css"]);
  });

  it("prunes a static tree while adopting live roots and preserving future invoked children", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-selected-client-")); temporary.push(root);
    const label = '<template component="ui-label"><span>FutureLabelFactoryMarker</span></template>';
    const counter = '<link rel="component" href="./label.html"><template component="ui-counter"><defs><state name="count" type="number" value="0"></state><handler name="add"><set name="count" expr:value="$count + 1"></set></handler></defs><section><button on:click="add">{$count}</button><ui-label $if="$count > 2"></ui-label></section></template>';
    const poster = '<template component="ui-poster"><article>StaticOnlyFactoryMarker</article><style>article { color: blue; }</style></template>';
    await writeFile(join(root, "label.html"), label);
    await writeFile(join(root, "counter.html"), counter);
    await writeFile(join(root, "poster.html"), poster);
    await writeFile(join(root, "main.js"), `export { hydrate } from ${JSON.stringify(hydrationModule)};`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["counter.html", "poster.html"], hydrate: true })],
      resolve: { alias: generatedRuntimeAlias }, build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["iife"], name: "SelectedClient", fileName: () => "app.js", cssFileName: "components" } } });
    const bundle = await readFile(join(root, "dist/app.js"), "utf8");
    assert.doesNotMatch(bundle, /StaticOnlyFactoryMarker/);
    assert.match(bundle, /FutureLabelFactoryMarker/);
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8"));
    assert.deepEqual(manifest.client.adoption, ["ui-counter", "ui-label"]);
    assert.equal(manifest.server.hydrate, true);
    const rendered = await renderComponents("<ui-poster></ui-poster><ui-counter></ui-counter>", {
      definitions: [parseComponent(poster), parseComponent(counter.replace(/^<link[^>]+>/, "")), parseComponent(label)], state: { '[component~="ui-counter"]': { count: 2 } },
    });
    const { window } = new JSDOM(rendered.html, { runScripts: "dangerously" });
    try {
      const before = window.document.querySelector("button")!;
      const staticRoot = window.document.querySelector("article")!;
      window.eval(bundle);
      const fixture = (window as unknown as { SelectedClient: { hydrate(root?: ParentNode): void } }).SelectedClient;
      fixture.hydrate();
      fixture.hydrate(window.document.querySelector("section")!);
      before.click();
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(window.document.querySelector("button"), before);
      assert.equal(before.textContent, "3");
      assert.equal(window.document.querySelector("span")!.textContent, "FutureLabelFactoryMarker");
      assert.equal(window.document.querySelector("article"), staticRoot);
      assert.equal(staticRoot.textContent, "StaticOnlyFactoryMarker");
    } finally { window.close(); }
  });

  it("requires adoption generation for the hydration entry", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-client-options-")); temporary.push(root);
    await writeFile(join(root, "poster.html"), '<template component="ui-poster"><div></div></template>');
    await writeFile(join(root, "main.js"), `export { hydrate } from ${JSON.stringify(hydrationModule)};`);
    await assert.rejects(build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["poster.html"] })],
      build: { lib: { entry: join(root, "main.js"), formats: ["es"] } } }), /hydration entry requires hydrate: true/);
  });

  it("exposes explicitly retained creation roots without adopting their server instances", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-client-creation-")); temporary.push(root);
    await writeFile(join(root, "poster.html"), '<template component="ui-poster"><article>Created later</article></template>');
    await writeFile(join(root, "main.js"), `export { hydrate, createUiPoster } from ${JSON.stringify(hydrationModule)};`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["poster.html"], hydrate: true, client: { creationRoots: ["ui-poster"] } })],
      resolve: { alias: generatedRuntimeAlias }, build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["iife"], name: "CreationClient", fileName: () => "app.js", cssFileName: "components" } } });
    const { window } = new JSDOM("<article>Existing server content</article>", { runScripts: "dangerously" });
    try {
      window.eval(await readFile(join(root, "dist/app.js"), "utf8"));
      const fixture = (window as unknown as { CreationClient: { hydrate(): void; createUiPoster(options: object): Element } }).CreationClient;
      const original = window.document.querySelector("article");
      fixture.hydrate();
      assert.equal(window.document.querySelector("article"), original);
      assert.equal(fixture.createUiPoster({}).textContent, "Created later");
      const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8"));
      assert.deepEqual(manifest.client.adoption, []);
      assert.deepEqual(manifest.client.creation, ["ui-poster"]);
    } finally { window.close(); }
  });

  it("keeps module stylesheet identities compatible with canonical native roots", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-module-css-"));
    temporary.push(root);
    await writeFile(join(root, "a.html"), '<template component="x-a" module="./module.js"><div></div></template>');
    await writeFile(join(root, "module.js"), 'import "./module.css"; export function connect() {}');
    await writeFile(join(root, "module.css"), '[data-component~="x-a"] .document :where([data-component]) { white-space: normal; }');
    await writeFile(join(root, "main.js"), `export { createXA } from ${JSON.stringify(componentsModule)};`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["a.html"] })],
      resolve: { alias: generatedRuntimeAlias },
      build: { minify: false, cssMinify: false, lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } } });
    const css = await readFile(join(root, "dist/components.css"), "utf8");
    const selector = /([^{}]+)\{\s*white-space: normal/.exec(css)![1]!;
    const { document } = new JSDOM('<div component="x-a"><main class="document"><section component="x-b"></section></main></div>').window;
    assert.equal(document.querySelectorAll(selector).length, 1, css);
    document.querySelectorAll("[component]").forEach(element => { element.setAttribute("data-component", element.getAttribute("component")!); element.removeAttribute("component"); });
    assert.equal(document.querySelectorAll(selector).length, 1, css);
  });

  it("resolves shared CSS through Vite, emits one compatible body in graph order, and builds stylesheet-relative assets", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-shared-css-"));
    temporary.push(root);
    await mkdir(join(root, "styles"));
    const stylePackage = join(root, "node_modules/shared-defaults");
    await mkdir(stylePackage, { recursive: true });
    await writeFile(join(stylePackage, "package.json"), JSON.stringify({ name: "shared-defaults", exports: {
      ".": { style: { production: "./production.css", development: "./development.css" }, default: "./fallback.css" },
    } }));
    await writeFile(join(stylePackage, "production.css"), ':host { font-weight: 700; }');
    await writeFile(join(stylePackage, "development.css"), ':host { font-weight: 400; }');
    await writeFile(join(stylePackage, "fallback.css"), ':host { font-weight: 900; }');
    await writeFile(join(root, "styles/defaults.css"), '@namespace svg "http://www.w3.org/2000/svg"; svg|rect { fill: rebeccapurple; } :host, *, *::before, *::after { box-sizing: border-box; } .icon { background: url("./check.svg"); }');
    await writeFile(join(root, "styles/check.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h1"/></svg>');
    await writeFile(join(root, "a.html"), '<template component="x-a"><div></div><style>@import "@styles/defaults.css?baseline=1"; @import "shared-defaults"; :host { box-sizing: content-box; }</style></template>');
    await writeFile(join(root, "b.html"), '<template component="x-b"><section></section><style>@import "@styles/defaults.css?baseline=1"; @import "shared-defaults";</style></template>');
    await writeFile(join(root, "main.js"), `export { createXA, createXB } from ${JSON.stringify(componentsModule)};`);
    let isProduction = false;
    await build({ root, configFile: false, logLevel: "silent", plugins: [
      { name: "capture-css-environment", configResolved(config) { isProduction = config.isProduction; } },
      htmlNext.vite({ entries: ["b.html", "a.html"] }),
    ],
      resolve: { alias: { ...generatedRuntimeAlias, "@styles": join(root, "styles") } },
      build: { minify: false, cssMinify: false, lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } } });
    const css = await readFile(join(root, "dist/components.css"), "utf8");
    assert.equal(css.match(/@namespace/g)?.length, 1);
    assert.ok(css.indexOf("@namespace") < css.indexOf("@scope"));
    assert.match(css, /htmlnextns[0-9a-f]+\|rect/);
    assert.equal(css.match(/box-sizing: border-box/g)?.length, 1);
    assert.ok(css.includes('@scope (:is([component~="x-a"]:not(template), [data-component~="x-a"]:not([component])), :is([component~="x-b"]:not(template), [data-component~="x-b"]:not([component])))'));
    assert.ok(css.indexOf("border-box") < css.indexOf("content-box"));
    assert.match(css, /data:image\/svg\+xml/);
    assert.equal(css.match(new RegExp(`font-weight: ${isProduction ? 700 : 400}`, "g"))?.length, 1, css);
    assert.doesNotMatch(css, /font-weight: 900/);
    assert.doesNotMatch(css, /@import|@styles|file:\/\/|\/@fs\//);
  });

  it("emits a component-relative declared script as an asset, which the compiled component loads by its built URL", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-script-asset-"));
    temporary.push(root);
    await mkdir(join(root, "components", "vendor"), { recursive: true });
    await writeFile(join(root, "components", "vendor", "sdk.js"), "globalThis.sdkLoaded = true;\n");
    await writeFile(join(root, "components", "checkout.html"), '<template component="x-checkout"><defs><script name="sdk" src="./vendor/sdk.js"></script></defs><form from:aria-busy="$sdk.pending"></form></template>');
    await writeFile(join(root, "main.js"), `export { createXCheckout } from ${JSON.stringify(componentsModule)};`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["components/checkout.html"], manifestFile: false })],
      resolve: { alias: generatedRuntimeAlias },
      build: { minify: false, assetsInlineLimit: 0, rollupOptions: { input: join(root, "main.js"), preserveEntrySignatures: "exports-only" } } });
    const assets = await readdir(join(root, "dist", "assets"));
    const sdk = assets.find((name) => /^sdk-.+\.js$/.test(name));
    assert.ok(sdk !== undefined, assets.join(", "));
    assert.equal(await readFile(join(root, "dist", "assets", sdk), "utf8"), "globalThis.sdkLoaded = true;\n");
    const bundle = (await Promise.all(assets.filter((name) => name.endsWith(".js") && name !== sdk).map((name) => readFile(join(root, "dist", "assets", name), "utf8")))).join("\n");
    assert.ok(bundle.includes(`/assets/${sdk}`), "the compiled component names the emitted script");
    // The declaration's literal `src` is replaced by the asset's URL.
    assert.doesNotMatch(bundle, /"src":\s*"\.\/vendor\/sdk\.js"/);
    assert.match(bundle, /src: [\w$]+,\s*base:/);
  });

  it("writes each controller's typed host beside its definition on build and on sync", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-host-types-"));
    temporary.push(root);
    await mkdir(join(root, "components"));
    await writeFile(join(root, "components", "checkout.html"), '<template component="x-checkout" controller="./checkout.js"><defs><state name="note" type="string" value=""></state></defs><form></form></template>');
    await writeFile(join(root, "components", "badge.html"), '<template component="x-badge"><span></span></template>');
    await writeFile(join(root, "components", "checkout.js"), "export default function controller() {}\n");
    await writeFile(join(root, "main.js"), `export { createXCheckout, createXBadge } from ${JSON.stringify(componentsModule)};`);
    const plugin = htmlNext.vite({ entries: ["components/checkout.html", "components/badge.html"], manifestFile: false });
    await build({ root, configFile: false, logLevel: "silent", plugins: [plugin], resolve: { alias: generatedRuntimeAlias },
      build: { minify: false, rollupOptions: { input: join(root, "main.js"), preserveEntrySignatures: "exports-only" } } });
    const host = join(root, "components", "x-checkout.host.d.ts");
    const generated = await readFile(host, "utf8");
    assert.match(generated, /^\/\/ Generated by HTML Next .+ for the <x-checkout> controller\. Do not edit\./);
    assert.match(generated, /readonly state: \{\n {4}get note\(\): string; set note\(value: string \| null \| undefined\);\n {2}\};/);
    assert.deepEqual((await readdir(join(root, "components"))).filter((name) => name.endsWith(".d.ts")), ["x-checkout.host.d.ts"]);
    // `html-next-sync` asks the configured plugin, so a typecheck can run before any build.
    await rm(host);
    await (plugin as unknown as { api: { sync(): Promise<void> } }).api.sync();
    assert.equal(await readFile(host, "utf8"), generated);
  });

  it("builds native factories that adopt server markup and keep its node identity", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-hydration-")); temporary.push(root);
    const source = `<template component="ui-counter"><defs><state name="count" type="number" value="0"></state><handler name="add"><set name="count" expr:value="$count + 1"></set></handler></defs><button on:click="add">{$count}</button></template>`;
    await writeFile(join(root, "counter.html"), source);
    await writeFile(join(root, "main.js"), `import { createUiCounter } from ${JSON.stringify(componentsModule)}; export const mount = root => createUiCounter({}, undefined, root);`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["counter.html"], hydrate: true })],
      resolve: { alias: generatedRuntimeAlias }, build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["iife"], name: "HydratedFixture", cssFileName: "components", fileName: () => "app.js" } } });
    const rendered = await renderComponents('<ui-counter></ui-counter>', { definitions: [parseComponent(source)], state: { '[component~="ui-counter"]': { count: 2 } } });
    const { window } = new JSDOM(rendered.html, { runScripts: "dangerously" });
    window.eval(await readFile(join(root, "dist/app.js"), "utf8"));
    const before = window.document.querySelector("button")!;
    const fixture = (window as unknown as { HydratedFixture: { mount(root: Element): Element } }).HydratedFixture;
    assert.equal(fixture.mount(before), before);
    before.click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(window.document.querySelector("button"), before);
    assert.equal(before.textContent, "3");
    window.close();
  });

  it.each(["application", "library"] as const)("prepares the bound selector before an accepted preset renders in native %s mode", async (mode) => {
    const fixture = new URL("../../html-next/tests/fixtures/accepted-selected-forwarding.html", import.meta.url);
    const source = await readFile(fixture, "utf8");
    const module = mode === "application" ? componentsModule : componentModule("x-page");
    for (const step of [2, 1]) {
      const root = await mkdtemp(join(tmpdir(), "html-next-cold-selector-")); temporary.push(root);
      const authored = source.replace('<state name="step" type="integer" value="0">', `<state name="step" type="integer" value="${step}">`);
      assert.notEqual(authored, source);
      await writeFile(join(root, "app.html"), authored);
      await writeFile(join(root, "main.js"), `export { createXPage } from ${JSON.stringify(module)};
        export { getComponentHost } from ${JSON.stringify(new URL("../../html-next/src/runtime.ts", import.meta.url).pathname)};`);
      await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["app.html"], mode, hydrate: true })],
        resolve: { alias: generatedRuntimeAlias },
        build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["iife"], name: "ColdSelector", cssFileName: "components", fileName: () => "app.js" } } });
      const bundle = await readFile(join(root, "dist/app.js"), "utf8");
      const definitions = parseComponentResource(authored, fixture.pathname).definitions;
      const server = await renderComponents("<x-page></x-page>", { definitions });
      const valid = step === 1;
      const label = valid ? "7" : "";
      const read = (root: ParentNode) => ["#count", "#list span", "#delegate strong", "#list em", "#delegate em"]
        .map(selector => root.querySelector(selector)?.textContent);
      const expected = ["1", `number:${label}`, `number:${label}`, `Borrowed ${label}`, `Owned ${label}`];
      for (const hydrate of [false, true]) {
        const { window } = new JSDOM(hydrate ? server.html : "", { runScripts: "dangerously" });
        try {
          const { document } = window;
          const input = document.querySelector("input");
          if (hydrate) {
            assert.deepEqual(read(document), expected, "SSR");
            input!.value = "Edited before hydration";
          }
          const warnings: unknown[] = [];
          window.console.warn = (...args: unknown[]) => { warnings.push(args); };
          window.eval(bundle);
          const api = (window as unknown as { ColdSelector: {
            createXPage(options: object, html?: object, root?: Element): Element;
            getComponentHost(element: Element, tag: string): { props: { value: { value: unknown; inputValue: unknown; validity: { valid: boolean } } } };
          } }).ColdSelector;
          const rendered = api.createXPage({}, undefined, document.body.firstElementChild ?? undefined);
          if (!hydrate) document.body.append(rendered);
          await new Promise(resolve => setTimeout(resolve, 0));
          const delegate = rendered.querySelector("#delegate")!;
          const prop = api.getComponentHost(delegate, "x-column").props.value;
          assert.deepEqual(read(rendered), expected, hydrate ? "hydration" : "fresh mount");
          assert.equal(prop.value, valid ? 7 : null);
          assert.equal(prop.inputValue, valid ? 7 : "bad");
          assert.equal(prop.validity.valid, valid);
          assert.equal(delegate.getAttribute("aria-invalid"), valid ? null : "true");
          const control = delegate.querySelector("input")!;
          assert.equal(control.value, hydrate ? "Edited before hydration" : "Original");
          if (hydrate) assert.equal(control, input);
          assert.deepEqual(warnings, []);
        } finally { window.close(); }
      }
    }
  });

  for (const nested of [false, true]) it(`prepares native producer data and adopts its read without repeating it in the browser${nested ? " through a prepared parent" : ""}`, async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-native-prepared-")); temporary.push(root);
    const source = '<template component="ui-prepared" module="./producer.js"><defs><prop name="count" type="integer" default="2">Count.</prop><prop name="filters" type="list(string)" default="[]">Filters.</prop><prop name="rows" type="list(string)">Prepared rows.</prop><state name="current" type="integer" from="$count"></state></defs><ol><li $each="row of $rows">{$row}</li></ol></template>';
    await writeFile(join(root, "prepared.html"), source);
    const parent = '<link rel="component" href="./prepared.html"><link rel="component" href="./box.html"><template component="ui-prepared-wrapper" module="./producer.js"><defs><prop name="count" type="integer" default="2">Count.</prop><prop name="filters" type="list(string)" default="[]">Filters.</prop><prop name="rows" type="list(string)">Prepared rows.</prop><state name="current" type="integer" from="$count"></state></defs><section><ui-prepared-box><ui-prepared from:count="$rows.length" from:filters="$rows"></ui-prepared></ui-prepared-box></section></template>';
    const box = '<template component="ui-prepared-box"><div><slot></slot></div></template>';
    if (nested) await writeFile(join(root, "wrapper.html"), parent);
    if (nested) await writeFile(join(root, "box.html"), box);
    await writeFile(join(root, "producer.js"), `import { bindModule } from "@nextwebwg/html-next/bindings";
      const instances = new WeakMap();
      function binding(host, source) {
        let value = instances.get(host.props);
        if (!value) { value = bindModule({ props: { rows: { input: (props, { state }) => ({ count: state.current, filters: props.filters }),
          async load({ count, filters }) { if (typeof window !== "undefined") window.preparedReads = (window.preparedReads ?? 0) + 1; return Array.from({length: count}, (_, index) => count + ":" + index + ":" + filters.length); }
        } }, connect(host) { host.root.setAttribute("data-connected", "true"); } }, { browser: { source } }); instances.set(host.props, value); }
        return value;
      }
      export const prepare = (host, options) => binding(host, options.source).prepare(host, options);
      export const adopt = (host, options) => {
        if (typeof window !== "undefined") (window.preparedAdoptionInputs ??= []).push({ tag: host.root.getAttribute("component"), filters: host.props.filters.value });
        return binding(host, options.snapshot.source).adopt(host, options);
      };
      export const connect = (host, options) => binding(host).connect(host, options);`);
    const factory = nested ? "createUiPreparedWrapper" : "createUiPrepared";
    const entries = [nested ? "wrapper.html" : "prepared.html"];
    await writeFile(join(root, "client.js"), `import { ${factory} } from ${JSON.stringify(componentsModule)}; export const mount = root => ${factory}({}, undefined, root);`);
    await writeFile(join(root, "server.js"), `export { prepare } from ${JSON.stringify(preparationModule)};`);
    const alias = { ...generatedRuntimeAlias, "@nextwebwg/html-next/bindings": new URL("../../html-next/src/bindings.ts", import.meta.url).pathname };
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries, hydrate: true })], resolve: { alias },
      build: { minify: false, lib: { entry: join(root, "client.js"), formats: ["iife"], name: "PreparedFixture", cssFileName: "components", fileName: () => "app.js" } } });
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8"));
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries, hydrate: true })], resolve: { alias },
      build: { ssr: join(root, "server.js"), outDir: join(root, "server"), minify: false, rolldownOptions: { output: { entryFileNames: "prepare.mjs" } } } });
    const definitions = [parseComponent(source, pathToFileURL(join(root, "prepared.html")).href), ...nested ? [parseComponent(parent.slice(parent.indexOf("<template")), pathToFileURL(join(root, "wrapper.html")).href), parseComponent(box, pathToFileURL(join(root, "box.html")).href)] : []];
    const rendered = await renderComponents(nested ? '<ui-prepared-wrapper></ui-prepared-wrapper>' : '<ui-prepared></ui-prepared>', { definitions,
      prepare: { module: pathToFileURL(join(root, "server/prepare.mjs")).href } });
    const { window } = new JSDOM(rendered.html, { runScripts: "dangerously" });
    Object.assign(window, { fetch: globalThis.fetch });
    try {
      const element = window.document.querySelector(nested ? "section" : "ol")!;
      const rows = [...element.querySelectorAll("li")];
      assert.deepEqual(rows.map(row => row.textContent), nested ? ["2:0:2", "2:1:2"] : ["2:0:0", "2:1:0"]);
      assert.ok(element.hasAttribute("data-html-next-bindings"));
      assert.deepEqual(manifest.server.preparedModules.map((item: { tag: string }) => item.tag).sort(),
        nested ? ["ui-prepared", "ui-prepared-wrapper"] : ["ui-prepared"]);
      for (const root of window.document.querySelectorAll("[data-html-next-bindings]")) {
        for (const [tag, frame] of Object.entries(JSON.parse(root.getAttribute("data-html-next-bindings")!))) {
          assert.equal(manifest.server.preparedModules.find((item: { tag: string }) => item.tag === tag).source, (frame as unknown[])[1],
            "server metadata carries the exact completion revision consumed by browser adoption");
        }
      }
      window.eval(await readFile(join(root, "dist/app.js"), "utf8"));
      const fixture = window as unknown as { PreparedFixture: { mount(root: Element): Element }; preparedReads?: number; preparedAdoptionInputs: { tag: string; filters: string[] }[] };
      assert.equal(fixture.PreparedFixture.mount(element), element);
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(element.getAttribute("data-connected"), "true");
      assert.equal(element.hasAttribute("data-html-next-bindings"), false);
      assert.ok([...element.querySelectorAll("li")].every((row, index) => row === rows[index]), "SSR rows retain their node identity");
      assert.equal(fixture.preparedAdoptionInputs.find(input => input.tag === "ui-prepared")!.filters.length, nested ? 2 : 0, "adoption reads the current typed caller inputs");
      assert.equal(fixture.preparedReads ?? 0, 0);
    } finally { window.close(); }
  });

  it("consumes a packed component folder with native factories and no configured entries", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-native-package-"));
    temporary.push(root);
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "consumer", type: "module", dependencies: { "@example/controls": "1.0.0" } }));
    await installSourcePackage(root, {
      "components/button.html": '<template component="ui-button" status="early" summary="Button."><button>Save</button><style>:host { color: rebeccapurple; }</style></template>',
      "components/nested/card.html": '<template component="ui-card" status="early" summary="Card."><section>Nested card</section></template>',
      "components/unused.html": '<template component="ui-unused" status="early" summary="Unused."><aside>UNUSED_COMPONENT_MARKER</aside></template>',
    });
    await writeFile(join(root, "main.js"), `export { createUiButton } from "@example/controls";
      export { createUiCard } from "@example/controls/nested";`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite()],
      resolve: { alias: { "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname } },
      build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } } });
    const output = await readFile(join(root, "dist", "app.js"), "utf8");
    assert.match(output, /createUiButton/);
    assert.match(output, /createUiCard/);
    assert.doesNotMatch(output, /UNUSED_COMPONENT_MARKER|parse5|source-parser|browser-source/);
    assertClosedOverEntries(output);
    const css = await readFile(join(root, "dist", "components.css"), "utf8");
    assert.match(css, /component/);
    assert.match(css, /rebeccapurple/);
    assert.doesNotMatch(css, /:host/);
  });

  it("builds a closed component graph with one shared support import and an inventory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-"));
    temporary.push(root);
    await mkdir(join(root, "src"));
    await writeFile(join(root, "src/counter.html"), `<template component="x-counter" status="early" summary="Counter.">
      <defs>
        <state type="number" name="count" value="0"></state>
        <handler name="increment"><set name="count" expr:value="$count + 1"></set></handler>
      </defs>
      <button on:click="increment"><output $value="$count"></output></button>
    </template>`);
    await writeFile(join(root, "src/label.html"), `<template component="x-label" status="early" summary="Label.">
      <props><prop name="label" type="string" default="Ready">Label.</prop></props>
      <output from:aria-label="$label"></output>
    </template>`);
    await writeFile(join(root, "src/main.js"), `
      import { createXCounter, createXLabel } from ${JSON.stringify(componentsModule)};
      export { createXCounter, createXLabel };
    `);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["src/counter.html", "src/label.html"], root })],
      resolve: {
        alias: {
          "@nextwebwg/html-next/generated-runtime": new URL(
            "../../html-next/src/generated-runtime.ts",
            import.meta.url,
          ).pathname,
        },
      },
      build: {
        minify: false,
        lib: {
          entry: join(root, "src/main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8")) as {
      mode: string;
      delivery: string;
      capabilities: string[];
      supportImports: string[];
      support: { module: string; imports: string[]; capabilities: string[] };
      publicEntries: Array<{ tag: string; module: string }>;
      components: Array<{ tag: string }>;
    };
    assert.doesNotMatch(output, /parse5|source-parser|browser-source/);
    assertClosedOverEntries(output);
    assert.equal((output.match(/function createXCounter/g) ?? []).length, 1);
    assert.equal((output.match(/function createXLabel/g) ?? []).length, 1);
    assert.equal(manifest.mode, "native-application-or-library-build");
    assert.deepEqual(manifest.components.map(({ tag }) => tag), ["x-counter", "x-label"]);
    assert.deepEqual(manifest.publicEntries.map(({ tag }) => tag), ["x-counter", "x-label"]);
    assert.deepEqual(manifest.publicEntries.map(({ module }) => module), [componentsModule, componentsModule]);
    assert.equal(manifest.delivery, "application");
    assert.ok(manifest.capabilities.includes("state"));
    assert.deepEqual(manifest.supportImports, ["@nextwebwg/html-next/generated-runtime"]);
    assert.deepEqual(manifest.support, {
      module: supportModule,
      imports: ["@nextwebwg/html-next/generated-runtime"],
      capabilities: manifest.capabilities,
    });
    assert.match(output, /function acceptProps/);
  });

  it("resolves every helper a generated module imports through the shared support module", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-support-"));
    temporary.push(root);
    await writeFile(join(root, "once.html"), `<template component="x-once" status="early" summary="Once listener.">
      <defs><state type="number" name="count" value="0"></state><handler name="increment"><set name="count" expr:value="$count + 1"></set></handler></defs>
      <button on:keydown.enter.once="increment"><output $value="$count"></output></button>
    </template>`);
    await writeFile(join(root, "dispatch.html"), `<template component="x-dispatch" status="early" summary="Declared dispatch.">
      <defs>
        <event name="saved" type="number"></event>
        <state type="number" name="count" value="0"></state>
        <handler name="save"><set name="count" expr:value="$count + 1"></set><dispatch event="saved" expr:value="$count"></dispatch></handler>
      </defs>
      <button on:click="save">Save</button>
    </template>`);
    await writeFile(join(root, "polymorphic.html"), `<template component="x-polymorphic" status="early" summary="Root match.">
      <defs><prop name="as" type="keyword" values="button, a" default="button">Element.</prop></defs>
      <template $match>
        <a $when="$as = 'a'" href="/next"><slot></slot></a>
        <button $else type="button"><slot></slot></button>
      </template>
    </template>`);
    const aliases = {
      "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname,
      "@nextwebwg/html-next/runtime": new URL("../../html-next/src/runtime.ts", import.meta.url).pathname,
    };
    const bundle = async (entry: string, factory: string): Promise<string> => {
      const directory = join(root, entry.replace(".html", ""));
      await mkdir(directory);
      await writeFile(join(directory, "main.js"), `export { ${factory} } from ${JSON.stringify(componentsModule)};`);
      await build({
        root,
        logLevel: "silent",
        plugins: [htmlNext.vite({ entries: [entry], root, manifestFile: false })],
        resolve: { alias: aliases },
        build: {
          minify: false,
          outDir: join(directory, "dist"),
          lib: { entry: join(directory, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" },
        },
      });
      return readFile(join(directory, "dist/app.js"), "utf8");
    };

    const once = await bundle("once.html", "createXOnce");
    assert.match(once, /function manageIndexedLifecycle/);
    // Re-exporting the whole entry still leaves unused helpers and the general runtime out.
    assert.doesNotMatch(once, /function acceptProps\b|function manageComponentLifecycle/);
    const dispatch = await bundle("dispatch.html", "createXDispatch");
    assert.match(dispatch, /function dispatchDeclared/);
    assert.doesNotMatch(dispatch, /function manageComponentLifecycle/);
    // A root `$match` compiles directly too: its root switch, without the general runtime.
    const polymorphic = await bundle("polymorphic.html", "createXPolymorphic");
    assert.match(polymorphic, /function replaceRoot/);
    assert.doesNotMatch(polymorphic, /function manageComponentLifecycle|function componentRootIndex/);
  });

  it("compiles controller components directly", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-direct-extend-"));
    temporary.push(root);
    await writeFile(join(root, "list.html"), `<template component="x-list" controller="./list.js" status="early" summary="List.">
      <defs>
        <state name="ready" type="boolean" value="false"></state>
        <state name="rows" type="list(object({ id: number, label: string }))" value="[]"></state>
      </defs>
      <section><ul $if="$ready"><li $each="row of $rows" $key="$row.id" from:data-id="$row.id" $value="$row.label"></li></ul></section>
    </template>`);
    await writeFile(join(root, "list.js"), `export default (host) => {
      host.on("connect", () => { host.state.ready = true; host.state.rows = [{ id: 1, label: "one" }, { id: 2, label: "two" }]; });
    };`);
    await writeFile(join(root, "counter.html"), `<template component="x-counter" controller="./list.js" status="early" summary="Counter.">
      <defs><state name="count" type="number" value="1"></state></defs>
      <output $value="$count + 1"></output>
    </template>`);
    const aliases = {
      "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname,
      "@nextwebwg/html-next/runtime": new URL("../../html-next/src/runtime.ts", import.meta.url).pathname,
    };
    const bundle = async (entries: string[]): Promise<{ text: string; manifest: any }> => {
      const outDir = join(root, `out-${entries.length}`);
      await writeFile(join(root, "main.js"), `export { ${entries.map((entry) => `createX${entry[0]!.toUpperCase()}${entry.slice(1, -5)}`).join(", ")} } from ${JSON.stringify(componentsModule)};`);
      await build({
        root,
        logLevel: "silent",
        plugins: [htmlNext.vite({ entries, root, manifestFile: "html-next.manifest.json" })],
        resolve: { alias: aliases },
        build: { minify: false, outDir, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } },
      });
      return {
        text: await readFile(join(outDir, "app.js"), "utf8"),
        manifest: JSON.parse(await readFile(join(outDir, "html-next.manifest.json"), "utf8")),
      };
    };
    // Every component compiles directly; nothing in the graph pulls in the general runtime.
    for (const entries of [["list.html"], ["list.html", "counter.html"]]) {
      const { text, manifest } = await bundle(entries);
      assert.doesNotMatch(text, /manageComponentLifecycle|function parseTypedValue|function parseExpression/);
      assert.match(text, /function attachGeneratedController/);
      assert.match(text, /class KeyedList\b|KeyedList = class\b/);
      assert.equal(manifest.directExtend, undefined);
      assertClosedOverEntries(text);
    }
  });

  it("keeps the direct benchmark entry within its gzip ceiling", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-ceiling-"));
    temporary.push(root);
    const fixtures = new URL("../../html-next/tests/fixtures/direct-extend/", import.meta.url);
    await writeFile(join(root, "benchmark-app.html"), await readFile(new URL("benchmark-app.html", fixtures)));
    await writeFile(join(root, "controller.js"), await readFile(new URL("benchmark-controller.js", fixtures)));
    await writeFile(join(root, "main.js"), `import { createBenchmarkApp } from ${JSON.stringify(componentsModule)};\ndocument.body.append(createBenchmarkApp());\n`);
    await writeFile(join(root, "index.html"), '<!doctype html>\n<script type="module" src="./main.js"></script>\n');
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["benchmark-app.html"], root, manifestFile: false })],
      resolve: { alias: {
        "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname,
        "@nextwebwg/html-next/runtime": new URL("../../html-next/src/runtime.ts", import.meta.url).pathname,
      } },
      build: { outDir: join(root, "dist"), modulePreload: { polyfill: false } },
    });
    const scripts = (await readdir(join(root, "dist/assets"))).filter((name) => name.endsWith(".js"));
    assert.equal(scripts.length, 1);
    const bundle = await readFile(join(root, "dist/assets", scripts[0]!));
    assert.doesNotMatch(bundle.toString("utf8"), /html-next:item-start|function parseTypedValue/);
    // The js-framework-benchmark entry is 8,620 B gzip-6 (controller included). Default-on direct
    // output added what every direct component may need: the compiled-root handle, declared
    // dispatch, computeds, SVG prototypes, row disposal and positions, unchecked control writes, the live scheduler's
    // priority order (owner-approved, 2026-10-07), more than 29 state roots, the host's prop channel, a
    // host root that follows a root switch, and list node methods that also serve rows of several nodes.
    // +15 B: the reconcile records the rows it kept in place, so lists whose rows read their position
    // visit only the rows that moved. +4 B: the compiled-root handle exposes its pending change
    // bits, so a transitions hold also sees writes below a root. +77 B: the platform-object check that
    // keeps DOM nodes in state unwrapped, since a browser rejects a proxy as a native getter's receiver.
    // +6 B: a root renders, at its first connection, what changed after its construction.
    // +17 B: `host.on` relays a late responder to the requests that went unanswered, a guarded call
    // that does nothing until a component on the page asks; the request steps stay with askers.
    // +47 B: the whitespace between the fixture's elements, which templates now keep as authored.
    // +70 B: `host.on` records each listener as a known responder for `hasResponder`.
    // +34 B: stopped host effects/computeds release their owners; a lifecycle traversal keeps
    // visiting siblings when connection cleanup removes an owner from the instance.
    // +19 B: the optional named-module activation callback preserves disconnect listener ordering.
    // +14 B: an optional typed-input SDK hook on the host; this state-only benchmark imports no SDK.
    // Ratchet this down whenever it shrinks.
    const gzip = gzipSync(bundle, { level: 6 }).byteLength;
    // +4 B from identifier allocation beside computed-availability exports, which this entry omits.
    // +60 B: optional seeded-state hooks; the one-time initializer itself is absent here.
    // +151 B after composing main's declared-value reset behavior.
    // +5 B: the lifecycle observer reads each mutation's nodes by index, faster than a NodeList's iterator.
    // +11 B: a render counts its nesting, so components a row or block builds inside projected content
    // are created once the outermost render has inserted them; the step itself ships only with projection.
    // +12 B: lifecycle walks recognize canonical and legacy identity roots.
    // +1 B: the unused hydration helper changes minified symbol allocation.
    // +6 B: identical native attributes are left alone during updates.
    // -18 B: a definition replaces a registered one instead of raising HR001; replacing instances ships only in hot output.
    // +218 B: declared row-field checks retain invalid results and warn once at their read sites.
    // Namespace-aware prototype attribute keys add 20 B here. Namespace writers and URI tables
    // remain absent; keep the limit at this exact measurement.
    // Automatic root forwarding adds its invocation input channel (+316 B gzip-6).
    assert.ok(gzip <= 9_955, `direct benchmark entry is ${gzip} B gzip-6`);
  });

  it("turns sibling component invocations from one resource into compiled factory calls", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-linked-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `
      <template component="x-app" status="early" summary="App.">
        <main><x-child></x-child></main>
      </template>
      <template component="x-child" status="early" summary="Child.">
      <strong>Compiled child</strong>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: generatedRuntimeAlias },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8")) as {
      publicEntries: Array<{ tag: string }>;
      components: Array<{ tag: string }>;
    };
    // x-app creates x-child through x-child's factory (tests/vanilla-blocks.test.ts holds the DOM to live's).
    assert.match(output, /function createXChild\b/);
    assert.match(output, /invoke\(I, createXChild\b/);
    assert.doesNotMatch(output, /createElement\("x-child"\)|function manageComponentLifecycle/);
    // Only component roots carry a marker, naming their own component.
    assert.match(output, /setAttribute\("component", "x-child"\)/);
    assert.doesNotMatch(output, /data-component-root/);
    assert.deepEqual(manifest.publicEntries.map(({ tag }) => tag), ["x-app", "x-child"]);
    assert.deepEqual(manifest.components.map(({ tag }) => tag), ["x-app", "x-child"]);

  });

  it("leaves out context providing that nothing in the build reads, unless state is public", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-public-state-"));
    temporary.push(root);
    await writeFile(join(root, "counter.html"), `<template component="x-counter" status="early" summary="Counter."><defs>
      <state name="count" type="number" value="0"></state>
      <handler name="increment"><set name="count" expr:value="$count + 1"></set></handler>
    </defs><button on:click="increment">{$count}</button></template>`);
    await writeFile(join(root, "main.js"), `export { createXCounter } from ${JSON.stringify(componentsModule)};`);
    const built = async (publicState: boolean): Promise<string> => {
      await build({
        root,
        logLevel: "silent",
        plugins: [htmlNext.vite({ entries: ["counter.html"], root, mode: "application", publicState })],
        resolve: { alias: generatedRuntimeAlias },
        build: { minify: false, outDir: `dist-${publicState}`, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } },
      });
      return readFile(join(root, `dist-${publicState}/app.js`), "utf8");
    };
    // A provider keeps the set of readers it tells after each render.
    const provider = /I\.R = (?:\/\* @__PURE__ \*\/ )?new Set\(\)/;
    assert.doesNotMatch(await built(false), provider);
    assert.match(await built(true), provider);
  });

  it("compiles a read-only reactive parent with a bare child invocation through the child's factory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-read-only-linked-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="Read-only parent.">
        <defs><state type="number" name="count" value="1"></state></defs>
        <main from:data-count="$count"><output $value="$count"></output><x-child></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <strong>Compiled child</strong>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: generatedRuntimeAlias },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    assert.match(output, /invoke\(I, createXChild\b/);
    assert.doesNotMatch(output, /@nextwebwg\/html-next\/runtime/);

  });

  it("compiles a read-only reactive parent with literal child pass-through attributes through the child's factory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-read-only-literal-child-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="Read-only parent.">
        <defs><state type="number" name="count" value="1"></state></defs>
        <main from:data-count="$count"><output $value="$count"></output><x-child class="app-child" style="color: red" aria-label="Ready"></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <strong class="child" style="font-weight: 700">Compiled child</strong>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: generatedRuntimeAlias },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    // Literal attributes that are not props reach the child's root as an invocation's.
    assert.match(output, /attributes: \{\s*"class": "app-child",\s*"style": "color: red",\s*"aria-label": "Ready"\s*\}/);
    assert.doesNotMatch(output, /@nextwebwg\/html-next\/runtime/);

  });

  it("compiles a read-only reactive parent with literal child inputs through the child's factory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-read-only-input-child-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="Read-only parent.">
        <defs><state type="number" name="count" value="1"></state></defs>
        <main from:data-count="$count"><output $value="$count"></output><x-child count="2"></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <defs><prop name="count" type="number" required>Count.</prop></defs>
      <strong from:data-count="$count" $value="$count"></strong>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: {
        alias: {
          "@nextwebwg/html-next/generated-runtime": new URL(
            "../../html-next/src/generated-runtime.ts",
            import.meta.url,
          ).pathname,
        },
      },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    // A literal prop is the child's HTML input, as an invocation attribute is to live lowering.
    assert.match(output, /invoke\(I, createXChild,[^;]*"count": "2"/);
    assert.doesNotMatch(output, /@nextwebwg\/html-next\/runtime/);

  });

  it("compiles a read-only reactive parent with static default-slot child content through the child's factory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-read-only-projected-child-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="Read-only parent.">
        <defs><state type="number" name="count" value="1"></state></defs>
        <main from:data-count="$count"><output $value="$count"></output><x-child><span class="projected">Projected</span></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <p class="child"><slot></slot></p>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: generatedRuntimeAlias },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    // The parent's content is projected into the child's slots.
    assert.match(output, /\.\.\.projected\(j\.n\)/);
    assert.doesNotMatch(output, /@nextwebwg\/html-next\/runtime/);

  });

  it("compiles a read-only reactive parent with static named-slot child content through the child's factory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-read-only-named-projected-child-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="Read-only parent.">
        <defs><state type="number" name="count" value="1"></state></defs>
        <main from:data-count="$count"><output $value="$count"></output><x-child><strong slot="title">Title</strong><span>Body</span></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <article><header><slot name="title"></slot></header><p><slot></slot></p></article>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: generatedRuntimeAlias },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    assert.match(output, /\.\.\.projected\(j\.n\)/);
    assert.doesNotMatch(output, /@nextwebwg\/html-next\/runtime/);

  });

  it("compiles a read-only reactive parent with a literal projected grandchild through the child's factory", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-read-only-projected-grandchild-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <link rel="component" href="./grandchild.html">
      <template component="x-app" status="early" summary="Read-only parent.">
        <defs><state type="number" name="count" value="1"></state></defs>
        <main from:data-count="$count"><output $value="$count"></output><x-child><x-grandchild title="Grandchild title"></x-grandchild></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <article><slot></slot></article>
    </template>`);
    await writeFile(join(root, "grandchild.html"), `<template component="x-grandchild" status="early" summary="Grandchild.">
      <strong>Grandchild</strong>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: generatedRuntimeAlias },
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    assert.match(output, /invoke\(I, createXGrandchild, [^,]+, \{ attributes: \{ "title": "Grandchild title" \}/);
    assert.match(output, /invoke\(I, createXChild\b/);
    assert.doesNotMatch(output, /@nextwebwg\/html-next\/runtime/);

  });

  it("exposes independently consumable components from one HTML resource in library mode", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-library-"));
    temporary.push(root);
    await writeFile(join(root, "library.html"), `<template component="x-alpha" status="early" summary="Alpha.">
      <p>Alpha public entry</p>
    </template>
    <template component="x-beta" status="early" summary="Beta.">
      <p>Beta public entry</p>
    </template>`);
    await writeFile(
      join(root, "main.js"),
      `export { createXAlpha } from ${JSON.stringify(componentModule("x-alpha"))};`,
    );

    await build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({
        entries: ["library.html"],
        root,
        mode: "library",
      })],
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "alpha.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/alpha.js"), "utf8");
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8")) as {
      delivery: string;
      publicEntries: Array<{ tag: string; module: string }>;
    };
    assert.match(output, /Alpha public entry/);
    assert.doesNotMatch(output, /Beta public entry/);
    assert.equal(manifest.delivery, "library");
    assert.deepEqual(manifest.publicEntries.map(({ tag, module }) => ({ tag, module })), [
      { tag: "x-alpha", module: componentModule("x-alpha") },
      { tag: "x-beta", module: componentModule("x-beta") },
    ]);
  });

  it("keeps stable public component modules exclusive to library mode", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-application-contract-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<template component="x-app" status="early" summary="App.">
      <main>Application</main>
    </template>`);
    await writeFile(
      join(root, "main.js"),
      `export { createXApp } from ${JSON.stringify(componentModule("x-app"))};`,
    );

    await assert.rejects(() => build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      build: { lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } },
    }), /HN008: Stable public component modules are available only in library mode/);
  });

  it("compiles the components a template invokes into calls of their factories", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-runtime-parent-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="App.">
        <defs><state type="number" name="count" value="0"></state></defs>
        <main><output $value="$count + 1"></output><x-child from:label="$count"></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <defs><prop name="label" type="string" default="none">Label.</prop></defs>
      <p $value="$label"></p><style>p { color: rebeccapurple; }</style></template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root })],
      resolve: {
        alias: {
          "@nextwebwg/html-next/generated-runtime": new URL(
            "../../html-next/src/generated-runtime.ts",
            import.meta.url,
          ).pathname,
          "@nextwebwg/html-next/runtime": new URL("../../html-next/src/runtime.ts", import.meta.url).pathname,
        },
      },
      build: {
        minify: false,
        lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" },
      },
    });

    // x-app compiles directly and creates x-child through its factory: nothing is registered and
    // the general runtime stays out. The child's stylesheet still reaches the build.
    const output = await readFile(join(root, "dist/app.js"), "utf8");
    assert.match(output, /invoke\(I, createXChild\b/);
    assert.doesNotMatch(output, /registerComponentDefinitions|function manageComponentLifecycle/);
    assertClosedOverEntries(output);
    const css = await readFile(join(root, "dist/components.css"), "utf8");
    assert.match(css, /rebeccapurple/);
    assert.ok(css.includes('@scope (:is([component~="x-child"]:not(template), [data-component~="x-child"]:not([component])))'));
  });

  it("compiles dynamic linked invocation inputs and projected children", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-invocation-inputs-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="App.">
        <main><x-child from:label="'Ready'"><span>Projected</span></x-child></main>
      </template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <p><slot></slot></p>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: { "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname } },
      build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } },
    });
    // The parent updates the child's invocation inputs; its template controls forwarding.
    assert.match(await readFile(join(root, "dist/app.js"), "utf8"), /invoke\(I, createXChild\b[\s\S]*writeInvocationAttribute\(r\.h\d+, "label"/);
  });

  it("carries a literal prop named like a factory option as HTML input", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-reserved-prop-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="App."><main><x-child attributes="Ready"></x-child></main></template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <defs><prop name="attributes" type="string" required>Attributes.</prop></defs>
      <p $value="$attributes"></p>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: { "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname } },
      build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } },
    });
    // HTML input never meets the factory's own `attributes` option.
    assert.match(await readFile(join(root, "dist/app.js"), "utf8"), /invoke\(I, createXChild,[^;]*"attributes": "Ready"/);
  });

  it("renders an invocation without a required prop, whose validity reports it as live does", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-required-child-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="App."><main><x-child></x-child></main></template>`);
    await writeFile(join(root, "child.html"), `<template component="x-child" status="early" summary="Child.">
      <defs><prop name="label" type="string" required>Label.</prop></defs>
      <p $value="$label"></p>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["app.html"], root, mode: "application" })],
      resolve: { alias: { "@nextwebwg/html-next/generated-runtime": new URL("../../html-next/src/generated-runtime.ts", import.meta.url).pathname } },
      build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["es"], fileName: () => "app.js", cssFileName: "components" } },
    });
    assert.match(await readFile(join(root, "dist/app.js"), "utf8"), /invoke\(I, createXChild\b/);
  });

  it("rejects a values constraint that does not conform to its declared type", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-values-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<template component="x-app"><defs>
      <prop name="size" type="keyword" values="sm, two words">Size.</prop>
      </defs><output from:data-size="$size"></output></template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await assert.rejects(() => build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({ entries: ["app.html"], root })],
      build: { lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } },
    }), /app\.html: HC013:.*values constraint.*does not conform/);
  });

  it("rejects a range constraint whose bound does not match the prop type", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-range-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<template component="x-app"><defs>
      <prop name="age" type="integer" min="soon">Age.</prop>
      </defs><output from:data-age="$age"></output></template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await assert.rejects(() => build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({ entries: ["app.html"], root })],
      build: { lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } },
    }), /app\.html: HC013:.*min constraint.*does not conform/);
  });

  it("compiles finite recursion and bounds non-terminating invocation cycles", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-invocation-cycle-")); temporary.push(root);
    await writeFile(join(root, "alpha.html"), `<link rel="component" href="./beta.html"><template component="x-alpha"><x-beta></x-beta></template>`);
    await writeFile(join(root, "beta.html"), `<link rel="component" href="./alpha.html"><template component="x-beta"><x-alpha></x-alpha></template>`);
    await writeFile(join(root, "node.html"), `<template component="x-node"><defs><prop name="node" type="object({ label: string, ... })" required>Node.</prop></defs><div><b>{$node.label}</b><x-node $each="child of $node.children" from:node="$child"></x-node></div></template>`);
    await writeFile(join(root, "main.js"), `export { createXAlpha, createXNode } from ${JSON.stringify(componentsModule)}; export { componentRegistry, flushComponent } from "@nextwebwg/html-next/generated-runtime";`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [htmlNext.vite({ entries: ["alpha.html", "node.html"], root })],
      resolve: { alias: generatedRuntimeAlias }, build: { minify: false, lib: { entry: join(root, "main.js"), formats: ["iife"], name: "RecursiveFixture", fileName: () => "app.js", cssFileName: "components" } } });
    const { window } = new JSDOM('<!doctype html><body></body>', { runScripts: "dangerously" });
    window.eval(await readFile(join(root, "dist/app.js"), "utf8"));
    const api = (window as unknown as { RecursiveFixture: {
      createXAlpha(): Element; createXNode(props: { node: object }): Element;
      componentRegistry: { update(root: Element, props: object): void }; flushComponent(root: Element): void;
    } }).RecursiveFixture;
    assert.throws(() => api.createXAlpha(), /HR008/);
    const tree = (depth: number): object => ({ label: String(depth), children: depth > 1 ? [tree(depth - 1)] : [] });
    const data = (depth: number): object => window.JSON.parse(JSON.stringify(tree(depth))) as object;
    const element = api.createXNode({ node: data(4) }); window.document.body.append(element);
    await vi.waitFor(() => assert.deepEqual([...element.querySelectorAll("b")].map(node => node.textContent), ["4", "3", "2", "1"]));
    api.componentRegistry.update(element, { node: data(6) }); api.flushComponent(element);
    await vi.waitFor(() => assert.deepEqual([...element.querySelectorAll("b")].map(node => node.textContent), ["6", "5", "4", "3", "2", "1"]));
    assert.equal(api.createXNode({ node: data(1) }).textContent, "1", "a failed creation releases its nesting frame");
    window.close();
  });

  it("diagnoses undeclared dynamic component boundaries before emission", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-dynamic-error-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<template component="x-app" status="early" summary="App.">
      <main><x-runtime-card></x-runtime-card></main>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await assert.rejects(() => build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({ entries: ["app.html"], root })],
      build: { lib: { entry: join(root, "main.js"), formats: ["es"], cssFileName: "components" } },
    }), /app\.html: HN001:.*x-runtime-card.*dynamic boundary/);
  });

  it("preserves explicitly external custom elements as dynamic boundaries", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-dynamic-external-"));
    temporary.push(root);
    await writeFile(join(root, "app.html"), `<template component="x-app" status="early" summary="App.">
      <main><x-runtime-card></x-runtime-card></main>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);

    await build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({
        entries: ["app.html"],
        root,
        dynamicBoundaries: [{ tag: "x-runtime-card", strategy: "external-custom-element" }],
      })],
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    const output = await readFile(join(root, "dist/app.js"), "utf8");
    const manifest = JSON.parse(await readFile(join(root, "dist/html-next.manifest.json"), "utf8")) as {
      dynamicBoundaries: Array<{ tag: string; strategy: string; usedBy: string[] }>;
    };
    // The external element stays in the cloned template, for its own definition to upgrade.
    assert.match(output, /\["x-runtime-card",/);
    assert.deepEqual(manifest.dynamicBoundaries, [{
      tag: "x-runtime-card",
      strategy: "external-custom-element",
      usedBy: ["app.html"],
    }]);
  });

  it("rejects an application build without graph entries", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-empty-"));
    temporary.push(root);
    await writeFile(join(root, "main.js"), `import ${JSON.stringify(componentsModule)};`);
    await assert.rejects(() => build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [htmlNext.vite({ entries: [], root })],
      build: { lib: { entry: join(root, "main.js"), formats: ["es"] } },
    }), /at least one component entry/);
  });

  it("recompiles changed transitive component sources on a subsequent Vite build", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-rebuild-"));
    temporary.push(root);
    const component = join(root, "child.html");
    await writeFile(join(root, "app.html"), `<link rel="component" href="./child.html">
      <template component="x-app" status="early" summary="App."><x-child></x-child></template>`);
    await writeFile(component, `<template component="x-child" status="early" summary="Child.">
      <output>First</output>
    </template>`);
    await writeFile(join(root, "main.js"), `export { createXApp } from ${JSON.stringify(componentsModule)};`);
    const plugin = htmlNext.vite({ entries: ["app.html"], root });
    const buildApp = () => build({
      root,
      logLevel: "silent",
      resolve: { alias: generatedRuntimeAlias },
      plugins: [plugin],
      build: {
        minify: false,
        lib: {
          entry: join(root, "main.js"),
          formats: ["es"],
          fileName: () => "app.js",
          cssFileName: "components",
        },
      },
    });

    await buildApp();
    assert.match(await readFile(join(root, "dist/app.js"), "utf8"), /First/);
    await writeFile(component, `<template component="x-child" status="early" summary="Child.">
      <output>Second</output>
    </template>`);
    await buildApp();
    const rebuilt = await readFile(join(root, "dist/app.js"), "utf8");
    assert.match(rebuilt, /Second/);
    assert.doesNotMatch(rebuilt, /First/);
  });

  it("shares the native source snapshot across a Vite builder's client and server environments", async () => {
    const root = await mkdtemp(join(tmpdir(), "html-next-vite-shared-library-")); temporary.push(root);
    const component = join(root, "counter.html");
    await writeFile(component, '<template component="x-counter"><button>Shared source</button></template>');
    const entry = join(root, "main.js");
    await writeFile(entry, `export { createXCounter } from ${JSON.stringify(componentsModule)};`);
    const output = (folder: string) => ({ minify: false as const, outDir: join(root, folder), lib: { entry, formats: ["es" as const], fileName: () => "index.js", cssFileName: "components" } });
    const builder = await createBuilder({ configFile: false, root, logLevel: "silent",
      plugins: [htmlNext.vite({ entries: ["counter.html"], root, manifestFile: false })],
      resolve: { alias: generatedRuntimeAlias }, build: output("client"),
      builder: { sharedConfigBuild: true, sharedPlugins: true },
      environments: { client: { build: output("client") }, ssr: { consumer: "server", build: { ...output("server"), ssr: true } } },
    });
    await builder.build(builder.environments.client!);
    // Both outputs belong to one preparation. A new build config reads changed sources instead.
    await writeFile(component, '<template component="x-counter"><button>Changed source</button></template>');
    const serverBuild = await builder.build(builder.environments.ssr!);
    assert.match(await readFile(join(root, "client/index.js"), "utf8"), /Shared source/);
    const server = (Array.isArray(serverBuild) ? serverBuild : [serverBuild]).flatMap(result => "output" in result ? result.output.flatMap(chunk => chunk.type === "chunk" ? [chunk.code] : []) : []).join("\n");
    assert.match(server, /Shared source/);
    assert.doesNotMatch(server, /Changed source/);
  });
});
