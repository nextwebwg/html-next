import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { build } from "esbuild";
import { chromium, firefox, webkit } from "playwright";
import { afterAll, beforeAll, describe, it } from "vitest";

import { renderComponents } from "../src/server.js";
import { parseComponent } from "../src/source-parser.js";
import { cases, compiledFixtures, definitions } from "./hydration-fixtures.js";
import { numericDefinitions } from "./numeric-fixture.js";

describe.skipIf(process.env.HTMLNEXT_BROWSER_TEST !== "1")("Node render to browser hydration", () => {
  let directory: string;
  let bundle: string;
  let compiledBundle: string;
  let datesBundle: string;
  let numericBundle: string;
  const dates = parseComponent(`<template component="ssr-native-dates"><defs><state name="value" type="string" value="'2026-10-30'"></state><prop name="min" type="string" default="">Earliest date.</prop></defs><section><input id="bound" type="date" from:min="$min" bind:value="value"><input id="property" type="date" from:min="$min" .value="$value"></section></template>`, "native-dates.html");
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), "html-next-server-hydration-"));
    bundle = join(directory, "runtime.js");
    compiledBundle = join(directory, "compiled.js");
    await build({ entryPoints: [new URL("../src/live.ts", import.meta.url).pathname], outfile: bundle,
      bundle: true, format: "iife", globalName: "HtmlRuntime", platform: "browser", target: ["es2022"] });
    await writeFile(compiledBundle, await compiledFixtures("iife"));
    numericBundle = join(directory, "numeric.js");
    await writeFile(numericBundle, await compiledFixtures("iife", "", numericDefinitions));
    datesBundle = join(directory, "dates.js");
    await writeFile(datesBundle, await compiledFixtures("iife", "", [dates]));
  });
  afterAll(async () => { await rm(directory, { recursive: true, force: true }); });

  for (const [engine, browserType] of [["Chromium", chromium], ["Firefox", firefox], ["WebKit", webkit]] as const) {
    for (const mode of ["live", "compiled"] as const) {
      it(`${engine} preserves a pre-hydration backward selection in a keyed row (${mode})`, async () => {
        const rendered = await renderComponents("<x-keyed-list></x-keyed-list>", { definitions });
        const browser = await browserType.launch({ headless: true });
        try {
          const page = await browser.newPage();
          const errors: string[] = [];
          page.on("pageerror", error => errors.push(error.message));
          await page.setContent(`<form>${rendered.html}</form>`);
          await page.addScriptTag({ path: mode === "compiled" ? compiledBundle : bundle });
          const state = await page.evaluate(async ({ mode, definitionJSON }) => {
            const form = document.querySelector("form")!;
            const root = form.firstElementChild!;
            const selector = 'li[data-id="c"] input';
            const input = root.querySelector<HTMLInputElement>(selector)!;
            input.value = "Edited";
            input.focus();
            input.setSelectionRange(1, 4, "backward");
            const focusEvents: string[] = [];
            for (const event of ["blur", "focusout", "focus", "focusin"]) {
              input.addEventListener(event, () => focusEvents.push(event));
            }

            if (mode === "compiled") {
              (window as any).HtmlCompiled.factories["x-keyed-list"]({}, undefined, root);
            } else {
              const runtime = (window as any).HtmlRuntime;
              runtime.registerComponentDefinitions(JSON.parse(definitionJSON));
              runtime.lowerDocument();
            }
            await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

            const adopted = {
              retained: form.querySelector(selector) === input,
              focused: document.activeElement === input,
              value: input.value,
              defaultValue: input.defaultValue,
              selection: [input.selectionStart, input.selectionEnd, input.selectionDirection],
              focusEvents: [...focusEvents],
            };
            form.reset();
            return { ...adopted, resetValue: input.value };
          }, { mode, definitionJSON: JSON.stringify(definitions) });
          assert.deepEqual(errors, []);
          assert.deepEqual(state, {
            retained: true, focused: true, value: "Edited", defaultValue: "Authored",
            selection: [1, 4, "backward"], focusEvents: [], resetValue: "Authored",
          });
        } finally { await browser.close(); }
      });

      it(`${engine} retains finite destinations across invalid numeric results and recovery (${mode})`, async () => {
        const rendered = await renderComponents('<ssr-finite-results id="subject"></ssr-finite-results>', { definitions: numericDefinitions });
        const browser = await browserType.launch({ headless: true });
        try {
          const page = await browser.newPage();
          const errors: string[] = [];
          page.on("pageerror", error => errors.push(error.message));
          await page.setContent(rendered.html);
          const read = () => page.evaluate(() => ({ computed: document.querySelector("#computed")!.textContent,
            direct: document.querySelector("#direct")!.textContent, attribute: document.querySelector("#attribute")!.getAttribute("data-value"), child: document.querySelector("#child")!.textContent, scoped: document.querySelector("#scoped")!.textContent, scopedMissing: document.querySelector("#scoped-missing")!.textContent }));
          assert.deepEqual(await read(), { computed: "", direct: "", attribute: "authored", child: "5", scoped: "5", scopedMissing: "true" });
          await page.addScriptTag({ path: mode === "compiled" ? numericBundle : bundle });
          if (mode === "compiled") await page.evaluate(() => {
            (window as any).HtmlCompiled.factories["ssr-finite-results"]({}, undefined, document.querySelector("#subject"));
          });
          else await page.evaluate(definitionJSON => {
            const runtime = (window as any).HtmlRuntime;
            runtime.registerComponentDefinitions(JSON.parse(definitionJSON));
            runtime.lowerDocument();
          }, JSON.stringify(numericDefinitions));
          assert.deepEqual(await read(), { computed: "", direct: "", attribute: "authored", child: "5", scoped: "5", scopedMissing: "true" });
          for (const [button, expected] of [["valid", "0.5"], ["invalid", "0.5"], ["recover", "0.25"]] as const) {
            await page.locator(`#${button}`).click();
            await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
            assert.deepEqual(await read(), { computed: expected, direct: expected, attribute: expected, child: expected, scoped: expected, scopedMissing: "true" });
          }
          assert.deepEqual(errors, []);
        } finally { await browser.close(); }
      });
    }

    it(`${engine} preserves incomplete native date segments through compiled hydration`, async () => {
      const rendered = await renderComponents('<ssr-native-dates id="dates"></ssr-native-dates>', { definitions: [dates] });
      const browser = await browserType.launch({ headless: true });
      try {
        const page = await browser.newPage();
        await page.setContent(rendered.html);
        for (const id of ["bound", "property"]) {
          await page.locator(`#${id}`).fill("");
          await page.locator(`#${id}`).press("1");
        }
        const before = await page.evaluate(() => [...document.querySelectorAll("input")].map(input => ({ value: input.value, badInput: input.validity.badInput })));
        await page.evaluate(() => { Object.assign(window, { originalDateControls: [...document.querySelectorAll("input")] }); });
        await page.addScriptTag({ path: datesBundle });
        const after = await page.evaluate(() => {
          const context = window as unknown as { HtmlCompiled: { factories: Record<string, (props: object, html: undefined, root: Element) => Element> }; originalDateControls: Element[] };
          context.HtmlCompiled.factories["ssr-native-dates"]!({}, undefined, document.querySelector("#dates")!);
          return [...document.querySelectorAll("input")].map((input, index) => ({ value: input.value, badInput: input.validity.badInput, retained: input === context.originalDateControls[index] }));
        });
        assert.deepEqual(after, before.map(control => ({ ...control, retained: true })));
      } finally { await browser.close(); }
    });

    // The server copy hydrates live, or through compiled modules; the client copy is always live's.
    // A <template slot> written in the document needs the live delivery's parser.
    for (const [mode, fixture] of [...cases.map((fixture) => ["live", fixture] as const),
      ...cases.filter((fixture) => !fixture.html.includes("<template slot")).map((fixture) => ["compiled", fixture] as const)]) {
      it(`${engine} restores ${fixture.name} from actual Node output${mode === "compiled" ? " through compiled modules" : ""}`, async () => {
        const rendered = await renderComponents(fixture.html, { definitions, state: { "#subject": fixture.state } });
        const browser = await browserType.launch({ headless: true });
        try {
          const page = await browser.newPage();
          await page.setContent(`<main id="server">${rendered.html}</main><main id="client">${fixture.html}</main>`);
          await page.evaluate(() => {
            const box = document.querySelector("#server")!;
            const root = box.querySelector("#subject")!;
            Object.assign(window, { originalRoot: root, originalNodes: Array.from(box.querySelectorAll("button, span, li, b, i, output, input, strong")) });
            if (root instanceof HTMLInputElement) {
              root.value = "edited before hydration";
              root.focus();
              root.setSelectionRange(2, 6);
            }
          });
          await page.addScriptTag({ path: bundle });
          if (mode === "compiled") await page.addScriptTag({ path: compiledBundle });
          const result = await page.evaluate(async ({ definitionJSON, stateJSON, earlierPass, compiled }) => {
            const definitions = JSON.parse(definitionJSON) as unknown[];
            const state = JSON.parse(stateJSON) as Record<string, unknown>;
            const context = window as unknown as {
              HtmlRuntime: {
                registerComponentDefinitions(definitions: unknown[]): void;
                lowerDocument(): number;
                inspectInstance(element: Element): unknown;
                getComponentHost(element: Element, tag?: string): { state: Record<string, unknown>; refs: Record<string, Element> } | undefined;
              };
              originalRoot: Element;
              originalNodes: Element[];
            };
            const runtime = context.HtmlRuntime;
            if (compiled) {
              // Compiled modules adopt the server copy, an earlier pass's nested roots first; live lowers the client copy.
              const factories = (window as unknown as { HtmlCompiled: { factories: Record<string, (options: object, html: undefined, root: Element) => Element> } })
                .HtmlCompiled.factories;
              const subject = document.querySelector("#server #subject")!;
              if (earlierPass !== undefined) for (const nested of subject.querySelectorAll(`[component~="${earlierPass}"]`)) factories[earlierPass]!({}, undefined, nested);
              factories[subject.getAttribute("component")!.split(" ")[0]!]!({}, undefined, subject);
            }
            // A child adopted before its parent is registered has already committed when the parent binds it.
            const first = compiled ? [] : definitions.filter((definition) => (definition as { contract: { tag: string } }).contract.tag === earlierPass);
            if (first.length > 0) {
              runtime.registerComponentDefinitions(first);
              runtime.lowerDocument();
            }
            runtime.registerComponentDefinitions(definitions.filter((definition) => !first.includes(definition)));
            runtime.lowerDocument();
            const server = document.querySelector("#server")!;
            const client = document.querySelector("#client")!;
            const root = server.querySelector("#subject")!;
            const clientRoot = client.querySelector("#subject")!;
            const host = runtime.getComponentHost(clientRoot)!;
            for (const [name, value] of Object.entries(state)) host.state[name] = value;
            await new Promise((resolve) => setTimeout(resolve, 0));
            runtime.lowerDocument();
            const inspect = (box: Element) => Array.from(box.querySelectorAll("[component]"), (element) => runtime.inspectInstance(element));
            const initial = { server: inspect(server), client: inspect(client) };
            const identity = root === context.originalRoot && context.originalNodes.every((node) => server.contains(node));
            const metadataRemoved = server.querySelector("[data-html-next-instance], [data-html-next-form-defaults]") === null;
            const control = root instanceof HTMLInputElement ? {
              value: root.value, defaultValue: root.defaultValue, focused: document.activeElement === root,
              selection: [root.selectionStart, root.selectionEnd],
            } : null;
            const retained = server.querySelector("li");
            server.querySelector<HTMLButtonElement>("button")?.click();
            client.querySelector<HTMLButtonElement>("button")?.click();
            await new Promise((resolve) => setTimeout(resolve, 0));
            // Components a change adds are lowered by the live runtime's next pass, as its document observer runs one.
            runtime.lowerDocument();
            await new Promise((resolve) => setTimeout(resolve, 0));
            const nested = server.querySelector<HTMLElement>('[component~="ssr-bound-button"]');
            let parentBindings = null;
            if (nested !== null) {
              nested.click();
              await new Promise((resolve) => setTimeout(resolve, 0));
              client.querySelector<HTMLElement>('[component~="ssr-bound-button"]')!.click();
              await new Promise((resolve) => setTimeout(resolve, 0));
              parentBindings = {
                tag: nested.localName, count: nested.querySelector("span")!.textContent,
                expanded: nested.getAttribute("aria-expanded"), active: nested.classList.contains("active"),
                opacity: nested.style.opacity, refFollowsRoot: runtime.getComponentHost(root)!.refs.action === nested,
                projectionKept: context.originalNodes.filter(node => node.localName === "strong").every(node => nested.contains(node)),
                noNativeProp: !nested.hasAttribute("count"),
              };
            }
            // Compiled rows are their element; live keeps item markers around each (owner decision 2a).
            const markup = (box: Element): string => {
              const template = document.createElement("template");
              template.innerHTML = box.innerHTML.replaceAll(/<!--html-next:item-(?:start|end)-->/g, "");
              for (const element of template.content.querySelectorAll("*")) {
                const attributes = Array.from(element.attributes).sort((left, right) => left.name.localeCompare(right.name));
                for (const attribute of attributes) element.removeAttribute(attribute.name);
                for (const attribute of attributes) element.setAttribute(attribute.name, attribute.value);
              }
              return template.innerHTML;
            };
            const after = { server: inspect(server), client: inspect(client), html: [markup(server), markup(client)] };
            const namedHosts = root.getAttribute("component")?.split(" ").includes("ssr-delegate") ? {
              distinct: runtime.getComponentHost(root, "ssr-delegate") !== runtime.getComponentHost(root, "ssr-counter"),
              owner: Object.keys(runtime.getComponentHost(root, "ssr-delegate")!.state),
              count: runtime.getComponentHost(root, "ssr-counter")!.state.count,
              missing: runtime.getComponentHost(root, "ssr-missing") === undefined,
            } : null;
            const rowKept = retained === null || Array.from(server.querySelectorAll("li")).includes(retained);
            if (root instanceof HTMLInputElement) {
              root.value = "next";
              root.dispatchEvent(new Event("input", { bubbles: true }));
            }
            await Promise.resolve();
            return { initial, identity, metadataRemoved, control, after, rowKept, parentBindings, namedHosts,
              editedState: root instanceof HTMLInputElement ? runtime.getComponentHost(root)?.state.text : null };
          }, { definitionJSON: JSON.stringify(definitions), stateJSON: JSON.stringify(fixture.state),
            earlierPass: "earlierPass" in fixture ? fixture.earlierPass : undefined, compiled: mode === "compiled" });
          assert.deepEqual(result.initial.server, result.initial.client);
          assert.equal(result.identity, true, "hydrate existing nodes in place");
          assert.equal(result.metadataRemoved, true);
          assert.deepEqual(result.after.server, result.after.client);
          assert.deepEqual(result.after.html[0], result.after.html[1]);
          assert.equal(result.rowKept, true);
          if (fixture.name.includes("delegated roots")) assert.deepEqual(result.namedHosts, { distinct: true, owner: [], count: 1, missing: true });
          if (fixture.name.startsWith("parent bindings")) {
            assert.deepEqual(result.parentBindings, { tag: "a", count: "7", expanded: "true", active: true,
              opacity: "0.5", refFollowsRoot: true, projectionKept: true, noNativeProp: true });
          }
          if (fixture.name.startsWith("whitespace")) {
            assert.match(result.after.html[0]!, /<strong>Package:<\/strong> <code>x<\/code>  and <em>a<\/em>\n {6}<em>b<\/em>/);
            assert.match(result.after.html[0]!, /<b>1<\/b> {2}<b>2<\/b>\n {4}(?:<!--[^>]*-->)*<i>c<\/i> (?:<!--[^>]*-->)*<i>a<\/i> /);
          }
          if (fixture.name.includes("controls")) {
            assert.deepEqual(result.control, { value: "edited before hydration", defaultValue: "authored", focused: true, selection: [2, 6] });
            assert.equal(result.editedState, "next");
          }
        } finally { await browser.close(); }
      });
    }

    it(`${engine} keeps a closed slot's <template slot> lazy from Node output through hydration`, async () => {
      const rendered = await renderComponents('<ssr-lazy-page id="subject"></ssr-lazy-page>',
        { definitions, state: { "#subject": { label: "server" } } });
      // The source is inert inside the carrier; no element exists in the rendered document yet.
      assert.ok(rendered.html.includes('<template carrier="ssr-lazy-toggle"><template slot="details"><img alt="" src="https://assets.example/lazy.png"><b $value="$label"></b></template></template>'), rendered.html);
      const browser = await browserType.launch({ headless: true });
      try {
        const page = await browser.newPage();
        const requests: string[] = [];
        await page.route("https://assets.example/**", async (route) => {
          requests.push(new URL(route.request().url()).pathname);
          await route.fulfill({ status: 200, contentType: "image/png", body: "" });
        });
        await page.setContent(`<main>${rendered.html}</main>`);
        assert.equal(await page.locator("img, b").count(), 0);
        assert.deepEqual(requests, []);
        await page.addScriptTag({ path: bundle });
        const read = (): Promise<unknown> => page.evaluate(() => {
          const runtime = (window as unknown as { HtmlRuntime: {
            getComponentHost(element: Element): { slots: Record<string, readonly Element[]> } | undefined;
          } }).HtmlRuntime;
          const toggle = runtime.getComponentHost(document.querySelector('[component~="ssr-lazy-toggle"]')!)!;
          return { detail: document.querySelector("b")?.textContent ?? null, img: document.querySelectorAll("img").length,
            templates: document.querySelectorAll("main template").length, details: toggle.slots.details!.map((element) => element.localName) };
        });
        await page.evaluate((definitionJSON) => {
          const runtime = (window as unknown as { HtmlRuntime: {
            registerComponentDefinitions(definitions: unknown[]): void; lowerDocument(): number;
          } }).HtmlRuntime;
          runtime.registerComponentDefinitions(JSON.parse(definitionJSON) as unknown[]);
          runtime.lowerDocument();
        }, JSON.stringify(definitions));
        assert.deepEqual(await read(), { detail: null, img: 0, templates: 0, details: [] });
        const lazy = page.waitForRequest("https://assets.example/lazy.png");
        await page.click("button");
        await page.waitForSelector("b");
        await lazy;
        // Opening renders the template with the consumer's hydrated state.
        assert.deepEqual(await read(), { detail: "server", img: 1, templates: 0, details: ["img", "b"] });
        assert.deepEqual(requests, ["/lazy.png"]);
      } finally { await browser.close(); }
    });

    it(`${engine} carries a fresh rendering's props onto a kept instance without resetting its state`, async () => {
      const first = await renderComponents('<ssr-counter id="subject" label="First">World</ssr-counter>', { definitions });
      const [second, implicit] = await Promise.all(['<ssr-counter id="subject" label="Second">Other</ssr-counter>',
        '<ssr-counter id="subject">Other</ssr-counter>'].map(async (html) => (await renderComponents(html, { definitions })).html));
      const reset = (await renderComponents('<ssr-counter id="subject">Other</ssr-counter>', { definitions, props: { "#subject": { label: null } } })).html;
      const browser = await browserType.launch({ headless: true });
      try {
        const page = await browser.newPage();
        await page.setContent(`<main>${first.html}</main>`);
        await page.addScriptTag({ path: bundle });
        const result = await page.evaluate(async ({ definitionJSON, renderings }) => {
          const runtime = (window as unknown as { HtmlRuntime: {
            registerComponentDefinitions(definitions: unknown[]): void; lowerDocument(): number;
            adoptRenderedProps(element: Element, rendered: Element): void;
            getComponentHost(element: Element): unknown;
            componentInputs(host: unknown): { supplied(name: string): boolean };
          } }).HtmlRuntime;
          runtime.registerComponentDefinitions(JSON.parse(definitionJSON) as unknown[]);
          runtime.lowerDocument();
          const root = document.querySelector("#subject")!;
          root.querySelector("button")!.click();
          await new Promise((resolve) => setTimeout(resolve, 0));
          const read = () => ({ label: root.getAttribute("data-label"), count: root.querySelector("span")!.textContent,
            open: root.querySelector("aside") !== null, projected: root.querySelector("p")!.textContent, kept: document.querySelector("#subject") === root,
            supplied: runtime.componentInputs(runtime.getComponentHost(root)).supplied("label") });
          const adopt = async (html: string) => {
            const template = document.createElement("template");
            template.innerHTML = html;
            runtime.adoptRenderedProps(root, template.content.querySelector("#subject")!);
            await new Promise((resolve) => setTimeout(resolve, 0));
            return read();
          };
          return { before: read(), second: await adopt(renderings[0]!), reset: await adopt(renderings[2]!), implicit: await adopt(renderings[1]!),
            unrecorded: (() => { try { runtime.adoptRenderedProps(root, document.createElement("section")); return "adopted"; } catch (error) { return String(error); } })() };
        }, { definitionJSON: JSON.stringify(definitions), renderings: [second, implicit, reset] });
        // Props follow the new rendering; state, slot content, and the root itself stay.
        assert.deepEqual(result.before, { label: "First", count: "1", open: true, projected: "Hello World!", kept: true, supplied: true });
        assert.deepEqual(result.second, { ...result.before, label: "Second" });
        assert.deepEqual(result.reset, { ...result.before, label: "Visits" });
        assert.deepEqual(result.implicit, { ...result.before, label: "Visits", supplied: false });
        assert.match(result.unrecorded, /HR005/);
      } finally { await browser.close(); }
    });

    it(`${engine} replaces a kept instance's projected node in its slot, styles, and rendered form`, async () => {
      const rendered = await renderComponents('<ssr-counter id="subject"><b slot="title">T</b>world<i slot="extra">Shown</i></ssr-counter>',
        { definitions, state: { "#subject": { open: true } } });
      const browser = await browserType.launch({ headless: true });
      try {
        const page = await browser.newPage();
        await page.setContent(`<main><p id="loose">Loose</p>${rendered.html}</main>`);
        await page.addScriptTag({ path: bundle });
        const result = await page.evaluate(async (definitionJSON) => {
          const runtime = (window as unknown as { HtmlRuntime: {
            registerComponentDefinitions(definitions: unknown[]): void; lowerDocument(): number; serializeRenderedForm(element: Element): string;
            replaceProjectedNode(current: ChildNode, next: ChildNode): void;
            getComponentHost(element: Element): { state: Record<string, unknown>; slots: Record<string, readonly Element[]> } | undefined;
          } }).HtmlRuntime;
          runtime.registerComponentDefinitions(JSON.parse(definitionJSON) as unknown[]);
          runtime.lowerDocument();
          const root = document.querySelector("#subject")!;
          const host = runtime.getComponentHost(root)!;
          const element = (html: string) => { const template = document.createElement("template"); template.innerHTML = html; return template.content.firstElementChild!; };
          const title = element('<strong slot="title">New title</strong>');
          const extra = element('<em slot="extra">New extra</em>');
          const before = root.querySelector("b")!.hasAttribute("data-slotted");
          runtime.replaceProjectedNode(root.querySelector("b")!, title);
          runtime.replaceProjectedNode(root.querySelector("i")!, extra);
          // The conditional slot renders its new node again.
          host.state.open = false;
          await new Promise((resolve) => setTimeout(resolve, 0));
          const closed = root.querySelector("aside");
          host.state.open = true;
          await new Promise((resolve) => setTimeout(resolve, 0));
          const loose = element('<p id="loose">Replaced</p>');
          runtime.replaceProjectedNode(document.querySelector("#loose")!, loose);
          return { before, slotted: [title.hasAttribute("data-slotted"), extra.hasAttribute("data-slotted")],
            slots: [host.slots.title!.map((node) => node.outerHTML), host.slots.extra!.map((node) => node.localName)],
            closed, reopened: root.querySelector("aside")?.innerHTML.replace(/<!--.*?-->|<\?.*?>/g, ""),
            serialized: runtime.serializeRenderedForm(root).match(/<(?:b|i|strong|em)\b/g), loose: document.querySelector("#loose")!.textContent };
        }, JSON.stringify(definitions));
        assert.deepEqual(result, { before: true, slotted: [true, true],
          slots: [['<strong slot="title" data-slotted="">New title</strong>'], ["em"]], closed: null,
          reopened: '<em slot="extra" data-slotted="">New extra</em>', serialized: ["<strong", "<em"], loose: "Replaced" });
      } finally { await browser.close(); }
    });
  }
});
