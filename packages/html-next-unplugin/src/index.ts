import { createHash } from "node:crypto";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";

import {
  generateComponent,
  analyzeClientPlan,
  preparedModuleRevision,
  GENERATOR_VERSION,
  collectSharedStylesheets,
  compileComponentGraphStyleAssetsForBuild,
  normalizeConversionStyleIdentities,
  getDiagnosticLocation,
  withDiagnosticLocation,
  expandComponentEntries,
  HtmlDiagnosticError,
  HtmlDiagnosticAggregateError,
  recoverDiagnostic,
  loadNodeComponents,
  writeHostDeclarations,
  type ComponentGraph,
  type HtmlDiagnostic,
  type DiagnosticLocation,
  type ComponentDefinition,
  type ClientPlan,
  type GeneratedArtifact,
  type ComponentGraphNode,
  type ElementNode,
  type TemplateNode,
  LANGUAGE_EXTENSIONS,
} from "@nextwebwg/html-next";
import {
  checkConversion,
  FrameworkConversionError,
  FrameworkDuplicateEntryError,
  FrameworkOutputCollisionError,
  FrameworkTargetVersionError,
  type CheckConversionOptions,
} from "@nextwebwg/html-next-converter";
import { createUnplugin } from "unplugin";
import { frameworkVitePlugin, type FrameworkPluginOptions } from "./framework.js";
import { componentSources, sourcePackages } from "./source-packages.js";
export { syncHtmlNext, type FrameworkPluginOptions, type FrameworkSyncResult } from "./framework.js";
export { formatCheckDiagnostic, type CheckDiagnosticFormatOptions } from "./diagnostic-format.js";

export const componentsModule = "virtual:html-next/components";
export const supportModule = "virtual:html-next/support";
/** Server preparation for native factories generated from the same component graph. */
export const preparationModule = "virtual:html-next/prepare";
/** Closed-graph adoption entry for server output. Requires `hydrate: true`. */
export const hydrationModule = "virtual:html-next/hydrate";
const resolvedComponentsModule = "\0html-next:components";
const resolvedSupportModule = "\0html-next:support";
const resolvedPreparationModule = "\0html-next:prepare";
const resolvedHydrationModule = "\0html-next:hydrate";
const resolvedPackagePrefix = "\0html-next:package:";
const publicComponentPrefix = `${componentsModule}/`;
const resolvedPublicComponentPrefix = "\0html-next:public-component:";
const componentPrefix = "html-next:component:";
const resolvedComponentPrefix = `\0${componentPrefix}`;
const stylePrefix = "html-next:style:";
const resolvedStylePrefix = `\0${stylePrefix}`;

export interface HtmlNextNativePluginOptions {
  /** Local entries; installed HTML source folders are discovered automatically. */
  readonly entries?: readonly string[];
  readonly root?: string;
  readonly manifestFile?: string | false;
  readonly mode?: "application" | "library";
  /** Generate native factories that can adopt an existing server-rendered root. */
  readonly hydrate?: boolean;
  /** Additional browser capabilities that templates alone cannot reveal. */
  readonly client?: {
    readonly creationRoots?: readonly string[] | "all";
    readonly publicRoots?: readonly string[] | "all";
  };
  readonly dynamicBoundaries?: readonly HtmlNextDynamicBoundary[];
  /** Optional language extensions to build, such as `"transitions"`. Each is off until listed. */
  readonly extensions?: readonly string[];
  /**
   * Publish every state to `<context>` readers, including readers outside this build. Without it,
   * a component publishes its state only when a component in the build reads it.
   */
  readonly publicState?: boolean;
}

export type HtmlNextPluginOptions = HtmlNextNativePluginOptions | FrameworkPluginOptions;

export interface HtmlNextDynamicBoundary {
  readonly tag: string;
  readonly strategy: "external-custom-element";
}

/** Build-time styles and source identities consumed by server renderers. */
export interface HtmlNextServerAssets {
  readonly version: 1;
  readonly hydrate: boolean;
  readonly hasStyles: boolean;
  readonly sources: readonly { readonly source: string; readonly kind: "component" | "stylesheet"; readonly sha256: string }[];
  readonly stateNames: Readonly<Record<string, readonly string[]>>;
  readonly stylesheets: readonly string[];
  readonly preparedModules: readonly { readonly tag: string; readonly source: string }[];
}

export interface HtmlNextBuildManifest {
  readonly server: HtmlNextServerAssets;
  readonly mode: "native-application-or-library-build";
  readonly delivery: "application" | "library";
  readonly client: ClientPlan & { readonly module: typeof hydrationModule };
  readonly entries: readonly string[];
  readonly publicEntries: readonly {
    readonly name: string;
    readonly tag: string;
    readonly source: string;
    readonly module: string;
  }[];
  readonly components: readonly {
    readonly name: string;
    readonly tag: string;
    readonly source: string;
    readonly dependencies: readonly string[];
    readonly capabilities: readonly string[];
  }[];
  readonly capabilities: readonly string[];
  readonly supportImports: readonly string[];
  readonly support: {
    readonly module: typeof supportModule;
    readonly imports: readonly string[];
    readonly capabilities: readonly string[];
  };
  readonly dynamicBoundaries: readonly {
    readonly tag: string;
    readonly strategy: "external-custom-element";
    readonly usedBy: readonly string[];
  }[];
}

interface CompiledGraph {
  readonly entry: string;
  readonly packages: ReadonlyMap<string, string>;
  readonly components: ReadonlyMap<string, string>;
  /** Component modules whose package declares them free of side effects. */
  readonly sideEffectFree: ReadonlySet<string>;
  readonly publicComponents: ReadonlyMap<string, string>;
  readonly styles: ReadonlyMap<string, string>;
  readonly support: string;
  readonly preparation: string;
  readonly hydration: string;
  readonly sourceFiles: readonly string[];
  readonly manifest: HtmlNextBuildManifest;
  readonly graph: ComponentGraph;
}

export function componentModule(tag: string): string {
  return `${publicComponentPrefix}${encodeURIComponent(tag)}`;
}

function diagnostic(code: string, message: string, source?: string, location?: DiagnosticLocation): never {
  throw new HtmlDiagnosticError({ code, message, ...(source === undefined ? {} : { source }), ...location });
}

function visitComponentNodes(node: TemplateNode, visit: (node: ElementNode) => void): void {
  if (node.kind === "text") return;
  if (node.kind === "slot") {
    for (const child of node.fallback ?? []) visitComponentNodes(child, visit);
    return;
  }
  if (node.name.includes("-")) visit(node);
  for (const child of node.children) visitComponentNodes(child, visit);
}

function componentId(url: string): string {
  return `${componentPrefix}${encodeURIComponent(url)}.js`;
}

function resolvedComponentId(url: string): string {
  return `\0${componentId(url)}`;
}

function publicComponentId(tag: string): string {
  return `${resolvedPublicComponentPrefix}${encodeURIComponent(tag)}`;
}

function collectInvocationEdges(
  nodes: ReadonlyMap<string, ComponentGraphNode>,
  tags: ReadonlyMap<string, string>,
  dynamicBoundaries: ReadonlyMap<string, HtmlNextDynamicBoundary>,
  report?: (diagnostic: HtmlDiagnostic) => void,
): {
  readonly edges: ReadonlyMap<string, ReadonlyMap<string, string>>;
  readonly dynamicUses: ReadonlyMap<string, ReadonlySet<string>>;
  readonly recursive: boolean;
} {
  const edges = new Map<string, ReadonlyMap<string, string>>();
  const dynamicUses = new Map<string, Set<string>>();
  for (const node of nodes.values()) {
    const invoked = new Map<string, string>();
    visitComponentNodes(node.definition.template, (invocation) => {
      try {
        const tag = invocation.name;
        const boundary = dynamicBoundaries.get(tag);
        if (boundary !== undefined) {
          const uses = dynamicUses.get(tag) ?? new Set<string>();
          uses.add(node.id);
          dynamicUses.set(tag, uses);
          return;
        }
        const target = tags.get(tag);
        // Siblings share their resource scope without materializing every possible sibling edge.
        if (target === undefined || (!node.dependencies.includes(target) && nodes.get(target)?.url !== node.url)) {
          diagnostic(
            "HN001",
            `Component invocation <${tag}> is not a declared static dependency or dynamic boundary.`,
            node.url,
            getDiagnosticLocation(invocation),
          );
        }
        invoked.set(tag, target);
      } catch (error) { recoverDiagnostic(error, report); }
    });
    edges.set(node.id, invoked);
  }

  let recursive = false;
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (url: string): void => {
    if (visited.has(url)) return;
    if (visiting.has(url)) { recursive = true; return; }
    visiting.add(url);
    try {
      for (const target of edges.get(url)?.values() ?? []) {
        try { visit(target); }
        catch (error) { recoverDiagnostic(error, report); }
      }
    } finally { visiting.delete(url); }
    visited.add(url);
  };
  for (const url of nodes.keys()) {
    try { visit(url); }
    catch (error) { recoverDiagnostic(error, report); }
  }

  return { edges, dynamicUses, recursive };
}

function supportSource(imports: ReadonlySet<string>): string {
  const lines: string[] = [];
  // Generated modules import whichever helpers their features use; re-exporting the whole entry
  // keeps every one of them resolvable, and the bundler still drops what nothing imports.
  for (const source of ["@nextwebwg/html-next/generated-runtime", "@nextwebwg/html-next/runtime"]) {
    if (imports.has(source)) lines.push(`export * from ${JSON.stringify(source)};`);
  }
  return lines.length === 0 ? "export {};\n" : `${lines.join("\n")}\n`;
}

function routeSupportImports(module: string, imports: Set<string>): string {
  let routed = module;
  for (const source of [
    "@nextwebwg/html-next/generated-runtime",
    "@nextwebwg/html-next/runtime",
  ]) {
    if (!routed.includes(source)) continue;
    imports.add(source);
    routed = routed.replaceAll(source, supportModule);
  }
  return routed;
}

function visitTemplate(node: TemplateNode, capabilities: Set<string>): void {
  if (node.kind === "slot") {
    capabilities.add(node.name === undefined ? "default-slot" : "named-slots");
    for (const child of node.fallback ?? []) visitTemplate(child, capabilities);
    return;
  }
  if (node.kind === "text") return;
  if (node.flow !== undefined) capabilities.add(node.flow.kind === "each" ? "keyed-lists" : "structural-flow");
  if (node.name.includes("-")) capabilities.add("component-invocations");
  if ((node.events?.length ?? 0) > 0) capabilities.add("event-handlers");
  if (node.ref !== undefined) capabilities.add("refs");
  for (const attribute of node.attributes) {
    if (attribute.kind === "literal") continue;
    capabilities.add(attribute.kind === "directive" ? attribute.name : "bindings");
    if (attribute.kind === "attribute" && attribute.twoWay === true) capabilities.add("two-way-bindings");
  }
  for (const child of node.children) visitTemplate(child, capabilities);
}

function componentCapabilities(definition: ComponentDefinition): readonly string[] {
  const capabilities = new Set<string>(["native-markup"]);
  if (Object.keys(definition.contract.props).length > 0) capabilities.add("props");
  if (definition.css !== "") capabilities.add("scoped-styles");
  if (definition.controller !== undefined) capabilities.add("controllers");
  if (definition.module !== undefined) capabilities.add("modules");
  for (const declaration of definition.declarations ?? []) capabilities.add(declaration.kind);
  if (definition.contract.requests !== undefined) capabilities.add("request");
  if (definition.head !== undefined) capabilities.add("head");
  if (definition.scripts !== undefined) capabilities.add("scripts");
  visitTemplate(definition.template, capabilities);
  return Object.freeze([...capabilities].sort());
}

function displayPath(root: string, url: string): string {
  const path = fileURLToPath(url);
  return relative(root, path).split(sep).join("/");
}

async function compileGraph(options: HtmlNextNativePluginOptions, collectDiagnostics = false,
  resolveStylesheet?: (specifier: string, parentURL: string) => Promise<string | undefined>): Promise<CompiledGraph> {
  const diagnostics: HtmlDiagnostic[] = [];
  const report = collectDiagnostics ? (diagnostic: HtmlDiagnostic): void => { diagnostics.push(diagnostic); } : undefined;
  const root = resolve(options.root ?? process.cwd());
  const installed = await sourcePackages(root);
  const packageEntries = new Map<string, string[]>();
  for (const library of installed) {
    for (const { specifier, source } of library.exports) {
      const files = await componentSources(source, library.directory);
      // Authored JS/TS barrels remain a framework-adapter feature.
      if (files.length > 0) packageEntries.set(specifier, files);
    }
  }
  const delivery = options.mode ?? "application";
  if (delivery !== "application" && delivery !== "library") {
    diagnostic("HN012", `Unknown native build mode \`${String(delivery)}\`.`);
  }
  for (const extension of options.extensions ?? []) {
    if (!LANGUAGE_EXTENSIONS.includes(extension)) {
      diagnostic("HN013", `Unknown language extension \`${extension}\`; the extensions are ${LANGUAGE_EXTENSIONS.map((name) => `\`${name}\``).join(", ")}.`);
    }
  }
  const entries = await expandComponentEntries(root, options.entries ?? []);
  const localURLs = entries.map((entry) => pathToFileURL(resolve(root, entry)).href);
  if (new Set(localURLs).size !== localURLs.length) {
    diagnostic("HN004", "A component entry may be configured only once.");
  }
  const entryURLs = [...new Set([...localURLs, ...[...packageEntries.values()].flat().map((file) => pathToFileURL(file).href)])];
  if (entryURLs.length === 0) throw new Error("HTML Next requires at least one component entry or an installed HTML source package.");
  // An installed package's components are imported, so their page-wide head entries are left out.
  const packageRoots = installed.map((library) => pathToFileURL(`${library.directory}${sep}`).href);
  const sourceRecords = new Map<string, HtmlNextServerAssets["sources"][number]>();
  const readSource = async (url: string, kind: "component" | "stylesheet") => {
    const source = await readFile(fileURLToPath(url), "utf8");
    const record = Object.freeze({ source: displayPath(root, url), kind, sha256: createHash("sha256").update(source).digest("hex") });
    const key = `${kind}:${record.source}`;
    const previous = sourceRecords.get(key);
    if (previous !== undefined && previous.sha256 !== record.sha256) throw new Error(`Source changed during compilation: ${record.source}`);
    sourceRecords.set(key, record);
    return { url, source };
  };
  const graph = await loadNodeComponents(entryURLs, { baseURL: pathToFileURL(`${root}${sep}`).href, collectDiagnostics,
    validateAcceptedChildren: true,
    readComponent: url => readSource(url, "component"),
    readStylesheet: url => readSource(url, "stylesheet"),
    isApplicationURL: (url) => !packageRoots.some((prefix) => url.startsWith(prefix)),
    ...(resolveStylesheet === undefined ? {} : { resolveStylesheet }),
    stylesheetAssetURL: url => url.startsWith("file:") ? `/@fs/${fileURLToPath(url).split(sep).join("/")}${new URL(url).search}${new URL(url).hash}` : url,
  });
  const components = new Map<string, string>();
  // A component module defines its component when evaluated; a package that declares its modules
  // free of side effects lets the bundler drop those nothing imports a name from.
  const sideEffectFreeRoots = installed.filter((library) => library.sideEffectFree)
    .map((library) => pathToFileURL(`${library.directory}${sep}`).href);
  const sideEffectFree = new Set<string>();
  const publicComponents = new Map<string, string>();
  const styles = new Map<string, string>();
  const manifestComponents: HtmlNextBuildManifest["components"][number][] = [];
  const allCapabilities = new Set<string>();
  const supportImports = new Set<string>();
  const sharedStyles = collectSharedStylesheets([...graph.nodes.values()].map(node => node.definition));
  const combinedStyleId = `${stylePrefix}shared-graph.css`;
  const dynamicBoundaries = new Map<string, HtmlNextDynamicBoundary>();
  const generatedNames = new Map<string, string>();

  for (const node of graph.nodes.values()) {
    const name = node.definition.contract.name;
    const prior = generatedNames.get(name);
    if (prior !== undefined && prior !== node.id) {
      diagnostic("HN010", `Generated factory name \`${name}\` collides with ${prior}.`, node.url, getDiagnosticLocation(node.definition));
    }
    generatedNames.set(name, node.id);
  }

  for (const boundary of options.dynamicBoundaries ?? []) {
    if (!boundary.tag.includes("-")) {
      diagnostic("HN005", `Dynamic boundary tag \`${boundary.tag}\` is not a custom-element name.`);
    }
    if (dynamicBoundaries.has(boundary.tag)) {
      diagnostic("HN006", `Dynamic boundary <${boundary.tag}> is configured more than once.`);
    }
    if (graph.tags.has(boundary.tag)) {
      diagnostic("HN007", `Dynamic boundary <${boundary.tag}> is also present in the static component graph.`);
    }
    dynamicBoundaries.set(boundary.tag, Object.freeze({ ...boundary }));
  }
  const invocations = collectInvocationEdges(graph.nodes, graph.tags, dynamicBoundaries, report);
  if (diagnostics.length > 0) throw new HtmlDiagnosticAggregateError([...graph.warnings ?? [], ...diagnostics]);
  const contextProviders = new Set(
    [...graph.nodes.values()].flatMap((node) =>
      (node.definition.declarations ?? [])
        .filter((declaration) => declaration.kind === "context")
        .map((declaration) => declaration.from),
    ),
  );

  const sortedNodes = [...graph.nodes.values()].sort((left, right) => left.url.localeCompare(right.url));
  // Every component's styles may test another's state, so each sees the whole graph.
  const definitionsByTag = new Map(sortedNodes.map((node) => [node.definition.contract.tag, node.definition] as const));
  const generated: { node: ComponentGraphNode; definition: ComponentDefinition; artifacts: readonly GeneratedArtifact[]; artifact: GeneratedArtifact; modulePreparation: { source: string } | undefined }[] = [];
  for (const node of sortedNodes) {
    try {
      const edge = node.module ?? node.controller;
      const definition: ComponentDefinition = edge === undefined
        ? node.definition
        : { ...node.definition, [node.module === undefined ? "controller" : "module"]: fileURLToPath(edge.url) };
      const modulePreparation = options.hydrate && edge !== undefined
        ? await preparedModuleRevision(fileURLToPath(edge.url), definition, GENERATOR_VERSION, file => readFile(file, "utf8")) : undefined;
      const artifacts = withDiagnosticLocation(getDiagnosticLocation(node.definition), () => generateComponent(definition, {
        hydrate: options.hydrate === true,
        ...(modulePreparation === undefined ? {} : { modulePreparation }),
        guardNestedDepth: invocations.recursive,
        noContextReaders: options.publicState !== true && dynamicBoundaries.size === 0 && !contextProviders.has(definition.contract.tag),
        definitions: definitionsByTag,
        ...options.extensions === undefined ? {} : { extensions: options.extensions },
        // Each component the template invokes, by the module exporting its factory.
        invocations: new Map([...invocations.edges.get(node.id) ?? []].map(([tag, url]) =>
          [tag, { module: componentId(url), definition: graph.nodes.get(url)!.definition }])),
        // A declared script beside its definition is a Vite asset: its served URL in development, its emitted one in a build.
        scriptURL: (src) => `${fileURLToPath(new URL(src, node.url))}?url`,
      }));
      const artifact = artifacts.find((candidate) => candidate.path === `vanilla/${definition.contract.name}.js`);
      if (artifact === undefined) throw new Error(`No native module was generated for ${definition.contract.tag}.`);
      generated.push({ node, definition, artifacts, artifact, modulePreparation });
    } catch (error) {
      recoverDiagnostic(error instanceof HtmlDiagnosticError && error.diagnostic.source === undefined
        ? new HtmlDiagnosticError({ ...error.diagnostic, source: node.url }) : error, report);
    }
  }

  const prepared = generated.filter(item => item.modulePreparation !== undefined);
  const preparation = [
    'import { prepareNativeModules } from "@nextwebwg/html-next/bindings";',
    ...prepared.map(({ definition }, index) => `import * as module${index} from ${JSON.stringify(definition.module ?? definition.controller)};`),
    `const modules = [${prepared.map(({ definition, modulePreparation }, index) => `{ tag: ${JSON.stringify(definition.contract.tag)}, source: ${JSON.stringify(modulePreparation!.source)}, module: module${index} }`).join(", ")}];`,
    "export const prepare = context => prepareNativeModules(context, modules);",
  ].join("\n");

  for (const { node, definition, artifacts, artifact } of generated) {
    try {
      const encodedURL = encodeURIComponent(node.id);
      const styleId = `${stylePrefix}${encodedURL}.css`;
      let module = artifact.content.replace(
        `../styles/${definition.contract.tag}.css`,
        sharedStyles.length === 0 ? styleId : combinedStyleId,
      );
      module = routeSupportImports(module, supportImports);
      components.set(resolvedComponentId(node.id), module);
      if (sideEffectFreeRoots.some((prefix) => node.url.startsWith(prefix))) sideEffectFree.add(resolvedComponentId(node.id));
      styles.set(`${resolvedStylePrefix}${encodedURL}.css`, artifacts.find((candidate) => candidate.path === `styles/${definition.contract.tag}.css`)!.content);
      const capabilities = componentCapabilities(definition);
      for (const capability of capabilities) allCapabilities.add(capability);
      manifestComponents.push(Object.freeze({
        name: definition.contract.name,
        tag: definition.contract.tag,
        source: displayPath(root, node.url),
        dependencies: Object.freeze(node.dependencies.map((url) => displayPath(root, url))),
        capabilities,
      }));
    } catch (error) { recoverDiagnostic(error, report); }
  }
  // Warnings exist only in check mode, after every phase has had its chance to report.
  diagnostics.unshift(...graph.warnings ?? []);
  if (diagnostics.length > 0) throw new HtmlDiagnosticAggregateError(diagnostics);

  const graphStyleAssets = compileComponentGraphStyleAssetsForBuild([...graph.nodes.values()].map(node => node.definition));
  if (sharedStyles.length > 0) styles.set(`\0${combinedStyleId}`, graphStyleAssets.css);

  const publicEntries = graph.roots.map((url) => {
    const node = graph.nodes.get(url)!;
    return Object.freeze({
      name: node.definition.contract.name,
      tag: node.definition.contract.tag,
      source: displayPath(root, url),
      module: delivery === "library" ? componentModule(node.definition.contract.tag) : componentsModule,
    });
  });
  for (const entry of publicEntries) {
    const url = graph.tags.get(entry.tag)!;
    publicComponents.set(
      publicComponentId(entry.tag),
      `export { create${entry.name} } from ${JSON.stringify(componentId(url))};\n`,
    );
  }
  const entry = publicEntries.map((item) =>
    `export { create${item.name} } from ${JSON.stringify(
      delivery === "library" ? componentModule(item.tag) : componentId(graph.tags.get(item.tag)!),
    )};`
  ).join("\n") + "\n";
  const packages = new Map<string, string>();
  for (const [specifier, files] of packageEntries) {
    const urls = new Set(files.map((file) => pathToFileURL(file).href));
    packages.set(specifier, graph.roots.filter((id) => urls.has(graph.nodes.get(id)!.url)).map((id) => {
      const node = graph.nodes.get(id)!;
      return `export { create${node.definition.contract.name} } from ${JSON.stringify(componentId(id))};`;
    }).join("\n") + "\n");
  }
  const dynamicManifest = [...dynamicBoundaries.values()].sort((left, right) => left.tag.localeCompare(right.tag))
    .map((boundary) => Object.freeze({
      ...boundary,
      usedBy: Object.freeze(
        [...(invocations.dynamicUses.get(boundary.tag) ?? [])]
          .map((url) => displayPath(root, url))
          .sort(),
      ),
    }));
  const sortedSupportImports = Object.freeze([...supportImports].sort());
  const sortedCapabilities = Object.freeze([...allCapabilities].sort());
  const client = analyzeClientPlan(sortedNodes.map(node => node.definition), {
    entries: publicEntries.map(entry => entry.tag),
    ...options.client,
    // Library callers can reach every exported host, regardless of their current server data.
    ...delivery === "library" ? { publicRoots: options.client?.publicRoots === "all" ? "all" as const
      : [...publicEntries.map(entry => entry.tag), ...options.client?.publicRoots ?? []] } : {},
  });
  const selected = client.adoption.map(tag => graph.nodes.get(graph.tags.get(tag)!)!);
  const hydration = [
    // Static output still needs its CSS, even when none of its factories reach the browser.
    ...(sharedStyles.length > 0 ? [combinedStyleId] : sortedNodes.map(node => `${stylePrefix}${encodeURIComponent(node.id)}.css`))
      .map(style => `import ${JSON.stringify(style)};`),
    ...selected.map((node, index) => `import { create${node.definition.contract.name} as c${index} } from ${JSON.stringify(componentId(node.id))};`),
    ...(options.client?.creationRoots === "all" ? client.creation : options.client?.creationRoots ?? []).map(tag => {
      const node = graph.nodes.get(graph.tags.get(tag)!)!;
      return `export { create${node.definition.contract.name} } from ${JSON.stringify(componentId(node.id))};`;
    }),
    ...selected.length === 0 ? ["export function hydrate() {}"] : [
      `const factories = new Map([${selected.map((node, index) => `[${JSON.stringify(node.definition.contract.tag)}, c${index}]`).join(", ")}]);`,
      "export function hydrate(root = document) {",
      '  for (const element of [...root.nodeType === 1 ? [root] : [], ...root.querySelectorAll("[data-html-next-instance]")]) {',
      '    if (!element.hasAttribute("data-html-next-instance")) continue;',
      '    const identity = element.getAttribute("component") ?? element.getAttribute("data-component") ?? "";',
      '    factories.get(identity.split(/\\s+/)[0])?.({}, undefined, element);',
      "  }",
      "}",
    ],
  ].join("\n");

  return Object.freeze({
    graph,
    entry,
    packages,
    components,
    sideEffectFree,
    publicComponents,
    styles,
    support: supportSource(supportImports),
    preparation,
    hydration,
    sourceFiles: Object.freeze([...new Set([...graph.nodes.values()].map((node) => fileURLToPath(node.url))), ...graph.stylesheetInputs.map(url => fileURLToPath(url)), ...installed.map((library) => library.manifest)]),
    manifest: Object.freeze({
      server: Object.freeze({ version: 1, hydrate: options.hydrate === true, hasStyles: graphStyleAssets.css !== "",
        sources: Object.freeze([...sourceRecords.values()].sort((a, b) => a.source.localeCompare(b.source) || a.kind.localeCompare(b.kind))),
        stateNames: graphStyleAssets.stateNames, stylesheets: Object.freeze([]),
        preparedModules: Object.freeze(prepared.map(({ definition, modulePreparation }) => Object.freeze({
          tag: definition.contract.tag, source: modulePreparation!.source }))) }),
      mode: "native-application-or-library-build",
      delivery,
      client: Object.freeze({ ...client, module: hydrationModule }),
      entries: Object.freeze(entryURLs.map((url) => displayPath(root, url))),
      publicEntries: Object.freeze(publicEntries),
      components: Object.freeze(manifestComponents),
      capabilities: sortedCapabilities,
      supportImports: sortedSupportImports,
      support: Object.freeze({
        module: supportModule,
        imports: sortedSupportImports,
        capabilities: sortedCapabilities,
      }),
      dynamicBoundaries: Object.freeze(dynamicManifest),
    }),
  });
}

export type HtmlNextCheckOptions =
  | (HtmlNextNativePluginOptions & { readonly target?: "native" })
  | CheckConversionOptions;

export interface HtmlNextCheckDiagnostic extends HtmlDiagnostic {
  readonly severity: "error" | "warning";
}

/**
 * Runs the selected build backend without emitting files or executing controllers.
 * Returns collected independent compiler diagnostics, or an empty array on success. Operational
 * failures without a compiler diagnostic reject the promise.
 */
export async function checkHtmlNext(options: HtmlNextCheckOptions = {}): Promise<readonly HtmlNextCheckDiagnostic[]> {
  try {
    const warnings: HtmlDiagnostic[] = [];
    if (options.target === "vue" || options.target === "react" || options.target === "preact" || options.target === "svelte" || options.target === "angular") {
      await checkConversion({ ...options, onWarning: (warning) => { warnings.push(warning); } });
    } else await compileGraph(options, true);
    return checkDiagnostics(warnings);
  } catch (error) {
    let diagnostic: HtmlDiagnostic;
    if (error instanceof HtmlDiagnosticAggregateError) return checkDiagnostics(error.diagnostics);
    if (error instanceof HtmlDiagnosticError) diagnostic = error.diagnostic;
    else if (error instanceof FrameworkConversionError || error instanceof FrameworkDuplicateEntryError) {
      diagnostic = { code: error.code, message: error.message, source: error.source, ...(error instanceof FrameworkConversionError ? error.location : {}) };
    } else if (error instanceof FrameworkOutputCollisionError) {
      diagnostic = { code: error.code, message: error.message, source: error.sources[1] };
    } else if (error instanceof FrameworkTargetVersionError) {
      diagnostic = { code: error.code, message: error.message };
    } else throw error;
    return checkDiagnostics([diagnostic]);
  }
}

function checkDiagnostics(diagnostics: readonly HtmlDiagnostic[]): readonly HtmlNextCheckDiagnostic[] {
  const unique = new Map(diagnostics.map((diagnostic) => [
    JSON.stringify([diagnostic.source, diagnostic.line, diagnostic.column, diagnostic.code, diagnostic.message]), diagnostic,
  ]));
  return Object.freeze([...unique.values()].sort((left, right) =>
    (left.source ?? "").localeCompare(right.source ?? "") ||
    (left.line ?? 0) - (right.line ?? 0) || (left.column ?? 0) - (right.column ?? 0) || left.code.localeCompare(right.code)
  ).map((diagnostic) => Object.freeze({ ...diagnostic, severity: diagnostic.severity ?? "error" })));
}

export const htmlNext = createUnplugin<HtmlNextPluginOptions | undefined>((options = {}, meta) => {
  if ("target" in options) {
    if (meta.framework !== "vite") throw new Error("Automatic framework conversion currently requires the Vite adapter.");
    return { name: "html-next-framework", vite: frameworkVitePlugin(options) };
  }
  let compiled: Promise<CompiledGraph> | undefined;
  let root = options.root ?? process.cwd();
  let resolveStylesheet: ((specifier: string, parentURL: string) => Promise<string | undefined>) | undefined;
  const graph = (): Promise<CompiledGraph> => compiled ??= compileGraph({ ...options, root }, false, resolveStylesheet);

  return {
    name: "html-next",
    enforce: "pre",
    vite: {
      /** `html-next-sync` writes the typed controller hosts before a standalone typecheck. */
      api: { async sync(): Promise<void> { await writeHostDeclarations((await graph()).graph); } },
      configResolved(config) {
        // A shared Vite builder uses one source snapshot for its client and server environments.
        // Resolving a new build config starts a fresh snapshot even when the plugin is reused.
        compiled = undefined;
        root = options.root ?? config.root;
        const cssResolver = config.createResolver({ extensions: [".css"], mainFields: ["style"], conditions: ["style", "development|production"], preferRelative: true, tryIndex: false });
        resolveStylesheet = async (specifier, parentURL) => {
          const resolved = await cssResolver(specifier, fileURLToPath(parentURL));
          return resolved === undefined ? undefined
            : pathToFileURL(resolved.replace(/[?#].*$/, "")).href + (/[?#].*$/.exec(resolved)?.[0] ?? "");
        };
      },
    },
    watchChange() { compiled = undefined; },
    transformInclude(id) { return !id.startsWith("\0") && /\.css(?:$|\?)/.test(id); },
    transform(code) {
      // Module-imported CSS shares the canonical/legacy root contract with scoped styles.
      return /\[(?:data-)?component(?:\s|[~\]])/.test(code)
        ? { code: normalizeConversionStyleIdentities(code, "component", { includeNative: true }), map: null } : null;
    },
    async buildStart() {
      if (meta.framework !== "vite") compiled = undefined;
      const current = await graph();
      await writeHostDeclarations(current.graph);
      for (const file of current.sourceFiles) this.addWatchFile(file);
    },
    async resolveId(id, importer) {
      if (importer === resolvedSupportModule && (id === "@nextwebwg/html-next/generated-runtime" || id === "@nextwebwg/html-next/runtime")) {
        return fileURLToPath(import.meta.resolve(id));
      }
      if (id === componentsModule) return resolvedComponentsModule;
      if (id === supportModule) return resolvedSupportModule;
      if (id === preparationModule) return resolvedPreparationModule;
      if (id === hydrationModule) {
        if (!options.hydrate) diagnostic("HN014", "The hydration entry requires hydrate: true.");
        return resolvedHydrationModule;
      }
      if (id.startsWith(publicComponentPrefix)) {
        return publicComponentId(decodeURIComponent(id.slice(publicComponentPrefix.length)));
      }
      if (id.startsWith(componentPrefix)) return `\0${id}`;
      if (id.startsWith(stylePrefix)) return `\0${id}`;
      if ((await graph()).packages.has(id)) return `${resolvedPackagePrefix}${id}`;
      return null;
    },
    load(id) {
      if (
        id !== resolvedComponentsModule &&
        id !== resolvedSupportModule &&
        id !== resolvedPreparationModule &&
        id !== resolvedHydrationModule &&
        !id.startsWith(resolvedPublicComponentPrefix) &&
        !id.startsWith(resolvedComponentPrefix) &&
        !id.startsWith(resolvedStylePrefix) &&
        !id.startsWith(resolvedPackagePrefix)
      ) return null;
      return graph().then((current) => {
        if (id === resolvedComponentsModule) return current.entry;
        if (id === resolvedSupportModule) return current.support;
        if (id === resolvedPreparationModule) return current.preparation;
        if (id === resolvedHydrationModule) return current.hydration;
        if (id.startsWith(resolvedPackagePrefix)) return current.packages.get(id.slice(resolvedPackagePrefix.length)) ?? null;
        if (id.startsWith(resolvedPublicComponentPrefix)) {
          if (current.manifest.delivery !== "library") {
            diagnostic("HN008", "Stable public component modules are available only in library mode.");
          }
          const publicComponent = current.publicComponents.get(id);
          if (publicComponent === undefined) {
            diagnostic(
              "HN011",
              `No configured public library entry declares <${decodeURIComponent(id.slice(resolvedPublicComponentPrefix.length))}>.`,
            );
          }
          return publicComponent;
        }
        const component = current.components.get(id);
        if (component !== undefined) return { code: component, moduleSideEffects: !current.sideEffectFree.has(id) };
        return current.styles.get(id) ?? null;
      });
    },
    generateBundle: {
      order: "post",
      async handler(_outputOptions: unknown, bundle: Readonly<Record<string, { readonly type: "asset" | "chunk"; readonly fileName: string }>>) {
        const fileName = options.manifestFile === undefined ? "html-next.manifest.json" : options.manifestFile;
        if (fileName === false) return;
        const current = await graph();
        const stylesheets = Object.values(bundle).filter(asset => asset.type === "asset" && asset.fileName.toLowerCase().endsWith(".css"))
          .map(asset => asset.fileName).sort();
        const manifest: HtmlNextBuildManifest = { ...current.manifest,
          server: { ...current.manifest.server, stylesheets } };
        (this as unknown as { emitFile(file: { type: "asset"; fileName: string; source: string }): string }).emitFile({
          type: "asset", fileName, source: `${JSON.stringify(manifest, null, 2)}\n`,
        });
      },
    },
  };
});

export default htmlNext;
