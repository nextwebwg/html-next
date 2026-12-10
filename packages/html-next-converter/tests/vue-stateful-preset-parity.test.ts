import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, it } from "vitest";
import { compileScript, compileTemplate, parse } from "@vue/compiler-sfc";
import { build, type BuildOptions } from "esbuild";
import { chromium, firefox, webkit } from "playwright";

import { borrowedChildAuthor, borrowedChildSource } from "../../html-next/tests/fixtures/accepted-child-lineage.js";
import { launchParityBrowser } from "../../html-next/tests/pixel-parity.js";
import { convertComponents } from "../src/index.js";

const source = borrowedChildSource
  .replace('<template component="x-preset">', '<template component="x-preset" controller="./preset.js">')
  .replace('<template component="x-list">', '<template component="x-list" controller="./list.js">')
  .replace('<prop name="label" type="string">Label.</prop>', '<prop name="label" type="string">Label.</prop><state name="local" type="boolean" value="false"></state>')
  .replace('from:field="$label"', `from:field="$local ? $label : 'state-selected'"`)
  .replace('<em slot="detail">Preset detail</em>', `<em slot="detail">{$local ? 'Active' : 'Initial'}</em>`)
  + "\n" + borrowedChildAuthor
    .replace('<state name="label"', '<state name="shown" type="boolean" value="true"></state><state name="label"')
    .replace('</handler></defs>', '</handler><handler name="toggle"><set name="shown" expr:value="not $shown"></set></handler></defs>')
    .replace('>Change</button>', '>Change</button><button type="button" on:click="toggle">Toggle</button>')
    .replace('<x-preset from:label', '<x-preset $if="$shown" from:label');
const nodeModules = new URL("../node_modules", import.meta.url).pathname;
const presetController = `export default function (host) {
  window.presetConnections.push(host);
  return () => window.presetDisconnections.push(host);
}`;
const listController = "export default function (host) { window.listHost = host; }";

for (const mode of ["application", "library"] as const) {
  describe.skipIf(process.env.HTMLNEXT_TARGET_TEST !== "1")(`Vue ${mode} stateful accepted preset`, () => {
    let directory = "", browserBundle = "";
    let server: (authored: boolean) => Promise<string>;

    beforeAll(async () => {
      directory = await mkdtemp(join(tmpdir(), "html-next-vue-preset-"));
      await symlink(nodeModules, join(directory, "node_modules"), "dir");
      await writeFile(join(directory, "components.html"), source);
      await writeFile(join(directory, "preset.js"), presetController);
      await writeFile(join(directory, "list.js"), listController);
      const out = join(directory, "out");
      const manifest = await convertComponents({ mode, target: "vue", root: directory, outDirectory: out, entries: ["components.html"] });
      await writeFile(join(directory, "tsconfig.json"), JSON.stringify({
        compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler", strict: true, exactOptionalPropertyTypes: true, skipLibCheck: true,
          noEmit: true, allowImportingTsExtensions: true, lib: ["ES2022", "DOM", "DOM.Iterable"] },
        files: manifest.components.map(component => join(out, component.artifact)),
      }));
      await new Promise<void>((done, fail) => execFile(join(nodeModules, ".bin/vue-tsc"), ["-p", join(directory, "tsconfig.json")],
        { cwd: directory }, (error, stdout) => error === null ? done() : fail(new Error(stdout || String(error)))));
      for (const component of manifest.components) {
        const file = join(out, component.artifact);
        const { descriptor, errors } = parse(await readFile(file, "utf8"), { filename: file });
        assert.deepEqual(errors, []);
        const id = component.tag;
        const client = compileScript(descriptor, { id, inlineTemplate: true });
        await writeFile(file.replace(/\.vue$/, ".ts"), client.content);
        const script = compileScript(descriptor, { id });
        const template = compileTemplate({ id, filename: file, source: descriptor.template!.content, ssr: true, ssrCssVars: [],
          compilerOptions: { bindingMetadata: script.bindings ?? {} } });
        assert.deepEqual(template.errors, []);
        await writeFile(file.replace(/\.vue$/, ".ssr.ts"), `${script.content.replace("export default", "const Component =")}
${template.code}
export default Object.assign(Component, { ssrRender });`);
      }
      const view = `import { createApp, createSSRApp, defineComponent, h, ref } from "vue";
import { XPage, XList, XColumn, XPreset } from ${JSON.stringify(join(out, manifest.output.entry))};
function app(authored) {
  if (authored) return XPage;
  return defineComponent({ setup() {
    const label = ref("resolved");
    const shown = ref(true);
    return () => h("main", [
      h("button", { type: "button", onClick: () => label.value = "changed" }, "Change"),
      h("button", { type: "button", onClick: () => shown.value = !shown.value }, "Toggle"),
      h(XList, {}, {
        default: () => [
          h(XColumn, { field: "direct" }),
          shown.value ? h(XPreset, { key: "live", label: label.value }) : null,
          h(XPreset, { label: "spare" }),
          h(XColumn, { field: "conditional" }),
        ],
        footer: () => h("div", "Footer"),
      }),
    ]);
  } });
}`;
      const options = (contents: string, suffix: string): BuildOptions => ({
        bundle: true, stdin: { contents, resolveDir: directory, loader: "ts" }, nodePaths: [nodeModules], loader: { ".css": "empty" },
        plugins: [{ name: "compiled-vue-sfc", setup(plugin) {
          plugin.onResolve({ filter: /\.vue$/ }, args => ({ path: resolve(args.resolveDir, args.path.replace(/\.vue$/, suffix)) }));
        } }],
      });
      const rendered = await build({
        ...options(`${view}
import { renderToString } from "@vue/server-renderer";
export const server = (authored) => renderToString(createSSRApp(app(authored)));`, ".ssr.ts"),
        format: "esm", platform: "node", write: false,
      });
      ({ server } = await import(`data:text/javascript;base64,${Buffer.from(rendered.outputFiles[0]!.text).toString("base64")}`) as { server: typeof server });
      browserBundle = join(directory, "browser.js");
      await build({
        ...options(`${view}
const mount = document.querySelector("#mount");
(mount.hasChildNodes() ? createSSRApp : createApp)(app(window.authored)).mount(mount);`, ".ts"),
        format: "iife", platform: "browser", outfile: browserBundle,
      });
    });

    afterAll(async () => { if (directory !== "") await rm(directory, { recursive: true, force: true }); });

    it("SSR resolves the preset locally for authored markup and the public Vue consumer", async () => {
      for (const authored of [true, false]) {
        const html = await server(authored);
        const output = html.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><");
        const count = authored ? 1 : 2;
        assert.equal(output.match(/<li>state-selected<em[^>]*>Initial<\/em><\/li>/g)?.length, count);
        assert.equal(output.match(/<strong[^>]*>state-selected<input[^>]*value="Preset default"[^>]*><\/strong>/g)?.length, count);
        assert.equal(output.match(/<em\b/g)?.length, count);
        assert.match(output, /<footer><div(?: [^>]*)?>Footer<\/div><\/footer>/);
      }
    });

    for (const [engine, browserType] of [["Chromium", chromium], ["Firefox", firefox], ["WebKit", webkit]] as const) {
      it(`${engine} retains the accepted entry and edited input through real preset updates`, async () => {
        const browser = await launchParityBrowser(browserType);
        try {
          for (const authored of [true, false]) for (const hydrate of [true, false]) {
            const page = await browser.newPage();
            page.setDefaultTimeout(5_000);
            const problems: string[] = [];
            page.on("pageerror", error => problems.push(error.message));
            page.on("console", message => {
              if (message.type() === "error" || message.type() === "warning" && !message.text().startsWith("Feature flags ")) problems.push(message.text());
            });
            try {
              await page.setContent(`<div id="mount">${hydrate ? await server(authored) : ""}</div>`);
              const count = authored ? 1 : 2;
              const item = page.locator("li").nth(1);
              const field = page.locator("strong input").first();
              await page.evaluate(`Object.assign(window, { authored: ${authored}, presetConnections: [], presetDisconnections: [],
                serverInput: document.querySelector('strong input') }); if (window.serverInput) window.serverInput.value = 'before hydration';`);
              await page.addScriptTag({ path: browserBundle });
              await page.waitForFunction(`window.presetConnections.length === ${count} && window.listHost?.state.columns.length === ${count + 2}`);
              assert.equal(await item.textContent(), "state-selectedInitial");
              await page.evaluate(`Object.assign(window, { originalEntry: window.listHost.state.columns[1],
                originalInput: document.querySelector('strong input'), firstPreset: window.presetConnections[0] });`);
              if (hydrate) assert.equal(await page.evaluate(`window.originalInput === window.serverInput && window.originalInput.value === 'before hydration'`), true);
              await field.fill("Edited");
              await page.evaluate("window.firstPreset.state.local = true");
              await page.waitForFunction("document.querySelectorAll('li')[1]?.textContent === 'resolvedActive'");
              assert.equal(await page.evaluate("window.listHost.state.columns[1] === window.originalEntry && window.firstPreset.root.textContent === 'resolved'"), true);
              await page.getByRole("button", { name: "Change" }).click();
              await page.waitForFunction("document.querySelectorAll('li')[1]?.textContent === 'changedActive'");
              assert.equal(await item.locator("em").textContent(), "Active");
              assert.equal(await page.locator("strong em").count(), 0);
              if (!authored) assert.equal(await page.locator("li").nth(2).textContent(), "state-selectedInitial");
              assert.equal(await page.evaluate(`window.listHost.state.columns[1] === window.originalEntry && window.originalEntry.field === 'changed' &&
                window.firstPreset.root.textContent === 'changed' && window.originalInput === document.querySelector('strong input') &&
                window.originalInput.value === 'Edited' && window.presetDisconnections.length === 0`), true);

              await page.getByRole("button", { name: "Toggle" }).click();
              await page.waitForFunction(`window.presetDisconnections.length === 1 && window.listHost.state.columns.length === ${count + 1}`);
              assert.equal(await page.locator("strong input").count(), count - 1);
              assert.equal(await page.locator("li em").count(), count - 1);
              assert.equal(await page.evaluate("window.presetDisconnections[0] === window.firstPreset && !window.originalInput.isConnected"), true);

              await page.getByRole("button", { name: "Toggle" }).click();
              await page.waitForFunction(`window.presetConnections.length === ${count + 1} && window.listHost.state.columns[1]?.field === 'state-selected'`);
              assert.equal(await field.inputValue(), "Preset default");
              assert.equal(await page.locator("li em, strong em").count(), count);
              assert.equal(await page.evaluate("window.listHost.state.columns[1] !== window.originalEntry && window.presetConnections.at(-1).state.local === false"), true);
              assert.deepEqual(problems, []);
            } finally { await page.close(); }
          }
        } finally { await browser.close(); }
      });
    }
  });
}
