import { ownedEntryIndex } from "./entry-origin.js";
import { COMPONENT_ROOT_SELECTOR, componentIdentity, componentOwnerSelector } from "./component-identity.js";
import type { ComponentModule, ControllerModule } from "./controller.js";
import { activateModule } from "./module-connection.js";
import { createInputPort, evaluateInput, INPUT_PORT, observingInputs, readInputStatus, READY_INPUT, UNRESOLVED_INPUT, withoutInputObservation, type ComponentInputs, type InputSnapshot, type InputStatus } from "./inputs.js";
export { componentInputs } from "./inputs.js";
export { activateModule } from "./module-connection.js";
import { selectedPropType } from "./contract.js";
import { declaredExpressionType, declareLayerTypes, declaredStateValue, declaredTypeAt, declareTypes } from "./declared-types.js";
import { DataResource } from "./data.js";
import { parseDuration } from "./duration.js";
import { fail, HtmlDiagnosticAggregateError, HtmlDiagnosticError } from "./diagnostics.js";
import { checkDefinable, checkProps, domError, registerEntry, registryRecord, type PropChannel } from "./component-registry.js";
import { applyBoundControlValue, controlValue, holdControl, holdProjectedFocus } from "./controls.js";
import { initialAt } from "./state-initial.js";
import { eventPasses } from "./event-filter.js";
import { isPlatformObject } from "./freeze.js";
import { encodeHydrationValue } from "./hydration-value.js";
import type { ComponentGraph } from "./graph.js";
import { collectSharedStylesheets, wrapStylesheetConditions } from "./stylesheet-resources.js";
import {
  ABSENT,
  NONCONFORMING,
  UndeclaredName,
  compileExpression,
  evaluate,
  type CompiledExpression,
  type ExpressionNode,
  evaluateCompiled,
  toAttribute,
  toText,
  type ReferenceChecks,
  type ReferencePath,
  truthy,
  type Scope,
  type Value,
} from "./expression.js";
import { asciiLowerCase, kebabCase, propAttribute } from "./names.js";
import {
  FORM_DEFAULTS_ATTRIBUTE, INSTANCE_ATTRIBUTE, renderedCallerProps, renderedFormMark, renderedInstanceRecord, restoreSerializedFormDefaults, fromCarrier, serverMark, serverRangeAt, serverRanges,
  ProjectionClaims, borrowedContent, borrowedRanges, borrowedSlots, currentProjection, releaseContent, writeMark, projectionRejected, rejectProjection, observeRegion, regionChanged, regionStart, slotRegions, slotRegionsEmpty, switchFallback, withRegionContent,
  type HydrationRange, type RenderedInstanceRecord,
} from "./rendered-form.js";
import { assignedPropValue, conformsAtDestination, conformsAtReference, invocationValue, reflectedPropValue } from "./prop-values.js";
import { keyedEquality, visitSelected } from "./selection.js";
import {
  createComputed,
  createEffect,
  createSignal,
  ReactiveScope,
  readItems,
  registerReactiveAlias,
  untracked,
  ReactiveEffect,
  type ReactiveOwner,
  type ReactiveSignal,
} from "./reactivity.js";
import { hasExecutableUrl, isContentOnly, isUrlAttribute, markContentOnly, sanitizeFragment } from "./sanitize.js";
import { attributeNamespace, writeNamespacedAttribute } from "./dom-attributes.js";
import {
  addAttributeToken,
  COMPONENT_ATTRIBUTE,
  compileComponentStyles,
  COMPONENT_STYLE_BOUNDARIES,
  hasUnresolvedImports,
  type CompiledComponentStyles,
  type ComponentStyleGraph,
  markProjectedRoot,
  PROJECTED_ATTRIBUTE,
  stateAttribute,
  stateAttributeValue,
} from "./component-styles.js";
import {
  declarationTypeNode,
  formatType,
  normalizeType,
  parseTypedValue,
  typeAtKey,
  typeCheck,
  type TypeNode,
} from "./type-system.js";
import { ask, hostListener, knownResponder, relayResponders, responderCheck, type RequestChecks, type RequestOptions } from "./requests.js";
import { declareScript, flushHead, joinHead, scheduleHead, writeServerHead, type DeclaredScript, type HeadEntry, type ScriptHandle, type ScriptStatus } from "./head.js";
import type {
  AttributeBinding,
  ComponentDefinition,
  DataDeclaration,
  DirectiveAttribute,
  ElementNode,
  EventDeclaration,
  Flow,
  HandlerDeclaration,
  LiteralAttribute,
  PropertyBinding,
  SlotNode,
  TemplateNode,
  TextNode,
} from "./template.js";
import { componentLineage, orderedAttributeWrites, repeatedSlotNames, definitionMayInvokeComponents, elementMatchRoot, iteratedRefNames, rootArms, templateForwardsAttributes } from "./template.js";
import { ITERATION_INDEX, type WritablePath } from "./expression.js";
import type { ComponentContract, PropValue } from "./types.js";
import { validateComponentProps, type Validity } from "./validate.js";
import { manageDerivedValidity, setElementValidity, validityState, type GeneralizedValidityState } from "./validity.js";

/** The document's component registry (src/component-registry.ts), shared by every bundle. */
export {
  ComponentRegistry, componentRegistry, type ComponentDefinition, type ComponentInit,
} from "./component-registry.js";

/** Requests: what a component asks its consumer (src/requests.ts). Loaders hold a root until its controller runs. */
export {
  holdController, pendingControllers, RequestEvent,
  type RequestEventInit, type RequestOptions, type Responder, type ResponderInit,
} from "./requests.js";

interface LiveDefinition {
  readonly wrapper?: Element;
  readonly style: HTMLStyleElement | HTMLLinkElement | undefined;
  readonly definition: ComponentDefinition;
}

interface PreparedInvocation {
  readonly invocation: Element;
  readonly nativeRoot: Element;
  readonly context: RuntimeRenderContext;
  readonly definition: ComponentDefinition;
  readonly instance: RuntimeInstance;
  readonly replace: boolean;
  /**
   * The element this instance ends up rooted at. It differs from `nativeRoot` for a delegated
   * root, whose rendered root is another component's invocation that lowers to its own root.
   */
  host?: Element;
}

interface SlotInsertion {
  readonly anchor: Comment;
  readonly nodes: readonly Node[];
}

/**
 * Records the projected nodes a freshly prepared invocation renders in no slot. The components
 * inside them are not instantiated by the same pass: they wait, like a branch whose condition is
 * not met, until a slot renders them and lowering finds them in the document. Hidden content costs
 * no instance, no bindings and no nested lowering.
 */
function recordUnrendered(invocation: PreparedInvocation, unrendered: Set<Node>): void {
  const placed = new Set(invocation.context.slotInsertions.flatMap((insertion) => insertion.nodes));
  for (const node of invocation.context.projectedNodes) if (!placed.has(node)) unrendered.add(node);
}

/** Whether `element` sits in projected content no slot renders yet (see `recordUnrendered`). */
function withinUnrendered(element: Element, unrendered: ReadonlySet<Node>): boolean {
  if (unrendered.size === 0) return false;
  for (let node: Node | null = element; node !== null; node = node.parentNode) if (unrendered.has(node)) return true;
  return false;
}

interface PropInput {
  readonly value: unknown;
  readonly source: "html" | "value";
  readonly present: boolean;
  /** Accepted caller ownership is distinct from the most recent attempted raw input. */
  readonly provided?: boolean;
  readonly producer?: boolean;
}

interface RuntimeInstance {
  inputPort?: ComponentInputs;
  readonly attributeInputs: InvocationAttributeInputs;
  inputRevisions?: Map<string, number>;
  controllerInitialized?: boolean;
  element?: Element;
  /** Stable component ownership, captured when invoked rather than inferred from later DOM position. */
  readonly parent?: RuntimeInstance;
  readonly definition: ComponentDefinition;
  readonly scope: ReactiveScope;
  /** Latest direct input for each prop, kept apart from the accepted value in scope. */
  readonly propInputs: Readonly<Record<string, ReactiveSignal<PropInput>>>;
  readonly refs: Record<string, Element | Element[]>;
  readonly effects: ReactiveOwner[];
  connected: boolean;
  /** Aborts when this connection ends; made when a request first asks for it. */
  connection?: AbortController;
  host?: ComponentHost;
  /** Props the author supplied. Only these are reflected; defaults never are. */
  readonly explicit: Set<string>;
  /** A framework renders this root; document observation never manages it. */
  readonly frameworkOwned: boolean;
  /** The definition's root element, or the root `$match` arm this instance chose. */
  rootNode: ElementNode;
  /** The root element in the document; effects tied to the root read it, so they follow a replacement. */
  readonly rootElement: ReactiveSignal<Element | undefined>;
  /** Every projected node and its slot, rendered or not (for serialization). */
  projection?: {
    readonly nodes: readonly Node[];
    readonly slotNames: WeakMap<Node, string>;
    /** Puts `next` in `current`'s place, in its slot, wherever this instance records its projection. */
    readonly replace: (current: Node, next: Node) => void;
  };
  /**
   * Instances sharing this instance's root because this component delegates its root to them.
   * They are not separately discoverable, so this instance carries their lifecycle.
   */
  readonly delegates: RuntimeInstance[];
  /** What a parent bound on this component's invocation; each follows the root when it is replaced. */
  readonly followers: ((root: Element) => void)[];
  /** Those bindings, which a replacement of this instance's definition hands to the instance that replaces it. */
  bindings?: InvocationBinding[];
  /** What the current rendering of the root owns. */
  owned: RenderOwned;
  validityCleanup?: () => void;
  /** Its head declarations' owners, which server rendering runs once without connecting the instance. */
  head?: readonly ReactiveOwner[];
  /** Its declared scripts, by name for `host.scripts`, and the eager ones server output preloads. */
  scripts?: { readonly named: ReadonlyMap<string, ScriptHandle>; readonly eager: readonly DeclaredScript[] };
}

interface DocumentRegistry {
  readonly root: Element | null;
  readonly definitions: Map<string, LiveDefinition>;
  discoverySelector: string | undefined;
}

const selectValueBindings = new WeakMap<HTMLSelectElement, () => void>();
/**
 * Invocation elements a component has already replaced. A mutation batch can still name one, and
 * lowering it again would build a second instance whose own root gets discovered in turn.
 */
const supersededInvocations = new WeakSet<Element>();
/** Work a parent deferred until its child invocation lowered, keyed by that invocation. */
const rebindOnLower = new WeakMap<Element, ((root: Element) => void)[]>();

function whenLowered(invocation: Element, rebind: (root: Element) => void): void {
  const pending = rebindOnLower.get(invocation);
  if (pending === undefined) rebindOnLower.set(invocation, [rebind]);
  else pending.push(rebind);
}

/**
 * What a parent bound on a template-component invocation. Lowering discards that element, so the
 * parent binds nothing to it: these bindings act on the component that lowers in its place.
 */
interface InvocationBinding {
  readonly tag: string;
  /** A registered component's invocation: lowering replaces it, so nothing attaches to it meanwhile. */
  readonly awaitsLowering: boolean;
  component: RuntimeInstance | undefined;
  /** Run against the component's root when it lowers and again whenever that root is replaced. */
  readonly effects: ReactiveEffect[];
  /** Typed inputs survive lowering even when their values have no HTML attribute form. */
  readonly inputs: Map<string, InputSnapshot>;
  readonly attributes: InvocationAttributeInputs;
  /** Set while those runs re-apply every value, in order, even one a binding already wrote. */
  reapplying?: boolean;
}
/** Bindings waiting for their component, keyed by invocation (or, when hydrating, its server root). */
const pendingInvocationBindings = new WeakMap<Element, InvocationBinding[]>();

/** The component named `tag` that already owns `root`, directly or as a delegate. */
function committedComponent(root: Element, tag: string): RuntimeInstance | undefined {
  const owner = runtimeInstances.get(root);
  return owner?.definition.contract.tag === tag
    ? owner : owner?.delegates.find((instance) => instance.definition.contract.tag === tag);
}

function followComponent(binding: InvocationBinding, component: RuntimeInstance): void {
  binding.component = component;
  (component.bindings ??= []).push(binding);
  component.followers.push(() => {
    binding.reapplying = true;
    try { for (const effect of binding.effects) effect.execute(); }
    finally { binding.reapplying = false; }
  });
}

/** The original invocation remains the native storage for its attribute inputs after lowering. */
interface InvocationAttributeInputs {
  readonly element: Element;
  revision?: ReactiveSignal<number>;
}
const invocationAttributeInputs = new WeakMap<Element, Map<string, InvocationAttributeInputs>>();

function attributeInputsFor(element: Element, tag: string): InvocationAttributeInputs {
  let byTag = invocationAttributeInputs.get(element);
  if (byTag === undefined) invocationAttributeInputs.set(element, byTag = new Map());
  let inputs = byTag.get(tag);
  if (inputs === undefined) {
    const source = element.localName === tag ? element : element.ownerDocument.createElement(tag);
    if (source !== element) for (const [name, value] of renderedInstanceRecord(element, tag)?.attributes ?? []) {
      setLiteralAttribute(source, name, value);
    }
    inputs = { element: source };
    byTag.set(tag, inputs);
  }
  return inputs;
}

function notifyAttributeInputs(inputs: InvocationAttributeInputs): void {
  if (inputs.revision !== undefined) inputs.revision.set(untracked(() => inputs.revision!.get()) + 1);
}

/** Attribute values belong to the logical invocation; refs and properties follow its rendered root. */
function valueTarget(element: Element, invocation: InvocationBinding | undefined): Element {
  return invocation?.attributes.element ?? element;
}

const attributeForwarding = new WeakMap<ComponentDefinition, boolean>();
function forwardsAttributes(definition: ComponentDefinition): boolean {
  let result = attributeForwarding.get(definition);
  if (result === undefined) {
    result = templateForwardsAttributes(definition.template);
    attributeForwarding.set(definition, result);
  }
  return result;
}

function remainingAttributes(inputs: InvocationAttributeInputs, definition: ComponentDefinition): readonly RootAttribute[] {
  const names = propAttributeNames(definition, false);
  return Array.from(inputs.element.attributes).filter(attribute => names[asciiLowerCase(attribute.name)] === undefined && attribute.name !== PROJECTED_ATTRIBUTE && attribute.name !== COMPONENT_ATTRIBUTE && attribute.name !== INSTANCE_ATTRIBUTE);
}

/**
 * Where listeners, properties and refs go: the root of the component an invocation became. Before
 * then, a server-rendered root or an element no registered component claims yet is itself the target.
 */
function rootTarget(element: Element, invocation: InvocationBinding | undefined): Element | undefined {
  const component = invocation?.component;
  if (component !== undefined) return untracked(() => component.rootElement.get());
  return invocation?.awaitsLowering === true ? undefined : element;
}

/** Re-run what invocations bound on a root, a delegate's bindings before those of the component it serves. */
function followRoot(owner: RuntimeInstance, root: Element): void {
  for (let index = owner.delegates.length; index >= 0; index -= 1) {
    const instance = index === 0 ? owner : owner.delegates[index - 1]!;
    for (const follow of instance.followers) follow(root);
  }
}
const runtimeInstances = new WeakMap<Element, RuntimeInstance>();
/** How deep one lowering pass follows component invocations that other components render. */
const maximumNestedLoweringPasses = 32;
const definitionAttributes = new WeakMap<ComponentDefinition, readonly [
  Readonly<Record<string, string>>,
  Readonly<Record<string, string>>,
]>();
const runtimeKey = Symbol.for("@nextwebwg/html-next.runtime.v1");
const lifecycleKey = Symbol.for("@nextwebwg/html-next.lifecycle.v1");

interface DocumentState {
  /** Static server lowering renders bindings without connecting lifecycle-owned work. */
  staticRendering?: boolean;
  registry?: DocumentRegistry;
  mutationHub?: DocumentMutationHub;
  lifecycle?: LifecycleCoordinator;
  observer?: () => void;
  /** Hands a root the observer manages over to a framework attachment. */
  release?: (element: Element) => void;
  /** Keeps a connected root connected when its element is replaced. */
  move?: (from: Element, to: Element) => void;
  /** Lowers and connects every waiting instance; set while the document is observed. */
  rescan?: () => void;
}

type RuntimeDocument = Document & { [runtimeKey]?: DocumentState };
type RuntimeElement = Element & { [lifecycleKey]?: ManagedComponentLifecycle };

function documentState(root: Document): DocumentState {
  return (root as RuntimeDocument)[runtimeKey] ??= {};
}

function runtimeInstance(element: Element): RuntimeInstance | undefined {
  return runtimeInstances.get(element);
}

/** What a compiled root registers on its lifecycle record: its state spec, raw values and host. */
interface CompiledHandle {
  readonly F?: { readonly values: Readonly<Record<string, unknown>> };
  readonly U?: { all(): void; initialized(): readonly string[] };
  readonly S: { readonly n: readonly string[]; readonly g: string; readonly k?: number };
  readonly v: readonly unknown[];
  readonly H: ComponentHost;
  /** Its props: their latest inputs and the explicit ones; values follow the state's in `v`. */
  readonly B?: {
    readonly a?: Readonly<Record<string, InputStatus>>;
    readonly r?: Readonly<Record<string, number>>;
    readonly D: { readonly props: Readonly<Record<string, unknown>> }; readonly i: Readonly<Record<string, PropInput>>; readonly x: ReadonlySet<string>;
    /** Applies props, as `componentRegistry.update` applies a live instance's. */
    readonly u?: (props: Readonly<Record<string, unknown>>) => void;
  };
  /** Its projected nodes and the slot each is for. */
  readonly J?: readonly (readonly [Node, string])[];
  /** The components it delegates its root to, which share it. */
  readonly D?: readonly CompiledHandle[];
}

/** The compiled handle of a generated root, which the live runtime's instance map never holds. */
const replacedKey = Symbol.for("@nextwebwg/html-next.replaced.v1");

function compiledHandle(element: Element): CompiledHandle | undefined {
  // A root switch leaves the element a caller kept pointing at its instance.
  const handle = ((element as RuntimeElement)[lifecycleKey]?.h ?? (element as Element & { [replacedKey]?: unknown })[replacedKey]) as Partial<CompiledHandle> | undefined;
  return handle?.H === undefined ? undefined : handle as CompiledHandle;
}

/** A compiled root's record, as `instanceRecord` reports a live instance's: computeds are not state. */
function compiledRecord(handle: CompiledHandle): RenderedInstanceRecord {
  handle.U?.all();
  const names = Object.keys(handle.B?.D.props ?? {});
  return {
    ...(handle.F === undefined ? {} : { attributes: Object.entries(handle.F.values).flatMap(([name, value]) => { const text = toAttribute(value as Value, name); return text === null ? [] : [[name, text] as const]; }) }),
    explicit: [...handle.B?.x ?? []],
    inputs: { ...handle.B?.i },
    ...(handle.B?.a === undefined ? {} : { availability: { ...handle.B.a } }),
    ...(handle.B?.r === undefined ? {} : { revisions: { ...handle.B.r } }),
    props: Object.fromEntries(names.map((name, index) => [name, handle.v[handle.S.n.length + index]])),
    state: Object.fromEntries(handle.S.n.slice(0, handle.S.k).map((name, index) => [name, handle.v[index] as Value])),
    ...(handle.U === undefined ? {} : { initialized: handle.U.initialized() }),
  };
}

function registryFor(root: Document): DocumentRegistry {
  const state = documentState(root);
  let registry = state.registry;
  if (registry === undefined || registry.root !== root.documentElement) {
    registry = { root: root.documentElement, definitions: new Map(), discoverySelector: undefined };
    state.registry = registry;
    // This runtime creates, updates, defines and upgrades through the document's componentRegistry.
    const record = registryRecord(root);
    record.i.add(liveChannel);
    record.f = (carrier) => defineCarrier(root, carrier);
    record.u = (node) => { if ("querySelectorAll" in node) lowerScopes(root, [node as QueryRoot]); };
    record.t = (carrier, names) => projectedSlotParser === undefined ? undefined : liveSlotTemplate(root, carrier, names);
  }
  return registry;
}

/** The prop and state names each definition's `:host()` rules test, recorded when its styles compile. */
const stateNamesByDefinition = new WeakMap<ComponentDefinition, readonly string[]>();

type ComponentStyleCompiler = (css: string, definition: ComponentDefinition, source?: string,
  adopters?: readonly ComponentDefinition[], includeBoundaryReset?: boolean, graph?: ComponentStyleGraph) => CompiledComponentStyles;

/**
 * The states styles test on each component with `:state()` conditions, per document. A stylesheet that
 * tests another component's state adds to that component's names, so its roots carry them too.
 */
const testedStatesByDocument = new WeakMap<Document, Map<string, ReactiveSignal<readonly string[]>>>();
/** Instances whose state attribute is kept in step; others write none until a stylesheet tests their state. */
const stateWriters = new WeakSet<RuntimeInstance>();

function testedStateNames(document: Document, tag: string): ReactiveSignal<readonly string[]> {
  let byTag = testedStatesByDocument.get(document);
  if (byTag === undefined) testedStatesByDocument.set(document, byTag = new Map());
  let names = byTag.get(tag);
  if (names === undefined) byTag.set(tag, names = createSignal<readonly string[]>([]));
  return names;
}

/**
 * Records the states a compiled stylesheet tests on components. Roots already in the document that
 * write no state attribute start writing one; those that do pick up the new names.
 */
function recordTestedStates(document: Document, tested: Readonly<Record<string, readonly string[]>> | undefined): void {
  for (const [tag, added] of Object.entries(tested ?? {})) {
    const names = testedStateNames(document, tag);
    const current = untracked(() => names.get());
    const next = [...new Set([...current, ...added])];
    if (next.length === current.length) continue;
    names.set(next);
    for (const root of document.querySelectorAll(componentOwnerSelector(tag))) {
      const owner = runtimeInstances.get(root);
      for (const instance of owner === undefined ? [] : [owner, ...owner.delegates]) {
        if (instance.definition.contract.tag === tag && !stateWriters.has(instance)) installStateAttribute(instance);
      }
    }
  }
}

/** The definitions registered in a document, and those being installed with them, by tag. */
function styleGraph(registry: DocumentRegistry, installing: Iterable<ComponentDefinition>): ComponentStyleGraph {
  const graph = new Map<string, ComponentDefinition>();
  for (const [tag, live] of registry.definitions) graph.set(tag, live.definition);
  for (const definition of installing) graph.set(definition.contract.tag, definition);
  return graph;
}

/** Shared platform-workaround rules are independent of authored import conditions and layers. */
function installStyleBoundaries(document: Document): void {
  if (document.head.querySelector("style[data-html-next-style-boundaries]") !== null) return;
  // Owned build sheets may be conditional or disabled independently of live styles.
  const style = document.createElement("style");
  style.setAttribute("data-html-next-style-boundaries", "");
  style.textContent = COMPONENT_STYLE_BOUNDARIES;
  document.head.append(style);
}

const sharedStyleDefinitions = new WeakMap<Document, Map<string, ComponentDefinition>>();

function installSharedStyles(definition: ComponentDefinition, document: Document, compiler?: ComponentStyleCompiler, graph?: ComponentStyleGraph): readonly string[] {
  let definitions = sharedStyleDefinitions.get(document);
  if (definitions === undefined) { definitions = new Map(); sharedStyleDefinitions.set(document, definitions); }
  definitions.set(definition.contract.tag, definition);
  if ((definition.stylesheets?.length ?? 0) === 0) return [];
  const groups = collectSharedStylesheets([...definitions.values()]);
  const tested = new Set<string>();
  for (const { id, stylesheet, adopters } of groups) {
    let carrier = [...document.head.querySelectorAll<HTMLStyleElement>("style[data-html-next-shared-styles]")]
      .find(style => style.getAttribute("data-html-next-shared-styles") === id);
    const added = carrier === undefined;
    carrier ??= document.createElement("style");
    const tags = adopters.map(owner => owner.contract.tag).join(" ");
    if (carrier.getAttribute("data-html-next-shared-adopters") !== tags) {
      const compiled = compiler === undefined
        ? compileComponentStyles(stylesheet.css, adopters[0]!, document, stylesheet.url, adopters, false, graph)
        : compiler(stylesheet.css, adopters[0]!, stylesheet.url, adopters, false, graph);
      if (compiled.css !== "") installStyleBoundaries(document);
      carrier.setAttribute("data-html-next-shared-styles", id);
      carrier.setAttribute("data-html-next-shared-adopters", tags);
      carrier.setAttribute("data-html-next-style-states", JSON.stringify(compiled.stateNamesByTag ?? { [adopters[0]!.contract.tag]: compiled.stateNames }));
      writeTestedStates(carrier, compiled);
      carrier.textContent = wrapStylesheetConditions(compiled.css, stylesheet.conditions);
    }
    if (added) document.head.append(carrier);
    recordTestedStates(document, readTestedStates(carrier));
    if (adopters.includes(definition)) {
      const names = JSON.parse(carrier.getAttribute("data-html-next-style-states") ?? "{}") as Record<string, string[]>;
      for (const name of names[definition.contract.tag] ?? []) tested.add(name);
    }
  }
  return [...tested];
}

/** Hydration reads the states a style node's rules test on other components without recompiling it. */
function writeTestedStates(style: Element, compiled: CompiledComponentStyles): void {
  if (compiled.testedStates === undefined) style.removeAttribute("data-html-next-tested-states");
  else style.setAttribute("data-html-next-tested-states", JSON.stringify(compiled.testedStates));
}

function readTestedStates(style: Element): Record<string, string[]> | undefined {
  const tested = style.getAttribute("data-html-next-tested-states");
  return tested === null ? undefined : JSON.parse(tested) as Record<string, string[]>;
}

/** Only explicitly owned style nodes participate in reuse; application CSS is never inspected. */
function installComponentStyles(
  definition: ComponentDefinition,
  document: Document,
  carrier?: HTMLStyleElement,
  styleCompiler?: ComponentStyleCompiler,
  graph?: ComponentStyleGraph,
): HTMLStyleElement | HTMLLinkElement | undefined {
  const tag = definition.contract.tag;
  const existing = document.head.querySelector<HTMLStyleElement | HTMLLinkElement>(
    `style[data-html-next-component-styles~="${tag}"],link[rel="stylesheet"][data-html-next-component-styles~="${tag}"]`,
  );
  if (existing !== null) {
    const names = JSON.parse(existing.getAttribute("data-html-next-style-states") ?? "{}") as Record<string, string[]>;
    stateNamesByDefinition.set(definition, names[tag] ?? []);
    recordTestedStates(document, readTestedStates(existing));
    return existing;
  }
  const sharedNames = installSharedStyles(definition, document, styleCompiler, graph);
  if (definition.css === "" && carrier === undefined && (definition.stylesheets?.length ?? 0) === 0) return undefined;
  const style = carrier ?? document.createElement("style");
  const compiled = styleCompiler === undefined
    ? compileComponentStyles(definition.css, definition, document, undefined, undefined, false, graph)
    : styleCompiler(definition.css, definition, undefined, undefined, false, graph);
  if (compiled.css !== "") installStyleBoundaries(document);
  const stateNames = [...new Set([...sharedNames, ...compiled.stateNames])];
  stateNamesByDefinition.set(definition, stateNames);
  style.textContent = compiled.css;
  style.setAttribute("data-html-next-component-styles", tag);
  // Hydration needs this metadata without parsing or transforming the server's CSS again.
  style.setAttribute("data-html-next-style-states", JSON.stringify({ [tag]: stateNames }));
  writeTestedStates(style, compiled);
  document.head.append(style);
  recordTestedStates(document, compiled.testedStates);
  for (const warning of compiled.warnings ?? []) console.warn(`${warning.source ?? definition.source.file}: ${warning.code}: ${warning.message}`);
  return style;
}

/**
 * The live runtime does not build the `transitions` extension, so its directives do nothing here.
 * It says so once per definition, and only where a browser could have played the animation.
 */
const warnedTransitions = new WeakSet<ComponentDefinition>();

function warnUnsupportedTransitions(definition: ComponentDefinition): void {
  if (warnedTransitions.has(definition)) return;
  warnedTransitions.add(definition);
  if (typeof document === "undefined" || typeof document.startViewTransition !== "function") return;
  const uses = (node: TemplateNode): boolean => node.kind === "element"
    ? node.transition !== undefined || node.children.some(uses)
    : node.kind === "slot" && (node.fallback ?? []).some(uses);
  if (!uses(definition.template)) return;
  console.warn(`${definition.source.file}: HT024: \`$transition\` and \`$transition-name\` use the \`transitions\` extension, ` +
    `which the live runtime does not support; \`${definition.contract.tag}\` renders without animation. ` +
    "Build it with the html-next Vite plugin's `extensions: [\"transitions\"]` option to animate it.");
}

function registerDefinition(root: Document, registry: DocumentRegistry, tag: string, definition: LiveDefinition): void {
  warnUnsupportedTransitions(definition.definition);
  const replace = registry.definitions.has(tag);
  registry.definitions.set(tag, definition);
  if (!replace && registry.discoverySelector !== undefined && registry.discoverySelector !== "*") {
    registry.discoverySelector = boundedDiscoverySelector(`${registry.discoverySelector},${tag}`);
  }
  registerEntry(root, {
    d: Object.freeze({ tag }),
    p: Object.keys(definition.definition.contract.props),
    c: (props, nodes) => createInstance(root, tag, props, nodes),
    k: definition.wrapper ?? definition.definition,
  }, replace);
}

/** Whether two parsed definitions are the same definition, wherever each was read from. */
function sameDefinition(left: ComponentDefinition, right: ComponentDefinition): boolean {
  return JSON.stringify({ ...left, source: undefined }) === JSON.stringify({ ...right, source: undefined });
}

/**
 * `define` step 5 for a tag that is already registered: `live` replaces its definition, with its own
 * styles, and every connected instance re-renders from it.
 */
function replaceDefinition(root: Document, registry: DocumentRegistry, live: LiveDefinition, styles = styleGraph(registry, [live.definition])): void {
  const tag = live.definition.contract.tag;
  // ponytail: only a style node this tag owns alone goes; a shared graph stylesheet keeps the old rules.
  root.head.querySelector(`style[data-html-next-component-styles="${tag}"]`)?.remove();
  const carried = live.style?.localName === "style" ? live.style as HTMLStyleElement : undefined;
  registerDefinition(root, registry, tag, { ...live, style: installComponentStyles(live.definition, root, carried, undefined, styles) });
  live.wrapper?.remove();
  replaceInstances(root, registry, tag);
}

/**
 * Rebuilds each connected instance whose root `tag` renders, from the definitions registered now: it
 * disconnects, its root is built again with its prop inputs, the attributes it received from outside
 * its template and its projected nodes, and the new root takes the old one's place and connects. The
 * components its template renders are created and connected with it. A state the new definition
 * declares under the same name keeps its value when that value has the declared type.
 */
function replaceInstances(root: Document, registry: DocumentRegistry, tag: string): void {
  for (const element of Array.from(root.querySelectorAll(COMPONENT_ROOT_SELECTOR))) {
    const previous = runtimeInstances.get(element);
    // A root that another replaced root held has already left the document with it.
    if (previous === undefined || previous.frameworkOwned || !previous.connected || !element.isConnected || previous.element !== element ||
      ![previous, ...previous.delegates].some((instance) => instance.definition.contract.tag === tag)) continue;
    // A component whose root is the replaced one's rebuilds as a whole, with its own definition.
    const definition = registry.definitions.get(previous.definition.contract.tag)!.definition;
    const invocation = root.createElement(definition.contract.tag);
    const carried = carriedAttributes(previous, element);
    for (const { name, value } of previous.attributeInputs.element.attributes) setLiteralAttribute(invocation, name, value);
    const props: Record<string, unknown> = {};
    for (const name of Object.keys(definition.contract.props)) {
      const input = previous.propInputs[name] === undefined ? undefined : untracked(() => previous.propInputs[name]!.get());
      if (input?.present !== true) continue;
      // An input keeps its form: HTML text parses as an attribute does, a value as a framework's prop.
      if (input.source === "html") invocation.setAttribute(kebabCase(name), String(input.value));
      else props[name] = input.value;
    }
    const rendered = renderedInstances(previous, element);
    const restoreFocus = holdProjectedFocus(element, previous.projection?.nodes ?? []);
    documentState(root).release?.(element);
    disconnectRuntimeInstance(previous);
    element.replaceWith(invocation);
    invocation.append(...previous.projection?.nodes ?? []);
    const prepared = [prepareRuntimeInvocation(invocation, definition, false, undefined, undefined, false, previous.parent, props)];
    if (carried.length > 0) {
      let written: Element | undefined;
      prepared[0]!.instance.followers.push(next => {
        if (next === written) return;
        written = next;
        carryRootAttributes(next, carried);
      });
    }
    commitRuntimeInvocations(registry, prepared);
    lowerRenderedComponents(root, registry, prepared);
    const next = prepared[0]!.instance;
    applyComponentProps(next, props);
    // What the parent bound on the old instance's invocation now acts on this one, and follows its root.
    if (previous.bindings !== undefined) {
      for (const binding of previous.bindings) binding.component = next;
      next.bindings = previous.bindings;
    }
    next.followers.push(...previous.followers);
    followRoot(next, untracked(() => next.rootElement.get())!);
    // The instance, and each component instance its template renders at any depth, keeps its state:
    // the new template's nth instance of a tag takes the state of the old template's nth instance of it.
    const before = new Map([previous, ...previous.delegates].map((instance) => [instance.definition.contract.tag, [instance]]));
    const after = new Map([next, ...next.delegates].map((instance) => [instance.definition.contract.tag, [instance]]));
    for (const [tag, instances] of renderedInstances(next, untracked(() => next.rootElement.get())!)) after.set(tag, [...after.get(tag) ?? [], ...instances]);
    for (const [tag, instances] of rendered) before.set(tag, [...before.get(tag) ?? [], ...instances]);
    for (const [tag, instances] of after) instances.forEach((instance, index) => {
      const old = before.get(tag)?.[index];
      if (old !== undefined) carryState(old, instance);
    });
    restoreFocus?.();
  }
}

/** The component instances `instance`'s template renders under `rootElement`, at any depth and by tag in tree order; not those projected into it. */
function renderedInstances(instance: RuntimeInstance, rootElement: Element): Map<string, RuntimeInstance[]> {
  const rendered = new Map<string, RuntimeInstance[]>();
  const projected = instance.projection?.nodes ?? [];
  for (const element of Array.from(rootElement.querySelectorAll(COMPONENT_ROOT_SELECTOR))) {
    const found = runtimeInstances.get(element);
    if (found === undefined || found.element !== element || projected.some((node) => node.contains(element))) continue;
    for (const each of [found, ...found.delegates]) {
      const tag = each.definition.contract.tag;
      rendered.set(tag, [...rendered.get(tag) ?? [], each]);
    }
  }
  return rendered;
}

/** Gives `to` each state value of `from` whose name `to` declares, when the value conforms to its declared type. */
function carryState(from: RuntimeInstance, to: RuntimeInstance): void {
  for (const declaration of to.definition.declarations ?? []) {
    if (declaration.kind !== "state" || !from.definition.declarations?.some((kept) => kept.kind === "state" && kept.name === declaration.name)) continue;
    const value = untracked(() => from.scope.get(declaration.name))!;
    if (conformsAtDestination(value, declaredTypeAt(to.definition, declaration.name, to.scope))) to.scope.set(declaration.name, value);
  }
}

/** `componentRegistry.define(carrier)` steps 2 to 5, with the live delivery's parser. */
function defineCarrier(root: Document, carrier: HTMLTemplateElement): void {
  if (inlineDefinitionParser === undefined) {
    throw domError("Defining from a <template component> requires the live delivery's parser.", "NotSupportedError");
  }
  let definition: ComponentDefinition | undefined;
  try {
    definition = inlineDefinitionParser(carrier, `${root.URL}#template[component="${carrier.getAttribute("component")}"]`);
  } catch (error) {
    const code = error instanceof HtmlDiagnosticError ? error.diagnostic.code
      : error instanceof HtmlDiagnosticAggregateError ? error.diagnostics[0]?.code : undefined;
    if (code === undefined) throw error;
    throw domError(`${code}: ${(error as Error).message}`, "SyntaxError");
  }
  // The live loader is still preparing this carrier's stylesheets; it defines it once they are ready.
  if (definition === undefined) return;
  const tag = definition.contract.tag;
  const registry = registryFor(root);
  const registered = registry.definitions.get(tag)?.definition;
  if (checkDefinable(root, tag, carrier, () => registered !== undefined && sameDefinition(registered, definition))) return;
  const style = Array.from(carrier.content.children).find(
    (element): element is HTMLStyleElement => element.localName === "style");
  if (registered !== undefined) {
    // ponytail: a replacement applies its styles at once; stylesheet imports it adds load on the next reload.
    replaceDefinition(root, registry, { wrapper: carrier, style, definition });
    return;
  }
  // Stylesheet imports load asynchronously, as a document's own do: the definition registers and lowers
  // now, and its styles apply once its imports are in.
  const deferred = definitionPreparer !== undefined && hasUnresolvedImports(definition.css);
  registerDefinition(root, registry, tag, { wrapper: carrier,
    style: deferred ? undefined : installComponentStyles(definition, root, style, undefined, styleGraph(registry, [definition])), definition });
  if (deferred) {
    void definitionPreparer!(carrier).then((ready) => {
      const live = registry.definitions.get(tag);
      if (ready === undefined || live?.definition !== definition) return;
      const installed = installComponentStyles(ready, root, style, undefined, styleGraph(registry, [ready]));
      const names = stateNamesByDefinition.get(ready) ?? [];
      stateNamesByDefinition.set(definition, names);
      registry.definitions.set(tag, { ...live, definition: ready, style: installed });
      // Roots in the document start writing the states these styles test. ponytail: a root created
      // and not yet inserted while the imports loaded writes none; re-create it if its styles test state.
      recordTestedStates(root, { [tag]: names });
    });
  }
  carrier.remove();
  const state = documentState(root);
  if (state.rescan === undefined) lowerScopes(root, [root]);
  else state.rescan();
}

/**
 * `componentRegistry.create` step 5: lowers an invocation of `tag` holding `nodes`, with `props` as
 * its inputs, and returns the native root, outside the document.
 */
function createInstance(root: Document, tag: string, props: Readonly<Record<string, unknown>>, nodes: readonly Node[]): Element {
  const registry = registryFor(root);
  const invocation = root.createElement(tag);
  invocation.append(...nodes);
  root.createDocumentFragment().append(invocation);
  const state = documentState(root);
  const wasStatic = state.staticRendering;
  // ponytail: an observed document connects the instance when it is inserted, as any instance;
  // explicit lowering, which observes nothing, connects it as it lowers, as it does every instance.
  if (state.observer !== undefined) state.staticRendering = true;
  try {
    const prepared = [prepareRuntimeInvocation(invocation, registry.definitions.get(tag)!.definition, false,
      undefined, undefined, false, undefined, props)];
    commitRuntimeInvocations(registry, prepared);
    lowerRenderedComponents(root, registry, prepared);
    // The props are the instance's explicit input, as a framework attachment's are.
    applyComponentProps(prepared[0]!.instance, props);
    const element = prepared[0]!.instance.element!;
    element.remove();
    return element;
  } finally {
    state.staticRendering = wasStatic === true;
  }
}

/**
 * Renders a `<template slot>` that code gave a compiled component, as this runtime renders an
 * authored one at the top of a document: parsed with the slot's props in scope, rendered afresh for
 * each outlet, and re-rendered as those props change. Its shape is the compiled `ScopedTemplate`.
 */
function liveSlotTemplate(root: Document, carrier: HTMLTemplateElement, names: readonly string[]): unknown {
  const definition = { contract: { tag: "", props: {} }, template: { kind: "element", name: "template", attributes: [], children: [] }, source: { file: root.URL } } as unknown as ComponentDefinition;
  const content = projectedSlotParser!(carrier, definition, names);
  type Rendering = { n: Node; s: Record<string, unknown>; z: (() => void)[]; scope: ReactiveScope };
  return {
    l: new Set(),
    m: (_dirty: unknown, props: Record<string, unknown>): Rendering => {
      const scope = new ReactiveScope(Object.entries(props) as [string, Value][]);
      const owned = new RenderOwned();
      const context = {
        definition, owned, refs: {}, projectedNodes: [], projectedSlotNames: new WeakMap(), slotInsertions: [],
        selectBindings: [], rootNode: definition.template, frameworkOwned: false, committed: true,
      } as unknown as RuntimeRenderContext;
      const fragment = root.createDocumentFragment();
      fragment.append(...renderChildren(content, scope, root, context));
      for (const applySelection of context.selectBindings) applySelection();
      return { n: fragment, s: { ...props }, z: [() => owned.stop()], scope };
    },
    p: (rendering: Rendering): void => {
      for (const [name, value] of Object.entries(rendering.s)) {
        if (!Object.is(untracked(() => rendering.scope.get(name)), value)) rendering.scope.set(name, value as Value);
      }
    },
  };
}

/** A live instance's prop channel; a compiled root attached here takes its own. */
function liveChannel(element: Element): PropChannel | undefined {
  const instance = runtimeInstance(element);
  if (instance === undefined) return compiledHandle(element)?.B?.u;
  return (props) => {
    checkProps(Object.keys(instance.definition.contract.props), props, instance.definition.contract.tag);
    applyComponentProps(instance, props);
  };
}

function boundedDiscoverySelector(selector: string): string {
  // JSDOM's selector engine accepts at most 2048 characters. A large catalog uses native
  // universal discovery; collect still selects registered tags and rendered roots in DOM order.
  return selector.length > 2048 ? "*" : selector;
}

function discoverySelector(registry: DocumentRegistry): string {
  return registry.discoverySelector ??=
    boundedDiscoverySelector([
      "template[component]",
      COMPONENT_ROOT_SELECTOR,
      ...Array.from(registry.definitions.keys()),
    ].join(","));
}

/**
 * Parses an inline `<template component>` carrier. Only a page that authors definitions in HTML
 * needs a parser, so the live entry points install one and a build-time graph never carries it.
 */
export type InlineDefinitionParser = (carrier: Element, source: string) => ComponentDefinition | undefined;
export type ProjectedSlotParser = (
  carrier: HTMLTemplateElement,
  definition: ComponentDefinition,
  names: readonly string[],
) => readonly TemplateNode[];

let inlineDefinitionParser: InlineDefinitionParser | undefined;
/** Resolves an inline definition's stylesheet imports; the live loader installs it and reports its failures. */
export type DefinitionPreparer = (carrier: HTMLTemplateElement) => Promise<ComponentDefinition | undefined>;
let definitionPreparer: DefinitionPreparer | undefined;

/** Lets the live loader resolve the stylesheet imports of a definition `componentRegistry.define` registers. */
export function installDefinitionPreparer(prepare: DefinitionPreparer): void {
  definitionPreparer = prepare;
}
let projectedSlotParser: ProjectedSlotParser | undefined;

/** Lets the live delivery teach this runtime to read definitions authored in the document. */
export function installInlineDefinitionParser(parse: InlineDefinitionParser): void {
  inlineDefinitionParser = parse;
}

/** The live delivery installs this; generated definitions never import the parser. */
export function installProjectedSlotParser(parse: ProjectedSlotParser): void {
  projectedSlotParser = parse;
}

function parseDefinition(wrapper: HTMLTemplateElement, index: number): LiveDefinition | undefined {
  const tag = wrapper.getAttribute("component") ?? "";
  const source = `${wrapper.ownerDocument.URL}#template[component="${tag}"][${index + 1}]`;
  if (wrapper.hasAttribute("src")) {
    fail("HL001", "External definitions require the application-owned graph resolver.", source);
  }
  if (inlineDefinitionParser === undefined) {
    fail(
      "HR007",
      "Reading a definition from the document requires the live delivery's parser; " +
        "a build-time graph registers already parsed definitions instead.",
      source,
    );
  }
  const definition = inlineDefinitionParser(wrapper, source);
  if (definition === undefined) return undefined;
  const style = Array.from(wrapper.content.children).find(
    (element): element is HTMLStyleElement => element.localName === "style",
  );

  return {
    wrapper,
    style,
    definition,
  };
}

/** Installs an already validated external/package graph without reparsing or executing it. */
export function installComponentGraph(
  graph: ComponentGraph,
  root: Document = document,
): number {
  const registry = registryFor(root);
  let installed = 0;
  const installing = [...graph.nodes.values()].filter((node) => !node.shadowedByCustomElement).map((node) => node.definition);
  const styles = styleGraph(registry, installing);
  for (const node of graph.nodes.values()) {
    if (node.shadowedByCustomElement) continue;
    const tag = node.definition.contract.tag;
    const registered = registry.definitions.get(tag)?.definition;
    if (registered !== undefined) {
      if (!sameDefinition(registered, node.definition)) replaceDefinition(root, registry, { definition: node.definition, style: undefined }, styles);
      continue;
    }
    const style = installComponentStyles(node.definition, root, undefined, undefined, styles);
    registerDefinition(root, registry, tag, {
      definition: node.definition,
      style,
    });
    installed += 1;
  }
  // Definitions installed into an observed document apply to the instances already waiting in it.
  if (installed > 0) documentState(root).rescan?.();
  return installed;
}

function propValidity(instance: RuntimeInstance): Validity {
  return validateComponentProps(instance.definition.contract,
    (name) => {
      const input = instance.propInputs[name]?.get();
      return input?.present ? input.value : instance.scope.get(name);
    },
    (name) => instance.scope.get(name),
    (name) => instance.propInputs[name]?.get().source ?? "value");
}

function rootPropValidity(instance: RuntimeInstance): Validity {
  if (instance.delegates.length === 0) return propValidity(instance);
  const errors = [instance, ...instance.delegates].flatMap((entry) => propValidity(entry).errors);
  return errors.length === 0 ? { valid: true, errors: [] } : { valid: false, errors };
}

function propAttributeNames(
  definition: ComponentDefinition,
  hydration: boolean,
): Readonly<Record<string, string>> {
  let names = definitionAttributes.get(definition);
  if (names === undefined) {
    const invocation = Object.create(null) as Record<string, string>;
    const hydrated = Object.create(null) as Record<string, string>;
    for (const name of Object.keys(definition.contract.props)) {
      const attributeName = kebabCase(name);
      invocation[attributeName] = name;
      hydrated[propAttribute(definition.contract.tag, name)] = name;
    }
    names = [invocation, hydrated];
    definitionAttributes.set(definition, names);
  }
  return names[hydration ? 1 : 0];
}

/** An instance's props, state, and computed values, as its expressions read them. */
function componentScope(
  definition: ComponentDefinition,
  values: Readonly<Record<string, PropValue | undefined>>,
  parent?: RuntimeInstance,
  restored?: RenderedInstanceRecord,
): { readonly scope: ReactiveScope; readonly effects: ReactiveOwner[]; readonly initialize: () => void } {
  const scope = new ReactiveScope();
  declareTypes(scope, definition);
  for (const [name, prop] of Object.entries(definition.contract.props)) {
    // The effective value seen by expressions: passed value, default, or null.
    scope.set(
      name,
      (values[name] !== undefined
        ? values[name]!
        : prop.default === undefined ? null : prop.default) as Value,
    );
    if (values[name] === undefined && prop.default === undefined) scope.setInputStatus(name, UNRESOLVED_INPUT);
  }

  const declarations = definition.declarations ?? [];
  for (const declaration of declarations) {
    if (
      declaration.kind === "state" || declaration.kind === "computed" ||
      declaration.kind === "data"
    ) scope.set(declaration.name, null);
  }
  // An `as` list is filled from the projection before the template renders (installAcceptedChildren).
  for (const slot of definition.contract.slots === undefined ? [] : Object.values(definition.contract.slots)) {
    if (slot.as !== undefined) scope.set(slot.as, []);
  }
  for (const script of definition.scripts ?? []) {
    if (script.name !== undefined) scope.set(script.name, { pending: false, ok: false, error: null });
  }
  for (const declaration of declarations) {
    if (declaration.kind === "data") {
      scope.set(declaration.name, { pending: true, value: null, error: null, ok: false });
    } else if (declaration.kind === "state") {
      scope.set(
        declaration.name,
        restored !== undefined && Object.hasOwn(restored.state, declaration.name) ? restored.state[declaration.name] as Value
          : declaration.expression === undefined ? null : evalValue(declaration.expression.source, scope),
      );
    }
  }
  const effects: ReactiveOwner[] = [];
  for (const declaration of declarations) {
    if (declaration.kind === "context") {
      let provider = parent;
      while (provider !== undefined && (
        provider.definition.contract.tag !== declaration.from ||
        !provider.definition.declarations?.some((candidate) =>
          candidate.kind === "state" && candidate.name === declaration.name)
      )) provider = provider.parent;
      if (provider === undefined) {
        fail("HR009", `<${definition.contract.tag}> requires context \`${declaration.name}\` from <${declaration.from}>.`);
      }
      const source = provider.scope;
      effects.push(scope.defineComputed(declaration.as ?? declaration.name, () => source.get(declaration.name)!));
      continue;
    }
    if (declaration.kind !== "computed" || declaration.expression === undefined) continue;
    effects.push(scope.defineComputed(
      declaration.name,
      () => evalConforming(declaration.expression!, scope, definition) as Value,
    ));
  }
  const initializers = declarations.flatMap(declaration => {
    if (declaration.kind !== "state" || declaration.initializer === undefined) return [];
    const initialized = restored !== undefined && Object.hasOwn(restored.state, declaration.name) &&
      (restored.initialized === undefined || restored.initialized.includes(declaration.name));
    const owner = scope.defineInitializer(declaration.name, () => {
      const value = evalConforming(declaration.initializer!, scope, definition);
      if (value === ABSENT || value === NONCONFORMING || value === undefined) return NONCONFORMING;
      if (!conformsAtDestination(value, declaredTypeAt(definition, declaration.name, scope))) {
        warnAuthored(definition, `initializer:${declaration.name}`, `Initializer for \`${declaration.name}\` does not satisfy its declared type.`);
        return NONCONFORMING;
      }
      return value;
    }, initialized);
    effects.push(owner);
    return [owner];
  });
  return { scope, effects, initialize: () => { for (const owner of initializers) owner.start(); } };
}

interface IncomingProp {
  readonly value: unknown;
  readonly source: "html" | "value";
  readonly attributePresent: boolean;
}

function parseIncomingProps(
  contract: ComponentContract,
  incoming: Readonly<Record<string, IncomingProp>>,
): Record<string, PropValue | undefined> {
  const values = Object.create(null) as Record<string, PropValue | undefined>;
  for (const [name, prop] of Object.entries(contract.props)) {
    const item = incoming[name];
    if (item !== undefined && prop.select === undefined) {
      values[name] = invocationValue(prop, item.value, item.source, item.attributePresent);
    }
  }
  for (const [name, prop] of Object.entries(contract.props)) {
    const item = incoming[name];
    if (item !== undefined && prop.select !== undefined && contract.props[prop.select.from] !== undefined) {
      const type = selectedPropType(contract, prop, values);
      values[name] = invocationValue(prop, item.value, item.source, item.attributePresent, type);
    }
  }
  return values;
}

function readInvocation(
  invocation: Element,
  definition: ComponentDefinition,
  hydration = false,
  parent?: RuntimeInstance,
  frameworkProps?: Readonly<Record<string, unknown>>,
): {
  readonly scope: ReactiveScope;
  readonly effects: ReactiveOwner[];
  readonly explicit: Set<string>;
  readonly propInputs: Readonly<Record<string, ReactiveSignal<PropInput>>>;
  readonly inputRevisions?: Map<string, number>;
} {
  const contract = definition.contract;
  const restored = hydration && frameworkProps === undefined
    ? renderedInstanceRecord(invocation, contract.tag) : undefined;
  const names = propAttributeNames(definition, hydration);
  const incoming = Object.create(null) as Record<string, IncomingProp>;
  for (const attribute of Array.from(invocation.attributes)) {
    const propName = restored === undefined ? names[asciiLowerCase(attribute.name)] : undefined;
    if (propName === undefined) continue;
    incoming[propName] = { value: attribute.value, source: "html", attributePresent: !hydration };
  }
  if (restored !== undefined) {
    for (const name of Object.keys(contract.props)) {
      const input = restored.inputs[name];
      if (input?.present) incoming[name] = { value: input.value, source: input.source, attributePresent: false };
    }
  }
  for (const [name, input] of Object.entries(frameworkProps ?? {})) {
    const prop = contract.props[name];
    if (prop !== undefined) {
      if (input === undefined) delete incoming[name];
      else incoming[name] = { value: input, source: "value", attributePresent: false };
    }
  }

  const bindings = pendingInvocationBindings.get(invocation)?.filter(binding => binding.tag === contract.tag) ?? [];
  const boundInputs = new Map(bindings.flatMap(binding => [...binding.inputs]));
  for (const [name, input] of boundInputs) {
    const bootstrap = incoming[name];
    delete incoming[name];
    if (input.status.ready) {
      // A selected input can already have the invocation's HTML bootstrap form. Preserve
      // its initial coercion; object data and later updates use the typed value channel.
      const serializable = input.value !== null && (typeof input.value !== "object" || Array.isArray(input.value));
      incoming[name] = contract.props[name]?.select !== undefined && serializable && bootstrap?.source === "html"
        ? bootstrap
        : { value: input.value, source: "value", attributePresent: false };
    }
  }

  const values = parseIncomingProps(contract, incoming);
  if (restored !== undefined) {
    for (const name of Object.keys(contract.props)) values[name] = restored.props[name] as PropValue;
  }
  const propInputs = Object.create(null) as Record<string, ReactiveSignal<PropInput>>;
  for (const name of Object.keys(contract.props)) {
    const item = incoming[name];
    propInputs[name] = createSignal(restored?.inputs[name] ?? (item === undefined
      ? { value: null, source: "value", present: false }
      : { value: item.value, source: item.source, present: true, provided: values[name] !== undefined }));
  }

  // Props are attributes on the invocation (or, when hydrating, the recorded `data-<tag>-prop-<name>` of the
  // author's explicit attributes). They are never read from JavaScript properties.
  const { scope, effects, initialize } = componentScope(definition, values, parent, restored);
  for (const [name, input] of boundInputs) {
    if (!input.status.ready || values[name] !== undefined) {
      const item = incoming[name];
      propInputs[name]!.set({ value: item?.value ?? null, source: item?.source ?? "value", present: input.status.ready, provided: true });
      scope.setInputStatus(name, input.status);
    }
  }
  if (restored !== undefined) {
    for (const [name, prop] of Object.entries(contract.props)) {
      const input = restored.inputs[name];
      if (!(input?.provided ?? input?.present) && !(input?.producer && input.present) && prop.default === undefined) scope.setInputStatus(name, UNRESOLVED_INPUT);
      const status = restored.availability?.[name];
      if (status !== undefined) scope.setInputStatus(name, status);
    }
  }
  for (const [name, prop] of Object.entries(contract.props)) {
    if (prop.select === undefined || contract.props[prop.select.from] !== undefined) continue;
    const item = incoming[name];
    if (item !== undefined) {
      const type = selectedPropType(contract, prop, { [prop.select.from]: scope.get(prop.select.from) });
      values[name] = invocationValue(prop, item.value, item.source, item.attributePresent, type);
      if (values[name] !== undefined) scope.set(name, values[name] as Value);
    }
  }
  initialize();
  const explicit = new Set(restored?.explicit ?? Object.keys(incoming).filter((name) => incoming[name]?.value !== null));
  const declarations = definition.declarations ?? [];
  const definitionBase = (() => {
    try { return new URL(definition.source.file, invocation.ownerDocument.baseURI).href; }
    catch { return invocation.ownerDocument.baseURI; }
  })();
  for (const declaration of declarations) {
    if (declaration.kind !== "data" || declaration.source === undefined) continue;
    const data = declaration as DataDeclaration;
    const dataSource = declaration.source;
    const acceptedParameters = new Map<string, Value>();
    const readParameter = (parameter: DataDeclaration["parameters"][number]): { value: Value; valid: boolean } => {
      const evaluated = evalConforming(parameter.expression, scope, definition);
      if (evaluated === NONCONFORMING) return { value: acceptedParameters.get(parameter.name) ?? null, valid: false };
      const value = evaluated === ABSENT ? null : evaluated;
      acceptedParameters.set(parameter.name, value);
      return { value, valid: true };
    };
    const resource = new DataResource({
      source: dataSource,
      baseURL: definitionBase,
      ...(data.type === undefined ? {} : { type: data.type }),
      ...(data.debounce === undefined ? {} : { debounce: parseDuration(data.debounce) ?? 0 }),
      ...(data.poll === undefined ? {} : { poll: parseDuration(data.poll) ?? 0 }),
      sampleParameters: () => Object.fromEntries(data.parameters.map((parameter) => [
        parameter.name, untracked(() => readParameter(parameter).value),
      ])),
      onState: (state) => scope.set(data.name, state as unknown as Value),
    });
    const active = !documentState(invocation.ownerDocument).staticRendering;
    effects.push(createEffect(scope.scheduler, () => () => resource.disconnect(), 0, active));
    effects.push(createEffect(scope.scheduler, () => {
      let valid = true;
      // The `from` parameters subscribe, and only a change to them requests again; the others only
      // record what they accept. A request samples every parameter as it is sent. A whole list sent
      // as a parameter goes out item by item, so it depends on its items too.
      const parameters: Record<string, Value> = {};
      for (const parameter of data.parameters) {
        if (parameter.mode !== "from") { untracked(() => readParameter(parameter)); continue; }
        const result = readParameter(parameter);
        if (!result.valid) valid = false;
        if (Array.isArray(result.value)) readItems(result.value);
        parameters[parameter.name] = result.value;
      }
      if (!valid) return;
      untracked(() => resource.update(parameters));
    }, 0, active));
  }
  return { scope, effects, explicit, propInputs,
    ...(restored?.revisions === undefined ? {} : { inputRevisions: new Map(Object.entries(restored.revisions)) }) };
}

/** A child scope layer whose locals shadow the parent (for $each/$with/$match aliases). */
function layer(parent: ReactiveScope, locals: Record<string, Value>): ReactiveScope {
  return parent.fork(Object.entries(locals));
}

function typedLayer(parent: ReactiveScope, locals: Record<string, Value>, types: Readonly<Record<string, TypeNode | undefined>>): ReactiveScope {
  const child = layer(parent, locals);
  declareLayerTypes(child, parent, types);
  return child;
}

function evalValue(expression: string, scope: Scope): Value {
  try {
    return evaluate(expression, scope);
  } catch (error) {
    if (error instanceof UndeclaredName) fail("HB001", error.message);
    throw error;
  }
}

/** Each immutable type layer shares metadata checks without retaining instance values. */
const referenceChecks = new WeakMap<object, WeakMap<CompiledExpression, ReferenceChecks>>();

const reportedAuthoredWarnings = new WeakMap<ComponentDefinition, Set<string>>();

function warnAuthored(definition: ComponentDefinition, location: string, message: string): void {
  let reported = reportedAuthoredWarnings.get(definition);
  if (reported === undefined) reportedAuthoredWarnings.set(definition, reported = new Set());
  if (reported.has(location)) return;
  reported.add(location);
  console.warn(`${definition.source.file}: HR007: ${message}`);
}

function checksFor(expression: CompiledExpression, scope: ReactiveScope, definition: ComponentDefinition): ReferenceChecks {
  const resolver = scope.typeOfDeclaredPath;
  const key = resolver ?? definition;
  let cache = referenceChecks.get(key);
  if (cache === undefined) referenceChecks.set(key, cache = new WeakMap());
  const known = cache.get(expression);
  if (known !== undefined) return known;
  const types = new WeakMap<ReferencePath, { type: TypeNode | undefined; selected: boolean }>();
  const checks: ReferenceChecks = {
    typeOf(reference, values) {
      let known = types.get(reference);
      if (known === undefined) {
        const selected = definition.contract.props[reference.root]?.select !== undefined;
        let type = selected ? undefined : resolver === undefined
          ? declaredTypeAt(definition, reference.root) : resolver(reference.root);
        if (!selected) for (const step of reference.staticKeys ?? []) {
          if (type === undefined) break;
          type = typeAtKey(type, step);
        }
        known = { type, selected };
        types.set(reference, known);
      }
      if (!known.selected) return known.type;
      const selected = (): TypeNode | undefined => {
        let type = resolver === undefined ? declaredTypeAt(definition, reference.root, values) : resolver(reference.root, values);
        for (const step of reference.staticKeys ?? []) {
          if (type === undefined) break;
          type = typeAtKey(type, step);
        }
        return type;
      };
      return observingInputs() ? withoutInputObservation(selected) : selected();
    },
    atKey: typeAtKey,
    accepts(reference, value, type) {
      if (value === NONCONFORMING) return false;
      if (value === ABSENT || value === null || type === undefined || conformsAtReference(value, type)) return true;
      warnAuthored(definition, `expression:${expression.source}:${reference.name}`,
        `Reference \`${reference.name}\` must satisfy ${formatType(type)}.`);
      return false;
    },
  };
  cache.set(expression, checks);
  return checks;
}

function evalConforming(
  expression: string | CompiledExpression,
  scope: ReactiveScope,
  definition: ComponentDefinition,
): Value | typeof NONCONFORMING {
  try {
    const compiled = typeof expression === "string" ? compileExpression(expression) : expression;
    return evaluateCompiled(compiled, scope, compiled.dependencies.length === 0 ? undefined : checksFor(compiled, scope, definition));
  } catch (error) {
    if (error instanceof UndeclaredName) fail("HB001", error.message);
    throw error;
  }
}


/** Weak tags reuse the existing effect ownership; row removal releases every indexed binding. */
const indexedSelections = new WeakMap<ReactiveEffect, string>();

/** The outer root a keyed selection compares with, compiled as its `$root` reference. */
const selectedRoot = (root: CompiledExpression): string => (root.ast as Extract<ExpressionNode, { kind: "id" }>).name;

/**
 * What one rendering of the root owns: its effects, including those later `$if`/`$each` renders
 * add. A root switch stops them all and starts afresh.
 */
class RenderOwned {
  /** Flat creation order for instance pause/resume and root replacement. */
  readonly effects: Set<ReactiveEffect>;
  /** Structural ownership includes descendants added after the first render. */
  readonly #entries = new Set<ReactiveEffect | RenderOwned>();
  readonly #root: RenderOwned;
  #stopped = false;

  constructor(readonly parent?: RenderOwned) {
    this.#root = parent === undefined ? this : parent.#root;
    this.effects = parent?.effects ?? new Set();
    if (parent !== undefined) {
      this.#stopped = parent.#stopped || this.#root.#stopped;
      if (!this.#stopped) parent.#entries.add(this);
    }
  }

  add(effect: ReactiveEffect): void {
    if (effect.stopped) return;
    if (this.#stopped || this.#root.#stopped) {
      effect.stop();
      return;
    }
    this.#entries.add(effect);
    this.effects.add(effect);
    effect.registration = this;
  }

  release(effect: ReactiveEffect): void {
    this.#entries.delete(effect);
    this.effects.delete(effect);
  }

  select(root: string): void {
    for (const entry of this.#entries) {
      if (entry instanceof RenderOwned) entry.select(root);
      else if (indexedSelections.get(entry) === root) entry.schedule();
    }
  }

  stop(): void {
    if (this.#stopped) return;
    this.#stopped = true;
    if (this.parent !== undefined) this.parent.#entries.delete(this);
    let failed = false;
    let failure: unknown;
    const stop = (owner: ReactiveEffect | RenderOwned): void => {
      try { owner.stop(); }
      catch (error) { if (!failed) { failed = true; failure = error; } }
    };
    // Root replacement retains the old flat cleanup order. A local group stops its tree.
    if (this.parent === undefined) for (const effect of this.effects) stop(effect);
    for (const owner of this.#entries) stop(owner);
    this.#entries.clear();
    if (failed) throw failure;
  }
}

function renderOwned(parent?: RenderOwned): RenderOwned {
  return new RenderOwned(parent);
}

function ownedContext(context: RuntimeRenderContext, owned: RenderOwned): RuntimeRenderContext {
  // Preserve live root/committed fields and inherited namespace/projection context fields.
  return Object.create(context, { owned: { value: owned, enumerable: true } }) as RuntimeRenderContext;
}

interface RuntimeRenderContext {
  readonly callerProps?: DocumentRenderingOptions["props"];
  readonly definition: ComponentDefinition;
  readonly asScope?: ReactiveScope;
  readonly claimedSlot?: SlotNode;
  readonly sharedProjection?: true;
  readonly plainProjection?: { claims?: ProjectionClaims };
  readonly attributeInputs?: InvocationAttributeInputs;
  owned: RenderOwned;
  readonly refs: Record<string, Element | Element[]>;
  readonly selection?: {
    readonly key: CompiledExpression;
    readonly scope: ReactiveScope;
    readonly bindings: ReadonlyMap<CompiledExpression, CompiledExpression>;
  };
  root?: Element;
  readonly projectedNodes: readonly Node[];
  readonly projectedSlotNames: WeakMap<Node, string>;
  readonly slotInsertions: SlotInsertion[];
  readonly selectBindings: Array<() => void>;
  /** The definition's root element, or the root `$match` arm this instance chose. */
  rootNode: ElementNode;
  readonly frameworkOwned: boolean;
  committed: boolean;
  /** Server slot ranges, consumed in template order while hydrating. */
  hydrationRanges?: HydrationRange[] | undefined;
  /** Server ranges `<slot of>` outlets rendered (`of` on their start mark), consumed in template order while hydrating. */
  childRanges?: HydrationRange[] | undefined;
  /** SVG while rendering inside an `<svg>` subtree (outside `<foreignObject>`); otherwise HTML. */
  readonly namespace?: typeof SVG_NAMESPACE;
}

interface ProjectedTemplate {
  readonly node: ElementNode;
  readonly scope: ReactiveScope;
  readonly context: RuntimeRenderContext;
}

const projectedTemplates = new WeakMap<HTMLTemplateElement, ProjectedTemplate>();
/** A consumer region's start mark, for an element with `slot`: that slot, and the region's end mark. */
const regionSlots = new WeakMap<Node, readonly [slot: string, end: Node]>();

/** The slot a region's element names, which its marks and content are projected into. */
function registerRegionSlot(node: ElementNode | SlotNode, start: Node, end: Node): boolean {
  if (node.kind !== "element") return false;
  const slot = node.attributes.find((attribute) => attribute.kind === "literal" && attribute.name === "slot");
  if (slot?.kind === "literal") regionSlots.set(start, [slot.value, end]);
  return slot !== undefined;
}

/** Region start marks an invocation projected, as its children or from a server's slot ranges. */
const projectedRegions = new WeakSet<Node>();

/** Content a region for a named slot renders is projected content wherever it renders, as `:slotted()` selects it. */
function markRegionContent(start: Node, nodes: readonly Node[]): void {
  if (projectedRegions.has(start)) for (const node of nodes) markProjectedRoot(node);
}
/** The element roots each consumer `<template slot>` renders, one set per outlet rendering it now. */
const templateRenderings = new WeakMap<HTMLTemplateElement, Set<Element[]>>();

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

// Bound attribute names reach the runtime lowercased (`:viewBox` is tokenized as `:viewbox`), so
// let the HTML parser apply its own SVG attribute adjustment table rather than shipping a copy.
const svgAttributeNames = new Map<string, string>();

function attributeNameFor(element: Element, name: string): string {
  if (element.namespaceURI !== SVG_NAMESPACE) return name;
  let adjusted = svgAttributeNames.get(name);
  if (adjusted === undefined) {
    const parser = element.ownerDocument.createElement("template");
    parser.innerHTML = `<svg ${name}>`;
    adjusted = (parser.content.firstChild as Element).attributes[0]?.name ?? name;
    svgAttributeNames.set(name, adjusted);
  }
  return adjusted;
}

/** Create an element in the namespace its template position implies. */
function createTemplateElement(document: Document, name: string, context: RuntimeRenderContext): Element {
  if (name === "svg" || context.namespace === SVG_NAMESPACE) {
    return document.createElementNS(SVG_NAMESPACE, name);
  }
  return document.createElement(name);
}

/** The context for an element's children: entering `<svg>` switches to SVG, `<foreignObject>` back to HTML. */
function childContextFor(element: Element, context: RuntimeRenderContext): RuntimeRenderContext {
  const namespace = element.namespaceURI === SVG_NAMESPACE && element.localName !== "foreignObject"
    ? SVG_NAMESPACE
    : undefined;
  if (namespace === context.namespace) return context;
  // Inherit so live fields (committed, root) keep reading from the shared render context.
  return Object.create(context, { namespace: { value: namespace, enumerable: true } }) as RuntimeRenderContext;
}

function ownEffect(
  context: RuntimeRenderContext,
  scope: ReactiveScope,
  run: () => void | (() => void),
  priority = 1,
): ReturnType<typeof createEffect> {
  const owned = context.owned;
  const effect = createEffect(scope.scheduler, run, priority);
  owned.add(effect);
  return effect;
}

function resolveWritablePath(scope: ReactiveScope, path: WritablePath): (string | number)[] | undefined {
  const resolved: (string | number)[] = [];
  for (const segment of path) {
    const key = typeof segment === "object" ? evaluateCompiled(segment.expression, scope) : segment;
    if (typeof key !== "string" && typeof key !== "number") return undefined;
    resolved.push(key);
  }
  return resolved;
}

/**
 * What a null write at `path` stores: the state's declared `value` there, fresh, or null without one
 * (types#null-and-missing-values). `host.reset` writes the same value at a state's root.
 */
function revertedAt(definition: ComponentDefinition, path: readonly (string | number)[]): Value {
  const declaration = definition.declarations?.find((item) => item.kind === "state" && item.name === path[0]);
  return initialAt(declaration?.kind === "state" ? declaredStateValue(declaration) : null, path.slice(1)) as Value;
}

function setWritablePath(scope: ReactiveScope, path: WritablePath, value: Value): void {
  const [root, ...segments] = path;
  if (typeof root !== "string") return;
  if (segments.length === 0) {
    scope.setExisting(root, value);
    return;
  }
  let target = scope.get(root) as Record<PropertyKey, unknown> | undefined;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index]!;
    const key = typeof segment === "object" ? evaluateCompiled(segment.expression, scope) : segment;
    if ((typeof key !== "string" && typeof key !== "number") || target == null) return;
    target = target[key] as Record<PropertyKey, unknown> | undefined;
  }
  const last = segments.at(-1)!;
  const key = typeof last === "object" ? evaluateCompiled(last.expression, scope) : last;
  if ((typeof key === "string" || typeof key === "number") && target != null) target[key] = value;
}



const eventDependentHandlers = new WeakMap<HandlerDeclaration, boolean>();

function runHandler(
  declaration: HandlerDeclaration,
  element: Element,
  scope: ReactiveScope,
  context: RuntimeRenderContext,
  event: Event,
): void {
  // Per-invocation lexical scope preserves the outer event during synchronous nested dispatch.
  let readsEvent = eventDependentHandlers.get(declaration);
  if (readsEvent === undefined) {
    readsEvent = declaration.steps.some((step) => [step.guard, ...("value" in step ? [step.value] : [])]
      .some((expression) => expression?.dependencies.some((name) => name.split(".", 1)[0] === "$$event")));
    eventDependentHandlers.set(declaration, readsEvent);
  }
  if (readsEvent) scope = scope.fork([["$$event", event]]);
  for (const step of declaration.steps) {
    if (step.guard !== undefined) {
      const guard = evalConforming(step.guard, scope, context.definition);
      if (guard === NONCONFORMING || !truthy(guard)) continue;
    }
    if (step.kind === "set") {
      let next = evalConforming(step.value, scope, context.definition);
      // A number that is not finite is an invalid result, as ordinary invalid input: no write, no warning.
      if (next === NONCONFORMING || typeof next === "number" && !Number.isFinite(next)) continue;
      const path = resolveWritablePath(scope, step.writablePath);
      if (path === undefined) continue;
      if (next == null) next = revertedAt(context.definition, path);
      if (!conformsAtDestination(next, declaredTypeAt(context.definition, path, scope))) {
        warnAuthored(context.definition, `handler:${declaration.name}:${step.path}`, `State \`${step.path}\` does not satisfy its declared type.`);
        continue;
      }
      setWritablePath(scope, path, next);
    } else if (step.kind === "dispatch") {
      const declaration = eventDeclaration(context.definition, step.event);
      const detail = step.value === undefined ? undefined : evalConforming(step.value, scope, context.definition);
      if (detail === NONCONFORMING) continue;
      if (step.target === undefined) dispatchComponentEvent(context.root ?? element, step.event, detail, declaration);
      else {
        const recorded = context.refs[step.target];
        const targets = (Array.isArray(recorded) ? [...recorded] : recorded === undefined ? [] : [recorded])
          .filter((target) => target.isConnected)
          .sort((a, b) => a === b ? 0 : a.compareDocumentPosition(b) & 4 ? -1 : 1);
        dispatchComponentEvent(targets, step.event, detail, declaration);
      }
    } else {
      const recorded = context.refs[step.target];
      const target = Array.isArray(recorded) ? recorded[0] : recorded;
      if (step.kind === "focus") (target as HTMLElement | undefined)?.focus();
      else (target as HTMLInputElement | undefined)?.reportValidity?.();
    }
  }
}

const definitionRequestChecks = new WeakMap<ComponentDefinition, Map<string, RequestChecks>>();

/** A declared request's detail and answer checks; the request steps accept a `null` answer before checking. */
function requestChecks(definition: ComponentDefinition, name: string): RequestChecks | undefined {
  const request = definition.contract.requests?.[name];
  if (request === undefined) return undefined;
  let checks = definitionRequestChecks.get(definition);
  if (checks === undefined) definitionRequestChecks.set(definition, checks = new Map());
  let found = checks.get(name);
  if (found === undefined) {
    const detail = typeCheck(request.type);
    const answer = typeCheck(request.returns);
    checks.set(name, found = [(value) => detail(value, "$", "value").ok, (value) => answer(value, "$", "value").ok]);
  }
  return found;
}

function eventDeclaration(definition: ComponentDefinition, name: string): EventDeclaration | undefined {
  return (definition.declarations ?? []).find(
    (candidate): candidate is EventDeclaration => candidate.kind === "event" && candidate.name === name,
  );
}

/** Undeclared events keep the permissive default: bubbling, composed, and not cancelable. */
function dispatchComponentEvent(
  target: Element | readonly Element[],
  event: string,
  detail: unknown,
  declaration: EventDeclaration | undefined,
): boolean {
  if (declaration !== undefined && detail !== undefined) {
    // Literal <dispatch value> text is parsed while reading the definition. At dispatch time
    // both controller input and expr:value are JavaScript values, not HTML text to coerce.
    const parsed = parseTypedValue(detail, declarationTypeNode(declaration.type, declaration.shape)!, "$", "value");
    if (!parsed.ok) fail("HR002", `Event \`${event}\` detail does not satisfy its declared type.`);
  }
  const init = {
    detail,
    bubbles: declaration?.bubbles ?? true,
    composed: declaration?.composed ?? true,
    cancelable: declaration?.cancelable ?? false,
  };
  if (Array.isArray(target)) {
    let accepted = true;
    for (const element of target) {
      if (element.isConnected && !element.dispatchEvent(new CustomEvent(event, init))) accepted = false;
    }
    return accepted;
  }
  return (target as Element).dispatchEvent(new CustomEvent(event, init));
}

function bindEvents(
  element: Element,
  node: ElementNode,
  scope: ReactiveScope,
  context: RuntimeRenderContext,
  invocation?: InvocationBinding,
): void {
  for (const binding of node.events ?? []) {
    const declaration = (context.definition.declarations ?? []).find(
      (candidate): candidate is HandlerDeclaration =>
        candidate.kind === "handler" && candidate.name === binding.handler,
    )!;
    const capture = binding.modifiers.includes("capture");
    const once = binding.modifiers.includes("once");
    // Native `once` removes the listener after its first call; a later root must not re-arm it.
    let fired = false;
    const effect = ownEffect(context, scope, () => {
      const target = rootTarget(element, invocation);
      if (target === undefined || fired) return;
      const listener = (event: Event): void => {
        fired = once;
        if (!eventPasses(event, target, binding.modifiers)) return;
        if (binding.modifiers.includes("prevent")) event.preventDefault();
        if (binding.modifiers.includes("stop")) event.stopPropagation();
        runHandler(declaration, target, scope, context, event);
      };
      target.addEventListener(binding.name, listener, { capture, passive: binding.modifiers.includes("passive"), once });
      return () => target.removeEventListener(binding.name, listener, { capture });
    }, 2);
    invocation?.effects.push(effect);
  }
}

function setAttribute(element: Element, name: string, value: string | null): void {
  name = attributeNameFor(element, name);
  const namespace = attributeNamespace(name);
  if (namespace !== undefined) {
    writeNamespacedAttribute(element, namespace, name, name.slice(name.indexOf(":") + 1), value !== null && isUrlAttribute(name) && hasExecutableUrl(value) ? null : value);
    return;
  }
  if (value !== null && isUrlAttribute(name) && hasExecutableUrl(value)) value = null;
  if (element.getAttribute(name) === value) return;
  if (value === null) {
    element.removeAttribute(name);
  }
  else element.setAttribute(name, value);
}

function setLiteralAttribute(element: Element, name: string, value: string): void {
  const namespace = attributeNamespace(name);
  if (namespace === undefined) element.setAttribute(name, value);
  else element.setAttributeNS(namespace, name, value);
}

/**
 * An effect setting an element's whole content from a `$value` (escaped text) or `$html` (sanitized)
 * directive. It writes only content that differs from what it last wrote.
 */
function applyContent(
  element: Element,
  directive: DirectiveAttribute,
  scope: ReactiveScope,
  document: Document,
  definition: ComponentDefinition,
): () => void {
  let last: string | undefined;
  return () => {
    const value = evalConforming(directive.expression, scope, definition);
    if (value === NONCONFORMING || toText(value) === last) return;
    last = toText(value);
    // `$value` keeps a sole Text child and writes its data, as compiled output's `writeText` does.
    const text = element.firstChild;
    if (directive.name !== "value") element.replaceChildren(sanitizeFragment(last, document, markContentOnly));
    else if (last !== "" && text?.nodeType === 3 && text.nextSibling === null) (text as Text).data = last;
    else element.textContent = last;
  };
}

function compareValues(a: Value, b: Value): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return toText(a).localeCompare(toText(b));
}

/** Apply the `$each` modifiers: `$where` filter, `$sort` (comma keys, `-` = descending), `$limit`. */
function shapeList(
  items: readonly Value[],
  flow: Extract<Flow, { kind: "each" }>,
  scope: ReactiveScope,
  itemTypes: Readonly<Record<string, TypeNode | undefined>>,
): Value[] {
  // Rows stay plain: tracked like the proxy's reads, but no row ever needs its own proxy.
  let result = readItems(items);
  if (flow.where !== undefined) {
    const where = flow.where;
    result = result.filter((item) => truthy(evalValue(where, typedLayer(scope, { [flow.item]: item }, itemTypes))));
  }
  if (flow.sortKeys !== undefined) {
    // A `$sort` key is a path from the loop item (unlike `$key`, which is an expression):
    // `p.price,-p.name` sorts by price ascending then name descending, and `p` by the item itself.
    // A scalar-item list sorts by the value itself; the key then only carries its direction.
    const keys = flow.sortKeys;
    const sortValue = (item: Value, path: readonly string[]): Value =>
      path.length > 0 && item !== null && typeof item === "object" && !Array.isArray(item)
        ? evalValue(`$${flow.item}.${path.join(".")}`, layer(scope, { [flow.item]: item }))
        : item;
    result.sort((a, b) => {
      for (const { path, descending } of keys) {
        const order = compareValues(sortValue(a, path), sortValue(b, path));
        if (order !== 0) return descending ? -order : order;
      }
      return 0;
    });
  }
  if (flow.limit !== undefined) {
    const limit = evalValue(flow.limit, scope);
    if (typeof limit === "number") result = result.slice(0, Math.max(0, Math.trunc(limit)));
  }
  return result;
}

function materialize(nodes: readonly Node[], document: Document): Node[] {
  const fragment = document.createDocumentFragment();
  fragment.append(...nodes);
  return Array.from(fragment.childNodes);
}

function clearRange(start: Comment, end: Comment): void {
  let current = start.nextSibling;
  while (current !== null && current !== end) {
    const next = current.nextSibling;
    current.remove();
    current = next;
  }
}

function existingDynamicRange(candidate: Node | undefined): readonly [Comment, Comment] | undefined {
  if (!(candidate instanceof Comment) || candidate.data !== "html-next:start") return undefined;
  let depth = 1;
  for (let node = candidate.nextSibling; node !== null; node = node.nextSibling) {
    if (node instanceof Comment && node.data === "html-next:start") depth += 1;
    else if (node instanceof Comment && node.data === "html-next:end" && --depth === 0) return [candidate, node];
  }
  return undefined;
}

function rangeNodes(start: Node, end: Node): Node[] {
  const nodes: Node[] = [start];
  if (start === end) return nodes;
  for (let node = start.nextSibling; node !== null; node = node.nextSibling) {
    nodes.push(node);
    if (node === end) break;
  }
  return nodes;
}

/** Option regions can change without the select's bound value changing. */
function syncContainingSelect(after: Comment): void {
  const parent = after.parentElement;
  if (parent?.localName !== "select" && parent?.localName !== "optgroup") return;
  const select = parent.closest("select");
  if (!(select instanceof HTMLSelectElement)) return;
  const applySelection = selectValueBindings.get(select);
  if (applySelection !== undefined) queueMicrotask(applySelection);
}

function renderDynamicNode(
  node: ElementNode,
  scope: ReactiveScope,
  document: Document,
  passThrough: readonly RootAttribute[],
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  if (node.flow?.kind === "each") {
    return renderEachRegion(node, scope, document, passThrough, context, candidate);
  }
  const existing = context.committed ? existingDynamicRange(candidate) : undefined;
  const start = existing?.[0] ?? document.createComment("html-next:start");
  const end = existing?.[1] ?? document.createComment("html-next:end");
  const slotted = registerRegionSlot(node, start, end);
  const fragment = existing === undefined ? document.createDocumentFragment() : undefined;
  fragment?.append(start, end);
  let childOwned: RenderOwned | undefined;
  let adopting = existing !== undefined;
  // What the body was built for: its element (none for a false `$if`; null before a build completes),
  // and the scope holding its alias.
  let built: ElementNode | undefined | null = null;
  let bodyScope = scope;
  ownEffect(context, scope, () => {
    const flow = node.flow!;
    const test = flow.kind === "if" ? evalConforming(flow.test, scope, context.definition) : undefined;
    const aliased = flow.kind === "with" ? flow.binding === undefined ? evalConforming(flow.expr, scope, context.definition)
      : readInputStatus(scope, flow.binding.name, flow.binding.handlesError) as unknown as Value : undefined;
    const match = flow.kind === "match" ? prepareMatch(node, scope, context.definition) : undefined;
    if (test === NONCONFORMING || aliased === NONCONFORMING || match === NONCONFORMING) return;
    const chosen = flow.kind === "if" ? truthy(test!) ? node : undefined : flow.kind === "with" ? node : match!.chosen;
    const alias = flow.kind === "with" || flow.kind === "match" ? flow.alias : undefined;
    const value = flow.kind === "with" ? aliased! : match?.value;
    // The body rebuilds only when its decision does: the `$if` result or the `$match` arm. Otherwise
    // it stays, inputs and focus included, and its alias takes the new value.
    if (chosen === built) {
      if (alias !== undefined) bodyScope.set(alias, value!);
      return;
    }
    built = null;
    childOwned?.stop();
    const previous = adopting ? rangeNodes(start, end).slice(1, -1) : [];
    if (!adopting) clearRange(start, end);
    childOwned = renderOwned(context.owned);
    const childContext = ownedContext(context, childOwned);
    // The body's scope is its own, so writing its alias does not re-run this decision.
    bodyScope = alias === undefined ? scope : flow.kind === "with"
      ? typedLayer(scope, { [alias]: value! }, { [alias]: flow.aliasType ?? declaredExpressionType(flow.expressionPlan ?? flow.expr, scope) })
      : layer(scope, { [alias]: value! });
    let rendered: Node[] = [];
    if (chosen !== undefined) {
      // Render the body or winning arm, without its own flow marker, untracked: only the decision rebuilds it.
      const { flow: _flow, ...body } = chosen;
      rendered = untracked(() => renderInstance(body, bodyScope, document, flow.kind === "match" ? [] : passThrough, childContext, previous[0]));
    }
    const output = materialize(rendered, document);
    if (adopting) {
      for (const stale of previous) if (!output.includes(stale)) stale.parentNode?.removeChild(stale);
      adopting = false;
    }
    if (slotted) markRegionContent(start, output);
    end.before(...output);
    regionChanged(start);
    built = chosen;
    syncContainingSelect(end);
  });
  return fragment === undefined ? rangeNodes(start, end) : [fragment];
}

interface EachBlock {
  readonly start: Comment;
  readonly end: Comment;
  readonly scope: ReactiveScope;
  readonly owned: RenderOwned;
  /** Index in the last completed keyed run; a failed run leaves it as it was. */
  position: number;
}

function existingEachRange(candidate: Node | undefined, kind: "each" | "item"): readonly [Comment, Comment] | undefined {
  if (!(candidate instanceof Comment) || candidate.data !== `html-next:${kind}-start`) return undefined;
  let depth = 1;
  for (let node = candidate.nextSibling; node !== null; node = node.nextSibling) {
    if (!(node instanceof Comment)) continue;
    if (node.data === `html-next:${kind}-start`) depth += 1;
    else if (node.data === `html-next:${kind}-end` && --depth === 0) return [candidate, node];
  }
  return undefined;
}

function moveBlockBefore(block: EachBlock, reference: Node): void {
  if (block.end.nextSibling === reference) return;
  const nodes: Node[] = [];
  let current: Node | null = block.start;
  while (current !== null) {
    nodes.push(current);
    if (current === block.end) break;
    current = current.nextSibling;
  }
  const parent = reference.parentNode;
  if (parent === null) return;
  const moveBefore = (parent as Node & {
    moveBefore?: (node: Node, child: Node | null) => void;
  }).moveBefore;
  for (const node of nodes) {
    if (moveBefore === undefined) parent.insertBefore(node, reference);
    else moveBefore.call(parent, node, reference);
  }
}

function removeBlock(block: EachBlock): void {
  block.owned.stop();
  let current: Node | null = block.start;
  while (current !== null) {
    const next: Node | null = current.nextSibling;
    current.parentNode?.removeChild(current);
    if (current === block.end) break;
    current = next;
  }
}

/** Remove only adjacent stale blocks; foreign siblings and retained blocks split a group. */
function removeStaleBlocks(
  blocks: ReadonlyMap<unknown, EachBlock>,
  retained: ReadonlyMap<unknown, EachBlock>,
  start: Comment,
  end: Comment,
): void {
  let group: EachBlock[] = [];
  const flush = (): void => {
    if (group.length === 0) return;
    if (group.length === 1) removeBlock(group[0]!);
    else {
      for (const block of group) block.owned.stop();
      const first = group[0]!;
      const last = group.at(-1)!;
      const parent = first.start.parentNode;
      if (parent !== null && last.end.parentNode === parent) {
        // Order needs no sibling walk. Whole-parent anchors place the first start second and the
        // last end second to last, so it follows. Otherwise the range collapses exactly when a
        // foreign move put the first start after the last end, which keeps per-block removal.
        if ((parent instanceof Element || parent instanceof DocumentFragment) &&
            first.start.previousSibling === start && last.end.nextSibling === end &&
            start.previousSibling === null && end.nextSibling === null) {
          // The entire parent is this removed region. Keep its existing outer anchors.
          parent.replaceChildren(start, end);
        } else {
          const range = first.start.ownerDocument.createRange();
          range.setStartBefore(first.start);
          range.setEndAfter(last.end);
          if (range.collapsed) for (const block of group) removeBlock(block);
          else range.deleteContents();
        }
      } else {
        for (const block of group) removeBlock(block);
      }
    }
    group = [];
  };
  for (const [key, block] of blocks) {
    if (retained.has(key)) {
      flush();
      continue;
    }
    if (group.length > 0 && group.at(-1)!.end.nextSibling !== block.start) flush();
    group.push(block);
  }
  flush();
}

/** Mark the longest subsequence of retained blocks that is already in DOM order. */
function stableBlockPositions(previous: readonly number[]): Uint8Array | undefined {
  let last = -1;
  let ordered = true;
  for (let index = 0; index < previous.length; index += 1) {
    const position = previous[index]!;
    if (position < 0) continue;
    if (position < last) ordered = false;
    last = position;
  }
  if (ordered) return undefined;

  const tails: number[] = [];
  const predecessors = new Int32Array(previous.length).fill(-1);
  for (let index = 0; index < previous.length; index += 1) {
    const position = previous[index]!;
    if (position < 0) continue;
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (previous[tails[middle]!]! < position) low = middle + 1;
      else high = middle;
    }
    if (low > 0) predecessors[index] = tails[low - 1]!;
    tails[low] = index;
  }

  const stable = new Uint8Array(previous.length);
  let cursor = tails.at(-1) ?? -1;
  while (cursor >= 0) {
    stable[cursor] = 1;
    cursor = predecessors[cursor]!;
  }
  return stable;
}

function renderEachRegion(
  node: ElementNode | SlotNode,
  scope: ReactiveScope,
  document: Document,
  passThrough: readonly RootAttribute[],
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  const flow = node.flow as Extract<Flow, { kind: "each" }>;
  const listType = declaredExpressionType(flow.listPlan ?? flow.list, scope);
  const itemType = listType?.kind === "list" ? listType.item : undefined;
  const whereTypes = { [flow.item]: itemType };
  const itemTypes: Readonly<Record<string, TypeNode | undefined>> = flow.index === undefined ? whereTypes
    : { ...whereTypes, [flow.index]: { kind: "terminal", name: "number" } };
  const existing = context.committed ? existingEachRange(candidate, "each") : undefined;
  const start = existing?.[0] ?? document.createComment("html-next:each-start");
  const end = existing?.[1] ?? document.createComment("html-next:each-end");
  const slotted = registerRegionSlot(node, start, end);
  const fragment = existing === undefined ? document.createDocumentFragment() : undefined;
  fragment?.append(start, end);
  const adopting: (readonly [Comment, Comment])[] = [];
  let adoptionIndex = 0;
  if (existing !== undefined) {
    for (let node = start.nextSibling; node !== null && node !== end;) {
      const block = existingEachRange(node, "item");
      if (block === undefined) break;
      adopting.push(block);
      node = block[1].nextSibling;
    }
  }
  let blocks = new Map<unknown, EachBlock>();
  const { flow: _flow, ...body } = node;
  const bindings = new Map<CompiledExpression, CompiledExpression>();
  if (flow.keyPlan !== undefined && node.kind === "element") {
    const find = (element: ElementNode): void => {
      for (const attribute of element.attributes) {
        if (attribute.kind !== "attribute" || attribute.target !== "class" || attribute.expressionPlan === undefined) continue;
        const root = keyedEquality(attribute.expressionPlan.ast, flow.keyPlan!.ast, flow.item);
        if (root !== undefined && root !== flow.index) {
          // Keep one scheduler group when another binding on this element reads the same root;
          // otherwise routing only the class effect would change authored attribute creation order.
          const shared = element.attributes.some((other) => other.kind !== "literal" && other.kind !== "forward" &&
            other.expressionPlan?.dependencies.some((path) => path === root || path.startsWith(`${root}.`)) === true &&
            (other.kind !== "attribute" || other.target !== "class" ||
              keyedEquality(other.expressionPlan.ast, flow.keyPlan!.ast, flow.item) !== root));
          if (shared) continue;
          bindings.set(attribute.expressionPlan, compileExpression(`$${root}`));
        }
      }
      for (const child of element.children) if (child.kind === "element" && child.flow === undefined) find(child);
    };
    find(body as ElementNode);
  }
  const roots = new Set([...bindings.values()].map(selectedRoot));
  const selection = bindings.size === 0 ? undefined : { key: flow.keyPlan!, scope, bindings };
  const rowContext = selection === undefined ? context
    : Object.create(context, { selection: { value: selection } }) as RuntimeRenderContext;
  const nativePlan = node.kind === "element" ? nativeTemplatePlan(node as ElementNode, document, context) : undefined;
  ownEffect(context, scope, () => {
    const value = evalConforming(flow.list, scope, context.definition);
    if (value === NONCONFORMING) return;
    const items = Array.isArray(value) ? shapeList(value, flow, scope, whereTypes) : [];
    const next = new Map<unknown, EachBlock>();
    const keyed = flow.key !== undefined;
    const ordered: EachBlock[] | undefined = keyed ? [] : undefined;
    const previous: number[] | undefined = keyed ? [] : undefined;
    let retained = 0;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index]!;
      const locals: Record<string, Value> = {
        [flow.item]: item,
        [ITERATION_INDEX]: index,
      };
      if (flow.index !== undefined) locals[flow.index] = index;
      let local: ReactiveScope | undefined;
      let key: unknown = index;
      if (flow.key !== undefined) {
        local = typedLayer(scope, locals, itemTypes);
        key = evalValue(flow.key, local);
      }
      if (next.has(key)) fail("HR004", `A keyed list produced duplicate key \`${toText(key as Value)}\`.`);
      let block = blocks.get(key);
      if (block === undefined) {
        local ??= typedLayer(scope, locals, itemTypes);
        const owned = renderOwned(context.owned);
        const blockContext = ownedContext(rowContext, owned);
        const adopted = adopting[adoptionIndex++];
        const existing = adopted === undefined ? [] : rangeNodes(adopted[0], adopted[1]).slice(1, -1);
        const nodes = node.kind === "slot"
          ? renderSlot(body as SlotNode, local, document, blockContext)
          : nativePlan !== undefined && adopted === undefined
            ? instantiateNativeTemplate(nativePlan, body as ElementNode, local, document, passThrough, blockContext)
            : renderInstance(body as ElementNode, local, document, passThrough, blockContext, adopted?.[0].nextSibling ?? undefined);
        const blockStart = adopted?.[0] ?? document.createComment("html-next:item-start");
        const blockEnd = adopted?.[1] ?? document.createComment("html-next:item-end");
        // Detaching a matching server row into a fragment would drop focus inside it.
        let sibling = blockStart.nextSibling;
        const inPlace = adopted !== undefined && nodes.every((child) => {
          if (child !== sibling) return false;
          sibling = child.nextSibling;
          return true;
        }) && sibling === blockEnd;
        const rendered = inPlace ? nodes : materialize(nodes, document);
        // What the row did not adopt is stale, as an adopted region's is.
        for (const stale of existing) if (!rendered.includes(stale)) stale.parentNode?.removeChild(stale);
        if (slotted) markRegionContent(start, rendered);
        if (adopted === undefined) end.before(blockStart, ...rendered, blockEnd);
        else if (!inPlace) blockEnd.before(...rendered);
        block = {
          start: blockStart,
          end: blockEnd,
          scope: local,
          owned,
          position: -1,
        };
        previous?.push(-1);
      } else {
        retained += 1;
        previous?.push(block.position);
        block.scope.set(flow.item, item);
        if (flow.index !== undefined) block.scope.set(flow.index, index);
        block.scope.set(ITERATION_INDEX, index);
      }
      next.set(key, block);
      ordered?.push(block);
    }
    for (const [blockStart, blockEnd] of adopting.slice(adoptionIndex)) {
      clearRange(blockStart, blockEnd);
      blockStart.remove();
      blockEnd.remove();
    }
    adopting.length = 0;
    adoptionIndex = 0;
    removeStaleBlocks(blocks, next, start, end);
    if (ordered !== undefined && previous !== undefined) {
      // With no retained block every position is -1, which is already ordered.
      const stable = retained === 0 ? undefined : stableBlockPositions(previous);
      let reference: Node = end;
      for (let index = ordered.length - 1; index >= 0; index -= 1) {
        const block = ordered[index]!;
        if (previous[index]! < 0 || stable !== undefined && stable[index] !== 1) {
          moveBlockBefore(block, reference);
        }
        reference = block.start;
      }
    }
    if (ordered !== undefined) for (let index = 0; index < ordered.length; index += 1) ordered[index]!.position = index;
    blocks = next;
    syncContainingSelect(end);
    regionChanged(start);
  });
  for (const root of roots) {
    let previous: Value | typeof NONCONFORMING | undefined = ABSENT;
    ownEffect(context, scope, () => {
      const value = scope.read(root);
      const type = scope.typeOfDeclaredPath?.(root);
      // Routing does not evaluate a row binding or emit its diagnostics while the list is empty.
      const next = type !== undefined && value !== undefined && value !== ABSENT &&
        !conformsAtReference(value, type) ? NONCONFORMING : value;
      if (previous === NONCONFORMING || next === NONCONFORMING) {
        for (const block of blocks.values()) block.owned.select(root);
      } else visitSelected(blocks, previous, next, (block) => block.owned.select(root));
      previous = next;
    }, 0);
  }
  return fragment === undefined ? rangeNodes(start, end) : [fragment];
}

function renderNode(
  node: ElementNode,
  scope: ReactiveScope,
  document: Document,
  passThrough: readonly RootAttribute[],
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  if (node.flow?.kind === "match" && node.name !== "template") {
    if (context.committed && context.frameworkOwned && candidate !== undefined) return [candidate];
    return renderInstance(elementMatchRoot(node), scope, document, passThrough, context, candidate);
  }
  if (
    node.flow?.kind === "if" ||
    node.flow?.kind === "each" ||
    node.flow?.kind === "with" ||
    node.flow?.kind === "match"
  ) {
    // Framework renderers retain ownership of structural branches and their
    // reconciliation anchors. During adoption, keep the framework's current
    // node; installing a second reactive branch would invalidate its next
    // update target and can move projected content into the wrong region.
    if (context.committed && context.frameworkOwned && candidate !== undefined) return [candidate];
    return renderDynamicNode(node, scope, document, passThrough, context, candidate);
  }
  // Only `$when`/`$else` arms remain; outside a `$match` their marker is ignored.
  return renderInstance(node, scope, document, passThrough, context, candidate);
}

/** The root element to render: the definition's own, or the root `$match` arm its props choose. */
function componentRoot(definition: ComponentDefinition, scope: Scope): ElementNode {
  const arms = rootArms(definition.template);
  if (arms === undefined) return definition.template;
  return arms.find((arm) =>
    arm.flow?.kind === "else" || (arm.flow?.kind === "when" && truthy(evalValue(arm.flow.test, scope)))
  )!;
}

/**
 * The index of the root `$match` arm a generated factory's props choose, read against the same
 * props, state, and computed values the instance starts with.
 */
export function componentRootIndex(
  definition: ComponentDefinition,
  props: Readonly<Record<string, unknown>>,
): number {
  const incoming = Object.create(null) as Record<string, IncomingProp>;
  // Use the same typed prop channel as attachment so explicit null overrides a default.
  for (const name of Object.keys(definition.contract.props)) {
    const input = props[name];
    if (input !== undefined) incoming[name] = { value: input, source: "value", attributePresent: false };
  }
  const values = parseIncomingProps(definition.contract, incoming);
  const { scope, effects } = componentScope(definition, values);
  try {
    return definition.template.children.indexOf(componentRoot(definition, scope));
  } finally {
    for (const effect of effects) effect.stop();
  }
}

function prepareMatch(
  node: ElementNode,
  scope: ReactiveScope,
  definition: ComponentDefinition,
): { chosen: ElementNode | undefined; scope: ReactiveScope; value: Value | undefined } | typeof NONCONFORMING {
  const flow = node.flow as Extract<Flow, { kind: "match" }>;
  const value = flow.expr === undefined ? undefined : evalConforming(flow.expr, scope, definition);
  if (value === NONCONFORMING) return NONCONFORMING;
  const matchScope = flow.expr === undefined ? scope : layer(scope, { [flow.alias!]: value! });

  for (const child of node.children) {
    if (child.kind !== "element") continue;
    if (child.flow?.kind === "when") {
      const test = evalConforming(child.flow.test, matchScope, definition);
      if (test === NONCONFORMING) return NONCONFORMING;
      if (truthy(test)) return { chosen: child, scope: matchScope, value };
    }
    if (child.flow?.kind === "else") return { chosen: child, scope: matchScope, value };
  }
  return { chosen: undefined, scope: matchScope, value };
}

function bindElement(
  element: Element,
  node: ElementNode,
  scope: ReactiveScope,
  context: RuntimeRenderContext,
): void {
  if (node.ref !== undefined) {
    if (iteratedRefNames(context.definition).has(node.ref)) {
      ((context.refs[node.ref] ??= []) as Element[]).push(element);
    } else context.refs[node.ref] = element;
  }
  bindElementAttributes(element, node, scope, context);
}

/**
 * Bind a template-component invocation: declared props reach the component and unclaimed attributes
 * remain available for explicit `$attributes` forwarding. The component may already own `element` when
 * it was adopted in an earlier pass; otherwise lowering claims these bindings.
 */
function bindInvocation(
  element: Element,
  node: ElementNode,
  scope: ReactiveScope,
  context: RuntimeRenderContext,
  awaitsLowering: boolean,
): InvocationBinding {
  const invocation: InvocationBinding = {
    tag: node.name, awaitsLowering, attributes: attributeInputsFor(element, node.name), component: committedComponent(element, node.name), effects: [], inputs: new Map(),
  };
  if (node.ref !== undefined) {
    const ref = node.ref;
    // Hold the ref's place in render order until the component's root fills it.
    let current = element;
    if (iteratedRefNames(context.definition).has(ref)) ((context.refs[ref] ??= []) as Element[]).push(current);
    else context.refs[ref] = current;
    invocation.effects.push(ownEffect(context, scope, () => {
      const root = rootTarget(element, invocation);
      if (root === undefined || root === current) return;
      const recorded = context.refs[ref];
      if (Array.isArray(recorded)) {
        const index = recorded.indexOf(current);
        if (index >= 0) (recorded as Element[])[index] = root;
      } else if (recorded === current) context.refs[ref] = root;
      current = root;
    }));
  }
  bindElementAttributes(element, node, scope, context, invocation);
  return invocation;
}

/** Hand an invocation's bindings to the component that owns it, or keep them until it lowers. */
function settleInvocation(element: Element, invocation: InvocationBinding): void {
  if (invocation.component !== undefined) followComponent(invocation, invocation.component);
  else pendingInvocationBindings.set(element, [...pendingInvocationBindings.get(element) ?? [], invocation]);
}

/** Attach what parents bound on an invocation to the component that just lowered there. */
function claimInvocationBindings(element: Element, component: RuntimeInstance): boolean {
  const pending = pendingInvocationBindings.get(element);
  if (pending === undefined) return false;
  const tag = component.definition.contract.tag;
  const claimed = pending.filter((invocation) => invocation.tag === tag);
  if (claimed.length === pending.length) pendingInvocationBindings.delete(element);
  else pendingInvocationBindings.set(element, pending.filter((invocation) => invocation.tag !== tag));
  for (const invocation of claimed) followComponent(invocation, component);
  return claimed.length > 0;
}

/** A forwarded or literal HTML input still passes through the receiving component's prop contract. */
function writeInvocationAttribute(
  element: Element, invocation: InvocationBinding | undefined, name: string, value: string | null,
  order?: (contract: ComponentContract, prop: string, write: () => void) => void,
): void {
  const target = valueTarget(element, invocation);
  const previous = target.getAttribute(name);
  setAttribute(target, name, value);
  if (invocation === undefined) return;
  const child = invocation.component;
  const definition = child?.definition ?? registryFor(element.ownerDocument).definitions.get(invocation.tag)?.definition;
  const propName = definition === undefined ? undefined : propAttributeNames(definition, false)[asciiLowerCase(name)];
  if (propName !== undefined) {
    const contract = definition!.contract;
    const write = (): void => {
      invocation.inputs.delete(propName);
      if (child === undefined) return;
      const prop = contract.props[propName]!;
      const selected = selectedPropType(contract, prop, { [prop.select?.from ?? propName]: untracked(() => child.scope.get(prop.select?.from ?? propName)) });
      const parsed = invocationValue(prop, value, "html", value !== null, selected);
      if (parsed !== undefined) applyComponentProps(child, { [propName]: parsed });
      child.propInputs[propName]!.set({ value, source: "html", present: value !== null, provided: value !== null });
    };
    if (child !== undefined && order !== undefined) order(contract, propName, write);
    else write();
  } else if (previous !== target.getAttribute(name)) notifyAttributeInputs(invocation.attributes);
}

const orderedRootOutputs = new WeakMap<Element, Map<string, string | null>>();

/** Install the existing attribute/property bindings on an element, or on an invocation's component. */
function bindElementAttributes(
  element: Element,
  node: ElementNode,
  scope: ReactiveScope,
  context: RuntimeRenderContext,
  invocation?: InvocationBinding,
): void {
  const forwarded = node.attributes.some(attribute => attribute.kind === "forward");
  const ordered = orderedAttributeWrites(node.attributes, invocation !== undefined);
  let modified = 0;
  if (invocation !== undefined) for (const attribute of node.attributes) {
    if (attribute.kind === "attribute" && attribute.target !== undefined) modified |= attribute.target === "class" ? 1 : 2;
  }
  const runs: Array<() => void | (() => void)> = [];
  const resets: Array<() => void> = [];
  const replay = forwarded && invocation !== undefined ? { selections: [] as Array<() => void>, written: new Set<string>() } : undefined;
  const order = replay === undefined ? undefined : (contract: ComponentContract, name: string, write: () => void): void => {
    const selector = contract.props[name]?.select?.from;
    if (selector !== undefined && contract.props[selector] !== undefined) replay.selections.push(write);
    else { replay.written.add(name); write(); }
  };
  const writeAttribute = (name: string, value: string | null): void =>
    writeInvocationAttribute(element, invocation, name, value, order);
  const rootOutputs = ordered && node === context.rootNode ? new Map<string, string | null>() : undefined;
  let generation = 0;
  const group = ordered ? new ReactiveEffect(scope.scheduler, () => {
    context.attributeInputs?.revision?.get();
    generation += 1;
    try {
      for (const reset of resets) reset();
      for (const run of runs) run();
      // Forwarding has now written the effective selectors. Apply dependent writes in source order.
      if (replay !== undefined) for (const write of replay.selections) write();
    } finally {
      if (replay !== undefined) { replay.selections.length = 0; replay.written.clear(); }
    }
    if (rootOutputs !== undefined) {
      rootOutputs.clear();
      for (const attribute of node.attributes) {
        if (attribute.kind === "literal" || attribute.kind === "attribute") {
          const name = attribute.kind === "attribute" ? attribute.target ?? attribute.name : attribute.name;
          rootOutputs.set(name, valueTarget(element, invocation).getAttribute(name));
        } else if (attribute.kind === "forward") {
          for (const { name } of context.attributeInputs === undefined ? [] : remainingAttributes(context.attributeInputs, context.definition)) {
            rootOutputs.set(name, valueTarget(element, invocation).getAttribute(name));
          }
        }
      }
      orderedRootOutputs.set(element, rootOutputs);
    }
  }, 1) : undefined;
  if (group !== undefined) { context.owned.add(group); invocation?.effects.push(group); }
  const own = (run: () => void | (() => void), priority?: number): ReactiveEffect => {
    if (group !== undefined && priority === undefined) { runs.push(run); return group; }
    const effect = ownEffect(context, scope, run, priority);
    invocation?.effects.push(effect);
    return effect;
  };
  for (const attribute of node.attributes) {
    if (attribute.kind === "forward") {
      let previous = new Set<string>();
      resets.push(() => {
        const current = new Set(context.attributeInputs === undefined ? [] : remainingAttributes(context.attributeInputs, context.definition).map(attribute => attribute.name));
        for (const name of previous) if (!current.has(name)) writeAttribute(name, null);
      });
      own(() => {
        const given = context.attributeInputs === undefined ? [] : remainingAttributes(context.attributeInputs, context.definition);
        const current = new Set(given.map(attribute => attribute.name));
        for (const attribute of given) writeAttribute(attribute.name, attribute.value);
        previous = current;
      });
    } else if (attribute.kind === "literal" && ordered) {
      if (node.attributes.some(binding => binding.kind === "attribute" && binding.target === undefined && binding.name === attribute.name)) continue;
      own(() => writeAttribute(attribute.name, attribute.value));
    } else if (attribute.kind === "attribute") {
      const selection = invocation === undefined && attribute.target === "class" &&
        scope.parent === context.selection?.scope ? context.selection : undefined;
      const root = attribute.expressionPlan === undefined ? undefined : selection?.bindings.get(attribute.expressionPlan);
      // What this binding last wrote, and where: a component's root switch gives it a new target.
      let written: Element | undefined;
      let last: unknown;
      let lastRevision: number | undefined;
      const fallback = attribute.target === undefined ? node.attributes.find(other => other.kind === "literal" && other.name === attribute.name) : undefined;
      let accepted: Value | typeof NONCONFORMING = forwarded && fallback?.kind === "literal" ? fallback.value : NONCONFORMING;
      const effect = own(() => {
        const currentRevision = ordered ? generation : undefined;
        const child = invocation?.component;
        const definition = invocation === undefined ? undefined
          : child?.definition ?? registryFor(element.ownerDocument).definitions.get(invocation.tag)?.definition;
        const propName = definition === undefined || attribute.target !== undefined || attribute.name === "class" && (modified & 1) !== 0 || attribute.name === "style" && (modified & 2) !== 0
          ? undefined : propAttributeNames(definition, false)[asciiLowerCase(attribute.name)];
        const expression = attribute.expressionPlan ?? compileExpression(attribute.expression);
        const evaluated = propName !== undefined && expression.ast.kind !== "id" && expression.dependencies.length > 0
          ? evaluateInput(() => evalConforming(expression, scope, context.definition), READY_INPUT, NONCONFORMING) : undefined;
        const inputStatus = evaluated?.status ?? (propName === undefined ? undefined
          : expression.ast.kind === "id" ? scope.inputStatus(expression.ast.name) : READY_INPUT);
        if (propName !== undefined && inputStatus !== undefined && !inputStatus.ready) {
          const write = (): void => {
            invocation!.inputs.set(propName, { status: inputStatus });
            if (child === undefined) return;
            if (child.inputRevisions?.has(propName)) child.inputRevisions.set(propName, child.inputRevisions.get(propName)! + 1);
            const previous = untracked(() => child.propInputs[propName]!.get());
            child.propInputs[propName]!.set({ ...previous, provided: true });
            child.scope.setInputStatus(propName, inputStatus);
          };
          if (child !== undefined && order !== undefined) order(definition!.contract, propName, write);
          else write();
          return;
        }
        let value: Value | typeof NONCONFORMING;
        if (evaluated !== undefined) value = evaluated.value;
        else if (selection === undefined || root === undefined) value = evalConforming(attribute.expression, scope, context.definition);
        else {
          const expression = attribute.expressionPlan!.ast as Extract<ExpressionNode, { kind: "binary" }>;
          const outerFirst = expression.left.kind === "id" && expression.left.name === selectedRoot(root);
          // Validate each operand through the existing evaluator, retaining expression equality.
          let item: Value | typeof NONCONFORMING;
          let outer: Value | typeof NONCONFORMING;
          if (outerFirst) {
            outer = untracked(() => evalConforming(root, scope, context.definition));
            item = evalConforming(selection.key, scope, context.definition);
          } else {
            item = evalConforming(selection.key, scope, context.definition);
            outer = untracked(() => evalConforming(root, scope, context.definition));
          }
          value = item === NONCONFORMING || outer === NONCONFORMING ? NONCONFORMING
            : expression.op === "=" ? item === outer : item !== outer;
        }
        // A reference that broke its declared type writes nothing, so this binding keeps whatever
        // it last rendered rather than showing a value the declaration forbids.
        if (value === NONCONFORMING) {
          if (!ordered || accepted === NONCONFORMING) return;
          value = accepted;
        } else accepted = value;
        // A component owns its props: write them through the same channel framework adapters use,
        // so the component re-parses the declared type and reflects the value itself.
        if (propName !== undefined) {
          const contract = definition!.contract;
          const prop = contract.props[propName]!;
          if (child !== undefined) {
            const write = (): void => {
              const selector = prop.select?.from;
              // The ordered replay already observes the invocation's writes. Its own intermediate
              // selector values must not schedule another replay.
              const selected = selector === undefined ? prop.type : selectedPropType(contract, prop, {
                [selector]: replay?.written.has(selector) === true ? untracked(() => child.scope.get(selector)) : child.scope.get(selector),
              });
              if (!(value === null && (prop.default !== undefined || inputStatus?.ready && !prop.required)) && !conformsAtDestination(value, selected)) return;
              if (inputStatus !== undefined) invocation!.inputs.set(propName, { value, status: inputStatus });
              applyComponentProps(child, { [propName]: value }, inputStatus === undefined ? undefined : { [propName]: inputStatus });
            };
            if (order === undefined) write();
            else order(contract, propName, write);
            return;
          }
          if (!conformsAtDestination(value, prop.select === undefined ? prop.type : undefined)) return;
          if (inputStatus !== undefined) invocation!.inputs.set(propName, { value, status: inputStatus });
          // A server-rendered root carries its serialized props; they replay when it is adopted.
          if (element.localName !== node.name) return;
        }
        // A bound control's value is a property write, made each time; native form-control
        // properties carry the live value, so there is no duplicate attribute write.
        if (attribute.twoWay === true) {
          const control = rootTarget(element, invocation);
          if (control !== undefined && applyBoundControlValue(control, attribute.name, value)) return;
        }
        const target = valueTarget(element, invocation);
        // Attribute, class and style bindings write only a result that differs from their last.
        const output = attribute.target === "class" ? truthy(value)
          : attribute.target === "style" ? toText(value) : toAttribute(value, attribute.name);
        if (target === written && output === last && currentRevision === lastRevision && invocation?.reapplying !== true) return;
        written = target;
        last = output;
        lastRevision = currentRevision;
        const before = invocation === undefined ? undefined : target.getAttribute(attribute.target ?? attribute.name);
        if (attribute.target === "class") target.classList.toggle(attribute.name, output as boolean);
        else if (attribute.target === "style") (target as HTMLElement).style.setProperty(attribute.name, output as string);
        else setAttribute(target, attribute.name, output as string | null);
        if (invocation !== undefined && before !== target.getAttribute(attribute.target ?? attribute.name)) {
          if (attribute.target !== undefined) writeAttribute(attribute.target, target.getAttribute(attribute.target));
          notifyAttributeInputs(invocation.attributes);
        }
      });
      if (root !== undefined && !ordered) indexedSelections.set(effect, selectedRoot(root));
      if (attribute.twoWay === true && attribute.writablePath !== undefined) {
        own(() => {
          const target = rootTarget(element, invocation);
          if (target === undefined) return;
          const eventName = target instanceof HTMLSelectElement ||
            (target instanceof HTMLInputElement && ["checkbox", "radio", "file"].includes(target.type))
            ? "change" : "input";
          const listener = (): void => {
            if (target instanceof HTMLInputElement && target.type === "radio" && !target.checked) return;
            const value = controlValue(target);
            const path = value === null ? resolveWritablePath(scope, attribute.writablePath!) : undefined;
            // An emptied control reverts its state; the control keeps showing what the user left.
            const written = path === undefined ? value : revertedAt(context.definition, path);
            holdControl(target, value === null ? written : undefined);
            setWritablePath(scope, attribute.writablePath!, written);
          };
          target.addEventListener(eventName, listener);
          return () => target.removeEventListener(eventName, listener);
        }, 2);
      }
    } else if (attribute.kind === "property") {
      own(() => {
        const property = evalConforming(attribute.expression, scope, context.definition);
        if (property === NONCONFORMING) return;
        const target = rootTarget(element, invocation);
        if (target !== undefined) (target as unknown as Record<string, unknown>)[attribute.name] = property;
      });
    }
    // Content directives are handled by the renderer.
  }
  group?.execute();
}

/** Bind one authored text node, retaining nonconforming segments exactly as before. */
function bindTemplateText(
  text: Text,
  node: TextNode,
  scope: ReactiveScope,
  context: RuntimeRenderContext,
): void {
  if (node.expressionPlan === undefined && node.segments === undefined) text.data = node.value;
  else {
    const segments = node.segments ?? [node];
    const accepted = segments.map((segment) => segment.expressionPlan === undefined ? segment.value : "");
    let last: string | undefined;
    ownEffect(context, scope, () => {
      for (const [index, segment] of segments.entries()) {
        if (segment.expressionPlan === undefined) continue;
        const value = evalConforming(segment.expressionPlan.source, scope, context.definition);
        if (value !== NONCONFORMING) accepted[index] = toText(value);
      }
      if (accepted.join("") !== last) text.data = last = accepted.join("");
    });
  }
}

/** Ordinary, inert HTML elements whose prototypes have no form/resource/custom lifecycle. */
const cloneableNativeElements = new Set([
  "a", "abbr", "address", "article", "aside", "b", "bdi", "bdo", "blockquote", "br",
  "caption", "cite", "code", "col", "colgroup", "dd", "del", "dfn", "div", "dl", "dt",
  "em", "figcaption", "figure", "footer", "h1", "h2", "h3", "h4", "h5", "h6",
  "header", "hgroup", "hr", "i", "ins", "kbd", "li", "main", "mark", "menu", "nav",
  "ol", "p", "pre", "q", "rp", "rt", "ruby", "s", "samp", "section", "small",
  "span", "strong", "sub", "sup", "table", "tbody", "td", "tfoot", "th", "thead",
  "time", "tr", "u", "ul", "var", "wbr",
]);

type NativeTemplateAction =
  | { readonly kind: "attributes" | "events"; readonly path: readonly number[]; readonly node: ElementNode }
  | { readonly kind: "content"; readonly path: readonly number[]; readonly directive: DirectiveAttribute }
  | { readonly kind: "text"; readonly path: readonly number[]; readonly node: TextNode };

interface NativeTemplatePlan {
  readonly prototype: Element;
  readonly actions: readonly NativeTemplateAction[];
}

const nativeTemplatePlans = new WeakMap<ElementNode, WeakMap<Document, NativeTemplatePlan | null>>();

/**
 * Cache only structural preparation. Values, validation, effects, listeners and owners remain
 * instance-local. Native construction avoids an HTML sink and preserves authored DOM shape.
 */
function nativeTemplatePlan(
  node: ElementNode,
  document: Document,
  context: RuntimeRenderContext,
): NativeTemplatePlan | undefined {
  if (context.frameworkOwned || context.namespace !== undefined) return undefined;
  let documents = nativeTemplatePlans.get(node);
  if (documents === undefined) {
    documents = new WeakMap();
    nativeTemplatePlans.set(node, documents);
  }
  const cached = documents.get(document);
  if (cached !== undefined) return cached ?? undefined;
  const eligible = (candidate: TemplateNode): boolean => {
    if (candidate.kind === "text") return true;
    if (candidate.kind !== "element" || (candidate.flow !== undefined && candidate !== node) || candidate.ref !== undefined ||
        !cloneableNativeElements.has(candidate.name)) return false;
    if (candidate.attributes.some((attribute) =>
      attribute.kind === "property" ||
      attribute.kind === "attribute" && (attribute.twoWay === true || asciiLowerCase(attribute.name) === "is") ||
      attribute.kind === "literal" && (asciiLowerCase(attribute.name) === "is" || /^on/i.test(attribute.name))
    )) return false;
    const directive = candidate.attributes.find((attribute): attribute is DirectiveAttribute => attribute.kind === "directive");
    // Content directives ignore authored descendants in the ordinary renderer too.
    return directive === undefined ? candidate.children.every(eligible) : directive.name === "value";
  };
  if (!eligible(node)) {
    documents.set(document, null);
    return undefined;
  }
  const actions: NativeTemplateAction[] = [];
  const construct = (candidate: TemplateNode, path: readonly number[]): Node => {
    if (candidate.kind === "text") {
      if (candidate.expressionPlan === undefined && candidate.segments === undefined) {
        return document.createTextNode(candidate.value);
      }
      actions.push({ kind: "text", path, node: candidate });
      return document.createTextNode("");
    }
    // Eligibility has rejected all slots, namespace transitions and structural descendants.
    const elementNode = candidate as ElementNode;
    const element = createTemplateElement(document, elementNode.name, context);
    for (const attribute of elementNode.attributes) {
      if (attribute.kind === "literal") setLiteralAttribute(element, attribute.name, attribute.value);
    }
    if (elementNode.attributes.some((attribute) => attribute.kind === "attribute" || attribute.kind === "forward")) {
      actions.push({ kind: "attributes", path, node: elementNode });
    }
    const directive = elementNode.attributes.find((attribute): attribute is DirectiveAttribute => attribute.kind === "directive");
    if (directive !== undefined) actions.push({ kind: "content", path, directive });
    else {
      for (const [index, child] of elementNode.children.entries()) {
        element.append(construct(child, [...path, index]));
      }
    }
    // Event ownership follows the same depth-first order as ordinary rendering.
    if ((elementNode.events?.length ?? 0) > 0) actions.push({ kind: "events", path, node: elementNode });
    return element;
  };
  const prototype = construct(node, []) as Element;
  const plan = { prototype, actions };
  documents.set(document, plan);
  return plan;
}

/** Clone fresh repeated native output, then install the normal per-instance binding semantics. */
function instantiateNativeTemplate(
  plan: NativeTemplatePlan,
  node: ElementNode,
  scope: ReactiveScope,
  document: Document,
  passThrough: readonly RootAttribute[],
  context: RuntimeRenderContext,
): Node[] {
  const element = plan.prototype.cloneNode(true) as Element;
  // Resolve every site before content bindings can change any child list.
  const sites = plan.actions.map((action) => {
    let target: Node = element;
    for (const index of action.path) target = target.childNodes[index]!;
    return target;
  });
  if (node === context.rootNode) context.root = element;
  carryRootAttributes(element, passThrough);
  for (let index = 0; index < plan.actions.length; index += 1) {
    const action = plan.actions[index]!;
    const target = sites[index]!;
    if (action.kind === "attributes") bindElementAttributes(target as Element, action.node, scope, context);
    else if (action.kind === "events") bindEvents(target as Element, action.node, scope, context);
    else if (action.kind === "text") bindTemplateText(target as Text, action.node, scope, context);
    else if (action.kind === "content") ownEffect(context, scope, applyContent(target as Element, action.directive, scope, document, context.definition));
  }
  return [element];
}

/** Render one instance of a node (its structural flow already resolved) into 0+ nodes. */
function renderInstance(
  node: ElementNode,
  scope: ReactiveScope,
  document: Document,
  passThrough: readonly RootAttribute[],
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  const contentDirective = node.attributes.find(
    (attribute): attribute is DirectiveAttribute => attribute.kind === "directive",
  );

  // A <template> is a fragment carrier: it contributes no wrapper element to the output.
  if (node.name === "template") {
    const slot = node.attributes.find((attribute): attribute is LiteralAttribute =>
      attribute.kind === "literal" && attribute.name === "slot");
    if (slot !== undefined) {
      // A consumer's slot template stays inert until the receiving outlet supplies its props.
      const carrier = candidate instanceof HTMLTemplateElement && candidate.getAttribute("slot") === slot.value
        ? candidate : document.createElement("template");
      carrier.setAttribute("slot", slot.value);
      if (carrier !== candidate && node.slotContent !== undefined) carrier.innerHTML = node.slotContent;
      projectedTemplates.set(carrier, { node, scope, context });
      return [carrier];
    }
    if (contentDirective !== undefined) {
      if (contentDirective.name === "value") {
        const text = document.createTextNode("");
        let last: string | undefined;
        ownEffect(context, scope, () => {
          const value = evalConforming(contentDirective.expression, scope, context.definition);
          if (value !== NONCONFORMING && toText(value) !== last) text.data = last = toText(value);
        });
        return [text];
      }
      const start = document.createComment("html-next:html-start");
      const end = document.createComment("html-next:html-end");
      const fragment = document.createDocumentFragment();
      fragment.append(start, end);
      let last: string | undefined;
      ownEffect(context, scope, () => {
        const value = evalConforming(contentDirective.expression, scope, context.definition);
        if (value === NONCONFORMING || toText(value) === last) return;
        clearRange(start, end);
        end.before(sanitizeFragment(last = toText(value), document, markContentOnly));
      });
      return [fragment];
    }
    // A row of several nodes (`<template $each>`), a `$if`, `$with` or `$match` body, or a plain
    // fragment adopts each of its server nodes in turn. A framework keeps its own nodes, as before.
    return renderChildren(node.children, scope, document, context, context.frameworkOwned ? undefined : candidate);
  }

  const elementName = node.name;
  if (
    context.frameworkOwned &&
    candidate instanceof Element &&
    candidate.localName !== elementName &&
    componentIdentity(candidate).split(/\s+/).includes(node.name)
  ) {
    // A framework renders nested declarative components as their native roots,
    // not as the authored invocation tag. That child owns its already-adopted
    // subtree; walking the parent's invocation shape would move its projected
    // nodes into a disconnected synthetic element.
    const invocation = bindInvocation(candidate, node, scope, context, false);
    bindEvents(candidate, node, scope, context, invocation);
    settleInvocation(candidate, invocation);
    return [candidate];
  }
  if (
    context.committed &&
    !context.frameworkOwned &&
    candidate instanceof Element &&
    candidate.localName !== elementName &&
    componentIdentity(candidate).split(/\s+/).includes(node.name)
  ) {
    // A nested component the server already lowered. Keep its root, and bind this
    // definition's nodes that were projected into it: they sit in the nested root's slot ranges (or its
    // carrier), exactly where lowering put them.
    const invocation = bindInvocation(candidate, node, scope, context, false);
    bindEvents(candidate, node, scope, context, invocation);
    settleInvocation(candidate, invocation);
    // On a shared root, this component's own ranges and carrier, not those of the components it delegates to.
    const borrowed = borrowedSlots(candidate);
    const nested = serverRanges(candidate, false, node.name);
    const slotOf = (child: TemplateNode): string => child.kind === "element"
      ? child.attributes.find((attribute): attribute is LiteralAttribute => attribute.kind === "literal" && attribute.name === "slot")?.value ?? ""
      : "";
    const scopedTemplate = (child: TemplateNode): child is ElementNode => child.kind === "element" && child.name === "template" &&
      child.attributes.some((attribute) => attribute.kind === "literal" && attribute.name === "slot");
    const rendered = [...nested?.ranges.filter((range) => !range.fallback) ?? [], ...borrowed];
    const walk = (children: readonly TemplateNode[], existing: readonly Node[]): void => {
      renderChildren(children, scope, document, context, existing[0]);
    };
    for (const child of node.children) {
      if (!scopedTemplate(child)) continue;
      const carrier = nested?.carried.find((candidate): candidate is HTMLTemplateElement =>
        candidate instanceof HTMLTemplateElement && candidate.getAttribute("slot") === slotOf(child));
      if (carrier !== undefined) renderTemplateNode(child, scope, document, context, carrier);
    }
    for (const range of rendered) walk(node.children.filter((child) => !scopedTemplate(child) && slotOf(child) === range.slot), range.content);
    const renderedSlots = new Set(rendered.map((range) => range.slot));
    // A range showing its fallback ends with the marks of this slot's regions that render nothing, two each.
    for (const range of nested?.ranges ?? []) {
      const regions = node.children.filter((child) => !scopedTemplate(child) && slotOf(child) === range.slot);
      if (renderedSlots.has(range.slot) || !range.fallback || range.scoped || regions.length === 0 || !regions.every((child) => child.kind === "element" && child.flow !== undefined)) continue;
      walk(regions, range.content.slice(-2 * regions.length));
      renderedSlots.add(range.slot);
    }
    walk(node.children.filter((child) => !scopedTemplate(child) && !renderedSlots.has(slotOf(child))), nested?.carried ?? []);
    return [candidate];
  }
  const adopted = candidate instanceof Element && candidate.localName === elementName;
  const element = adopted ? candidate : createTemplateElement(document, elementName, context);
  if (node === context.rootNode) {
    context.root = element;
    if (node.name.includes("-")) whenLowered(element, (root) => { context.root = root; });
  }
  const existingChildren = adopted ? Array.from(element.childNodes) : [];
  const controlState = adopted && (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  ) ? {
      value: element.value,
      focused: element.ownerDocument.activeElement === element,
      ...(element instanceof HTMLInputElement ? { checked: element.checked } : {}),
      ...(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
        ? { selectionStart: element.selectionStart, selectionEnd: element.selectionEnd, selectionDirection: element.selectionDirection }
        : {}),
    } : undefined;
  // An adopted root already holds the server's ordered literal and forwarded attribute writes,
  // so only a literal it lacks is written. A root control's default
  // value and checkedness are the template's again once adopted (below), so those are written.
  const adoptedRoot = adopted && node === context.rootNode;
  const resetDefault = (name: string): boolean => (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
    (name === "value" || name === "checked");
  for (const attribute of node.attributes) {
    if (attribute.kind === "literal" && !(adoptedRoot && element.hasAttribute(attribute.name) && !resetDefault(attribute.name))) {
      setLiteralAttribute(element, attribute.name, attribute.value);
    }
  }
  // Serialized live control values use HTML's default-value attributes until hydration. Once
  // adopted, the authored template regains ownership of reset defaults; the captured live value
  // below is restored separately so pre-hydration edits survive.
  if (adopted && context.committed && !context.frameworkOwned) {
    if (element instanceof HTMLInputElement) {
      if (!node.attributes.some((attribute) => attribute.kind === "literal" && attribute.name === "value") &&
          node.attributes.some((attribute) => attribute.kind !== "literal" && attribute.name === "value")) {
        element.removeAttribute("value");
      }
      if (!node.attributes.some((attribute) => attribute.kind === "literal" && attribute.name === "checked") &&
          node.attributes.some((attribute) => attribute.kind !== "literal" && attribute.name === "checked")) {
        element.removeAttribute("checked");
      }
    } else if (element instanceof HTMLOptionElement &&
        !node.attributes.some((attribute) => attribute.kind === "literal" && attribute.name === "selected")) {
      element.removeAttribute("selected");
    }
  }
  carryRootAttributes(element, passThrough);
  // A component may lower onto any custom-element name. Lowering replaces a registered component's
  // invocation, so nothing attaches to it; an unregistered one keeps its bindings until claimed.
  const invocation = elementName.includes("-") && document.defaultView?.customElements.get(elementName) === undefined
    ? bindInvocation(element, node, scope, context, registryFor(document).definitions.has(elementName)) : undefined;
  if (invocation === undefined) bindElement(element, node, scope, context);

  if (contentDirective !== undefined) {
    ownEffect(context, scope, applyContent(element, contentDirective, scope, document, context.definition));
    bindEvents(element, node, scope, context, invocation);
    if (invocation !== undefined) settleInvocation(element, invocation);
    return [element];
  }

  let renderedChildren: Node[] = [];
  let cursor = 0;
  const childContext = childContextFor(element, context);
  for (const child of node.children) {
    let candidateIndex = cursor;
    if (context.frameworkOwned && child.kind === "element") {
      // Frameworks may retain whitespace, hydration anchors, and branch sentinels between
      // authored elements. Match the framework's owned element by shape instead of treating
      // its raw childNodes offset as the declarative-template offset; otherwise effects and
      // listeners are installed on a disconnected replacement that the framework never uses.
      let matchingIndex = existingChildren.findIndex((candidate, index) => {
        if (index < cursor) return false;
        return candidate instanceof Element && (
          candidate.localName === child.name ||
          componentIdentity(candidate).split(/\s+/).includes(child.name)
        );
      });
      if (matchingIndex < 0 && child.flow !== undefined) {
        matchingIndex = existingChildren.findIndex((candidate, index) =>
          index >= cursor && candidate instanceof Comment
        );
      }
      if (matchingIndex >= 0) candidateIndex = matchingIndex;
    }
    const rendered = renderTemplateNode(child, scope, document, childContext, existingChildren[candidateIndex]);
    renderedChildren.push(...rendered);
    cursor = candidateIndex + rendered.length;
  }
  if (adopted && !context.frameworkOwned) {
    // Structural renderers use DocumentFragments. Reconcile their children,
    // not the fragment carrier, because inserting a fragment consumes it and
    // would otherwise make the following-child count stale.
    renderedChildren = renderedChildren.flatMap((child) =>
      child.nodeType === 11 ? Array.from(child.childNodes) : [child]
    );
    for (let index = 0; index < renderedChildren.length; index += 1) {
      const expected = renderedChildren[index]!;
      if (element.childNodes[index] !== expected) {
        element.insertBefore(expected, element.childNodes[index] ?? null);
      }
    }
    while (element.childNodes.length > renderedChildren.length) element.lastChild!.remove();
  } else if (!adopted) {
    element.append(...renderedChildren);
  }
  // A select's bound value cannot select options until its authored or projected children exist.
  // The binding effect above handles later state changes; this repeats only its initial write.
  // Hydrated controls restore their pre-existing value below, preserving user edits.
  if (element instanceof HTMLSelectElement) {
    const selectBindings = node.attributes.filter((attribute): attribute is AttributeBinding | PropertyBinding =>
      (attribute.kind === "attribute" && attribute.twoWay === true && attribute.name === "value") ||
      (attribute.kind === "property" && attribute.name === "value"));
    if (selectBindings.length > 0) {
      const applySelection = (): void => {
        for (const attribute of selectBindings) {
          const value = evalConforming(attribute.expression, scope, context.definition);
          if (value === NONCONFORMING) continue;
          if (attribute.kind === "property") element.value = value as string;
          else applyBoundControlValue(element, "value", value);
        }
      };
      applySelection();
      selectValueBindings.set(element, applySelection);
      // Projection is moved from the invocation only when its slot anchor is committed.
      if (!context.committed) context.selectBindings.push(applySelection);
    }
  }
  if (controlState !== undefined) {
    (element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value = controlState.value;
    if (element instanceof HTMLInputElement && "checked" in controlState) {
      element.checked = controlState.checked;
    }
    if (
      (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) &&
      "selectionStart" in controlState &&
      typeof controlState.selectionStart === "number" &&
      typeof controlState.selectionEnd === "number"
    ) {
      if (controlState.focused) element.focus({ preventScroll: true });
      element.setSelectionRange(controlState.selectionStart, controlState.selectionEnd, controlState.selectionDirection ?? undefined);
    }
  }
  bindEvents(element, node, scope, context, invocation);
  if (invocation !== undefined) settleInvocation(element, invocation);
  return [element];
}

function renderChildren(
  children: readonly TemplateNode[],
  scope: ReactiveScope,
  document: Document,
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  const out: Node[] = [];
  // When hydrating, each child adopts the server node after the last one adopted. A child that adopts
  // nothing leaves the rest unclaimed; nothing adopts a range's end marker, so a walk stops there.
  let next: Node | null | undefined = candidate;
  for (const child of children) {
    const nodes = renderTemplateNode(child, scope, document, context, next ?? undefined);
    if (next != null && nodes[0] === next) next = nodes[nodes.length - 1]!.nextSibling;
    out.push(...nodes);
  }
  return out;
}

function projectedSlotName(node: Node, context: RuntimeRenderContext): string {
  return context.projectedSlotNames.get(node) ??
    (node instanceof Element ? node.getAttribute("slot") ?? "" : "");
}

/**
 * Renders a consumer's `<template slot>` at an outlet: lazily, like an `$if` body, in the consumer's
 * scope plus the outlet's slot props, and afresh each time.
 */
function renderScopedTemplate(
  carrier: HTMLTemplateElement,
  name: string,
  props: NonNullable<SlotNode["props"]>,
  scope: ReactiveScope,
  document: Document,
  context: RuntimeRenderContext,
  existing?: readonly Node[],
): Node[] {
  const authored = projectedTemplates.get(carrier);
  if (authored === undefined && projectedSlotParser === undefined) {
    fail("HR007", "Scoped projection requires the live delivery's parser or a compiled consumer template.");
  }
  const content = authored?.node.children ?? projectedSlotParser!(carrier, context.definition, props.map((prop) => prop.name));
  const projectedScope = new ReactiveScope([], scope.scheduler, authored?.scope);
  // A `<slot>` in the template is the consumer's outlet, so it reads the consumer's projection and
  // server ranges: read here, a same-name outlet would find this carrier again and render it without end.
  const projectionContext = authored === undefined ? context : Object.create(context, {
    definition: { value: authored.context.definition, enumerable: true },
    asScope: { value: authored.context.asScope, enumerable: true },
    sharedProjection: { value: authored.context.sharedProjection, enumerable: true },
    plainProjection: { value: authored.context.plainProjection, enumerable: true },
    refs: { value: authored.context.refs, enumerable: true },
    attributeInputs: { value: authored.context.attributeInputs, enumerable: true },
    projectedNodes: { value: authored.context.projectedNodes, enumerable: true },
    projectedSlotNames: { value: authored.context.projectedSlotNames, enumerable: true },
    hydrationRanges: { get: () => authored.context.hydrationRanges, enumerable: true },
  }) as RuntimeRenderContext;
  for (const prop of props) {
    projectedScope.set(prop.name, (prop.default ?? null) as Value);
    ownEffect(context, scope, () => {
      const value = evalConforming(prop.expression, scope, context.definition);
      if (value === NONCONFORMING) return;
      // A typed prop's value is checked in full, as a prop's input is: one its declared type does not
      // accept warns once (HR007). It, and absent input, take the prop's default, or null.
      const absent = value == null || value === ABSENT;
      if (absent && prop.type === undefined) {
        projectedScope.set(prop.name, (prop.default ?? null) as Value);
        return;
      }
      if (prop.type !== undefined && (absent || !parseTypedValue(value, prop.type, "$", "value").ok)) {
        if (!absent) {
          warnAuthored(context.definition, `slot:${name}:${prop.name}`,
            `${name === "" ? "The default slot" : `Slot \`${name}\``} prop \`${prop.name}\` does not satisfy its declared type \`${formatType(prop.type)}\`.`);
        }
        projectedScope.set(prop.name, (prop.default ?? null) as Value);
        return;
      }
      projectedScope.set(prop.name, value);
    });
  }
  const rendered = existing === undefined ? renderChildren(content, projectedScope, document, projectionContext) : (() => {
    const adopted: Node[] = [];
    let cursor = 0;
    for (const child of content) {
      const nodes = materialize(renderTemplateNode(child, projectedScope, document, projectionContext, existing[cursor]), document);
      adopted.push(...nodes);
      cursor += nodes.length;
    }
    return adopted;
  })();
  for (const child of rendered) markProjectedRoot(child);
  // host.slots lists these roots while this outlet renders them, following a component's lowered root.
  const roots = rendered.filter((child): child is Element => child.nodeType === 1);
  roots.forEach((root, index) => { if (root.localName.includes("-")) whenLowered(root, (lowered) => { roots[index] = lowered; }); });
  ownEffect(context, scope, () => {
    let renderings = templateRenderings.get(carrier);
    if (renderings === undefined) templateRenderings.set(carrier, renderings = new Set());
    renderings.add(roots);
    return () => { renderings.delete(roots); };
  });
  return rendered;
}

// ---- Columns as markup (components#columns-as-markup): `as` lists and `<slot of>` outlets ----

/** An accepted child of a slot with `as`: the stable, read-only entry its list holds, and where it renders from. */
interface ChildEntry {
  /** What the template reads as an entry: the child's resolved props, read through its own scope. */
  readonly value: object;
  readonly tag: string;
  readonly definition: ComponentDefinition;
  /** The child's invocation, then the root it lowers to; or its server-rendered root. */
  element: Element;
  /** Roots prepared for this entry that normal lowering can reuse when the preset is placed. */
  presets?: readonly PreparedInvocation[];
  projected?: readonly Node[];
  rootSelected?: boolean;
  pending?: Set<() => void>;
  claims?: ProjectionClaims;
}
const childEntries = new WeakMap<object, ChildEntry>();
const entriesByElement = new WeakMap<Element, ChildEntry>();
/** A child's invocation read when its entry was made, so its own preparation shares that prop scope. */
const earlyInvocations = new WeakMap<Element, {
  tag: string;
  props: Readonly<Record<string, unknown>> | undefined;
  read: ReturnType<typeof readInvocation>;
}>();
/** The prepared roots that resolve a preset's accepted delegate before its receiver renders. */
const preparedPresets = new WeakMap<Element, PreparedInvocation>();
/** The child whose slot a `<slot of>` outlet placed each node from, its logical parent for context. */
const placedOwners = new WeakMap<Node, ChildEntry>();
/** Set once any `<slot of>` outlet placed content, so lowering without one never looks. */
let childPlacements = false;
/** A server root's carried nodes, read before that child hydrates. */
const serverCarried = new WeakMap<Element, readonly Node[]>();

/** The tags an element stands for, outermost first: its rendered lineage, or its invocation's delegation chain. */
function childLineage(element: Element, registry: DocumentRegistry): string[] {
  const identity = componentIdentity(element);
  if (identity !== "") return identity.split(/\s+/);
  return componentLineage(element.localName, (tag) => registry.definitions.get(tag)?.definition);
}

/** The entry of an accepted child, made once: its prop scope is the one its own instance gets. */
function childEntry(element: Element, tag: string, definition: ComponentDefinition, parent: RuntimeInstance, callerProps: DocumentRenderingOptions["props"]): ChildEntry {
  const known = entriesByElement.get(element);
  if (known !== undefined) return known;
  const owner = runtimeInstance(element);
  const instance = owner?.definition.contract.tag === tag ? owner : owner?.delegates.find((delegate) => delegate.definition.contract.tag === tag);
  const original = element;
  const presets: PreparedInvocation[] = [];
  let scope = instance?.scope;
  if (scope === undefined) {
    const hydration = componentIdentity(element) !== "";
    // Prepare the actual delegated invocations, with their bound props and projected children.
    // Lowering reuses these roots if rendered. Preparing them does not connect the instances.
    if (!hydration && element.localName !== tag) {
      const registry = registryFor(element.ownerDocument);
      while (element.localName !== tag) {
        const preset = registry.definitions.get(element.localName)!.definition;
        const prepared = prepareRuntimeInvocation(element, preset, false, undefined, undefined, false, parent,
          callerProps?.get(element), undefined, callerProps);
        preparedPresets.set(element, prepared);
        presets.push(prepared);
        element = prepared.nativeRoot;
        parent = prepared.instance;
      }
    }
    // A server root has no invocation left: its props come from its own hydration record.
    const props = callerProps?.get(element);
    const read = readInvocation(element, definition, hydration, parent, props);
    earlyInvocations.set(element, { tag, props, read });
    scope = read.scope;
  }
  const props: PropertyDescriptorMap = {};
  for (const name of Object.keys(definition.contract.props)) props[name] = { get: () => scope.read(name), enumerable: true };
  const entry: ChildEntry = { value: Object.freeze(Object.create(null, props) as object), tag, definition, element };
  childEntries.set(entry.value, entry);
  entriesByElement.set(original, entry);
  entriesByElement.set(element, entry);
  if (presets.length > 0) entry.presets = presets;
  if (element.localName === tag) whenLowered(element, (root) => {
    entry.element = root;
    delete entry.presets;
    entriesByElement.set(root, entry);
  });
  return entry;
}

/** "`a`", "`a` and `b`", "`a`, `b` and `c`". */
function listed(names: readonly string[]): string {
  const quoted = names.map((name) => `\`${name}\``);
  return quoted.length < 2 ? quoted.join("") : `${quoted.slice(0, -1).join(", ")} and ${quoted.at(-1)}`;
}

function installAcceptedChildren(instance: RuntimeInstance, context: RuntimeRenderContext, slot: string, accepts: readonly string[], as: string | undefined, document: Document): void {
  const registry = registryFor(document);
  const owner = instance.definition;
  const named = `\`${owner.contract.tag}\`'s ${slot === "" ? "default slot" : `\`${slot}\` slot`}`;
  const leftOut = (key: string, message: string): void => warnAuthored(owner, `accepts:${slot}:${key}`, message);
  let current: readonly object[] | undefined = as === undefined ? undefined : [];
  const stops = new Map<Node, () => void>();
  const observed = new Set<Node>();
  const changed = (): void => untracked(update);
  const update = (): void => {
    observed.clear();
    const next: object[] | undefined = as === undefined ? undefined : [];
    const discard = (node: Node): void => {
      rejectProjection(node);
      for (const nodes of [context.projectedNodes, instance.projection!.nodes]) {
        const index = nodes.indexOf(node);
        if (index >= 0) (nodes as Node[]).splice(index, 1);
      }
    };
    for (const [node, name] of withRegionContent(context.projectedNodes.map((node) => [node, projectedSlotName(node, context)] as const))) {
      if (name !== slot) continue;
      if (projectionRejected(node)) continue;
      if (node.nodeType === 8 || node.nodeType === 7) {
        if (regionStart(node)) {
          observed.add(node);
          if (!stops.has(node)) stops.set(node, observeRegion(node, instance, changed));
        }
        continue;
      }
      if (node.nodeType === 3) {
        if (!HTML_WHITESPACE.test((node as Text).data)) {
          leftOut("#text", `${named} accepts ${listed(accepts)}; this text is left out.`);
          discard(node);
        }
        continue;
      }
      if (node.nodeType !== 1) continue;
      const element = node as Element;
      const lineage = childLineage(element, registry);
      const tag = lineage[0]!;
      const delegated = lineage.find((candidate) => accepts.includes(candidate));
      if (delegated !== undefined && as === undefined) continue;
      const definition = delegated === undefined ? undefined : registry.definitions.get(delegated)?.definition;
      if (delegated !== undefined && definition !== undefined) {
        next!.push(childEntry(element, delegated, definition, instance, context.callerProps).value);
        continue;
      }
      leftOut(tag, `${named} accepts ${listed(accepts)}; this \`<${tag}>\` is left out.`);
      if (delegated === undefined) discard(node);
    }
    for (const [region, stop] of stops) if (!observed.has(region)) { stop(); stops.delete(region); }
    if (next === undefined || current === undefined) return;
    const previous = current;
    if (next.length === previous.length && next.every((value, index) => value === previous[index])) return;
    for (const value of previous) {
      if (next.includes(value)) continue;
      // A child dropped before it lowered has no connected instance to release this early work.
      const entry = childEntries.get(value)!;
      const { element } = entry;
      const early = earlyInvocations.get(element);
      earlyInvocations.delete(element);
      for (const effect of early?.read.effects ?? []) effect.stop();
      for (const preset of entry.presets ?? []) {
        if (!preparedPresets.delete(preset.invocation)) continue;
        preset.instance.owned.stop();
        for (const effect of preset.instance.effects) effect.stop();
        entriesByElement.delete(preset.invocation);
      }
      if (early !== undefined) entriesByElement.delete(element);
    }
    current = Object.freeze(next);
    instance.scope.set(as!, current as unknown as Value);
  };
  ownEffect(context, instance.scope, () => {
    changed();
    return () => { for (const stop of stops.values()) stop(); stops.clear(); };
  });
}

const HTML_WHITESPACE = /^[\t\n\f\r ]*$/;

/** The nodes a child assigned to its slot `name`: from its instance, its invocation, or its server carrier. */
function childSlotNodes(entry: ChildEntry, name: string): Node[] {
  const element = entry.element;
  const owner = runtimeInstance(element);
  const projection = (owner?.definition.contract.tag === entry.tag ? owner
    : owner?.delegates.find((delegate) => delegate.definition.contract.tag === entry.tag))?.projection;
  let nodes: readonly Node[];
  if (projection !== undefined) {
    nodes = currentProjection(projection.nodes);
  } else if (element.localName === entry.tag) nodes = entry.projected ??= Array.from(element.childNodes);
  else {
    nodes = serverCarried.get(element) ?? serverRanges(element, false, entry.tag)?.carried ?? [];
    serverCarried.set(element, nodes);
  }
  const borrowed = projection === undefined ? borrowedRanges.get(element) : undefined;
  if (borrowed !== undefined) nodes = [...nodes, ...borrowed.filter(node => !nodes.includes(node))];
  const assigned: Node[] = [];
  let region: readonly [string, Node] | undefined;
  for (const node of nodes) {
    region ??= regionSlots.get(node);
    const slot = projection?.slotNames.get(node) ?? region?.[0] ?? (node.nodeType === 1 ? (node as Element).getAttribute("slot") ?? "" : "");
    if (slot === name) assigned.push(node);
    if (node === region?.[1]) region = undefined;
  }
  return assigned;
}

const childSlotPropCache = new WeakMap<SlotNode, WeakMap<ComponentDefinition, NonNullable<SlotNode["props"]>>>();

/**
 * A `<slot of>` outlet's props, checked against the child's slot declaration as an outlet's own are:
 * a bound prop takes its declared type and default, a static one converts by its declared type, and
 * a declared default fills a prop the outlet leaves out. A literal null with a default gives a value.
 */
function childSlotProps(node: SlotNode, definition: ComponentDefinition, owner: ComponentDefinition): NonNullable<SlotNode["props"]> {
  let cached = childSlotPropCache.get(node);
  if (cached === undefined) childSlotPropCache.set(node, cached = new WeakMap());
  const known = cached.get(definition);
  if (known !== undefined) return known;
  const name = node.name!;
  const declared = definition.contract.slots?.[name]?.props ?? {};
  const absent = compileExpression("null");
  const outlet = `<slot of name="${name}">`;
  const props: NonNullable<SlotNode["props"]>[number][] = (node.props ?? []).map((prop) => {
    const contract = declared[prop.name];
    if (contract === undefined) {
      warnAuthored(owner, `of:${name}:${prop.name}`, `${outlet} gives prop \`${prop.name}\`, which \`${definition.contract.tag}\`'s slot \`${name}\` does not declare.`);
      return prop;
    }
    if (prop.raw !== undefined) return { name: prop.name, expression: "null", expressionPlan: absent, default: invocationValue(contract, prop.raw, "html", true) ?? null };
    return { ...prop, ...isUnknownType(contract.type) ? {} : { type: contract.type }, ...contract.default === undefined ? {} : { default: contract.default } };
  });
  for (const [prop, contract] of Object.entries(declared)) {
    if (props.some((given) => given.name === prop)) continue;
    if (contract.required) warnAuthored(owner, `of:${name}:${prop}`, `${outlet} must give prop \`${prop}\`, which \`${definition.contract.tag}\`'s slot \`${name}\` declares as required.`);
    if (contract.default !== undefined) props.push({ name: prop, expression: "null", expressionPlan: absent, default: contract.default });
  }
  cached.set(definition, props);
  return props;
}

function isUnknownType(type: ComponentDefinition["contract"]["props"][string]["type"]): boolean {
  const node = normalizeType(type);
  return node.kind === "terminal" && node.name === "unknown";
}

/**
 * What a `<slot of>` outlet renders for one entry (or for none): the child's `<template slot>` afresh,
 * its plain content where no outlet placed it yet, or the outlet's fallback.
 */
function placeChildSlot(
  node: SlotNode,
  entry: ChildEntry | null,
  scope: ReactiveScope,
  document: Document,
  context: RuntimeRenderContext,
  existing: readonly Node[] | undefined,
  mark: Node,
  retry: () => void,
): { readonly nodes: Node[]; readonly fallback: boolean; readonly scoped: boolean; readonly pending?: true } {
  const name = node.name!;
  let scoped = (node.props?.length ?? 0) > 0;
  const fallback = (): { nodes: Node[]; fallback: boolean; scoped: boolean } => {
    if (existing === undefined) return { nodes: materialize(renderChildren(node.fallback ?? [], scope, document, context), document), fallback: true, scoped };
    const nodes: Node[] = [];
    for (const child of node.fallback ?? []) nodes.push(...renderTemplateNode(child, scope, document, context, existing[nodes.length]));
    return { nodes, fallback: true, scoped };
  };
  if (entry === null) return fallback();
  const declared = entry.definition.contract.slots?.[name];
  const outlets = (entry.definition.slots ?? []).map((slot) => slot.name ?? "");
  if (declared === undefined && !outlets.includes(name)) {
    const known = [...new Set([...Object.keys(entry.definition.contract.slots ?? {}), ...outlets])].filter((slot) => slot !== "");
    warnAuthored(context.definition, `of:${entry.tag}:${name}`, `\`${entry.tag}\` declares the slots ${listed(known)}; \`${name}\` is unknown.`);
    return fallback();
  }
  scoped ||= Object.keys(declared?.props ?? {}).length > 0;
  const content = childSlotNodes(entry, name);
  const carrier = content.find((candidate): candidate is HTMLTemplateElement => candidate instanceof HTMLTemplateElement);
  let nodes: Node[];
  if (carrier !== undefined) {
    nodes = renderScopedTemplate(carrier, name, childSlotProps(node, entry.definition, context.definition), scope, document, context, existing);
    for (const placed of nodes) placedOwners.set(placed, entry);
    childPlacements = true;
    return { nodes, fallback: false, scoped: true };
  }
  if (content.length === 0) return fallback();
  if (scoped) {
    warnAuthored(context.definition, `of:${entry.tag}:${name}:plain`, `\`${name}\` has props, so its content is a \`<template slot="${name}">\`.`);
    return fallback();
  }
  if (entry.rootSelected === true && runtimeInstance(entry.element) === undefined && outlets.includes(name)) {
    const waiting = entry.pending ??= new Set();
    waiting.add(retry);
    ownEffect(context, scope, () => () => { waiting.delete(retry); });
    childPlacements = true;
    return { nodes: [...existing ?? []], fallback: serverMark(mark)?.attributes.has("fallback") === true, scoped: false, pending: true };
  }
  const claims = entry.claims ??= new ProjectionClaims();
  if (!claims.take(name, mark)) {
    const cancel = claims.wait(name, mark, retry);
    ownEffect(context, scope, () => cancel);
    return fallback();
  }
  for (const placed of content) { borrowedContent.add(placed); placedOwners.set(placed, entry); }
  childPlacements = true;
  const lifetime = ownEffect(context, scope, () => () => { claims.release(name, mark); releaseContent(content); });
  if (!documentState(document).staticRendering) claims.track(name, mark, mark, lifetime);
  if (existing !== undefined) nodes = [...existing];
  else if (context.committed) {
    nodes = currentProjection(content);
    for (const placed of nodes) markProjectedRoot(placed);
  } else {
    const anchor = document.createComment(`html-next:slot:${name}`);
    context.slotInsertions.push({ anchor, nodes: content });
    nodes = [anchor];
  }
  return { nodes, fallback: false, scoped: false };
}

/**
 * `<slot of="$column" name="cell">`: the child's own `cell` slot, placed by this component. Its range
 * carries the entry's index in its `as` list (rendered-form#borrowed-slot-ranges), and it renders again
 * only when `of` names another entry.
 */
function renderChildSlot(
  node: SlotNode,
  scope: ReactiveScope,
  document: Document,
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  const of = node.of!;
  const name = node.name!;
  const hydrating = context.childRanges?.shift() ?? (candidate === undefined ? undefined : serverRangeAt(candidate, name));
  const start = (hydrating?.markers[0] ?? renderedFormMark(document, "start", "")) as Comment;
  const end = (hydrating?.markers.at(-1) ?? renderedFormMark(document, "end", "")) as Comment;
  const fragment = hydrating === undefined ? document.createDocumentFragment() : undefined;
  fragment?.append(start, end);
  let adopting = hydrating?.content;
  let shown: ChildEntry | null | undefined;
  let owned: RenderOwned | undefined;
  let flags = "";
  let index = -1;
  const mark = (): void => writeMark(start, "start", `slot="${name}" of="${index < 0 ? "" : index}"${flags}`);
  const place = (entry: ChildEntry | null): void => {
    owned?.stop();
    owned = renderOwned(context.owned);
    const existing = adopting;
    adopting = undefined;
    if (existing === undefined) {
      // Keep caller regions intact while releasing this outlet's plain content.
      if (flags === "" && start.nextSibling !== end) document.createDocumentFragment().append(...rangeNodes(start, end).slice(1, -1));
      else clearRange(start, end);
    }
    // An adopted range of plain content holds the child's own nodes: they join its slot content.
    else if (entry !== null && !hydrating!.fallback && !hydrating!.scoped) {
      const element = entry.element;
      const borrowed = borrowedRanges.get(element) ?? [];
      borrowedRanges.set(element, [...borrowed, ...existing.filter(node => !borrowed.includes(node))]);
    }
    // Released plain content another outlet placed: this outlet places it now (`retry`).
    const retry = (): void => { if (shown === entry) { place(entry); mark(); } };
    const placed = untracked(() => placeChildSlot(node, entry, scope, document, ownedContext(context, owned!), existing, start, retry));
    if (placed.pending === true) adopting = existing;
    // Adopted nodes may come back through a fragment, so they go back before the end mark too.
    for (const stale of existing ?? []) if (!placed.nodes.includes(stale)) stale.parentNode?.removeChild(stale);
    end.before(...placed.nodes);
    flags = `${placed.fallback ? ' fallback=""' : ""}${placed.scoped ? ' scoped=""' : ""}`;
  };
  let decision: ReactiveEffect;
  const disconnect = (): void => {
    if (!decision.paused) return;
    owned?.stop();
    shown = undefined;
  };
  decision = ownEffect(context, scope, () => {
    const value = evalConforming(of.expressionPlan, scope, context.definition);
    if (value === NONCONFORMING) return disconnect;
    const owner = context.asScope ?? scope;
    const list = of.lists === undefined ? owner.read(of.list) : of.lists.map(name => owner.read(name));
    index = ownedEntryIndex(value, list);
    const entry = index < 0 ? null : childEntries.get(value as object) ?? null;
    if (entry !== shown) place(shown = entry);
    mark();
    return disconnect;
  });
  return fragment === undefined ? rangeNodes(start, end) : [fragment];
}

function slotFallback(nodes: Node[]): Node[] {
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]!;
    if (node.nodeType === 1 && (node as Element).localName.includes("-"))
      whenLowered(node as Element, root => { nodes[index] = root; });
  }
  return nodes;
}


function renderClaimedSlot(
  node: SlotNode, assigned: readonly Node[], scope: ReactiveScope, document: Document,
  context: RuntimeRenderContext, candidate?: Node,
): Node[] {
  const name = node.name ?? "";
  const claims = context.plainProjection!.claims ??= new ProjectionClaims();
  const owner = {};
  const hydration = context.hydrationRanges?.[0] ?? (candidate === undefined ? undefined : serverRangeAt(candidate, name));
  const fragment = hydration === undefined ? document.createDocumentFragment() : undefined;
  let start: ChildNode | undefined, end: ChildNode | undefined;
  let first = true;
  let lifetime: ReactiveEffect | undefined;
  lifetime = ownEffect(context, scope, () => {
    let claimed = false;
    let cancel: (() => void) | undefined;
    let owned: RenderOwned | undefined;
    const place = (): void => {
      cancel?.();
      cancel = undefined;
      owned?.stop();
      owned = renderOwned(context.owned);
      const available = claims.take(name, owner);
      if (available) claimed = true;
      const parent = start?.parentNode, after = end?.nextSibling ?? null;
      if (!first) document.createDocumentFragment().append(...rangeNodes(start!, end!));
      const local = Object.create(context, {
        owned: { value: owned, enumerable: true },
        claimedSlot: { value: node, enumerable: true },
        projectedNodes: { value: available ? context.projectedNodes : context.projectedNodes.filter(node => !assigned.includes(node)), enumerable: true },
        hydrationRanges: { value: first ? context.hydrationRanges : undefined, enumerable: true, writable: true },
      }) as RuntimeRenderContext;
      const content = renderSlot(node, scope, document, local, first ? candidate : undefined);
      start = content[0] as ChildNode;
      end = content.at(-1) as ChildNode;
      if (available && lifetime !== undefined && !documentState(document).staticRendering) claims.track(name, owner, start, lifetime);
      if (first && fragment !== undefined) fragment.append(...content);
      else if (!first && parent != null) {
        const nodes = document.createDocumentFragment();
        nodes.append(...content);
        parent.insertBefore(nodes, after);
      }
      if (!available) cancel = claims.wait(name, start, place);
      first = false;
    };
    place();
    return () => {
      cancel?.();
      owned?.stop();
      if (claimed) claims.release(name, owner);
    };
  });
  if (!documentState(document).staticRendering) claims.track(name, owner, start, lifetime);
  return fragment === undefined ? rangeNodes(start!, end!) : [fragment];
}

function renderSlot(
  node: SlotNode,
  scope: ReactiveScope,
  document: Document,
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  if (node.of !== undefined) return renderChildSlot(node, scope, document, context, candidate);
  const name = node.name ?? "";
  const assigned = context.projectedNodes.filter((candidate) => !projectionRejected(candidate) && projectedSlotName(candidate, context) === name);
  const props = node.props ?? [];
  const carrier = assigned.find((candidate): candidate is HTMLTemplateElement => candidate instanceof HTMLTemplateElement);
  // A consumer's <template slot> renders lazily, like an $if body: only while this outlet renders,
  // in the consumer's scope, and afresh each time. Plain projection stays eager.
  const lazy = props.length > 0 || carrier !== undefined;
  if (!lazy && assigned.length > 0 && context.claimedSlot !== node &&
    (context.sharedProjection === true || repeatedSlotNames(context.definition).has(name))) {
    return renderClaimedSlot(node, assigned, scope, document, context, candidate);
  }
  if (!lazy && context.definition.contract.slots?.[name]?.as !== undefined) {
    for (const child of currentProjection(assigned)) {
      const entry = child.nodeType === 1 ? entriesByElement.get(child as Element) : undefined;
      if (entry === undefined) continue;
      ownEffect(context, scope, () => { entry.rootSelected = true; return () => { entry.rootSelected = false; }; });
    }
  }
  const renderScoped = (existing?: readonly Node[]): Node[] => {
    if (carrier === undefined) fail("HR007", `Scoped slot \`${name}\` requires a consumer <template slot="${name}">.`);
    return renderScopedTemplate(carrier, name, props, scope, document, context, existing);
  };
  // Rendered form (spec: live-browser-distributable.md, "Rendered form"): every rendered slot is
  // delimited, so server output can rebuild the same instance.
  const hydrating = context.hydrationRanges?.shift() ?? (candidate === undefined ? undefined : serverRangeAt(candidate, name));
  if (hydrating !== undefined) {
    // Adopt the server's range whole: its markers, and either the consumer's nodes or the fallback.
    if (hydrating.fallback) {
      const adopted: Node[] = [];
      let cursor = 0;
      for (const child of node.fallback ?? []) {
        const out = renderTemplateNode(child, scope, document, context, hydrating.content[cursor]);
        adopted.push(...out);
        cursor += out.length;
      }
      // After the fallback, the marks of the consumer's regions that render nothing: this slot's content.
      const empty = hydrating.content.slice(cursor);
      const regions = slotRegions(empty);
      if (regions !== undefined) {
        for (const mark of empty) {
          projectedRegions.add(mark);
          (context.projectedNodes as Node[]).push(mark);
          context.projectedSlotNames.set(mark, name);
        }
        ownEffect(context, scope, () => switchFallback(hydrating.markers[0]!, regions, slotFallback(adopted)));
      }
      return [hydrating.markers[0]!, ...adopted, ...empty, ...hydrating.markers.slice(1)];
    }
    if (lazy) {
      const adopted = renderScoped(hydrating.content);
      return [hydrating.markers[0]!, ...adopted, ...hydrating.markers.slice(1)];
    }
    if (hydrating.markers.length === 2 && fromCarrier(hydrating.markers[0]!)) {
      // An outlet forwarded into a carrier: its marks are there, and this component's nodes are in its own carrier.
      const content = currentProjection(assigned);
      for (const candidate of content) markProjectedRoot(candidate);
      (hydrating.markers[1] as ChildNode).before(...content);
      return [hydrating.markers[0]!, ...content, hydrating.markers[1]!];
    }
    for (const candidate of hydrating.content) markProjectedRoot(candidate);
    const regions = (node.fallback?.length ?? 0) > 0 ? slotRegions(hydrating.content) : undefined;
    if (regions !== undefined) {
      const fallback = slotFallback(materialize(renderChildren(node.fallback!, scope, document, context), document));
      ownEffect(context, scope, () => switchFallback(hydrating.markers[0]!, regions, fallback));
    }
    return hydrating.markers.length === 1
      ? [hydrating.markers[0]!]
      : [hydrating.markers[0]!, ...hydrating.content, hydrating.markers[1]!];
  }
  const quoted = (value: string): string =>
    `"${value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")}"`;
  // Where the parser does not produce PIs, write the comment it would produce, so a lowered DOM and a
  // hydrated DOM hold the same nodes.
  const instruction = (target: string, data: string): Node => renderedFormMark(document, target, data);
  const ranged = (nodes: Node[], fallback: boolean): Node[] => {
    if (nodes.length === 0) return [instruction("marker", `slot=${quoted(name)}`)];
    const data = `slot=${quoted(name)}${fallback ? ' fallback=""' : ""}${lazy ? ' scoped=""' : ""}`;
    return [instruction("start", data), ...nodes, instruction("end", "")];
  };
  if (assigned.length === 0) {
    return ranged(renderChildren(node.fallback ?? [], scope, document, context), true);
  }
  if (context.definition.contract.slots?.[name]?.accepts !== undefined && !currentProjection(assigned).some(node => node.nodeType === 1 || node.nodeType === 3) && slotRegions(assigned) === undefined) {
    return ranged([...renderChildren(node.fallback ?? [], scope, document, context), ...currentProjection(assigned)], true);
  }
  if (lazy) {
    return ranged(renderScoped(), false);
  }
  let content: Node[];
  if (context.committed) {
    content = currentProjection(assigned);
    for (const candidate of content) markProjectedRoot(candidate);
  } else {
    const anchor = document.createComment(`html-next:slot:${name}`);
    context.slotInsertions.push({ anchor, nodes: assigned });
    content = [anchor];
  }
  // Given only the consumer's `$if` or `$each` regions, the slot shows its fallback while they render nothing.
  const regions = (node.fallback?.length ?? 0) > 0 ? slotRegions(assigned) : undefined;
  if (regions === undefined) return ranged(content, false);
  const fallback = slotFallback(materialize(renderChildren(node.fallback!, scope, document, context), document));
  const empty = slotRegionsEmpty(regions);
  const range = ranged(empty ? [...fallback, ...content] : content, empty);
  ownEffect(context, scope, () => switchFallback(range[0]!, regions, fallback));
  return range;
}

// ---- Rendered form (spec: live-browser-distributable.md, "Rendered form") ----

function instanceRecord(instance: RuntimeInstance): RenderedInstanceRecord {
  const initialized = (instance.definition.declarations ?? []).flatMap(declaration => declaration.kind === "state" && declaration.initializer !== undefined ? [declaration.name] : []);
  const availability = Object.fromEntries(Object.keys(instance.definition.contract.props)
    .map(name => [name, instance.scope.inputStatus(name)] as const)
    .filter(([, status]) => !status.ready || status.pending || status.error !== null || status.stale));
  return {
    explicit: [...instance.explicit],
    ...(forwardsAttributes(instance.definition) ? { attributes: remainingAttributes(instance.attributeInputs, instance.definition).map(attribute => [attribute.name, attribute.value] as const) } : {}),
    inputs: Object.fromEntries(Object.entries(instance.propInputs).map(([name, signal]) => [name, signal.get()])),
    ...(Object.keys(availability).length === 0 ? {} : { availability }),
    ...(instance.inputRevisions === undefined ? {} : { revisions: Object.fromEntries(instance.inputRevisions) }),
    props: Object.fromEntries(Object.keys(instance.definition.contract.props).map((name) => [name, instance.scope.get(name)])),
    state: Object.fromEntries((instance.definition.declarations ?? [])
      .filter((declaration) => declaration.kind === "state")
      .map((declaration) => [declaration.name, instance.scope.get(declaration.name)])),
    ...(initialized.length === 0 ? {} : { initialized: initialized.filter(name => instance.scope.stateInitialized(name)) }),
  };
}

/**
 * Serializes the rendered form. Like getHTML({ serializableShadowRoots }), it writes what
 * the live DOM does not hold: each component root's projected nodes that no slot currently renders,
 * in an inert trailing <template>.
 */
export function serializeRenderedForm(container: Element): string {
  const clone = container.cloneNode(true) as Element;
  const originals = [container, ...Array.from(container.querySelectorAll("*"))];
  const copies = [clone, ...Array.from(clone.querySelectorAll("*"))];
  const carriers: { root: Element; tag: string; nodes: readonly Node[] }[] = [];
  /** Each unrendered consumer node's carrier, by index. */
  const carriedBy = new Map<Node, number>();
  const written: DocumentFragment[] = [];
  originals.forEach((original, index) => {
    const copy = copies[index]!;
    if (original.matches(COMPONENT_ROOT_SELECTOR)) {
      copy.setAttribute(COMPONENT_ATTRIBUTE, componentIdentity(original));
      copy.removeAttribute("data-component");
    }
    if (original instanceof HTMLInputElement && copy instanceof HTMLInputElement) {
      const defaults: { value?: string; valuePresent?: boolean; checked?: boolean } = {};
      if (original.type !== "file" && original.value !== original.defaultValue) {
        defaults.value = original.defaultValue;
        defaults.valuePresent = original.hasAttribute("value");
        copy.setAttribute("value", original.value);
      }
      if (original.checked !== original.defaultChecked) {
        defaults.checked = original.defaultChecked;
        if (original.checked) copy.setAttribute("checked", "");
        else copy.removeAttribute("checked");
      }
      if (Object.keys(defaults).length > 0) copy.setAttribute(FORM_DEFAULTS_ATTRIBUTE, JSON.stringify(defaults));
    } else if (original instanceof HTMLTextAreaElement && copy instanceof HTMLTextAreaElement) {
      if (original.value !== original.defaultValue) {
        copy.textContent = original.value;
        copy.setAttribute(FORM_DEFAULTS_ATTRIBUTE, JSON.stringify({ value: original.defaultValue }));
      }
      // HTML parsing discards one LF immediately after a textarea start tag.
      if (copy.firstChild?.nodeType === 3 && copy.firstChild.textContent?.startsWith("\n")) copy.prepend("\n");
    } else if (original instanceof HTMLSelectElement && copy instanceof HTMLSelectElement) {
      for (let optionIndex = 0; optionIndex < original.options.length; optionIndex += 1) {
        const option = original.options[optionIndex]!;
        const copiedOption = copy.options[optionIndex]!;
        if (option.selected !== option.defaultSelected) {
          copiedOption.setAttribute(FORM_DEFAULTS_ATTRIBUTE, JSON.stringify({ selected: option.defaultSelected }));
        }
        if (option.selected) copiedOption.setAttribute("selected", "");
        else copiedOption.removeAttribute("selected");
      }
    }
    const instance = runtimeInstance(original);
    const compiled = instance === undefined ? compiledHandle(original) : undefined;
    if (instance !== undefined) {
      const records = Object.fromEntries([instance, ...instance.delegates].map((entry) => [entry.definition.contract.tag, instanceRecord(entry)]));
      copy.setAttribute(INSTANCE_ATTRIBUTE, JSON.stringify([1, encodeHydrationValue(records)]));
    } else if (compiled !== undefined) {
      const records = Object.fromEntries([compiled, ...compiled.D ?? []].map((entry) => [entry.S.g, compiledRecord(entry)]));
      copy.setAttribute(INSTANCE_ATTRIBUTE, JSON.stringify([1, encodeHydrationValue(records)]));
    }
    // One carrier for each component on this root, outer to inner as `component` lists them.
    const owners: [tag: string, nodes: readonly Node[] | undefined][] = instance !== undefined
      ? [instance, ...instance.delegates].map((entry) => [entry.definition.contract.tag, entry.projection?.nodes])
      : compiled === undefined ? [] : [compiled, ...compiled.D ?? []].map((entry) => [entry.S.g, entry.J?.map(([node]) => node)]);
    for (const [tag, recorded] of owners) {
      const unrendered = recorded === undefined ? [] : currentProjection(recorded).filter((node) => !original.contains(node) && !borrowedContent.has(node));
      for (const node of unrendered) if (!carriedBy.has(node)) carriedBy.set(node, carriers.length);
      carriers.push({ root: copy, tag, nodes: unrendered });
    }
  });
  // Each consumer node appears in one carrier: its consumer's component, the first to list it, since an
  // outer component precedes the components it projects into. A forwarding outlet's copy keeps its marks.
  for (const [index, { root, tag, nodes }] of carriers.entries()) {
    const others = [...carriedBy].flatMap(([node, owner]) => owner === index ? [] : [node]);
    // ponytail: scans the other carried nodes per copied subtree; a page holds few unrendered nodes.
    const copyOwn = (node: Node): Node => {
      if (node instanceof HTMLTemplateElement) {
        const source = projectedTemplates.get(node)?.node.slotContent;
        if (source !== undefined) {
          const copy = node.cloneNode(false) as HTMLTemplateElement;
          copy.innerHTML = source;
          return copy;
        }
      }
      if (!others.some((other) => node.contains(other))) return node.cloneNode(true);
      const copy = node.cloneNode(false);
      for (const child of node.childNodes) if (!others.includes(child)) copy.appendChild(copyOwn(child));
      return copy;
    };
    const kept = nodes.filter((node) => carriedBy.get(node) === index);
    if (kept.length === 0) continue;
    const carrier = clone.ownerDocument.createElement("template");
    carrier.setAttribute("carrier", tag);
    for (const node of kept) carrier.content.append(copyOwn(node));
    root.append(carrier);
    written.push(carrier.content);
  }
  // Compiled keyed rows are their element, without item markers (owner decision 2a). Hydration
  // adopts rows by their markers, so a region whose first child is not one gets them back here.
  const regions = clone.ownerDocument.createTreeWalker(clone, 128 /* SHOW_COMMENT */);
  for (let node = regions.nextNode(); node !== null; node = regions.nextNode()) {
    if ((node as Comment).data !== "html-next:each-start") continue;
    const first = node.nextSibling;
    if (first === null || first.nodeType === 8 && /^html-next:(?:item-start|each-end)$/.test((first as Comment).data)) continue;
    for (let row: ChildNode | null = first; row !== null && !(row.nodeType === 8 && (row as Comment).data === "html-next:each-end");) {
      const next: ChildNode | null = row.nextSibling;
      row.before(clone.ownerDocument.createComment("html-next:item-start"));
      row.after(clone.ownerDocument.createComment("html-next:item-end"));
      row = next;
    }
  }
  // Serialize marks in the HTML spelling every parser accepts: a PI in supporting browsers and
  // the fallback comment elsewhere. Node's DOM and a browser need not support the same node type.
  const marks: string[] = [];
  let prefix = "html-next:serialized-mark:";
  const existingMarkup = clone.innerHTML;
  while (existingMarkup.includes(prefix)) prefix += ":";
  // A carrier's content holds marks too, such as a forwarding outlet's, and a tree walk does not enter it.
  for (const root of [clone, ...written]) {
    const walker = clone.ownerDocument.createTreeWalker(root, 64 | 128 /* SHOW_PROCESSING_INSTRUCTION | SHOW_COMMENT */);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const mark = serverMark(node);
      if (mark === undefined || !["start", "end", "marker"].includes(mark.target)) continue;
      if ((mark.target === "start" || mark.target === "marker") && !mark.attributes.has("slot")) continue;
      const attributes = [...mark.attributes].map(([name, value]) =>
        `${name}="${value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")}"`).join(" ");
      marks.push(`<?${mark.target}${attributes === "" ? "" : ` ${attributes}`}?>`);
      const placeholder = clone.ownerDocument.createComment(`${prefix}${marks.length - 1}`);
      node.parentNode!.replaceChild(placeholder, node);
      walker.currentNode = placeholder;
    }
  }
  return clone.innerHTML.replace(new RegExp(`<!--${prefix}(\\d+)-->`, "g"), (source, index: string) => marks[Number(index)] ?? source);
}

/**
 * Diagnostic: an instance's internal shape (definition, explicit props, prop values, projected nodes per
 * slot). Two instances with equal shapes behave identically; conformance tests compare them.
 */
export function inspectInstance(element: Element): unknown {
  const instance = runtimeInstance(element);
  if (instance !== undefined) return inspectRuntimeInstance(instance);
  const handle = compiledHandle(element);
  return handle === undefined ? undefined : inspectCompiled(handle, handle.D ?? []);
}

function inspectCompiled(handle: CompiledHandle, delegates: readonly CompiledHandle[]): unknown {
  const record = compiledRecord(handle);
  return { tag: handle.S.g, explicit: [...record.explicit].sort(), props: record.props, state: record.state,
    slots: inspectedSlots(withRegionContent(handle.J ?? [])), delegates: delegates.map((delegate) => inspectCompiled(delegate, [])) };
}

/** Each slot's projected nodes, as inspection shows them. */
function inspectedSlots(projected: readonly (readonly [Node, string])[]): Record<string, string[]> {
  const slots: Record<string, string[]> = {};
  for (const [node, slot] of projected) {
    // Compiled rows are their element; live's item marks around a projected row are not content.
    if (node.nodeType === 8 && /^html-next:item-(?:start|end)$/.test((node as Comment).data)) continue;
    (slots[slot] ??= []).push(node instanceof Element ? node.outerHTML.replace(/ data-slotted=""/g, "") : node.textContent ?? "");
  }
  // Order across slots is not observable; order within a slot is.
  return Object.fromEntries(Object.entries(slots).sort(([a], [b]) => a.localeCompare(b)));
}

function inspectRuntimeInstance(instance: RuntimeInstance): unknown {
  const props: Record<string, unknown> = {};
  for (const name of Object.keys(instance.definition.contract.props)) props[name] = instance.scope.get(name);
  const slots = inspectedSlots(withRegionContent((instance.projection?.nodes ?? []).map((node) => [node,
    instance.projection!.slotNames.get(node) ?? (node instanceof Element ? node.getAttribute("slot") ?? "" : "")])));
  return { tag: instance.definition.contract.tag, explicit: [...instance.explicit].sort(), props,
    state: instanceRecord(instance).state, slots, delegates: instance.delegates.map(inspectRuntimeInstance) };
}

function renderTemplateNode(
  node: TemplateNode,
  scope: ReactiveScope,
  document: Document,
  context: RuntimeRenderContext,
  candidate?: Node,
): Node[] {
  if (node.kind === "text") {
    const text = candidate instanceof Text ? candidate : document.createTextNode("");
    bindTemplateText(text, node, scope, context);
    return [text];
  }
  if (node.kind === "slot") return node.flow === undefined
    ? renderSlot(node, scope, document, context, candidate)
    : renderEachRegion(node, scope, document, [], context, candidate);
  return renderNode(node, scope, document, [], context, candidate);
}

/**
 * Keeps `data-<tag>-state` in step with the resolved props and state the definition's `:host()` rules
 * test, so styles see defaults and state as well as explicit props.
 */
function installStateAttribute(instance: RuntimeInstance): void {
  const own = stateNamesByDefinition.get(instance.definition) ?? [];
  const tag = instance.definition.contract.tag;
  const document = instance.element?.ownerDocument;
  const tested = document === undefined ? undefined : testedStatesByDocument.get(document)?.get(tag);
  // Until a stylesheet tests this component's state, its roots write none.
  if (own.length === 0 && (tested === undefined || untracked(() => tested.get()).length === 0)) return;
  stateWriters.add(instance);
  const attribute = stateAttribute(tag);
  instance.effects.push(createEffect(instance.scope.scheduler, () => {
    const root = instance.rootElement.get();
    if (root === undefined) return;
    const others = testedStateNames(root.ownerDocument, tag).get();
    const names = others.length === 0 ? own : [...new Set([...own, ...others])];
    const value = stateAttributeValue(names, (name) => instance.scope.get(name));
    if (value === "") root.removeAttribute(attribute);
    else if (root.getAttribute(attribute) !== value) root.setAttribute(attribute, value);
  }, 2));
}

/**
 * Records the author's explicit props on the lowered root as `data-<tag>-prop-<name>` so the element shows
 * which options produced it and server output can be hydrated. Defaults are not written unless the
 * template binds the attribute itself, and no JavaScript properties are added. The record is output:
 * props change through bindings and framework adapters, never by writing these attributes.
 */
function installPropReflection(instance: RuntimeInstance): void {
  // `data-<tag>-prop-<name>` records the configuration; it is output, never read back after lowering.
  for (const [name, prop] of Object.entries(instance.definition.contract.props)) {
    const attributeName = propAttribute(instance.definition.contract.tag, name);
    instance.effects.push(createEffect(instance.scope.scheduler, () => {
      const root = instance.rootElement.get();
      if (root === undefined) return;
      // When the template binds this attribute itself it is template output and always shows the
      // effective value (defaults included), matching the compiled runtime's `bound` props.
      const bound = instance.rootNode.attributes.some((binding) =>
        binding.kind === "attribute" && binding.name === attributeName
      );
      const value = instance.scope.get(name);
      if (!bound && !instance.explicit.has(name)) return;
      // Null is "no value" at the attribute boundary: it removes the attribute rather than
      // writing text that would not parse back.
      const selected = selectedPropType(instance.definition.contract, prop,
        prop.select === undefined ? {} : { [prop.select.from]: instance.scope.get(prop.select.from) });
      // Structured prop metadata is hydration wire data, not a live serialization of the input.
      // Authored attribute bindings still own their current output.
      if (!bound && value !== null && typeof value === "object" && root.hasAttribute(attributeName)) return;
      const serialized = value === undefined || value === ABSENT || value === null
        ? null : reflectedPropValue(value, selected);
      if (serialized === null) root.removeAttribute(attributeName);
      else if (root.getAttribute(attributeName) !== serialized) root.setAttribute(attributeName, serialized);
    }, 2));
  }

}

function prepareRuntimeInvocation(
  invocation: Element,
  definition: ComponentDefinition,
  hydration: boolean,
  projectedNodes?: readonly Node[],
  projectedSlotNames = new WeakMap<Node, string>(),
  frameworkOwned = false,
  parent?: RuntimeInstance,
  frameworkProps?: Readonly<Record<string, unknown>>,
  frameworkAttributes?: Readonly<Record<string, unknown>>,
  callerProps?: DocumentRenderingOptions["props"],
): PreparedInvocation {
  const prepared = preparedPresets.get(invocation);
  if (prepared !== undefined) {
    preparedPresets.delete(invocation);
    return prepared;
  }
  const focusedControl = hydration && invocation.contains(invocation.ownerDocument.activeElement)
    ? invocation.ownerDocument.activeElement
    : null;
  const focusedSelection = focusedControl instanceof HTMLInputElement || focusedControl instanceof HTMLTextAreaElement
    ? [focusedControl.selectionStart, focusedControl.selectionEnd, focusedControl.selectionDirection] as const
    : undefined;
  // An accepted child its list already read keeps that prop scope, so its entry and instance agree.
  const cached = earlyInvocations.get(invocation);
  const early = cached?.tag === definition.contract.tag && cached.props === frameworkProps ? cached.read : undefined;
  if (early !== undefined) earlyInvocations.delete(invocation);
  const { scope, effects, explicit, propInputs, inputRevisions } = early ?? readInvocation(invocation, definition, hydration, parent, frameworkProps);
  const attributeInputs = attributeInputsFor(invocation, definition.contract.tag);
  if (frameworkAttributes !== undefined) {
    for (const { name } of Array.from(attributeInputs.element.attributes)) attributeInputs.element.removeAttribute(name);
    for (const [name, value] of Object.entries(frameworkAttributes)) {
      const text = toAttribute(value as Value, name);
      if (text !== null) setAttribute(attributeInputs.element, name, text);
    }
  }
  if (forwardsAttributes(definition)) attributeInputs.revision ??= createSignal(0);
  const rootNode = elementMatchRoot(componentRoot(definition, scope));
  const rootWith = rootNode.flow?.kind === "with" ? rootNode.flow : undefined;
  const renderScope = rootWith === undefined ? scope : scope.fork();
  const instanceEffects = [...effects];
  if (rootWith !== undefined) {
    let previous: Value = null;
    instanceEffects.push(renderScope.defineComputed(rootWith.alias, () => {
      const next = evalConforming(rootWith.expr, scope, definition);
      if (next !== NONCONFORMING) previous = next;
      return previous;
    }));
  }
  let hydratedNodes = projectedNodes;
  let hydrationRanges: HydrationRange[] | undefined;
  let childRanges: HydrationRange[] | undefined;
  const accepting = definition.contract.slots === undefined ? undefined
    : Object.entries(definition.contract.slots).filter(([, slot]) => slot.accepts !== undefined);
  const lists = accepting?.filter(([, slot]) => slot.as !== undefined);
  if (hydration && hydratedNodes === undefined) {
    const server = serverRanges(invocation, true, definition.contract.tag);
    if (server !== undefined) {
      // The rendered form names every slot range, and the serializer carried the
      // projected nodes no slot currently renders. Together they are the authored projection.
      hydrationRanges = server.ranges;
      // A `<slot of>` range borrows a child's slot (rendered-form#borrowed-slot-ranges): its outlet adopts it.
      if (lists?.length) {
        childRanges = server.ranges.filter((range) => serverMark(range.markers[0]!)?.attributes.has("of"));
        hydrationRanges = server.ranges.filter((range) => !childRanges!.includes(range));
      }
      const nodes: Node[] = [];
      for (const range of hydrationRanges) {
        if (range.fallback || range.scoped) continue;
        for (const node of range.content) {
          projectedSlotNames.set(node, range.slot);
          nodes.push(node);
        }
      }
      nodes.push(...server.carried);
      hydratedNodes = nodes;
    } else if ((definition.slots ?? []).length > 0) {
      // Only the root carries a component marker, so nothing tells template output from projected
      // content without slot marks. Guessing would build a different instance.
      fail("HR005", `<${definition.contract.tag}> has slots but its server-rendered root has no slot marks.`);
    } else {
      hydratedNodes = [];
    }
  }
  const foundEntry = entriesByElement.get(invocation);
  const acceptedEntry = foundEntry?.tag === definition.contract.tag ? foundEntry : undefined;
  const original = acceptedEntry?.projected;
  const children: Node[] = hydration ? [...hydratedNodes!] : [...original ?? invocation.childNodes];
  for (const node of borrowedRanges.get(invocation) ?? []) if (!children.includes(node)) children.push(node);
  const projected = hydration ? children : [...children];
  // A consumer region for an element with `slot` projects whole into that slot, its marks included,
  // so what it renders later lands there too.
  let region: readonly [string, Node] | undefined;
  for (const node of children) {
    if (node.nodeType === 8 && /^html-next:(?:each-)?start$/.test((node as Comment).data)) projectedRegions.add(node);
    region ??= regionSlots.get(node);
    if (region === undefined) continue;
    projectedSlotNames.set(node, region[0]);
    if (node === region[1]) region = undefined;
  }
  const replaceProjected = (current: Node, next: Node): void => {
    for (const nodes of [children, projected]) {
      const index = nodes.indexOf(current);
      if (index >= 0) nodes[index] = next;
    }
    const slot = projectedSlotNames.get(current) ?? (current instanceof Element ? current.getAttribute("slot") ?? "" : undefined);
    if (slot !== undefined) projectedSlotNames.set(next, slot);
  };
  // A projected component invocation lowers to its own root, perhaps only once a slot renders it.
  // The projection follows that root, so a slot that renders again inserts it, not the invocation
  // element lowering replaced. A later root switch calls the same rebind with the new root.
  for (const node of children) {
    if (node.nodeType !== 1 || !(node as Element).localName.includes("-")) continue;
    let current: Node = node;
    whenLowered(node as Element, (root) => {
      replaceProjected(current, root);
      current = root;
    });
  }
  const instance: RuntimeInstance = {
    definition,
    attributeInputs,
    ...(parent === undefined ? {} : { parent }),
    scope,
    propInputs,
    ...(inputRevisions === undefined ? {} : { inputRevisions }),
    refs: {},
    effects: instanceEffects,
    connected: false,
    explicit,
    frameworkOwned,
    delegates: [],
    followers: [],
    owned: renderOwned(),
    rootNode,
    rootElement: createSignal<Element | undefined>(undefined),
    projection: { nodes: projected, slotNames: projectedSlotNames, replace: replaceProjected },
  };
  if (Object.keys(definition.contract.props).length > 0) {
    instance.effects.push(createEffect(scope.scheduler, () => {
      const root = instance.rootElement.get();
      if (root !== undefined) setElementValidity(root, rootPropValidity(runtimeInstance(root) ?? instance));
    }, 2));
  }
  const context: RuntimeRenderContext = {
    definition,
    callerProps,
    ...((lists?.length ?? 0) === 0 ? {} : { asScope: scope }),
    ...(acceptedEntry === undefined ? {} : { sharedProjection: true as const }),
    ...(acceptedEntry !== undefined ? { plainProjection: acceptedEntry } : repeatedSlotNames(definition).size > 0 ? { plainProjection: {} } : {}),
    attributeInputs,
    owned: instance.owned,
    refs: instance.refs,
    projectedNodes: children,
    projectedSlotNames,
    slotInsertions: [],
    selectBindings: [],
    rootNode,
    frameworkOwned,
    committed: hydration,
    hydrationRanges,
    childRanges,
  };
  for (const [slot, { accepts, as }] of accepting ?? []) installAcceptedChildren(instance, context, slot, accepts!, as, invocation.ownerDocument);
  const lifecycle = definition.lifecycle;
  if (lifecycle !== undefined) {
    // One connection-owned effect, as a controller's `host.on`: it runs `on:connect` each time the
    // instance connects and `on:disconnect` each time it disconnects. Static rendering never connects.
    const run = (name: string | undefined, type: string): void => {
      const declaration = (definition.declarations ?? []).find((candidate): candidate is HandlerDeclaration =>
        candidate.kind === "handler" && candidate.name === name);
      if (declaration !== undefined) untracked(() => runHandler(declaration, instance.element!, renderScope, context, new Event(type)));
    };
    instanceEffects.push(createEffect(scope.scheduler, () => {
      run(lifecycle.connect, "connect");
      return () => run(lifecycle.disconnect, "disconnect");
    }, 2, false));
  }
  if (definition.head !== undefined) {
    instance.head = headOwners(invocation.ownerDocument, instance, scope, definition);
    instanceEffects.push(...instance.head);
  }
  if (definition.scripts !== undefined) instanceEffects.push(...scriptOwners(invocation.ownerDocument, instance, renderScope, context));
  const renderRootNode: ElementNode = rootWith === undefined
    ? rootNode
    : (({ flow: _flow, ...body }) => body)(rootNode);
  const rendered = renderNode(
    renderRootNode,
    renderScope,
    invocation.ownerDocument,
    [],
    context,
    hydration ? invocation : undefined,
  );
  context.hydrationRanges = undefined;
  context.childRanges = undefined;
  const nativeRoot = rendered[0] as Element;
  if (hydration && nativeRoot !== invocation) {
    fail("HR005", `Server markup for <${definition.contract.tag}> has an incompatible root.`);
  }
  if (focusedControl instanceof HTMLElement) {
    focusedControl.focus({ preventScroll: true });
    if (
      focusedSelection !== undefined &&
      (focusedControl instanceof HTMLInputElement || focusedControl instanceof HTMLTextAreaElement) &&
      typeof focusedSelection[0] === "number" &&
      typeof focusedSelection[1] === "number"
    ) focusedControl.setSelectionRange(focusedSelection[0], focusedSelection[1], focusedSelection[2] ?? undefined);
  }
  if (!hydration) addAttributeToken(nativeRoot, COMPONENT_ATTRIBUTE, definition.contract.tag);
  instance.element = nativeRoot;
  if (rootArms(definition.template) !== undefined) installRootSwitch(instance, context);
  return {
    invocation,
    nativeRoot,
    context,
    definition,
    instance,
    replace: !hydration,
  };
}

/**
 * A component's head declarations (src/head.ts): one connection-owned contribution, and an effect
 * per declaration that evaluates its element. A binding whose result is invalid keeps the value it
 * last accepted, as an element's binding does.
 */
function headOwners(document: Document, instance: RuntimeInstance, scope: ReactiveScope, definition: ComponentDefinition): ReactiveOwner[] {
  const entries: (HeadEntry | undefined)[] = [];
  const owners: ReactiveOwner[] = [createEffect(scope.scheduler,
    () => joinHead(document, () => untracked(() => instance.rootElement.get()) ?? instance.element, entries), 2, false)];
  for (const [index, declaration] of definition.head!.entries()) {
    const accepted: (string | null)[] = [];
    // A binding's result, or the last one it accepted when this one is invalid.
    const bound = (slot: number, expression: CompiledExpression, convert: (value: Value) => string | null | typeof NONCONFORMING): string | null => {
      const value = evalConforming(expression, scope, definition);
      const converted = value === NONCONFORMING ? value : convert(value);
      if (converted !== NONCONFORMING) accepted[slot] = converted;
      return accepted[slot] ?? null;
    };
    owners.push(createEffect(scope.scheduler, () => {
      let entry: HeadEntry | undefined;
      if (declaration.kind === "title") {
        entry = ["title", [], declaration.text.flatMap((node) => node.segments ?? [node]).map((segment, slot) =>
          segment.expressionPlan === undefined ? segment.value : bound(slot, segment.expressionPlan, toText)).join("")];
      } else if (declaration.kind === "json") {
        const text = declaration.value === undefined ? declaration.text! : bound(0, declaration.value, (value) => {
          if (value === null || value === ABSENT) return null;
          if (typeof value === "object") return JSON.stringify(value).replaceAll("<", "\\u003c");
          warnAuthored(definition, `head:json:${declaration.value!.source}`, `JSON-LD \`${declaration.value!.source}\` must be an object or a list.`);
          return NONCONFORMING;
        });
        // A null value omits the block.
        entry = text === null ? undefined : ["script", [["type", "application/ld+json"]], text];
      } else {
        entry = [declaration.kind, declaration.attributes.flatMap((attribute, slot): [string, string][] => {
          const value = attribute.kind === "literal" ? attribute.value
            : bound(slot, attribute.expressionPlan!, (result) => toAttribute(result, attribute.name));
          return value === null || (isUrlAttribute(attribute.name) && hasExecutableUrl(value)) ? [] : [[attribute.name, value]];
        })];
      }
      entries[index] = entry;
      scheduleHead(document);
    }, 2, false));
  }
  return owners;
}

/**
 * Server output's head (components#head-ssr, H1–H3): the rendered instances' head declarations
 * reconciled into `root.head` once, as if connected, then each set-aside family in its template and a
 * preload link for each eager script. Nothing else connects.
 */
export function renderServerHead(root: Document): void {
  const eager: DeclaredScript[] = [];
  const visit = (instance: RuntimeInstance): void => {
    for (const owner of instance.head ?? []) owner.resume();
    eager.push(...instance.scripts?.eager ?? []);
    for (const delegate of instance.delegates) visit(delegate);
  };
  for (const element of Array.from(root.querySelectorAll(COMPONENT_ROOT_SELECTOR))) {
    const instance = runtimeInstance(element);
    if (instance !== undefined) visit(instance);
  }
  writeServerHead(root, eager);
}

/** The nonce on the application element that imported each definition, for the scripts it declares. */
const definitionNonces = new WeakMap<ComponentDefinition, string>();

/**
 * Records the nonce of the application's `<link rel="component">` or inline `<template component>`
 * that imported a definition: the scripts it declares carry it (components#declared-scripts-csp).
 */
export function setDefinitionNonce(definition: ComponentDefinition, nonce: string): void {
  if (nonce !== "") definitionNonces.set(definition, nonce);
}

/**
 * A component's declared scripts (src/head.ts): one handle per declaration, connected with the
 * instance. A named script's status is its scope value, so `$stripe.pending` and `host.scripts`
 * follow it, and its `on:load` or `on:error` handler runs once per connection after it settles.
 */
function scriptOwners(document: Document, instance: RuntimeInstance, scope: ReactiveScope, context: RuntimeRenderContext): ReactiveOwner[] {
  const definition = instance.definition;
  const named = new Map<string, ScriptHandle>();
  const eager: DeclaredScript[] = [];
  const owners: ReactiveOwner[] = [];
  const nonce = definitionNonces.get(definition);
  for (const script of definition.scripts!) {
    const declared: DeclaredScript = { ...script, base: definition.source.file, source: definition.source.file, ...(nonce === undefined ? {} : { nonce }) };
    if (script.loading === "eager") eager.push(declared);
    const handle: ScriptHandle = declareScript(document, declared, () => untracked(() => instance.rootElement.get()) ?? instance.element, (loaded, event) => {
      const name = loaded ? script.load : script.error;
      const handler = (definition.declarations ?? []).find((candidate): candidate is HandlerDeclaration =>
        candidate.kind === "handler" && candidate.name === name);
      if (handler !== undefined) untracked(() => runHandler(handler, instance.element!, scope, context, event));
    }, () => { if (script.name !== undefined) instance.scope.set(script.name, handle.status() as unknown as Value); });
    if (script.name !== undefined) named.set(script.name, handle);
    owners.push(createEffect(instance.scope.scheduler, () => {
      untracked(() => handle.connect());
      return () => handle.disconnect();
    }, 2, false));
  }
  instance.scripts = { named, eager };
  return owners;
}

/** Capture the closest component owner while an invocation still sits in its authored tree. */
function invocationParent(element: Element, pending: WeakMap<Element, RuntimeInstance>): RuntimeInstance | undefined {
  for (let ancestor: Element | null = element; ancestor !== null; ancestor = ancestor.parentElement) {
    if (ancestor !== element) {
      const prepared = pending.get(ancestor);
      if (prepared !== undefined) return prepared;
      const existing = runtimeInstance(ancestor);
      if (existing !== undefined) return existing;
    }
    // Content a `<slot of>` outlet placed has the slot's owner as its logical parent (components#component-ancestry-for-shared-state).
    const placed = childPlacements ? placedOwners.get(ancestor) : undefined;
    if (placed !== undefined) return pending.get(placed.element) ?? runtimeInstance(placed.element);
  }
  return undefined;
}

/** An attribute a root receives from outside its template: the invocation, a factory, or page code. */
type RootAttribute = Pick<Attr, "name" | "value">;

/** Preserve direct page writes when replacing an existing root. */
function carryRootAttributes(element: Element, attributes: readonly RootAttribute[]): void {
  for (const { name, value } of attributes) {
    const own = name === "class" || name === "style" ? element.getAttribute(name) : null;
    setLiteralAttribute(element, name, own === null || own === "" ? value : `${own}${name === "class" ? " " : "; "}${value}`);
  }
}

/**
 * Ties an instance to its root element. Lowering and every later replacement of the root come here,
 * and the effects tied to the root read `rootElement`, so they move to the new element too.
 */
function attachRoot(instance: RuntimeInstance, element: Element): void {
  const previous = instance.rootElement.get();
  if (previous !== undefined && previous !== element) {
    // The replaced element keeps resolving to this instance, so a reference a caller kept, such
    // as the element a factory returned, still reaches the component.
    const lifecycle = (previous as RuntimeElement)[lifecycleKey];
    if (lifecycle !== undefined) {
      delete (previous as RuntimeElement)[lifecycleKey];
      (element as RuntimeElement)[lifecycleKey] = lifecycle;
      lifecycle.element = element;
    }
    documentState(element.ownerDocument).move?.(previous, element);
  }
  instance.element = element;
  instance.validityCleanup?.();
  if (Object.keys(instance.definition.contract.props).length > 0) {
    instance.validityCleanup = manageDerivedValidity(element, () => rootPropValidity(instance));
  }
  for (const delegate of instance.delegates) {
    delegate.element = element;
    delegate.rootElement.set(element);
  }
  runtimeInstances.set(element, instance);
  instance.rootElement.set(element);
  // A delegated root may already have followers before its first native root is installed.
  if (previous !== element) followRoot(instance, element);
}

/**
 * A root `$match` follows its props like any other `$match`: when they choose another arm, the new
 * native root takes the old one's place. It keeps every attribute the old arm's template did not
 * write, so the invocation's, a factory's, and page code's attributes carry over.
 */
/**
 * The attributes a root received from outside its template: every attribute of `previous` that the
 * instance's current root template did not write, so the invocation's, a factory's, and page code's.
 */
function carriedAttributes(instance: RuntimeInstance, previous: Element): RootAttribute[] {
  const { definition } = instance;
  const tag = definition.contract.tag;
  // Reflected props, the state attribute, and bound attributes are rewritten by their own effects.
  // A literal is the old arm's only when it still holds the arm's value; a different value is the
  // consumer's override, which carries over as it would have applied to any arm.
  const literals = new Map<string, string>();
  const written = new Set([
    stateAttribute(tag),
    ...Object.keys(definition.contract.props).map((name) => propAttribute(tag, name)),
  ]);
  // Class tokens and style properties are shared with the consumer, so only the old arm's own go.
  // The browser's CSS parser names the properties its style writes, shorthands as their longhands.
  const ownClasses = new Set<string>();
  const ownStyle = previous.ownerDocument.createElement("div").style;
  for (const attribute of instance.rootNode.attributes) {
    if (attribute.kind === "literal" && attribute.name === "class") {
      for (const token of attribute.value.split(/\s+/)) ownClasses.add(token);
    } else if (attribute.kind === "attribute" && attribute.target === "class") {
      ownClasses.add(attribute.name);
    } else if (attribute.kind === "literal" && attribute.name === "style") {
      ownStyle.cssText += `;${attribute.value}`;
    } else if (attribute.kind === "attribute" && attribute.target === "style") {
      ownStyle.setProperty(attribute.name, "initial");
    } else if (attribute.kind === "literal") {
      literals.set(attribute.name, attribute.value);
    } else if (attribute.kind === "attribute") {
      written.add(attribute.name);
    } else if (attribute.kind === "property") {
      // A reflecting property writes its attribute: `.disabled` writes `disabled`.
      // ponytail: lowercase plus htmlFor; a property whose attribute differs otherwise carries over.
      written.add(attribute.name === "htmlFor" ? "for" : asciiLowerCase(attribute.name));
    }
  }
  for (const [name, value] of orderedRootOutputs.get(previous) ?? []) {
    if (name === "class") {
      for (const token of value?.split(/\s+/) ?? []) ownClasses.add(token);
    } else if (name === "style") ownStyle.cssText += `;${value ?? ""}`;
    else if (value !== null) literals.set(name, value);
  }
  const ownStyles = new Set(Array.from(ownStyle));
  const carried: RootAttribute[] = [];
  for (const attribute of Array.from(previous.attributes)) {
    if (attribute.name === "class") {
      const value = attribute.value.split(/\s+/).filter((token) => token !== "" && !ownClasses.has(token)).join(" ");
      if (value !== "") carried.push({ name: "class", value });
    } else if (attribute.name === "style") {
      const style = (previous as HTMLElement).style;
      const value = Array.from(style).filter((property) => !ownStyles.has(property)).map((property) =>
        `${property}: ${style.getPropertyValue(property)}${style.getPropertyPriority(property) === "" ? "" : " !important"}`
      ).join("; ");
      if (value !== "") carried.push({ name: "style", value });
    } else if (!written.has(attribute.name) && literals.get(attribute.name) !== attribute.value) {
      carried.push({ name: attribute.name, value: attribute.value });
    }
  }
  return carried;
}

function installRootSwitch(instance: RuntimeInstance, context: RuntimeRenderContext): void {
  const { definition, scope } = instance;
  instance.effects.push(createEffect(scope.scheduler, () => {
    const next = componentRoot(definition, scope);
    const previous = instance.element;
    if (next === instance.rootNode || !context.committed || previous === undefined) return;
    const carried = carriedAttributes(instance, previous);
    instance.owned.stop();
    instance.owned = context.owned = renderOwned();
    for (const ref of Object.keys(instance.refs)) delete instance.refs[ref];
    context.rootNode = instance.rootNode = next;
    const document = previous.ownerDocument;
    const active = document.activeElement;
    const focusIndex = active !== null && active !== previous && previous.contains(active)
      ? Array.from(previous.querySelectorAll(FOCUSABLE)).indexOf(active)
      : -1;
    const element = renderNode(next, scope, document, carried, context)[0] as Element;
    previous.replaceWith(element);
    // When this component is another's root, the instance registered on the element is that one.
    attachRoot(runtimeInstances.get(previous) ?? instance, element);
    // Focus stays where it was: on the root, on moved projected content, or on the template's
    // control in the same position among the root's focusable elements.
    const target = active === previous ? element
      : active?.isConnected === true && element.contains(active) ? active
      : focusIndex >= 0 ? element.querySelectorAll(FOCUSABLE)[focusIndex]
      : undefined;
    (target as HTMLElement | undefined)?.focus?.({ preventScroll: true });
  }, 0));
}

// ponytail: a focusability approximation for restoring focus across a root switch.
const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]";

function commitRuntimeInvocations(
  registry: DocumentRegistry,
  prepared: PreparedInvocation[],
): void {
  // Commit ancestors first so their slot insertion moves nested live invocations before
  // descendants replace themselves. Discovery order does not determine nested survival.
  prepared.sort((left, right) => {
    if (left.invocation === right.invocation) return 0;
    if (left.invocation.contains(right.invocation)) return -1;
    if (right.invocation.contains(left.invocation)) return 1;
    return 0;
  });
  // A delegated root renders another component's invocation, which this same pass lowers to its
  // own root. Follow that chain so every instance installs on, and is rooted at, the element that
  // actually survives in the document.
  const byInvocation = new Map(prepared.map((entry) => [entry.invocation, entry]));
  const hostRootFor = (entry: PreparedInvocation): Element => {
    let root = entry.nativeRoot;
    const seen = new Set<Element>([entry.invocation]);
    for (let next = byInvocation.get(root); next !== undefined; next = byInvocation.get(root)) {
      if (seen.has(root)) break;
      seen.add(root);
      root = next.nativeRoot;
    }
    return root;
  };

  for (const invocation of prepared) {
    for (const insertion of invocation.context.slotInsertions) {
      const nodes = currentProjection(insertion.nodes);
      for (const child of nodes) markProjectedRoot(child);
      insertion.anchor.replaceWith(...nodes);
    }
    for (const applySelection of invocation.context.selectBindings) applySelection();
    invocation.context.selectBindings.length = 0;
    const host = hostRootFor(invocation);
    invocation.host = host;
    if (invocation.replace) {
      supersededInvocations.add(invocation.invocation);
      invocation.invocation.replaceWith(invocation.nativeRoot);
      // A projected invocation's root is the projected node now, so slotted styles reach it.
      if (invocation.invocation.hasAttribute(PROJECTED_ATTRIBUTE)) markProjectedRoot(invocation.nativeRoot);
      runtimeInstances.delete(invocation.invocation);
      // Whatever a parent deferred for this invocation now has the element it was waiting for.
      for (const rebind of rebindOnLower.get(invocation.invocation) ?? []) {
        rebind(host);
        invocation.instance.followers.push(rebind);
      }
      rebindOnLower.delete(invocation.invocation);
    }
    invocation.context.committed = true;
    invocation.instance.element = host;
    if (invocation.replace && host === invocation.nativeRoot && invocation.definition.root?.kind === "component") {
      // This component delegates its root to a component that has not lowered yet. Claim the
      // element so discovery does not lower this component onto it a second time, but install
      // nothing: reflection and the host belong on the root that survives.
      // An earlier rebind may already have carried an outer owner onto this intermediate root.
      const owner = runtimeInstances.get(host) ?? invocation.instance;
      runtimeInstances.set(host, owner);
      whenLowered(host, (finalRoot) => {
        if (runtimeInstances.get(host) === owner) runtimeInstances.delete(host);
        if (owner !== invocation.instance) runtimeInstances.set(finalRoot, owner);
        adoptComponentRoot(invocation.instance, finalRoot);
        if (owner !== invocation.instance) attachRoot(owner, finalRoot);
      });
    } else {
      adoptComponentRoot(invocation.instance, host);
    }
    if (claimInvocationBindings(invocation.invocation, invocation.instance)) {
      const root = untracked(() => invocation.instance.rootElement.get());
      // A delegate claims after the component it serves attached the root; keep inner before outer.
      if (root !== undefined) followRoot(runtimeInstances.get(root) ?? invocation.instance, root);
    }
    connectRuntimeInstance(invocation.instance);
    if (childPlacements) {
      const entry = entriesByElement.get(invocation.invocation);
      const waiting = entry?.pending;
      if (waiting !== undefined) {
        delete entry!.pending;
        for (const place of waiting) place();
      }
    }
  }
}

/**
 * Binds an instance to the root it ends up sharing. The component the author invoked claims the
 * root, so page code reaches its host and reflected props; a component it
 * delegates to shares the element and rides the owner's connection lifecycle.
 */
/**
 * Lowers the components a committed batch rendered, and the components those render in turn.
 *
 * A component's invocations only exist once it renders, so one lowering call has to follow them.
 * Otherwise nested components stay inert until something else observes the document, which a build
 * -time delivery has no reason to do.
 */
/** Application output writes use the existing root follower, independently of template inputs. */
function followApplicationAttributes(instance: RuntimeInstance, attributes: Readonly<Record<string, string>> | undefined): void {
  if (attributes === undefined) return;
  instance.followers.push(root => { for (const [name, value] of Object.entries(attributes)) setAttribute(root, name, value); });
}

function lowerRenderedComponents(
  root: Document,
  registry: DocumentRegistry,
  committed: readonly PreparedInvocation[],
  shouldLower?: (element: Element, definition: ComponentDefinition, hydration: boolean) => boolean,
  props?: DocumentRenderingOptions["props"],
  rootAttributes?: DocumentRenderingOptions["rootAttributes"],
): Element[] {
  const lowered: Element[] = [];
  let batch = committed;
  for (let pass = 0; ; pass += 1) {
    // Only a component whose template can invoke another is worth rescanning.
    const rendered = batch.filter((invocation) => mayInvokeComponents(invocation.definition));
    if (rendered.length === 0) return lowered;
    if (pass >= maximumNestedLoweringPasses) {
      fail("HR008", "Component invocations nested deeper than the lowering limit.");
    }
    const nested = new Set<Element>();
    const selector = discoverySelector(registry);
    for (const invocation of rendered) {
      collectWithin(invocation.host ?? invocation.nativeRoot, selector, nested);
    }
    const prepared: PreparedInvocation[] = [];
    const pendingOwners = new WeakMap<Element, RuntimeInstance>();
    const unrendered = new Set<Node>();
    for (const element of nested) {
      const live = registry.definitions.get(element.localName);
      if (live === undefined) continue;
      const { definition } = live;
      if (
        isContentOnly(element) ||
        withinUnrendered(element, unrendered) ||
        supersededInvocations.has(element) ||
        alreadyLowered(element, definition.contract.tag) ||
        root.defaultView?.customElements.get(definition.contract.tag) !== undefined ||
        shouldLower?.(element, definition, false) === false
      ) continue;
      const values = props?.get(element);
      if (values !== undefined) checkProps(Object.keys(definition.contract.props), values, definition.contract.tag);
      const invocation = prepareRuntimeInvocation(element, definition, false, undefined, undefined, false,
        invocationParent(element, pendingOwners), values, undefined, props);
      followApplicationAttributes(invocation.instance, rootAttributes?.get(element));
      prepared.push(invocation);
      pendingOwners.set(element, invocation.instance);
      recordUnrendered(invocation, unrendered);
    }
    if (prepared.length === 0) return lowered;
    commitRuntimeInvocations(registry, prepared);
    for (const invocation of prepared) lowered.push(invocation.host ?? invocation.nativeRoot);
    batch = prepared;
  }
}

/**
 * Whether a definition can invoke another component, which decides whether lowering it is worth
 * rescanning its output for. A component tag always contains a hyphen, and a delegated root names
 * one outright, so this answers from the definition alone. Cached: templates do not change.
 */
const componentInvokers = new WeakMap<ComponentDefinition, boolean>();

function mayInvokeComponents(definition: ComponentDefinition): boolean {
  let known = componentInvokers.get(definition);
  if (known !== undefined) return known;
  known = definitionMayInvokeComponents(definition);
  componentInvokers.set(definition, known);
  return known;
}

/** Whether this element is already the lowered root of the named component. */
function alreadyLowered(element: Element, tag: string): boolean {
  const claimed = runtimeInstances.get(element);
  if (claimed === undefined) return false;
  return claimed.definition.contract.tag === tag ||
    claimed.delegates.some((delegate) => delegate.definition.contract.tag === tag);
}

function adoptComponentRoot(instance: RuntimeInstance, root: Element): void {
  instance.element = root;
  const owner = runtimeInstances.get(root);
  const identity = root.hasAttribute("component") || !root.hasAttribute("data-component") ? COMPONENT_ATTRIBUTE : "data-component";
  const tokens = componentIdentity(root).split(/\s+/).filter(Boolean);
  const tag = instance.definition.contract.tag;
  if (!tokens.includes(tag)) root.setAttribute(identity, (owner === undefined ? [tag, ...tokens] : [...tokens, tag]).join(" "));
  if (owner === undefined) {
    attachRoot(instance, root);
    installPropReflection(instance);
    installStateAttribute(instance);
    return;
  }
  if (owner !== instance && !owner.delegates.includes(instance)) {
    owner.delegates.push(instance);
    instance.rootElement.set(root);
    installPropReflection(instance);
    installStateAttribute(instance);
    if (owner.validityCleanup === undefined && Object.keys(instance.definition.contract.props).length > 0) {
      owner.validityCleanup = manageDerivedValidity(root, () => rootPropValidity(owner));
    }
  }
}

type QueryRoot = Node & ParentNode;

function collectWithin(scope: QueryRoot, selector: string, elements: Set<Element>): void {
  if (scope.nodeType === 1 && (scope as Element).matches(selector)) elements.add(scope as Element);
  for (const element of scope.querySelectorAll(selector)) elements.add(element);
}

function visitComponentRoots(scope: QueryRoot, visit: (element: Element) => void): void {
  const element = scope.nodeType === 1 ? scope as Element : undefined;
  if (element?.matches(COMPONENT_ROOT_SELECTOR) === true) visit(element);
  if (element?.childElementCount === 0) return;
  for (const descendant of scope.querySelectorAll(COMPONENT_ROOT_SELECTOR)) visit(descendant);
}

interface LoweredScopes {
  readonly lowered: readonly Element[];
  readonly roots: readonly Element[];
}

function lowerScopes(
  root: Document,
  scopes: readonly QueryRoot[],
  shouldLower?: (element: Element, definition: ComponentDefinition, hydration: boolean) => boolean,
  props?: DocumentRenderingOptions["props"],
  rootAttributes?: DocumentRenderingOptions["rootAttributes"],
): LoweredScopes {
  const registry = registryFor(root);
  const discovered = new Set<Element>();
  const selector = discoverySelector(registry);
  for (const scope of scopes) collectWithin(scope, selector, discovered);
  const definitions: LiveDefinition[] = [];
  for (const element of discovered) {
    if (element.localName === "template" && element.hasAttribute("component") && !isContentOnly(element)) {
      const live = parseDefinition(element as HTMLTemplateElement, definitions.length);
      if (live !== undefined) definitions.push(live);
    }
  }
  const newDefinitions = new Map<string, LiveDefinition>();
  // A definition for a registered tag replaces it once this batch has lowered; the same one changes nothing.
  const replacing: LiveDefinition[] = [];
  const fresh: LiveDefinition[] = [];
  for (const live of definitions) {
    const tag = live.definition.contract.tag;
    if (newDefinitions.has(tag) || replacing.some((other) => other.definition.contract.tag === tag)) {
      fail("HR001", `More than one definition declares <${tag}>.`);
    }
    const registered = registry.definitions.get(tag)?.definition;
    if (registered === undefined) { newDefinitions.set(tag, live); fresh.push(live); }
    else if (sameDefinition(registered, live.definition)) live.wrapper!.remove();
    else replacing.push(live);
  }

  // Parent bindings can run while their child invocations are being prepared. Make every newly
  // parsed contract available for the bound-value type check before preparing any parent.
  const existingDefinitions = new Map(registry.definitions);
  for (const live of fresh) registerDefinition(root, registry, live.definition.contract.tag, live);

  const roots = new Set<Element>();
  const lowered: Element[] = [];
  const prepared: PreparedInvocation[] = [];
  const pendingOwners = new WeakMap<Element, RuntimeInstance>();
  const unrendered = new Set<Node>();
  const prepare = (live: LiveDefinition, element: Element, hydration: boolean): boolean => {
    const { definition } = live;
    if (
      isContentOnly(element) ||
      !hydration && withinUnrendered(element, unrendered) ||
      supersededInvocations.has(element) ||
      // Already lowered here: a repeat pass must not build this component onto its own root a
      // second time. Another component still may, which is how a delegated root lowers.
      alreadyLowered(element, definition.contract.tag) ||
      root.defaultView?.customElements.get(definition.contract.tag) !== undefined ||
      shouldLower?.(element, definition, hydration) === false
    ) return false;
    if (hydration) restoreSerializedFormDefaults(element);
    const values = props?.get(element);
    if (values !== undefined) checkProps(Object.keys(definition.contract.props), values, definition.contract.tag);
    const invocation = prepareRuntimeInvocation(element, definition, hydration, undefined, undefined, false,
      invocationParent(element, pendingOwners), values, undefined, props);
    followApplicationAttributes(invocation.instance, rootAttributes?.get(element));
    prepared.push(invocation);
    pendingOwners.set(element, invocation.instance);
    if (!hydration) recordUnrendered(invocation, unrendered);
    return true;
  };
  const collect = (byTag: ReadonlyMap<string, LiveDefinition>, elements: Iterable<Element>): void => {
    for (const element of elements) {
      const renderer = element.getAttribute("data-html-next-renderer");
      if (renderer === "react" || renderer === "preact") continue;
      const live = byTag.get(element.localName);
      if (live !== undefined) prepare(live, element, false);
      if (!element.matches(COMPONENT_ROOT_SELECTOR)) continue;
      const existing = runtimeInstance(element);
      if (existing !== undefined) {
        if (!existing.frameworkOwned) roots.add(element);
        continue;
      }
      // Generated output registered this root's lifecycle itself; it is rendered and owned, not server markup.
      if ((element as RuntimeElement)[lifecycleKey] !== undefined) continue;
      let accepted = false;
      for (const tag of new Set(componentIdentity(element).split(/\s+/))) {
        const owner = byTag.get(tag);
        if (owner !== undefined && prepare(owner, element, true)) accepted = true;
      }
      if (accepted) roots.add(element);
    }
  };
  collect(existingDefinitions, discovered);
  // A newly discovered definition also applies to matching invocations that predate it.
  if (newDefinitions.size > 0) {
    const pendingSelector = boundedDiscoverySelector([
      COMPONENT_ROOT_SELECTOR,
      ...Array.from(newDefinitions.keys()),
    ].join(","));
    const existing = new Set<Element>();
    collectWithin(root, pendingSelector, existing);
    collect(newDefinitions, existing);
  }

  const styles = styleGraph(registry, fresh.map((live) => live.definition));
  for (const live of fresh) {
    const style = installComponentStyles(live.definition, live.wrapper!.ownerDocument,
      live.style?.localName === "style" ? live.style as HTMLStyleElement : undefined, undefined, styles);
    registry.definitions.set(live.definition.contract.tag, { ...live, style });
    live.wrapper!.remove();
  }

  commitRuntimeInvocations(registry, prepared);
  for (const invocation of prepared) {
    const element = invocation.host ?? invocation.nativeRoot;
    lowered.push(element);
    roots.add(element);
  }
  for (const element of lowerRenderedComponents(root, registry, prepared, shouldLower, props, rootAttributes)) {
    lowered.push(element);
    roots.add(element);
  }
  for (const live of replacing) replaceDefinition(root, registry, live);

  return { lowered, roots: Array.from(roots) };
}

/**
 * Performs one explicit lowering pass, retaining definitions in a document registry for
 * later passes. It does not observe mutations or register Custom Elements.
 */
export interface DocumentRenderingOptions {
  /** Render the declarative baseline without starting reads or connecting browser lifecycle. */
  readonly connect?: boolean;
  /** Typed caller inputs for invocations in this pass, before one-time state initialization. */
  readonly props?: ReadonlyMap<Element, Readonly<Record<string, unknown>>>;
  /** Attributes the application explicitly writes on a lowered root, followed through root replacement. */
  readonly rootAttributes?: ReadonlyMap<Element, Readonly<Record<string, string>>>;
}

export function lowerDocument(root: Document = document, options: DocumentRenderingOptions = {}): number {
  const state = documentState(root);
  const wasStatic = state.staticRendering;
  state.staticRendering = options.connect === false;
  const result = lowerScopes(root, [root], undefined, options.props, options.rootAttributes);
  if (wasStatic && !state.staticRendering) {
    for (const element of result.roots) {
      const instance = runtimeInstance(element);
      if (instance !== undefined) connectRuntimeInstance(instance);
    }
  }
  return result.lowered.length;
}

export interface ComponentAttachmentOptions {
  readonly props?: Readonly<Record<string, unknown>>;
  /** Logical invocation attributes for authored forwarding, separately from the framework's root output. */
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly controller?: ControllerModule;
  readonly module?: ComponentModule;
  /**
   * The nodes the caller placed in slots, with each one's slot name. Only the root carries a
   * component marker, so a generated factory that renders slot content itself reports it here.
   */
  readonly projected?: readonly (readonly [node: Node, slot: string])[];
}

interface ManagedComponentLifecycle {
  readonly connect: (element: Element) => () => void;
  disconnect: undefined | (() => void);
  /** The element that carries the record; a root switch moves it. */
  element: Element;
  /** A compiled root's handle (see `CompiledHandle`). */
  readonly h?: unknown;
}

interface LifecycleCoordinator {
  add(element: Element, record: ManagedComponentLifecycle): void;
  remove(element: Element, record: ManagedComponentLifecycle): void;
}

type DocumentMutationSubscriber = (mutations: readonly MutationRecord[]) => void;

interface DocumentMutationHub {
  readonly observer: MutationObserver;
  readonly subscribers: Set<DocumentMutationSubscriber>;
}

function subscribeDocumentMutations(
  root: Document,
  subscriber: DocumentMutationSubscriber,
): () => void {
  const state = documentState(root);
  let hub = state.mutationHub;
  if (hub === undefined) {
    const Observer = root.defaultView?.MutationObserver;
    if (Observer === undefined) {
      fail("HR003", "Automatic component management requires a browser MutationObserver.");
    }
    const subscribers = new Set<DocumentMutationSubscriber>();
    const observer = new Observer((mutations) => {
      for (const notify of Array.from(subscribers)) notify(mutations);
    });
    hub = { observer, subscribers };
    state.mutationHub = hub;
    observer.observe(root, { childList: true, subtree: true });
  }
  hub.subscribers.add(subscriber);
  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    hub.subscribers.delete(subscriber);
    if (hub.subscribers.size === 0) {
      hub.observer.disconnect();
      delete state.mutationHub;
    }
  };
}

function coordinatorFor(root: Document): LifecycleCoordinator {
  const state = documentState(root);
  const existing = state.lifecycle;
  if (existing !== undefined) return existing;
  let size = 0;
  const synchronize = (element: Element): void => {
    const record = (element as RuntimeElement)[lifecycleKey];
    if (record === undefined) return;
    if (element.isConnected && record.disconnect === undefined) {
      record.disconnect = record.connect(element);
    } else if (!element.isConnected && record.disconnect !== undefined) {
      record.disconnect();
      record.disconnect = undefined;
    }
  };
  const stopObservation = subscribeDocumentMutations(root, (mutations) => {
    const changed: Element[] = [];
    const collect = (node: Node): void => {
      if (node.nodeType !== 1) return;
      const element = node as Element;
      if ((element as RuntimeElement)[lifecycleKey] !== undefined) changed.push(element);
      visitComponentRoots(element, (descendant) => {
        if ((descendant as RuntimeElement)[lifecycleKey] !== undefined) changed.push(descendant);
      });
    };
    // Indexed reads: a NodeList's iterator costs more than the nodes it visits, and a batch is mostly
    // text and markers, which `collect` leaves at once.
    const visit = (nodes: NodeList): void => { for (let at = 0; at < nodes.length; at += 1) collect(nodes[at]!); };
    for (const mutation of mutations) {
      visit(mutation.addedNodes);
      visit(mutation.removedNodes);
    }
    for (const element of changed) synchronize(element);
    // A mutation batch is one update: its head changes apply once, in the same update.
    flushHead(root);
  });
  const coordinator: LifecycleCoordinator = {
    add(element, record) {
      const target = element as RuntimeElement;
      const previous = target[lifecycleKey];
      if (previous === record) return;
      previous?.disconnect?.();
      if (previous === undefined) size += 1;
      target[lifecycleKey] = record;
      synchronize(element);
    },
    remove(element, record) {
      const target = element as RuntimeElement;
      if (target[lifecycleKey] !== record) return;
      record.disconnect?.();
      delete target[lifecycleKey];
      size -= 1;
      if (size === 0) {
        stopObservation();
        delete state.lifecycle;
      }
    },
  };
  state.lifecycle = coordinator;
  return coordinator;
}

/**
 * Gives generated Vanilla roots native-like connection lifecycle without installing one
 * observer per instance. Runtime copies in the same realm share one coordinator per document.
 */
export function manageComponentLifecycle(
  element: Element,
  definition: ComponentDefinition,
  options: ComponentAttachmentOptions = {},
): () => void {
  const coordinator = coordinatorFor(element.ownerDocument);
  const record: ManagedComponentLifecycle = {
    connect: (current) => attachRuntimeComponent(current, definition, options, false),
    disconnect: undefined,
    element,
  };
  coordinator.add(element, record);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    coordinator.remove(record.element, record);
  };
}

/** Registers already parsed package definitions without manufacturing live `<template>` nodes. */
export function registerComponentDefinitions(
  definitions: readonly ComponentDefinition[],
  root: Document = document,
  styleCompiler?: ComponentStyleCompiler,
): void {
  const registry = registryFor(root);
  const styles = styleGraph(registry, definitions);
  const given = new Set<string>();
  for (const definition of definitions) {
    const tag = definition.contract.tag;
    if (given.has(tag)) fail("HR001", `More than one definition declares <${tag}>.`);
    given.add(tag);
    const existing = registry.definitions.get(tag);
    if (existing !== undefined) {
      if (!sameDefinition(existing.definition, definition)) replaceDefinition(root, registry, { definition, style: undefined }, styles);
      continue;
    }
    registerDefinition(root, registry, definition.contract.tag, {
      definition,
      style: installComponentStyles(definition, root, undefined, styleCompiler, styles),
    });
  }
}


/**
 * Framework-host adapter. The framework emits the declared native root and owns its outer
 * lifetime; this function adopts that root into the same runtime used by live HTML.
 */
export function attachComponent(
  element: Element,
  definition: ComponentDefinition,
  options: ComponentAttachmentOptions = {},
): () => void {
  return attachRuntimeComponent(element, definition, options, true);
}

/** Native factories own their structural bindings; framework adapters own their renderer's DOM. */
function attachRuntimeComponent(
  element: Element,
  definition: ComponentDefinition,
  options: ComponentAttachmentOptions,
  frameworkOwned: boolean,
): () => void {
  const root = element.ownerDocument;
  const registry = registryFor(root);
  const existing = registry.definitions.get(definition.contract.tag);
  if (existing === undefined) {
    registerDefinition(root, registry, definition.contract.tag, {
      definition,
      style: undefined,
    });
  } else if (JSON.stringify(existing.definition) !== JSON.stringify(definition)) {
    fail("HR001", `More than one definition declares <${definition.contract.tag}>.`);
  }

  // Server-rendered roots are claimed by whichever arrives first. When document observation hydrated
  // this root before its framework attached, the framework takes it over: hydration leaves the DOM
  // as rendered, so the observer's instance (and its controller) is released and the root is
  // re-attached as framework-owned.
  const observed = runtimeInstance(element);
  if (frameworkOwned && observed !== undefined && !observed.frameworkOwned) {
    documentState(root).release?.(element);
    disconnectRuntimeInstance(observed);
    runtimeInstances.delete(element);
  }
  const instance = runtimeInstance(element);
  if (instance === undefined) {
    const projected = (options.projected ?? []).map(([node]) => node);
    const projectedSlotNames = new WeakMap<Node, string>();
    for (const [node, slot] of options.projected ?? []) {
      projectedSlotNames.set(node, slot);
      markProjectedRoot(node);
    }
    if (!componentIdentity(element).split(/\s+/).includes(definition.contract.tag)) {
      addAttributeToken(element, element.hasAttribute("component") || !element.hasAttribute("data-component")
        ? COMPONENT_ATTRIBUTE : "data-component", definition.contract.tag);
    }
    // The framework's explicit props become the same recorded attributes hydration reads; defaults
    // stay implicit, exactly as for HTML authors.
    for (const [name, prop] of Object.entries(definition.contract.props)) {
      const value = options.props?.[name];
      if (value !== undefined && value !== null) {
        if (prop.select !== undefined && definition.contract.props[prop.select.from] === undefined) continue;
        const selected = selectedPropType(definition.contract, prop, options.props ?? {});
        element.setAttribute(propAttribute(definition.contract.tag, name), reflectedPropValue(value, selected));
      }
    }
    const attaching = [
      prepareRuntimeInvocation(element, definition, true, projected, projectedSlotNames, frameworkOwned, invocationParent(element, new WeakMap()), options.props, options.attributes),
    ];
    commitRuntimeInvocations(registry, attaching);
    // Generated output attaches its own root, so nothing else will lower the components this
    // template invokes; they lower here, from the definitions the graph registered.
    lowerRenderedComponents(root, registry, attaching);
  }

  const attached = runtimeInstance(element);
  if (attached === undefined) fail("HR005", `Could not attach <${definition.contract.tag}> to its native root.`);
  // The options' props are the instance's initial input; a reconnect keeps whatever they became since.
  if (instance === undefined) applyComponentProps(attached, options.props ?? {});
  connectRuntimeInstance(attached);

  let controllerCleanup: void | (() => void);
  const moduleCleanup = options.module === undefined ? undefined : activateModule(options.module, getComponentHost(element)!);
  let disposed = false;
  if (options.controller !== undefined && !attached.controllerInitialized) {
    attached.controllerInitialized = true;
    void Promise.resolve(options.controller.default(getComponentHost(element)!)).then((cleanup) => {
      if (typeof cleanup !== "function") return;
      if (disposed) cleanup();
      else controllerCleanup = cleanup;
    });
  }
  return () => {
    if (disposed) return;
    disposed = true;
    moduleCleanup?.();
    controllerCleanup?.();
    disconnectRuntimeInstance(attached);
  };
}

/**
 * Replaces a node in the document, as a framework changes the content it passes a kept component:
 * when a live component projects `current` into a slot, `next` takes its place there too, so the
 * slot renders it again, `host.slots` and the rendered form list it, and slotted styles reach it.
 */
export function replaceProjectedNode(current: ChildNode, next: ChildNode): void {
  for (let element = current.parentElement; element !== null; element = element.parentElement) {
    const instance = runtimeInstance(element);
    const owner = instance === undefined ? undefined
      : [instance, ...instance.delegates].find((candidate) => candidate.projection?.nodes.includes(current));
    if (owner === undefined) continue;
    owner.projection!.replace(current, next);
    markProjectedRoot(next);
    break;
  }
  current.replaceWith(next);
}

/**
 * Carries a fresh server rendering's props onto a live instance that a framework keeps, through
 * the same channel as `componentRegistry.update`: `rendered` is that component's root in the new
 * server output, not yet hydrated. The instance keeps its DOM, state, and controller; props the
 * rendering left implicit return to their defaults when caller-owned. Producer-owned inputs stay
 * with their source; a binding adapter may separately adopt compatible prepared output.
 */
export function adoptRenderedProps(element: Element, rendered: Element): void {
  const instance = runtimeInstance(element);
  const record = instance === undefined ? undefined : renderedInstanceRecord(rendered, instance.definition.contract.tag);
  if (instance === undefined || record === undefined) {
    fail("HR005", "The rendered element records no props for this element's component.");
  }
  applyComponentProps(instance, renderedCallerProps(record, Object.keys(instance.definition.contract.props), name => {
    const input = untracked(() => instance.propInputs[name]!.get());
    return input.producer === true && input.provided !== true;
  }));
}

/**
 * Applies props to one named instance, which a shared root makes explicit: the prop channel of
 * `componentRegistry.update` and framework attachments. Each value becomes explicit (and is
 * reflected as `data-<tag>-prop-<name>`), and `null` or `undefined` returns the prop to its implicit default.
 */
function applyComponentProps(
  instance: RuntimeInstance,
  props: Readonly<Record<string, unknown>>,
  availability?: Readonly<Record<string, InputStatus>>,
): void {
  // The current root: a root `$match` may have replaced the element a caller last saw.
  const element = instance.element!;
  const contract = instance.definition.contract;
  const acceptedNames = new Set<string>();
  // Source validation stays tracked; reading the child's current model is write bookkeeping.
  const next = untracked(() => {
    const values = Object.fromEntries(Object.keys(contract.props).map((name) => [name, instance.scope.get(name)]));
    for (const prop of Object.values(contract.props)) {
      if (prop.select !== undefined && contract.props[prop.select.from] === undefined) {
        values[prop.select.from] = instance.scope.get(prop.select.from);
      }
    }
    return values;
  });
  for (const [name, input] of Object.entries(props)) {
    const prop = contract.props[name];
    if (prop !== undefined && prop.select === undefined) {
      const accepted = assignedPropValue(prop, input) as Value | undefined;
      if (accepted !== undefined) { next[name] = accepted; acceptedNames.add(name); }
    }
  }
  for (const [name, input] of Object.entries(props)) {
    const prop = contract.props[name];
    if (prop !== undefined && prop.select !== undefined) {
      const accepted = assignedPropValue(prop, input, selectedPropType(contract, prop, next)) as Value | undefined;
      if (accepted !== undefined) { next[name] = accepted; acceptedNames.add(name); }
    }
  }
  for (const [name, input] of Object.entries(props)) {
    const prop = contract.props[name];
    if (prop === undefined) continue;
    // An input that holds what it held notifies nothing: validity and the input handle stay as they are.
    const previous = untracked(() => instance.propInputs[name]!.get());
    const provided = acceptedNames.has(name) ? input !== undefined : previous.provided ?? previous.present;
    const record: PropInput = { value: input === undefined ? null : input, source: "value", present: input != null, provided };
    if (previous.source !== record.source || previous.present !== record.present || previous.provided !== record.provided || !Object.is(previous.value, record.value)) {
      instance.propInputs[name]!.set(record);
    }
    const attributeName = propAttribute(contract.tag, name);
    const value = next[name] as Value;
    // A bound data-* attribute is template output. Direct input still updates the prop handle,
    // but only the binding may write that output (and an invalid input cannot trigger it).
    const bound = instance.rootNode.attributes.some((binding) =>
      binding.kind === "attribute" && binding.name === attributeName);
    // Null, like undefined, means not present: the prop returns to its default.
    if (input === undefined || input === null) {
      instance.explicit.delete(name);
      // An attribute the template binds is its own output (it shows the default); leave it be.
      if (!bound) element.removeAttribute(attributeName);
    } else {
      instance.explicit.add(name);
      if (!bound && !(typeof input === "object" && element.hasAttribute(attributeName))) {
        const selected = selectedPropType(contract, prop, next);
        const reflected = reflectedPropValue(input, selected);
        if (element.getAttribute(attributeName) !== reflected) element.setAttribute(attributeName, reflected);
      }
    }
    if (!Object.is(untracked(() => instance.scope.get(name)), value)) instance.scope.set(name, value);
    if (acceptedNames.has(name)) {
      if (instance.inputRevisions?.has(name)) instance.inputRevisions.set(name, instance.inputRevisions.get(name)! + 1);
      instance.scope.setInputStatus(name, availability?.[name] ?? (input === undefined && prop.default === undefined ? UNRESOLVED_INPUT : undefined));
    }
  }
}

/** A source uses the same declared type as direct input, without acquiring caller ownership. */
function publishSourceInput(instance: RuntimeInstance, name: string, snapshot: InputSnapshot): boolean {
  const prop = instance.definition.contract.props[name]!;
  let value: unknown = prop.default === undefined ? null : prop.default;
  if (snapshot.status.ready) {
    const candidate = snapshot.value === null ? value : snapshot.value;
    const type = selectedPropType(instance.definition.contract, prop, prop.select === undefined ? {} : {
      [prop.select.from]: prop.select.from === name ? candidate : instance.scope.get(prop.select.from),
    });
    if (type === null) return false;
    const accepted = candidate === null && !prop.required
      ? { ok: true as const, value: null } : parseTypedValue(candidate, type, name, "value");
    if (!accepted.ok) return false;
    value = accepted.value;
  }
  const previous = untracked(() => instance.propInputs[name]!.get());
  if (instance.inputRevisions?.has(name)) instance.inputRevisions.set(name, instance.inputRevisions.get(name)! + 1);
  if ((!previous.present || previous.producer) && (!Object.is(previous.value, snapshot.value ?? null) ||
    previous.present !== snapshot.status.ready || previous.producer !== true)) {
    instance.propInputs[name]!.set({ value: snapshot.value ?? null, source: "value", present: snapshot.status.ready, provided: false, producer: true });
  }
  instance.explicit.delete(name);
  instance.scope.set(name, value as Value);
  instance.scope.setInputStatus(name, !snapshot.status.ready && prop.default !== undefined
    ? { ...snapshot.status, ready: true, stale: false } : snapshot.status);
  return true;
}

function instanceInputPort(instance: RuntimeInstance): ComponentInputs {
  if (instance.inputPort !== undefined) return instance.inputPort;
  const names = Object.keys(instance.definition.contract.props);
  // Ownership readers observe eligibility changes, not every attempted input or source result.
  const supplied = Object.fromEntries(names.map(name => [name, createComputed(instance.scope.scheduler, () => {
    const input = instance.propInputs[name]!.get();
    return input.provided ?? (input.present && !input.producer);
  })]));
  return instance.inputPort = createInputPort({
    names,
    readNames: [...names, ...(instance.definition.declarations ?? []).flatMap(declaration =>
      declaration.kind === "context" ? [declaration.as ?? declaration.name] : declaration.kind === "state" || declaration.kind === "computed" ? [declaration.name] : [])],
    read: name => instance.scope.get(name),
    status: name => instance.scope.inputStatus(name),
    supplied: name => supplied[name]!.get(),
    revision: name => {
      const revisions = instance.inputRevisions ??= new Map<string, number>();
      if (!revisions.has(name)) revisions.set(name, 0);
      return revisions.get(name)!;
    },
    publish: (name, snapshot) => publishSourceInput(instance, name, snapshot),
    untracked,
    watch: run => {
      const effect = createEffect(instance.scope.scheduler, run);
      return () => effect.stop();
    },
  });
}

/**
 * Capabilities owned by one component instance. Properties and methods are receiver-independent,
 * so controllers may destructure only the capabilities they use in their parameter list.
 */
export interface ComponentHost {
  /** Renderer SDK capability; template values and the props facade remain readonly. */
  readonly [INPUT_PORT]: ComponentInputs;
  /** The component's root element. Its connection owns this controller's lifetime. */
  readonly root: Element;
  /** Alias for the rendered root used by generated component controllers. */
  readonly element: Element;
  /** Mutable state, readonly computed state and inherited context; never props or resources. */
  readonly state: Record<string, unknown>;
  /**
   * Returns one state, or every state, to its declared `value`: a fresh copy, or null without one.
   * A name that is not a declared `<state>` throws a `TypeError`.
   */
  reset(name?: string): void;
  /** Declared resource handles; response and status fields are readonly. */
  readonly data: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  /** One entry per named declared script; status reads participate in effects. */
  readonly scripts: Readonly<Record<string, ScriptResource>>;
  /** Subscribe to a connection lifecycle or DOM event, with lifecycle-owned cleanup. */
  on(type: string, callback: (event: Event) => void | (() => void)): () => void;
  /** Per-prop handles for accepted values, latest input, and validity. */
  readonly props: Readonly<Record<string, ComponentProp>>;
  readonly refs: Readonly<Record<string, Element | readonly Element[]>>;
  /**
   * The elements a consumer projected, by slot name, in document order; `default` reads the
   * unnamed slot. Empty while a slot shows its fallback. A consumer's `<template slot>` contributes
   * the elements it renders while its slot renders, and nothing otherwise. A component lowers into
   * one tree with no shadow boundary, so a query rooted at `root` cannot tell projected content
   * from the component's own output: this is the only way to enumerate it.
   */
  readonly slots: Readonly<Record<string, readonly Element[]>>;
  /**
   * Creates controller-local writable state. Equal writes use `Object.is` and do not notify
   * consumers. The value is private to controller code unless an effect copies it into a declared
   * state root.
   */
  signal<T>(initialValue: T): ControllerSignal<T>;
  /**
   * Creates a lazy, cached derived value. The callback must return its value synchronously and
   * dynamically tracks the signals, computed values, and host state paths it reads. Returning a
   * Promise is unsupported: the Promise itself would be cached and reads after `await` cannot be
   * dependencies. Put asynchronous work in an effect instead.
   */
  computed<T>(compute: () => T): ControllerComputed<T>;
  /**
   * Runs a lifecycle-owned reaction and reruns it after a tracked read changes. A returned cleanup
   * runs before the next execution and when the component disconnects.
   */
  effect(run: () => void | (() => void)): () => void;
  dispatch(event: string, detail?: unknown): boolean;
  /**
   * Ask the consumer a declared request. Resolves to its answer, or null when none answered. Present
   * on the host of a component that declares at least one `<request>`.
   */
  request?(name: string, detail?: unknown, options?: RequestOptions): Promise<unknown>;
  /**
   * Whether a known responder answers a declared request, as a reactive read. Present on the host of
   * a component that declares at least one `<request>`.
   */
  hasResponder?(name: string): boolean;
}

/** A named declared script, as a controller reads it (javascript#host-scripts). */
export interface ScriptResource extends ScriptStatus {
  /** Resolves when the script loads and rejects with its error; settles once, with the script. */
  readonly ready: Promise<void>;
  /** Inserts the script element if it is not inserted yet. Returns `ready`. */
  load(): Promise<void>;
}

export interface ComponentProp {
  /** The accepted typed value read by template expressions. */
  readonly value: unknown;
  /** The latest directly supplied input, before type conversion. */
  readonly inputValue: unknown;
  /** Validity of that input against this prop's declared type and constraints. */
  readonly validity: GeneralizedValidityState;
  /** Recompute and return this prop's current validity. */
  validate(): GeneralizedValidityState;
}

export interface ControllerComputed<T> {
  /** Evaluates on first demand, then returns the cached value until a dependency changes. */
  get(): T;
}

export interface ControllerSignal<T> extends ControllerComputed<T> {
  /** Replaces the value, notifying consumers only when it is not `Object.is`-equal. */
  set(value: T): void;
  /** Computes and writes the next value from the current value. */
  update(update: (value: T) => T): void;
}

function connectRuntimeInstance(instance: RuntimeInstance): void {
  if (instance.element !== undefined && documentState(instance.element.ownerDocument).staticRendering) return;
  if (instance.connected) return;
  instance.connected = true;
  // Connection callbacks may add or release owners while this traversal is active.
  // oxlint-disable-next-line unicorn/no-useless-spread
  for (const effect of [...instance.effects]) effect.resume();
  for (const effect of instance.owned.effects) effect.resume();
  // A delegated component shares this root and is not separately discoverable.
  for (const delegate of instance.delegates) connectRuntimeInstance(delegate);
}

function disconnectRuntimeInstance(instance: RuntimeInstance): void {
  if (!instance.connected) return;
  instance.connected = false;
  instance.connection?.abort();
  delete instance.connection;
  // Cleanup may release another owner while this traversal is active.
  // oxlint-disable-next-line unicorn/no-useless-spread
  for (const effect of [...instance.effects]) effect.pause();
  for (const effect of instance.owned.effects) effect.pause();
  for (const delegate of instance.delegates) disconnectRuntimeInstance(delegate);
}

/** Returns a lowered root's lifecycle host, optionally selecting a component sharing that root. */
export function getComponentHost(element: Element, tag?: string): ComponentHost | undefined {
  const owner = runtimeInstance(element);
  if (owner === undefined) {
    const handle = compiledHandle(element);
    return (tag === undefined || handle?.S.g === tag ? handle : handle?.D?.find(entry => entry.S.g === tag))?.H;
  }
  const instance = tag === undefined || owner.definition.contract.tag === tag ? owner
    : owner.delegates.find(entry => entry.definition.contract.tag === tag);
  if (instance === undefined) return undefined;
  if (instance.host !== undefined) return instance.host;
  const writable = new Set(
    (instance.definition.declarations ?? [])
      .filter((declaration) => declaration.kind === "state")
      .map((declaration) => declaration.name),
  );
  const declarations = instance.definition.declarations ?? [];
  const stateNames = new Set(declarations.flatMap((declaration) =>
    declaration.kind === "state" || declaration.kind === "computed" ? [declaration.name]
      : declaration.kind === "context" ? [declaration.as ?? declaration.name] : []));
  // An `as` list reads like computed state: controllers see it, read-only.
  for (const slot of Object.values(instance.definition.contract.slots ?? {})) if (slot.as !== undefined) stateNames.add(slot.as);
  const dataNames = new Set(declarations.filter((declaration) => declaration.kind === "data").map((declaration) => declaration.name));
  const nested = new WeakMap<object, Map<string, object>>();
  const write = (path: string, value: unknown, readonly: boolean, apply: () => void): boolean => {
    if (readonly) {
      warnAuthored(instance.definition, `controller:${path}`, `Destination \`${path}\` is read-only.`);
    } else if (!conformsAtDestination(value as Value, declaredTypeAt(instance.definition, path, instance.scope))) {
      warnAuthored(instance.definition, `controller:${path}`, `State \`${path}\` does not satisfy its declared type.`);
    } else apply();
    return true;
  };
  const wrap = (value: unknown, path: string, readonly: boolean): unknown => {
    if (value === null || typeof value !== "object" || isPlatformObject(value)) return value;
    let paths = nested.get(value);
    if (paths === undefined) nested.set(value, paths = new Map());
    const known = paths.get(path);
    if (known !== undefined) return known;
    const surface = readonly ? (Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value))) : value;
    if (readonly && Array.isArray(value)) surface.length = value.length;
    const proxy = new Proxy(surface, {
      get: (_target, key) => wrap(Reflect.get(value, key), `${path}.${String(key)}`, readonly),
      set: (_target, key, next) => write(`${path}.${String(key)}`, next, readonly, () => {
        Reflect.set(value, key, next ?? revertedAt(instance.definition, `${path}.${String(key)}`.split(".")));
      }),
      has: (_target, key) => Reflect.has(value, key),
      ownKeys: () => Reflect.ownKeys(value),
      getOwnPropertyDescriptor: (_target, key) => {
        if (readonly && Array.isArray(value) && key === "length") { surface.length = value.length; return Reflect.getOwnPropertyDescriptor(surface, key); }
        const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
        return descriptor === undefined ? undefined : readonly ? { ...descriptor, configurable: true } : descriptor;
      },
      deleteProperty: (_target, key) => write(`${path}.${String(key)}`, undefined, readonly, () => { Reflect.deleteProperty(value, key); }),
      defineProperty: (_target, key, descriptor) => {
        const destination = `${path}.${String(key)}`;
        if (readonly || !("value" in descriptor) || !conformsAtDestination(descriptor.value as Value, declaredTypeAt(instance.definition, destination, instance.scope))) {
          write(destination, descriptor.value, readonly, () => {}); return false;
        }
        return Reflect.defineProperty(value, key, descriptor);
      },
    });
    // Storage retains reactive identity, while controller reads install the destination's guard.
    // Readonly facades must keep their write barrier even when assigned into writable state.
    if (!readonly) registerReactiveAlias(proxy, value);
    paths.set(path, proxy);
    return proxy;
  };
  const state = new Proxy({}, {
    get: (_target, key) => {
      if (typeof key !== "string" || !stateNames.has(key)) return undefined;
      if (instance.scope.stateInitialized(key) === false && !instance.scope.inputStatus(key).ready) return undefined;
      const value = instance.scope.get(key);
      return value === ABSENT ? undefined : wrap(value, key, !writable.has(key));
    },
    set: (_target, key, value) => write(String(key), value, typeof key !== "string" || !writable.has(key),
      () => instance.scope.set(key as string, (value ?? revertedAt(instance.definition, [key as string])) as Value)),
    deleteProperty: (_target, key) => write(String(key), undefined, true, () => {}),
    defineProperty: (_target, key) => { write(String(key), undefined, true, () => {}); return false; },
    has: (_target, key) => typeof key === "string" && stateNames.has(key),
  });
  const data = new Proxy({}, {
    get: (_target, key) => typeof key === "string" && dataNames.has(key) ? wrap(instance.scope.get(key), key, true) : undefined,
    set: (_target, key, value) => write(`data.${String(key)}`, value, true, () => {}),
    deleteProperty: (_target, key) => write(`data.${String(key)}`, undefined, true, () => {}),
    defineProperty: (_target, key) => { write(`data.${String(key)}`, undefined, true, () => {}); return false; },
    has: (_target, key) => typeof key === "string" && dataNames.has(key),
  }) as ComponentHost["data"];
  const props = Object.create(null) as Record<string, ComponentProp>;
  for (const name of Object.keys(instance.definition.contract.props)) {
    const validity = (): GeneralizedValidityState => {
      const errors = propValidity(instance).errors.filter((error) => error.path === name);
      return validityState(errors.length === 0 ? { valid: true, errors: [] } : { valid: false, errors });
    };
    props[name] = Object.freeze({
      get value() { return instance.scope.get(name); },
      get inputValue() { return instance.propInputs[name]!.get().value; },
      get validity() { return validity(); },
      validate: validity,
    });
  }
  const projectedInto = (key: string): readonly Element[] => {
    const projection = instance.projection;
    if (projection === undefined) return [];
    // The rendered form names the unnamed slot `""`; `default` is the authoring spelling.
    const slot = key === "default" ? "" : key;
    // Hydration records each node's slot; a client-rendered instance carries the author's own
    // `slot` attribute instead, and an unmarked node belongs to the unnamed slot either way.
    // A consumer's <template slot> contributes what its outlets render now, in document order.
    return currentProjection(projection.nodes).flatMap((node): Element[] =>
      node.nodeType !== 1 || (projection.slotNames.get(node) ?? (node as Element).getAttribute("slot") ?? "") !== slot ? []
        : !(node instanceof HTMLTemplateElement) ? [node as Element]
          : [...templateRenderings.get(node) ?? []].flat().sort((a, b) =>
            (a.compareDocumentPosition(b) & 4 /* DOCUMENT_POSITION_FOLLOWING */) !== 0 ? -1 : 1)
    );
  };
  const slots = new Proxy({}, {
    get: (_target, key) => typeof key === "string" ? projectedInto(key) : undefined,
    has: (_target, key) => typeof key === "string" && projectedInto(key).length > 0,
  }) as Record<string, readonly Element[]>;
  const refs = new Proxy({}, {
    get: (_target, key) => {
      if (typeof key !== "string") return undefined;
      const recorded = instance.refs[key];
      if (!Array.isArray(recorded)) return recorded;
      // Rows come and go, so the list is what the iteration still renders, in document order.
      const live = recorded.filter((element) => element.isConnected);
      if (live.length !== recorded.length) instance.refs[key] = live;
      return [...live].sort((a, b) =>
        (a.compareDocumentPosition(b) & 4 /* DOCUMENT_POSITION_FOLLOWING */) !== 0 ? -1 : 1
      );
    },
    has: (_target, key) => typeof key === "string" && instance.refs[key] !== undefined,
  }) as Readonly<Record<string, Element | readonly Element[]>>;
  const scripts = Object.create(null) as Record<string, ScriptResource>;
  for (const [name, handle] of instance.scripts?.named ?? []) {
    const status = (): ScriptStatus => instance.scope.get(name) as unknown as ScriptStatus;
    scripts[name] = Object.freeze({
      get pending() { return status().pending; },
      get ok() { return status().ok; },
      get error() { return status().error; },
      get ready() { return handle.ready; },
      load: () => handle.load(),
    });
  }
  // How many known responders this controller's host.on keeps on its own root, by name.
  const own: string[] = [];
  const host: ComponentHost = {
    get [INPUT_PORT]() { return instanceInputPort(instance); },
    get root() { return instance.rootElement.get()!; },
    get element() { return instance.rootElement.get()!; },
    state,
    reset(name) {
      if (name !== undefined && !writable.has(name)) throw new TypeError(`\`${String(name)}\` is not a state of <${instance.definition.contract.tag}>.`);
      for (const each of name === undefined ? writable : [name]) instance.scope.set(each, revertedAt(instance.definition, [each]));
    },
    data,
    scripts: Object.freeze(scripts),
    on(type, callback) {
      let stopped = false;
      const stop = host.effect(() => {
        if (type === "connect") return untracked(() => callback(new Event(type)));
        if (type === "disconnect") return () => { if (!stopped) untracked(() => callback(new Event(type))); };
        const root = host.root;
        const listener = hostListener(type, callback);
        root.addEventListener(type, listener);
        const forget = knownResponder(root, type, own);
        // A responder registered after a request went unanswered tells the asker to ask again.
        relayResponders(root, type);
        return () => { root.removeEventListener(type, listener); forget(); };
      });
      return () => { stopped = true; stop(); };
    },
    props: Object.freeze(props),
    refs,
    slots,
    signal(initialValue) {
      return createSignal(initialValue);
    },
    computed(compute) {
      const computed = createComputed(instance.scope.scheduler, compute);
      // A controller may finish asynchronous setup after its element disconnects. Keep any
      // owner created during that gap dormant, and put computed owners before effects so every
      // derived value can track normally when the instance reconnects.
      if (!instance.connected) computed.pause();
      instance.effects.unshift(computed);
      return {
        get: () => computed.get(),
        stop: () => {
          computed.stop();
          const index = instance.effects.indexOf(computed);
          if (index >= 0) instance.effects.splice(index, 1);
        },
      };
    },
    effect(run) {
      const effect = createEffect(instance.scope.scheduler, run, 2, instance.connected);
      instance.effects.push(effect);
      return () => {
        effect.stop();
        const index = instance.effects.indexOf(effect);
        if (index >= 0) instance.effects.splice(index, 1);
      };
    },
    dispatch(event, detail) {
      return dispatchComponentEvent(instance.element!, event, detail, eventDeclaration(instance.definition, event));
    },
    // A component that declares at least one request also has `host.request`.
    ...(instance.definition.contract.requests === undefined ? {} : {
      request(name: string, detail?: unknown, options?: RequestOptions): Promise<unknown> {
        const connection = instance.connected ? (instance.connection ??= new AbortController()).signal
          : AbortSignal.abort(new DOMException("The component is not connected.", "AbortError"));
        return ask(host.root, connection, name, detail, options, requestChecks(instance.definition, name),
          (message) => warnAuthored(instance.definition, message, message));
      },
    }),
  };
  const requests = instance.definition.contract.requests;
  if (requests !== undefined) host.hasResponder = responderCheck(host, Object.keys(requests), own);
  instance.host = Object.freeze(host);
  return instance.host;
}

export interface DocumentObservationOptions {
  /**
   * Return false to leave a discovered invocation or hydration root unlowered. Framework ownership
   * needs no filter: a framework attachment claims its root in either order.
   */
  readonly shouldLower?: (
    element: Element,
    definition: ComponentDefinition,
    hydration: boolean,
  ) => boolean;
  /** Runtime lifecycle integration; the returned disposer runs on removal or stop. */
  readonly onConnect?: (element: Element, definition: ComponentDefinition) => void | (() => void);
  /** Called with each element added to the document after observation starts. */
  readonly onAdded?: (element: Element) => void;
  readonly onError?: (error: unknown) => void;
}

/**
 * Discover inline definitions and instances added after boot. This browser-only entrypoint
 * owns observation; explicit lowering and compiled/AOT targets do not install observers.
 * Controller loading and its host are provided by runtime lifecycle integration, not by
 * evaluating authored markup. Stop disconnects observation and disposes connected roots.
 */
export function observeDocument(
  root: Document = document,
  options: DocumentObservationOptions = {},
): () => void {
  const state = documentState(root);
  state.staticRendering = false;
  if (state.observer !== undefined) fail("HR003", "This document is already being observed.");
  const connected = new Map<Element, void | (() => void)>();
  const report = options.onError ?? ((error: unknown) => console.error(error));
  let stopped = false;
  const disconnect = (element: Element): void => {
    const dispose = connected.get(element);
    connected.delete(element);
    const instance = runtimeInstance(element);
    if (instance !== undefined) disconnectRuntimeInstance(instance);
    try { dispose?.(); } catch (error) { report(error); }
  };
  const connect = (element: Element): void => {
    const instance = runtimeInstance(element);
    if (instance === undefined || instance.frameworkOwned || connected.has(element) || !root.contains(element)) return;
    // Record first so callback mutations cannot connect an instance twice.
    connected.set(element, undefined);
    try {
      connectRuntimeInstance(instance);
      const dispose = options.onConnect?.(element, instance.definition);
      if (stopped) dispose?.();
      else connected.set(element, dispose);
    } catch (error) { report(error); }
  };
  /**
   * Collects the connected roots a removed node held, in the order its marker query reports them.
   * `contains` and `querySelectorAll` share light-DOM scope, so testing the few connected roots
   * replaces querying every removed row.
   */
  const collectRemoved = (node: Element, removed: Element[]): void => {
    // ponytail: O(removed nodes × connected roots); above 8 roots the subtree query is cheaper.
    if (connected.size > 8) {
      visitComponentRoots(node, (element) => {
        if (connected.has(element)) removed.push(element);
      });
      return;
    }
    const start = removed.length;
    for (const [element] of connected) {
      if (node.contains(element) && element.matches(COMPONENT_ROOT_SELECTOR)) removed.push(element);
    }
    if (removed.length - start > 1) {
      removed.push(...removed.splice(start).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1));
    }
  };
  const synchronize = (mutations?: readonly MutationRecord[]): void => {
    if (stopped) return;
    const scopes: QueryRoot[] = [];
    if (mutations === undefined) {
      scopes.push(root);
    } else {
      const removed: Element[] = [];
      for (let index = 0; index < mutations.length; index += 1) {
        const { addedNodes, removedNodes } = mutations[index]!;
        for (let at = 0; at < removedNodes.length; at += 1) {
          const node = removedNodes[at]!;
          if (node.nodeType === 1) collectRemoved(node as Element, removed);
        }
        for (let at = 0; at < addedNodes.length; at += 1) {
          const node = addedNodes[at]!;
          if (node.nodeType !== 1) continue;
          scopes.push(node as QueryRoot);
          if (options.onAdded !== undefined) {
            try { options.onAdded(node as Element); } catch (error) { report(error); }
          }
        }
      }
      for (const element of removed) if (!root.contains(element)) disconnect(element);
    }
    if (scopes.length > 0) {
      try {
        for (const element of lowerScopes(root, scopes, options.shouldLower).roots) {
          if (stopped) break;
          connect(element);
        }
      } catch (error) { report(error); }
    }
    // A mutation batch is one update: its head changes apply once, in the same update.
    flushHead(root);
  };
  state.release = (element) => {
    if (connected.has(element)) disconnect(element);
  };
  state.move = (from, to) => {
    if (!connected.has(from)) return;
    connected.set(to, connected.get(from));
    connected.delete(from);
  };
  state.rescan = () => synchronize();
  const stopObservation = subscribeDocumentMutations(root, synchronize);
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    stopObservation();
    delete state.observer;
    delete state.release;
    delete state.move;
    delete state.rescan;
    for (const dispose of connected.values()) {
      try { dispose?.(); } catch (error) { report(error); }
    }
    for (const element of connected.keys()) {
      const instance = runtimeInstance(element);
      if (instance !== undefined) disconnectRuntimeInstance(instance);
    }
    connected.clear();
  };
  state.observer = stop;
  synchronize();
  return stop;
}
