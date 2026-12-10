import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, type BuildOptions } from "esbuild";
import { chromium, firefox, webkit } from "playwright";
import { afterAll, beforeAll, describe, it } from "vitest";

import { borrowedChildAuthor, borrowedChildSource } from "../../html-next/tests/fixtures/accepted-child-lineage.js";
import { launchParityBrowser } from "../../html-next/tests/pixel-parity.js";
import { convertComponents } from "../src/index.js";

const seeds = [
  { name: "literal boolean", declaration: '<state name="local" type="boolean" value="false"></state>',
    field: "$local ? $label : 'state-selected'", active: "$local", edit: "local = true",
    first: "state-selected", after: "changed", remount: "state-selected" },
  { name: "synchronous from", declaration: '<state name="prepared" type="string" from="$label"></state>',
    field: "$prepared", active: "$prepared = 'Local'", edit: "prepared = 'Local'",
    first: "resolved", after: "Local", remount: "changed" },
  { name: "structured literal", declaration: `<state name="prepared" type="object({ label: string, offset: number })" value="{ label: 'resolved', offset: -1 }"></state>`,
    field: "$prepared.label", active: "$prepared.label = 'Local'", edit: "prepared.label = 'Local'",
    first: "resolved", after: "Local", remount: "resolved" },
] as const;

const source = (seed: (typeof seeds)[number]): string => borrowedChildSource
  .replace('<template component="x-preset">', '<template component="x-preset" controller="./preset.js">')
  .replace('<template component="x-list">', '<template component="x-list" controller="./list.js">')
  .replace('<prop name="label" type="string">Label.</prop>', `<prop name="label" type="string">Label.</prop>${seed.declaration}`)
  .replace('from:field="$label"', `from:field="${seed.field}"`)
  .replace('<em slot="detail">Preset detail</em>', `<em slot="detail" from:title="${seed.active} ? 'Active' : 'Initial'">Preset detail</em>`)
  + "\n" + borrowedChildAuthor
    .replace('<state name="label"', '<state name="shown" type="boolean" value="true"></state><state name="label"')
    .replace('</handler></defs>', '</handler><handler name="toggle"><set name="shown" expr:value="not $shown"></set></handler></defs>')
    .replace('>Change</button>', '>Change</button><button type="button" on:click="toggle">Toggle</button>')
    .replace('<x-preset from:label', '<x-preset $if="$shown" from:label');

const presetController = `export default function (host) {
  const record = { host, root: host.root };
  window.presetConnections.push(record);
  return () => window.presetDisconnections.push(record);
}`;
const listController = `export default function (host) {
  window.listHost = host;
}`;

const nodeModules = fileURLToPath(new URL("../node_modules", import.meta.url));
const require = createRequire(import.meta.url);

for (const seed of seeds) for (const target of ["react", "preact"] as const) for (const mode of ["application", "library"] as const) {
  describe.skipIf(process.env.HTMLNEXT_TARGET_TEST !== "1")(`${target} ${mode} seeded preset (${seed.name})`, () => {
    let directory = "", bundle = "";
    let server: (authored: boolean) => string;
    beforeAll(async () => {
      directory = await mkdtemp(join(tmpdir(), "html-next-preset-state-"));
      await writeFile(join(directory, "case.html"), source(seed));
      await writeFile(join(directory, "preset.js"), presetController);
      await writeFile(join(directory, "list.js"), listController);
      const output = join(directory, "out");
      const manifest = await convertComponents({ mode, target, root: directory, outDirectory: output, entries: ["case.html"] });
      const components = JSON.stringify(join(output, manifest.output.entry));
      const react = target === "react" ? "react" : "preact/compat";
      const jsx = target === "preact" ? { jsxImportSource: "preact" } : {};
      const view = `import { useState, useEffect, Suspense${target === "react" ? ", startTransition, use" : ""} } from "${react}";
${target === "react" ? 'import { flushSync } from "react-dom";' : ""}
import { XPage, XList, XPreset, XColumn } from ${components};
export function App({ authored }) {
  const [kind, setKind] = useState("normal");
  const [label, setLabel] = useState("resolved");
  useEffect(() => {
    window.setKind = setKind;
    ${target === "react" ? 'window.abandon = (next = "pending") => startTransition(() => setKind(next));\n    window.cancelPending = () => flushSync(() => setKind("normal"));' : ""}
  }, []);
  if (kind === "hidden") return null;
  if (authored && kind === "normal") return <XPage />;
  return <Suspense fallback={<p>Pending</p>}><main><button onClick={() => setLabel("changed")}>Change</button><XList slots={{ footer: <div>Footer</div> }}>
    <XColumn field="direct" />
    {kind !== "removed" && <XPreset key={kind === "pending" ? "discarded" : "live"} label={kind.startsWith("pending") ? "discarded" : label} />}
    <XColumn field="conditional" />
  </XList></main>${target === "react" ? '{kind.startsWith("pending") && <Pending />}' : ""}</Suspense>;
}
${target === "react" ? 'const never = new Promise(() => {});\nfunction Pending() { window.attempts++; use(never); return null; }' : ""}`;
      const shared: BuildOptions = { bundle: true, jsx: "automatic", ...jsx, loader: { ".css": "empty" }, nodePaths: [nodeModules] };
      const buildSource = (contents: string) => ({ contents, loader: "tsx" as const, resolveDir: directory });
      bundle = join(directory, "browser.js");
      await build({ ...shared, stdin: buildSource(`${view}
import { createRoot, hydrateRoot } from "${target === "react" ? "react-dom/client" : "preact/compat/client"}";
const mount = document.querySelector("#mount");
const tree = <App authored={window.authored} />;
if (mount.hasChildNodes()) hydrateRoot(mount, tree);
else createRoot(mount).render(tree);`), platform: "browser", format: "iife", outfile: bundle, target: ["es2022"] });
      const rendered = await build({ ...shared, stdin: buildSource(`${view}
import { renderToString } from "${target === "react" ? "react-dom/server" : "preact-render-to-string"}";
export function server(authored) { return renderToString(<App authored={authored} />); }`), platform: "node", format: "cjs", write: false, packages: "external" });
      const module = { exports: {} as { server: typeof server } };
      new Function("require", "module", "exports", rendered.outputFiles[0]!.text)(require, module, module.exports);
      server = module.exports.server;
    });
    afterAll(async () => { if (directory !== "") await rm(directory, { recursive: true, force: true }); });

    it("SSR resolves the accepted entry and places both slots on their first read", () => {
      for (const authored of [true, false]) {
        const output = server(authored).replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><");
        assert.match(output, new RegExp(`<li>${seed.first}<em[^>]*title="Initial"[^>]*>Preset detail</em></li>`));
        assert.match(output, new RegExp(`<strong[^>]*>${seed.first}<input[^>]*value="Preset default"[^>]*></strong>`, "i"));
        assert.match(output, /<footer><div[^>]*>Footer<\/div><\/footer>/);
      }
    });

    for (const [engine, browserType] of [["Chromium", chromium], ["Firefox", firefox], ["WebKit", webkit]] as const) {
      it(`${engine} commits real preset updates without replacing its accepted entry`, async () => {
        const browser = await launchParityBrowser(browserType);
        try {
          for (const authored of [true, false]) for (const hydrate of [true, false]) {
            const page = await browser.newPage();
            const errors: string[] = [];
            page.on("pageerror", (error) => errors.push(error.message));
            page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning" && message.text().includes("HR007")) errors.push(message.text()); });
            try {
              await page.setContent(`<div id="mount">${hydrate ? server(authored) : ""}</div>`);
              const item = page.locator("li").nth(1);
              if (hydrate) {
                assert.equal(await item.textContent(), `${seed.first}Preset detail`);
                assert.equal(await item.locator("em").getAttribute("title"), "Initial");
              }
              await page.evaluate(`Object.assign(window, { authored: ${authored}, presetConnections: [], presetDisconnections: [], attempts: 0,
                serverInput: document.querySelector('strong input') });
                if (window.serverInput) window.serverInput.value = 'before hydration';`);
              await page.addScriptTag({ path: bundle });
              await page.waitForFunction(`window.presetConnections.length === 1 && window.listHost?.state.columns.length === 3 && window.setKind`);
              await page.evaluate(`Object.assign(window, { originalEntry: window.listHost.state.columns[1], originalRoot: window.presetConnections[0].root,
                originalInput: document.querySelector('strong input') })`);
              if (hydrate) assert.equal(await page.evaluate(`window.originalInput === window.serverInput && window.originalInput.value === 'before hydration'`), true);
              await page.locator("strong input").fill("edited");
              await page.getByRole("button", { name: "Change" }).click();
              assert.equal(await item.textContent(), `${seed.first}Preset detail`);
              await page.waitForFunction(`window.presetConnections[0].host.props.label.value === 'changed'`);
              await page.evaluate(`window.presetConnections[0].host.state.${seed.edit}`);
              await page.waitForFunction(`document.querySelectorAll('li')[1]?.textContent === ${JSON.stringify(`${seed.after}Preset detail`)}`);
              assert.equal(await item.locator("em").getAttribute("title"), "Active");
              assert.equal(await page.locator("strong em").count(), 0);
              assert.equal(await page.evaluate(`window.listHost.state.columns[1] === window.originalEntry &&
                window.originalEntry.field === ${JSON.stringify(seed.after)} && window.originalRoot.textContent === ${JSON.stringify(seed.after)} &&
                window.originalInput === document.querySelector('strong input') && window.originalInput.value === 'edited'`), true);
              if (!authored && target === "react") for (const pending of ["pending", "pending-props"]) {
                const attempts = await page.evaluate(`window.attempts`);
                await page.evaluate(`window.abandon(${JSON.stringify(pending)})`);
                await page.waitForFunction(`window.attempts > ${attempts}`);
                assert.equal(await item.textContent(), `${seed.after}Preset detail`);
                assert.equal(await page.evaluate(`window.presetConnections.length === 1 && window.presetDisconnections.length === 0`), true);
                assert.equal(await page.evaluate(`window.listHost.state.columns[1] === window.originalEntry && window.originalEntry.field === ${JSON.stringify(seed.after)}`), true);
                await page.evaluate(`window.cancelPending()`);
              }
              if (authored) await page.getByRole("button", { name: "Toggle" }).click();
              else await page.evaluate(`window.setKind('removed')`);
              await page.waitForFunction(`window.presetDisconnections.length === 1 && !document.querySelector('strong input')`);
              assert.equal(await page.evaluate(`window.listHost.state.columns.length`), 2);
              assert.equal(await page.evaluate(`window.presetDisconnections[0] === window.presetConnections[0] && !window.originalInput.isConnected`), true);
              if (authored) await page.getByRole("button", { name: "Toggle" }).click();
              else await page.evaluate(`window.setKind('normal')`);
              await page.waitForFunction(`window.presetConnections.length === 2 && window.listHost.root.isConnected &&
                document.querySelectorAll('li')[1]?.textContent === ${JSON.stringify(`${seed.remount}Preset detail`)}`);
              assert.equal(await page.evaluate(`window.listHost.state.columns[1] !== window.originalEntry`), true);
              assert.equal(await page.locator("strong input").inputValue(), "Preset default");
              assert.deepEqual(errors, []);
            } finally { await page.close(); }
          }
        } finally { await browser.close(); }
      });
    }
  });
}
