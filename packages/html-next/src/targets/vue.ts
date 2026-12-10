import { entryTags } from "../entry-origin.js";
import { literalValueSource } from "./shared.js";
import { orderedAttributeWrites, repeatedSlotNames, templateForwardsAttributes } from "../template.js";
import { invocationSchema } from "./invocation-attributes.js";
import { isStyleWrite, styleWriteRules } from "./style-writes.js";
import { ITERATION_INDEX } from "../expression.js";
import { attributeNamespace } from "../dom-attributes.js";
import { namespacedAttributeSource } from "./shared.js";
import { referenceContext, referenceType, uncheckedReferences, withReferenceTypes } from "./reference-types.js";
/**
 * Converts a definition to a Vue 3.5 single-file component that depends only on Vue and the
 * component's own modules. Props, state, computed values, bindings, structural directives, slots,
 * events map to Vue's own facilities; the controller receives a host generated here from
 * Vue refs, effects, and lifecycle; styles become `<style scoped>`, which the converter scopes itself.
 */
import { isScriptIdentifier, propValueIsNullable } from "./shared.js";
import { fail } from "../diagnostics.js";
import { parseDuration } from "../duration.js";
import { type CompiledExpression, type ExpressionNode } from "../expression.js";
import { asciiLowerCase, componentName, kebabCase, propAttribute } from "../names.js";
import { isPreformattedElement } from "../language.js";
import { getDomInterface } from "../platform.js";
import type {
  ComponentDefinition,
  DataDeclaration,
  ElementNode,
  EventDeclaration,
  HandlerDeclaration,
  ReactiveDeclaration,
  SlotContract,
  SlotNode,
  TemplateNode,
} from "../template.js";
import { componentLineage, definitionMayInvokeComponents, elementMatchRoot, rootArms } from "../template.js";
import type { WritablePathSegment } from "../expression.js";
import { compileComponentStylesForVue, componentStateNames, VUE_ROOT_ATTRIBUTE } from "../component-styles-build.js";
import { stateAttribute } from "../component-styles.js";
import { declarationTypeNode, formatType, normalizeType, parseTypedValue, parseTypeExpression, typeScriptType, type TypeNode } from "../type-system.js";
import { invocationValue } from "../prop-values.js";
import type { PropContract } from "../types.js";
import { propInputOrder, targetComponent } from "./backend.js";
import { declaresHead, headEntriesSource, headScriptsSource } from "./head-target.js";
import { controllerInitials, revertSource, withRevert } from "./state-roots.js";
import { condenseWhitespace, dependentPropTypeSource, escapeHtml, isKeptSpace, isVoidElement, objectKey, propKey, quote, selectorGenerics, SLOT_PROP_IMPORT, slotPropsType, slotPropValueSource, slotPropDefaultSource, svgAttributeName, typeSource } from "./shared.js";
import { formatVue } from "./vue-format.js";
import { VUE_HOST_EXPORTS, VUE_HOST_SPECIFIER } from "./vue-host.js";
import { VUE_HTML_SPECIFIER } from "./vue-html.js";
import { VUE_CONTROL_SPECIFIER } from "./vue-control.js";
import { VUE_PROPS_SPECIFIER } from "./vue-props.js";
import { VUE_BINDINGS_SPECIFIER } from "./vue-bindings.js";
import { frameworkRequestSource, REQUEST_CHECK, REQUEST_HELPERS, REQUEST_TYPES, requestListenerType, respondersSource, responderType } from "./requests-target.js";

/** The request steps a Vue component that declares requests imports. */
export const VUE_REQUESTS_SPECIFIER = "./requests";

export function importsVueRequests(source: string): boolean {
  return new RegExp(`from ['"]${VUE_REQUESTS_SPECIFIER}['"]`).test(source);
}

/** The head helper a Vue component that declares head content imports. */
export const VUE_HEAD_SPECIFIER = "./head";

export function importsVueHead(source: string): boolean {
  return new RegExp(`from ['"]${VUE_HEAD_SPECIFIER}['"]`).test(source);
}
import { category, inputScope, Lowering, mayProduceInvalidResult, present, provenSlotProp, slotPropStatic, typeOf, typeScript, UNKNOWN, type Scope, type Static } from "./vue-lowering.js";
import { destinationTypeCheck, handlerDestinationCheck, increment, provenWrite, refusing, typeCheck, WRITE_PREDICATES, writeCheck } from "./type-guards.js";

/** The Vue APIs a converted component uses itself; the shared module imports lifecycle and effects. */
const VUE_APIS = ["normalizeStyle", "computed", "defineComponent", "createTextVNode", "getCurrentInstance", "h", "inject", "provide", "ref", "shallowRef", "useSlots", "useTemplateRef", "watchSyncEffect"] as const;

/** Names the generated script defines itself, which declared names must not take. */
const RESERVED = new Set([
  "CSSProperties",
  "warnUnless", "formatValue", "isString", "isNumber", "isInteger", "isBoolean", "next", "props", "emit", "root", "refs", "dispatch", "host", "hostState", "read", "write", "stops", "cleanup", "ready",
  "model", "controllerModule", "event", "element", "classText", "truthy", "text", "attribute", "list", "number", "concat", "join", "formatValue", "math", "sortBy", "eachRows", "uniqueKeys", "KeyedBoundary", "KeyedFailure",
  "useComponentHost", "usePreparedModule", "moduleBindings", "createDispatch", "dispatchToTargets", "useDataRead", "runFilteredEvent", "componentInstance", "reflectedProp", "nativeAttrs", "rootMetadata", "htmlAttributeInputs", "invocationProps", "preservePropInput", "styleText", "forwardedAttributes", "checkHydratedRoot",
  "vAttributeBindings", "attributeBindingsState", "writeAttributeBindings", "AttributeBinding", "attributeBindingProps", "AttributeWriteState", "applyOrderedAttributes", "vClassBindings", "classBindingsState", "classBindingText", "ClassBindingInput", "initializeClassBindings", "applyClassBindings", "vNamespacedAttributes", "applyNamespacedAttributes", "namespacedAttributeProps", "NamespacedAttribute", "checkedProps", "checkedProp", "propValidityContract", "vPropValidity", "PropType", "vBindControl", "readBoundControl", "revertBoundControl",
  "vComponentClasses", "applyComponentClasses",
  "propInputs", "inputTracking", "inputStatus", "checkPropInput", "vuePropInputs", "BINDING_INPUTS_PROP", "requireInputStatus", "READY_INPUT", "UNRESOLVED_INPUT",
  "inputComputed", "inputRead", "inputDefault", "evaluateInput", "copyStateSeed", "declarationStatus", "declarationStatuses",
  "SelectedOptions", "scopedSlotName", "projectedSlots", "cycleCheckedComputed", "injectContext", "useReflectedProp", "useScopedSlotName",
  "SanitizedHtml", "RetainedInlineText", "inlineTextSegment", "entryProp",
  "String", "Boolean", "Number", "Math", "Object", "Array", "Symbol", "CustomEvent", "Promise", "Proxy", "Reflect", "TypeError",
  "encodeURIComponent", "undefined", "NaN", "Infinity", ...VUE_APIS, ...VUE_HOST_EXPORTS,
  "break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum",
  "export", "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "new", "null",
  "return", "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with", "yield",
  "let", "static", "implements", "interface", "package", "private", "protected", "public", "await", "arguments", "eval",
]);

/** The locals a handler numbers per step (`detail2`), which share the handler's scope with state reads. */
const STEP_LOCAL = /^detail\d+$/;

/** Allocates readable script identifiers: the declared name when it is free. */
class Identifiers {
  readonly #taken = new Set(RESERVED);

  constructor(taken: Iterable<string>) {
    for (const name of taken) this.#taken.add(name);
  }

  take(name: string, suffix: string): string {
    const base = name.replace(/[^A-Za-z0-9_$]/g, "_").replace(/^(?=\d)/, "_");
    let candidate = this.#taken.has(base) || STEP_LOCAL.test(base) ? `${base}${suffix}` : base;
    for (let index = 2; this.#taken.has(candidate); index++) candidate = `${base}${suffix}${index}`;
    this.#taken.add(candidate);
    return candidate;
  }
}

interface Names {
  readonly template: Scope;
  readonly script: Scope;
  readonly locals?: ReadonlySet<string>;
}

function ast(plan: { ast: ExpressionNode } | undefined, source: string): ExpressionNode {
  if (plan === undefined) fail("HT030", `Expression \`${source}\` could not be converted.`);
  return plan.ast;
}

/**
 * A double-quoted HTML attribute value. Only `"` and an `&` that could begin a character reference
 * are escaped, so expressions such as `a && b` stay readable to Vue's type checker, which does not
 * decode references.
 */
function attributeValue(value: string): string {
  return `"${value.replace(/&(?=[#A-Za-z])/g, "&amp;").replace(/"/g, "&quot;")}"`;
}

/**
 * A template binding: the JavaScript expression as an attribute value. String literals use single
 * quotes so the attribute needs no `&quot;`, which Vue's type checker does not decode.
 */
function bound(code: string): string {
  return attributeValue(code.replace(/"(?:\\.|[^"\\])*"/g, (literal) =>
    `'${literal.slice(1, -1).replace(/\\"/g, "\"").replace(/'/g, "\\'")}'`));
}

/**
 * A literal prop on a component invocation, as the value the live runtime parses from it: a bare
 * boolean attribute is `true`, and `count="3"` is the number. A string value stays a plain attribute.
 */
function literalPropBinding(name: string, value: string, props: Readonly<Record<string, PropContract>> | undefined): string | undefined {
  const contract = Object.entries(props ?? {}).find(([prop]) => asciiLowerCase(prop) === name || kebabCase(prop) === name)?.[1];
  if (contract === undefined || contract.select !== undefined) return undefined;
  const parsed = parseTypedValue(value, contract.type, "$", "html");
  if (parsed.ok && typeof parsed.value === "string") return undefined;
  return `:${name}=${bound(parsed.ok ? JSON.stringify(parsed.value) : `${quote(value)} as any`)}`;
}

function writableTarget(path: readonly WritablePathSegment[], scope: Scope, lowering: Lowering, optional = false): string {
  const [root, ...rest] = path;
  const base = scope.code.get(String(root));
  if (base === undefined) fail("HT031", `\`${String(root)}\` is not a writable state path.`);
  return base + rest.map((segment) =>
    typeof segment === "object" ? `${optional ? "?." : ""}[${lowering.value(segment.expression, scope)}]`
    : typeof segment === "string" && /^[A-Za-z_$][\w$]*$/.test(segment) ? `${optional ? "?." : "."}${segment}`
    : `${optional ? "?." : ""}[${JSON.stringify(segment)}]`).join("");
}

interface Context {
  usesHtmlInputs?: boolean;
  usesPreservedProps?: boolean;
  usesStyle?: boolean;
  readonly modulePreparation: boolean;
  readonly availability: ReadonlyMap<string, string>;
  readonly observe: (scope: Scope) => Scope;
  readonly definition: ComponentDefinition;
  /** Slot declarations in the linked component graph, keyed by receiving tag. */
  readonly slotsByTag?: ReadonlyMap<string, readonly SlotContract[]>;
  /** Prop declarations in the linked component graph, keyed by receiving tag. */
  readonly propContractsByTag?: ReadonlyMap<string, Readonly<Record<string, PropContract>>>;
  /** The linked graph's definitions, by tag. */
  readonly componentGraph?: ReadonlyMap<string, ComponentDefinition>;
  /** Each accepting slot with an `as` list, by slot name: the variable holding the consumer's vnodes its outlet renders. */
  readonly childNodes: ReadonlyMap<string, string>;
  /** The `as` lists' names. */
  readonly childLists: ReadonlySet<string>;
  readonly plainSlots: { readonly state: string; readonly names: ReadonlySet<string> } | undefined;
  readonly lowering: Lowering;
  readonly imports: Set<string>;
  /** Template refs, by ref name, and the script variable holding each. */
  readonly refs: Map<string, string>;
  readonly identifiers: Identifiers;
  /** Handler script names, by declared name. */
  readonly handlers: ReadonlyMap<string, string>;
  /** Whether the root needs a Vue ref (for dispatch and the controller host). */
  readonly root: boolean;
  /** A template-ref name authors cannot write as $ref, for unmarked root $match arms. */
  readonly rootArmRef?: string;
  /** Whether the root is a native form control bound to the component's `v-model`. */
  readonly model: boolean;
  readonly validityValues?: string;
  readonly hostState: boolean;
  /** The root carries its tag as a class: the styles' `@scope` root. */
  readonly hostClass: boolean;
  /** With styles and slots, the attribute the component's own markup carries and its styles test. */
  readonly owner?: string;
  /** Invoked components, which the styles may select by tag: each invocation carries its tag as a class. */
  readonly styledComponents: ReadonlySet<string>;
  readonly guarded: string[];
  readonly globals: ReadonlySet<string>;
  usesHtml: boolean;
  /** An outlet checks a declared slot prop with the props module's parser. */
  usesSlotPropChecks?: boolean;
  /** Each `<slot of>` outlet's props checks, by accepted tag: `outletProps0`, … */
  readonly outletProps: string[];
  /** An `as` list resolves its entries' props with the props module's `entryProp`. */
  usesEntryProps?: boolean;
  usesHydrationControl: boolean;
  usesKeyedBoundary: boolean;
  /** The nodes being rendered come after an accepting slot's outlet. */
  afterOutlet?: boolean;
  usesInputStatus?: boolean;
  usesInputExpressions?: boolean;
  usesRetainedInlineText: boolean;
  /** Inside a preformatted element, where Vue keeps whitespace between elements. */
  preformatted: boolean;
}

/** Retain a refused result in Vue's existing computed owner. */
function guardedBinding(plan: CompiledExpression, names: Names, context: Context, emit: (scope: Scope) => string, structural = false, initial = "null"): string | undefined {
  if (plan.dependencies.some(dependency => {
    const root = dependency.split(".")[0]!;
    return !context.globals.has(root) || names.locals?.has(root);
  }) || !mayProduceInvalidResult(plan.ast, names.script)) return undefined;
  const name = context.identifiers.take("guarded", "Binding");
  const output = emit(names.script);
  const accepts = context.lowering.use("acceptsBindingResult");
  if (structural) {
    context.guarded.push(`let ${name}Previous = { ready: false, value: undefined as any };`, `const ${name} = computed(() => { const value: any = ${output}; if (!${accepts}(value)) return ${name}Previous; return ${name}Previous.ready && Object.is(${name}Previous.value, value) ? ${name}Previous : (${name}Previous = { ready: true, value }); });`);
  } else {
    context.guarded.push(`let ${name}Previous: any = ${initial};`, `const ${name} = computed(() => { const value: any = ${output}; return ${accepts}(value) ? (${name}Previous = value) : ${name}Previous; });`);
  }
  return name;
}

function isComponentTag(name: string): boolean {
  return name.includes("-") && getDomInterface(name) === undefined;
}

/**
 * Adjacent elements go on separate lines, for the formatter to lay out; Vue drops whitespace that
 * holds a newline between elements, so the rendering is unchanged. Text keeps its own whitespace,
 * and a preformatted element keeps its children as written, since Vue keeps the newline there.
 */
function renderChildren(nodes: readonly TemplateNode[], names: Names, context: Context): string {
  return nodes.map((child, index) => {
    // Vue drops whitespace at a block's edges and, once a formatter breaks the line there, between
    // elements, so a kept space is an interpolation.
    if (!context.preformatted && isKeptSpace(child)) return "{{ ' ' }}";
    let markup = renderNode(child, names, context);
    // Authored indentation at the start or end of an element's text goes; a space between
    // siblings stays, as Vue keeps it.
    if (child.kind === "text" && child.segments !== undefined && !context.preformatted) {
      if (index === 0 && /^\s*\n/.test(child.segments[0]!.value)) markup = markup.replace(/^ (?=.)/, "");
      if (index === nodes.length - 1 && /\n\s*$/.test(child.segments.at(-1)!.value)) markup = markup.replace(/(?<=.) $/, "");
    }
    return index > 0 && !context.preformatted && child.kind !== "text" && nodes[index - 1]!.kind !== "text" ? `\n${markup}` : markup;
  }).join("");
}

/** Names bound by `$each`, `$with`, and `$match`, read the same way in template and script. */
function withLocal(names: Names, entries: readonly (readonly [string, Static, (string | undefined)?, (TypeNode | undefined)?])[]): Names {
  const scope = (base: Scope): Scope => {
    const code = new Map(base.code);
    const types = new Map(base.types);
    for (const [name, type, alias] of entries) {
      code.set(name, alias ?? name);
      types.set(name, type);
    }
    return withReferenceTypes({ ...base, code, types }, entries.map(([name, , , type]) => [name, type]));
  };
  return {
    template: scope(names.template),
    script: scope(names.script),
    locals: new Set([...(names.locals ?? []), ...entries.map(([name]) => name)]),
  };
}

function localIdentifier(name: string, context: Context): string {
  return isScriptIdentifier(name) && !RESERVED.has(name) ? name : context.identifiers.take(name, "Local");
}

/** Slot props shadow consumer names only when the receiving outlet actually supplies them. */
function withSlotProps(names: Names, props: readonly string[], alias: string, declared?: Readonly<Record<string, PropContract>>): Names {
  const local = withLocal(names, props.map((name) => [name, slotPropStatic(declared?.[name])] as const));
  const remap = (scope: Scope, parent: Scope): Scope => {
    const code = new Map(scope.code);
    for (const name of props) {
      const fallback = parent.code.get(name) ?? "undefined";
      code.set(name, `(Object.hasOwn(${alias}, ${quote(name)}) ? ${alias}[${quote(name)}] : (${fallback}))`);
    }
    return { ...scope, code };
  };
  return { ...local, template: remap(local.template, names.template), script: remap(local.script, names.script) };
}

/** A consumer template's free names are the receiving slot's props, not setup-scope globals. */
function projectedNames(children: readonly TemplateNode[], scope: Scope): readonly string[] {
  const exposed = new Set<string>();
  const dependencies = (plan: CompiledExpression | undefined, known: ReadonlySet<string>): void => {
    for (const dependency of plan?.dependencies ?? []) {
      const root = dependency.split(".", 1)[0]!;
      if (!known.has(root)) exposed.add(root);
    }
  };
  const visit = (node: TemplateNode, inherited: ReadonlySet<string>): void => {
    if (node.kind === "text") {
      for (const segment of node.segments ?? [node]) dependencies(segment.expressionPlan, inherited);
      return;
    }
    const known = new Set(inherited);
    const flow = node.flow;
    if (flow?.kind === "each") {
      dependencies(flow.listPlan, known);
      known.add(flow.item);
      if (flow.index !== undefined) known.add(flow.index);
      dependencies(flow.wherePlan, known);
      dependencies(flow.limitPlan, known);
      dependencies(flow.keyPlan, known);
    } else if (flow?.kind === "if" || flow?.kind === "when") dependencies(flow.testPlan, known);
    else if (flow?.kind === "with" || flow?.kind === "match") {
      dependencies(flow.expressionPlan, known);
      if (flow.alias !== undefined) known.add(flow.alias);
    }
    if (node.kind === "slot") {
      for (const prop of node.props ?? []) dependencies(prop.expressionPlan, known);
      for (const child of node.fallback ?? []) visit(child, known);
      return;
    }
    for (const attribute of node.attributes) if (attribute.kind !== "literal" && attribute.kind !== "forward") dependencies(attribute.expressionPlan, known);
    for (const child of node.children) visit(child, known);
  };
  const known = new Set(scope.code.keys());
  for (const child of children) visit(child, known);
  return [...exposed];
}

function renderEachNode(node: ElementNode | SlotNode, flow: Extract<NonNullable<ElementNode["flow"]>, { kind: "each" }>, names: Names, context: Context): string {
  const { lowering } = context;
  const listNode = ast(flow.listPlan, flow.list);
  const listType = typeOf(listNode, names.template);
  const itemType: Static = listType.type.kind === "list" ? { type: present(listType.type.item).type, nullable: false } : { ...UNKNOWN, nullable: false };
  const item = localIdentifier(flow.item, context);
  const index = flow.index === undefined ? context.identifiers.take("index", "Loop")
    : localIdentifier(flow.index, context);
  const itemLocal = withLocal(names, [
    [flow.item, itemType, item, (() => { const type = referenceType(listNode, names.template); return type?.kind === "list" ? type.item : undefined; })()],
  ]);
  const local = withLocal(itemLocal, [
    [flow.index ?? ITERATION_INDEX, { type: { kind: "terminal", name: "number" }, nullable: false }, index],
    [ITERATION_INDEX, { type: { kind: "terminal", name: "number" }, nullable: false }, index],
  ]);
  const options = {
    ...(flow.wherePlan === undefined ? {} : { where: flow.wherePlan.ast }),
    itemScope: itemLocal.template,
    sort: (flow.sortKeys ?? []).map(({ path, descending }) => `${descending ? "-" : ""}${path.join(".")}`),
    ...(flow.limitPlan === undefined ? {} : { limit: flow.limitPlan.ast }),
  };
  const list = (flow.listPlan === undefined || !mayProduceInvalidResult(listNode, names.script) ? undefined : guardedBinding(flow.listPlan, names, context, (scope) =>
    lowering.list(listNode, scope, item, { ...options, itemScope: itemLocal.script })))
    ?? lowering.list(listNode, names.template, item, options);
  const key = flow.keyPlan === undefined ? index : lowering.value(flow.keyPlan.ast, local.template);
  // An `as` list's entry is its own key: Vue keys vnodes by identity, though its types take only property keys.
  const entryKey = flow.keyPlan?.ast.kind === "id" && flow.keyPlan.ast.name === flow.item && listNode.kind === "id" && context.childLists.has(listNode.name);
  const { flow: _flow, ...body } = node;
  const row = `(${item}, ${index})`;
  const checkedList = flow.keyPlan === undefined ? list : lowering.uniqueKeys(list, `(${item}, ${index}) => ${key}`);
  const rows = checkedList;
  const directives = [`v-for=${bound(`${row} in ${rows}`)}`, `:key=${bound(entryKey ? `${key} as any` : key)}`];
  const markup = node.kind === "slot"
    ? `<template ${directives.join(" ")}>${renderNode(body as SlotNode, local, context)}</template>`
    : wrap(body as ElementNode, directives, local, context);
  if (flow.keyPlan === undefined) return markup;
  context.usesKeyedBoundary = true;
  return `<KeyedBoundary>${markup}</KeyedBoundary>`;
}

/** The slot a component's child fills: its `slot`, or the default slot. */
function assignedSlot(node: TemplateNode): string {
  const slot = node.kind === "element"
    ? node.attributes.find((attribute) => attribute.kind === "literal" && attribute.name === "slot")
    : undefined;
  return slot?.kind === "literal" ? slot.value : "";
}

const isSlotTemplate = (node: TemplateNode): node is ElementNode => node.kind === "element" && node.name === "template" &&
  node.attributes.some((attribute) => attribute.kind === "literal" && attribute.name === "slot");

/**
 * A component's children as Vue slots: each named slot's elements in one `<template #name>`, and
 * the rest as its default slot. A slot's first `<template slot>` is its whole content, as in the
 * live runtime, and reads the receiving slot's props.
 */
function renderProjection(nodes: readonly TemplateNode[], names: Names, context: Context, tag: string): string {
  const contracts = context.slotsByTag?.get(tag);
  const contractOf = (slot: string) => contracts?.find((entry) => (entry.name ?? "") === slot);
  const groups = new Map<string, TemplateNode[]>();
  for (const child of nodes) groups.set(assignedSlot(child), [...groups.get(assignedSlot(child)) ?? [], child]);
  for (const [slot, children] of groups) {
    if (children.some(isSlotTemplate)) continue;
    // Default content stays implicit unless a `<template slot="">` names the default slot. Elements
    // for a scoped slot stay there too, where the receiving host reports the missing template.
    // A slot declared with props that no outlet of its own renders, such as one a `<slot of>` places, is scoped too.
    const declared = contractOf(slot)?.props ?? Object.keys(context.componentGraph?.get(tag)?.contract.slots?.[slot]?.props ?? {});
    if (slot === "" || declared.length > 0) groups.delete(slot);
  }
  const named = [...groups].map(([slot, children]) => {
    const carrier = children.find(isSlotTemplate);
    const contract = contractOf(slot);
    const props = carrier === undefined ? [] : contract?.props ?? projectedNames(carrier.children, names.template);
    const alias = props.length > 0 ? context.identifiers.take("slotProps", "") : undefined;
    const local = alias === undefined ? withLocal(names, props.map((name) => [name, UNKNOWN] as const))
      : withSlotProps(names, props, alias, contract?.declared ?? context.componentGraph?.get(tag)?.contract.slots?.[slot]?.props);
    // Without `slot`, the carrier renders as a plain `<template>`: its children, under its own flow.
    const content = carrier === undefined ? renderChildren(children, names, context)
      : renderNode({ ...carrier, attributes: carrier.attributes.filter((attribute) => !(attribute.kind === "literal" && attribute.name === "slot")) }, local, context);
    // An unscoped default slot is Vue's `default`; a scoped one, the receiving host's `""`.
    const slotName = slot === "" && props.length === 0 ? "#default" : /^[A-Za-z_][\w-]*$/.test(slot) ? `#${slot}` : `v-slot:[${quote(slot)}]`;
    const scopeBinding = props.length === 0 ? "" : `=${bound(alias ?? `{ ${props.join(", ")} }`)}`;
    return `<template ${slotName}${scopeBinding}>${content}</template>`;
  });
  // An accepted child's `<template slot>` renders at every `<slot of>` outlet, and its plain content at
  // the first only: an empty marker slot beside each `<template slot>` tells its outlets which it is.
  const accepted = [...context.componentGraph?.values() ?? []].some((definition) =>
    Object.values(definition.contract.slots ?? {}).some((declared) => declared.as !== undefined && declared.accepts?.includes(tag) === true));
  const target = context.componentGraph?.get(tag);
  const shared = accepted || target !== undefined && repeatedSlotNames(target).size > 0;
  const markers = !shared ? [] : [...groups].filter(([, children]) => children.some(isSlotTemplate))
    .map(([slot]) => `<template #html-next-template-${slot || "default"} />`);
  const loose = renderChildren(nodes.filter((child) => !groups.has(assignedSlot(child))), names, context);
  return [loose, ...named, ...markers].filter((part) => part !== "").join("\n");
}

/**
 * `<slot of="$column" name="cell" from:row="$row">`: the consumer's content for that slot of the
 * accepted child `of` names, with the outlet's props as the child's slot declaration shapes them.
 */
function renderChildSlot(node: SlotNode, of: NonNullable<SlotNode["of"]>, names: Names, context: Context): string {
  const name = node.name ?? "";
  // A static prop is given as its text; the child's slot declaration converts it (`outletPropsSource`).
  const given = (node.props ?? []).map((prop) =>
    `${propKey(prop.name)}: ${prop.raw === undefined ? context.lowering.value(prop.expressionPlan.ast, names.template) : quote(prop.raw)}`);
  const shapes = outletPropsSource(node, context);
  const fallback = renderChildren(node.fallback ?? [], names, context);
  const open = `<ChildSlot :of=${bound(context.lowering.value(of.expressionPlan.ast, names.template))} name=${quote(name)} :given=${bound(`{ ${given.join(", ")} }`)}${shapes === undefined ? "" : ` :shapes=${bound(shapes)}`}`;
  return fallback === "" ? `${open} />` : `${open}>${fallback}</ChildSlot>`;
}

/**
 * A `<slot of>` outlet's props, by accepted tag, as live's `childSlotProps` checks them against the
 * child's slot declaration: a static prop converts by its declared type, a bound one its type rejects
 * warns (HR007), and it, a null one and a declared one the outlet leaves out take the declared default.
 * An undeclared or missing required prop warns. The name of a body constant, or undefined when no
 * accepted tag declares or is given any.
 */
function outletPropsSource(node: SlotNode, context: Context): string | undefined {
  const name = node.name ?? "";
  const given = node.props ?? [];
  const outlet = `<slot of name="${name}">`;
  const file = context.definition.source.file;
  const prefix = file === "" ? "HR007: " : `${file}: HR007: `;
  const accepts = entryTags(context.definition.contract, node.of!);
  const shapes = accepts.flatMap((tag) => {
    const accepted = context.componentGraph?.get(tag);
    const declared = accepted?.contract.slots?.[name]?.props ?? {};
    if (accepted === undefined || given.length + Object.keys(declared).length === 0) return [];
    const warn = (prop: string, message: string): string => `warnUnless(false, ${quote(`${file}#${context.definition.contract.tag}:of:${name}:${prop}`)}, ${quote(`${prefix}${message}`)}); `;
    let warnings = "";
    const values = given.map((prop) => {
      const key = quote(prop.name);
      const contract = declared[prop.name];
      if (contract === undefined) {
        warnings += warn(prop.name, `${outlet} gives prop \`${prop.name}\`, which \`${tag}\`'s slot \`${name}\` does not declare.`);
        return `if (${key} in s) t[${key}] = s[${key}];`;
      }
      if (prop.raw !== undefined) return `t[${key}] = ${JSON.stringify(invocationValue(contract, prop.raw, "html", true) ?? null)};`;
      const type = normalizeType(contract.type);
      const absent = contract.default === undefined ? "null" : JSON.stringify(contract.default);
      if (type.kind === "terminal" && type.name === "unknown") return `if (${key} in s) t[${key}] = s[${key}] ?? ${absent};`;
      context.usesSlotPropChecks = true;
      const message = `${prefix}Slot \`${name}\` prop \`${prop.name}\` does not satisfy its declared type \`${formatType(type)}\`.`;
      return `if (${key} in s) { const y = s[${key}]; t[${key}] = y != null && typeof y !== "symbol" && warnUnless(acceptsSlotProp(y, ${JSON.stringify(type)}), ${quote(`${file}#slot:${name}:${prop.name}`)}, ${quote(message)}) ? y : ${absent}; }`;
    });
    for (const [prop, contract] of Object.entries(declared)) {
      if (given.some((entry) => entry.name === prop)) continue;
      if (contract.required) warnings += warn(prop, `${outlet} must give prop \`${prop}\`, which \`${tag}\`'s slot \`${name}\` declares as required.`);
      if (contract.default !== undefined) values.push(`t[${quote(prop)}] = ${JSON.stringify(contract.default)};`);
    }
    return [`${quote(tag)}: (s: Record<string, unknown>) => { ${warnings}const t: Record<string, unknown> = {}; ${values.join(" ")} return t; }`];
  });
  return shapes.length === 0 ? undefined : `outletProps${context.outletProps.push(`{ ${shapes.join(", ")} }`) - 1}`;
}

function renderNode(node: TemplateNode, names: Names, context: Context): string {
  // Content after an accepting slot's outlet renders in a component of its own, so it reads the `as`
  // lists after the outlet's wrapped children have joined them, on the server and in hydration.
  if (context.afterOutlet === true && (node.kind !== "text" || node.segments !== undefined || node.expressionPlan !== undefined)) {
    context.afterOutlet = false;
    const content = renderNode(node, names, context);
    context.afterOutlet = true;
    return `<KeyedBoundary>${content}</KeyedBoundary>`;
  }
  const { lowering } = context;
  if (node.kind === "text") {
    if (node.segments?.length === 1) return renderNode(node.segments[0]!, names, context);
    const segments = node.segments ?? [node];
    if (segments.some((segment) => segment.expressionPlan !== undefined &&
      segment.expressionPlan.dependencies.some((dependency) => names.locals?.has(dependency.split(".")[0]!)) &&
      mayProduceInvalidResult(segment.expressionPlan.ast, names.template))) {
      context.usesRetainedInlineText = true;
      const parts = segments.map((segment) => {
        const plan = segment.expressionPlan;
        if (plan === undefined) return `{ value: ${quote(segment.value)}, text: ${quote(segment.value)}, accepted: true }`;
        const candidate = context.identifiers.take("candidate", "Text");
        const local = withLocal(names, [[candidate, typeOf(plan.ast, names.template)]]);
        return `inlineTextSegment(${lowering.value(plan.ast, names.template)}, true, (${candidate}) => ${lowering.text({ kind: "id", name: candidate }, local.template)})`;
      });
      return `<RetainedInlineText :segments=${bound(`[${parts.join(", ")}]`)} />`;
    }
    if (node.segments !== undefined) {
      // Template text reads as authored, with Vue's own whitespace handling: each run of ASCII
      // whitespace is one space (Vue keeps a space but drops a newline between elements). Vue
      // keeps <pre> and <textarea> text exactly, and so does the markup there.
      return node.segments.map((segment) => {
        const plan = segment.expressionPlan;
        return plan === undefined ? escapeHtml(context.preformatted ? segment.value : segment.value.replace(/[\t\n\f\r ]+/g, " ")).replace(/\{\{/g, "{{ '{{' }}")
          : `{{ ${guardedBinding(plan, names, context, (scope) => lowering.text(plan.ast, scope)) ?? lowering.text(plan.ast, names.template)} }}`;
      }).join("");
    }
    const plan = node.expressionPlan;
    if (plan === undefined) return escapeHtml(node.value).replace(/\{\{/g, "{{ '{{' }}");
    const value = guardedBinding(plan, names, context, (scope) => lowering.text(plan.ast, scope))
      ?? lowering.text(plan.ast, names.template);
    return `{{ ${value} }}`;
  }
  if (node.kind === "slot") {
    if (node.flow !== undefined) return renderEachNode(node, node.flow, names, context);
    if (node.of !== undefined) return renderChildSlot(node, node.of, names, context);
    const childNodes = context.childNodes.get(node.name ?? "");
    if (childNodes !== undefined) {
      const fallback = renderChildren(node.fallback ?? [], names, context);
      context.afterOutlet = true;
      return fallback === "" ? `<ChildNodes :nodes=${bound(childNodes)} />` : `<ChildNodes :nodes=${bound(childNodes)}>${fallback}</ChildNodes>`;
    }
    const scoped = (node.props?.length ?? 0) > 0;
    if (!scoped && context.plainSlots?.names.has(node.name ?? "")) {
      const fallback = renderChildren(node.fallback ?? [], names, context);
      return `<PlainSlot :state=${bound(context.plainSlots.state)} name=${quote(node.name ?? "")}>${fallback}</PlainSlot>`;
    }
    const slotName = quote(node.name ?? "");
    const name = scoped ? ` :name=${bound(`scopedSlotName(${slotName})`)}`
      : node.name === undefined ? "" : ` name=${quote(node.name)}`;
    // A null value, and one its declared type rejects, takes the prop's default, or null; a value whose
    // static type is the declared one needs no check.
    const retained = (node.props ?? []).some(prop => mayProduceInvalidResult(prop.expressionPlan.ast, names.template));
    const local = retained ? context.identifiers.take("slotValues", "") : "";
    const values: string[] = [];
    const defaults: string[] = [];
    const objectProps = node.props?.some(prop => prop.name === "__proto__") === true;
    const props = (node.props ?? []).map((prop) => {
      const value = lowering.value(prop.expressionPlan.ast, names.template);
      const proven = prop.type !== undefined && provenSlotProp(prop.type, typeOf(prop.expressionPlan.ast, names.template));
      const source = proven ? undefined : slotPropValueSource(context.definition, node.name, prop, true);
      if (source !== undefined && prop.type !== undefined) context.usesSlotPropChecks = true;
      let given = value;
      if (source !== undefined) {
        const check = context.identifiers.take("slotProp", "");
        context.guarded.push(`const ${check} = ${source};`);
        given = `${check}(${value})`;
      }
      values.push(`${objectKey(prop.name)}: ${given}`);
      defaults.push(`${objectKey(prop.name)}: ${slotPropDefaultSource(prop)}`);
      const read = retained ? `${local}[${quote(prop.name)}]` : given;
      return objectProps ? `${objectKey(prop.name)}: ${read}` : ` :${prop.name}=${bound(read)}`;
    }).join(objectProps ? ", " : "");
    const fallback = renderChildren(node.fallback ?? [], names, context);
    const outlet = objectProps
      ? `<ScopedSlotOutlet :content="$slots"${name} :values=${bound(`{ ${props} }`)}>${fallback}</ScopedSlotOutlet>`
      : fallback === "" ? `<slot${name}${props} />` : `<slot${name}${props}>${fallback}</slot>`;
    return retained ? `<RetainedSlotValues :values=${bound(`{ ${values.join(", ")} }`)} :defaults=${bound(`{ ${defaults.join(", ")} }`)} v-slot="${local}">${outlet}</RetainedSlotValues>` : outlet;
  }
  const flow = node.flow;
  if (flow?.kind === "each") return renderEachNode(node, flow, names, context);
  if (flow?.kind === "with") {
    const value = ast(flow.expressionPlan, flow.expr);
    const { flow: _flow, ...body } = node;
    const alias = localIdentifier(flow.alias, context);
    const accepted = flow.binding !== undefined || flow.expressionPlan === undefined ? undefined : guardedBinding(flow.expressionPlan, names, context, (scope) => lowering.value(value, scope), true);
    if (flow.binding !== undefined) context.usesInputStatus = true;
    const computed = (context.definition.declarations ?? []).some(declaration => declaration.kind === "computed" && declaration.name === flow.binding?.name);
    const computedStatus = context.availability.get(flow.binding?.name ?? "") ?? (computed ? names.template.code.get(flow.binding!.name)?.replace(/\.get\(\)$/, ".status()") : undefined);
    const read = flow.binding === undefined ? lowering.value(value, names.template)
      : Object.hasOwn(context.definition.contract.props, flow.binding.name)
        ? `inputStatus(${quote(flow.binding.name)}, ${flow.binding.handlesError})`
        : computedStatus !== undefined ? `requireInputStatus(${computedStatus}, ${flow.binding.handlesError})`
        : `requireInputStatus((${lowering.value(value, names.template)}) === undefined ? UNRESOLVED_INPUT : READY_INPUT, ${flow.binding.handlesError})`;
    const values = accepted === undefined ? `[${read}]` : `(${accepted}.ready ? [${accepted}.value] : [])`;
    return `<template v-for=${bound(`${alias} in ${values}`)}>${renderNode(body, withLocal(names, [[flow.alias, flow.aliasType === undefined ? typeOf(value, names.template) : present(flow.aliasType), alias, flow.binding === undefined ? referenceType(value, names.template) : undefined]]), context)}</template>`;
  }
  if (flow?.kind === "match") {
    if (node.name !== "template") return renderElement(elementMatchRoot(node), names, context, false);
    const value = flow.expr === undefined ? undefined : ast(flow.expressionPlan, flow.expr);
    const alias = flow.alias === undefined ? undefined : localIdentifier(flow.alias, context);
    const local = flow.alias === undefined ? names : withLocal(names, [[flow.alias, value === undefined ? UNKNOWN : typeOf(value, names.template), alias, value === undefined ? undefined : referenceType(value, names.template)]]);
    const arms = node.children
      .filter((child): child is ElementNode => child.kind === "element" && (child.flow?.kind === "when" || child.flow?.kind === "else"))
      .map((arm, index) => {
        const { flow: armFlow, ...armBody } = arm;
        const when = armFlow?.kind === "when" ? armFlow : undefined;
        const testNode = when === undefined ? undefined : ast(when.testPlan, when.test);
        const test = testNode === undefined ? undefined :
          (when?.testPlan === undefined || !mayProduceInvalidResult(when.testPlan.ast, local.script) ? undefined : guardedBinding(when.testPlan, local, context, (scope) => lowering.condition(testNode, scope)))
          ?? lowering.condition(testNode, local.template);
        const directive = test === undefined ? "v-else" : `${index === 0 ? "v-if" : "v-else-if"}=${bound(test)}`;
        return wrap(armBody, [directive], local, context);
      }).join("\n");
    const inner = arms;
    if (value === undefined) return inner;
    const accepted = flow.expressionPlan === undefined ? undefined : guardedBinding(flow.expressionPlan, names, context, (scope) => lowering.value(value, scope), true);
    const values = accepted === undefined ? `[${lowering.value(value, names.template)}]` : `(${accepted}.ready ? [${accepted}.value] : [])`;
    return `<template v-for=${bound(`${alias} in ${values}`)}>${inner}</template>`;
  }
  if (flow?.kind === "if") {
    const { flow: _flow, ...body } = node;
    const test = ast(flow.testPlan, flow.test);
    const guarded = flow.testPlan === undefined || !mayProduceInvalidResult(flow.testPlan.ast, names.script) ? undefined : guardedBinding(flow.testPlan, names, context, (scope) => lowering.condition(test, scope));
    return wrap(body, [`v-if=${bound(guarded ?? lowering.condition(test, names.template))}`], names, context);
  }
  return renderElement(node, names, context, false);
}

/** A structural directive on its element, or on a `<template>` when the element is one itself. */
function wrap(node: ElementNode, directives: readonly string[], names: Names, context: Context): string {
  if (node.name === "template" || node.flow !== undefined) {
    return `<template ${directives.join(" ")}>${renderNode(node, names, context)}</template>`;
  }
  return renderElement(node, names, context, false, directives);
}

function renderElement(node: ElementNode, names: Names, context: Context, isRoot: boolean, directives: readonly string[] = []): string {
  const { lowering } = context;
  const component = isComponentTag(node.name);
  const name = component ? componentName(node.name) : node.name;
  if (component) context.imports.add(node.name);
  const literals: string[] = [];
  const attributes: string[] = [];
  const namespacedAttributes: string[] = [];
  const retainedAttributes: string[] = [];
  const nativeControl = !component && ["input", "textarea", "select"].includes(node.name);
  const authoredDefault = (bindingName: "value" | "checked"): string => {
    if (bindingName === "checked") {
      return `defaultChecked: ${node.attributes.some((attribute) => attribute.kind === "literal" && attribute.name === "checked")}`;
    }
    const literal = node.attributes.find((attribute) => attribute.kind === "literal" && attribute.name === "value");
    const initial = node.name === "textarea" && node.children.every((child) => child.kind === "text" && child.expressionPlan === undefined && child.segments === undefined)
      ? node.children.map((child) => child.kind === "text" ? child.value : "").join("")
      : literal?.kind === "literal" ? literal.value : "";
    return `defaultValue: ${quote(initial)}`;
  };
  const twoWayControl = nativeControl && node.attributes.some((attribute) =>
    attribute.kind === "attribute" && attribute.twoWay === true && ["value", "checked"].includes(attribute.name));
  if (nativeControl) {
    if (twoWayControl || isRoot && context.model) context.usesHydrationControl = true;
    else {
      const controlling = node.attributes.find((attribute) =>
        attribute.kind === "property" &&
        (attribute.name === "value" || attribute.name === "checked"));
      if (controlling?.kind === "property") {
        context.usesHydrationControl = true;
        const value = lowering.value(ast(controlling.expressionPlan, controlling.expression), names.template);
        attributes.push(`v-bind-control=${bound(`{ tag: ${quote(node.name)}, name: ${quote(controlling.name)}, value: ${value}, nativeProperty: true, ${authoredDefault(controlling.name as "value" | "checked")} }`)}`);
      }
    }
  }
  const classes: string[] = [];
  const keyedClasses = node.attributes.some(attribute => attribute.kind === "attribute" && (attribute.target === "class" || !component && attribute.target === undefined && attribute.name === "class" && !attribute.twoWay));
  const literalClass = node.attributes.find(attribute => attribute.kind === "literal" && attribute.name === "class");
  const styles: string[] = [];
  const bindingInputs: string[] = [];
  const attributeInputs: string[] = [];
  const inputSnapshots: { readonly name: string; readonly source: string }[] = [];
  const reflected = isRoot && !component
    ? Object.entries(context.definition.contract.props).map(([propName]) => {
      const attributeName = propAttribute(context.definition.contract.tag, propName);
      const existing = node.attributes.find((attribute) =>
        (attribute.kind === "attribute" || attribute.kind === "literal") && attribute.name === attributeName);
      return { propName, attributeName, existing };
    })
    : [];
  const reflectedNames = new Set(reflected.map(({ attributeName }) => attributeName));
  const forwards = node.attributes.some(attribute => attribute.kind === "forward");
  const componentStyle = component && node.attributes.some(attribute => attribute.kind === "attribute" && attribute.target === "style");
  if (componentStyle) context.usesStyle = true;
  const declaredStyle = component && Object.hasOwn(context.propContractsByTag?.get(node.name) ?? {}, "style");
  const preservedStyle = component && (forwards || node.attributes.some(write => write.name === "style" || write.kind === "attribute" && write.target === "style"));
  if (preservedStyle) context.usesPreservedProps = true;
  const orderedStyles = forwards && !component && node.attributes.some(attribute => attribute.kind === "attribute" && attribute.target === "style");
  let orderedStyleValue = "{}";
  const htmlInputs = component && (forwards || componentStyle) && Object.keys(context.propContractsByTag?.get(node.name) ?? {}).length > 0
    ? invocationSchema(context.propContractsByTag!.get(node.name)!) : undefined;
  if (htmlInputs !== undefined) context.usesHtmlInputs = true;
  const ordered: string[] = [];
  let content: string | undefined;
  for (const attribute of node.attributes) {
    if (attribute.kind === "forward") {
      if (keyedClasses) classes.push(`[null, $attrs.class == null ? Symbol.for('html-next.no-attribute') : $attrs.class]`);
      const omitted = [...keyedClasses ? ["class"] : [], ...orderedStyles ? ["style"] : []];
      const native = context.modulePreparation ? "nativeAttrs(moduleBindings.attributes($attrs))" : "nativeAttrs($attrs)";
      if (orderedStyles) orderedStyleValue = `(Object.hasOwn(forwardedAttributes(${native}), "style") ? (normalizeStyle([${native}.style]) as CSSProperties) : ${orderedStyleValue})`;
      const forwarded = `forwardedAttributes(${native}${omitted.length === 0 ? "" : `, ${JSON.stringify(omitted)}`})`;
      ordered.push(`...${htmlInputs === undefined ? forwarded : `htmlAttributeInputs(${forwarded}, ${htmlInputs})`}`);
      continue;
    }
    if (componentStyle && isStyleWrite(attribute)) continue;
    if (forwards && attribute.kind === "literal" && node.attributes.some(binding => binding.kind === "attribute" && binding.target === undefined && binding.name === attribute.name)) continue;
    if (preservedStyle && attribute.kind === "literal" && attribute.name === "style") {
      const contract = context.propContractsByTag?.get(node.name)?.style;
      const parsed = contract === undefined ? undefined : parseTypedValue(attribute.value, contract.type, "$", "html");
      ordered.push(`style: ${parsed?.ok ? JSON.stringify(parsed.value) : quote(attribute.value)}`);
      continue;
    }
    if (orderedStyles && attribute.kind === "literal" && attribute.name === "style") {
      orderedStyleValue = `(normalizeStyle([${quote(attribute.value)}]) as CSSProperties)`;
      continue;
    }
    if (forwards && keyedClasses && attribute.kind === "literal" && attribute.name === "class") { classes.push(`[null, ${quote(attribute.value)}]`); continue; }
    if (forwards && attribute.kind === "literal" && !(keyedClasses && attribute.name === "class")) {
      const contracts = component ? context.propContractsByTag?.get(node.name) : undefined;
      const prop = Object.keys(contracts ?? {}).find(name => asciiLowerCase(name) === attribute.name || kebabCase(name) === attribute.name);
      const parsed = prop === undefined ? undefined : parseTypedValue(attribute.value, contracts![prop]!.type, "$", "html");
      ordered.push(`${objectKey(prop ?? (Object.hasOwn(Object.prototype, attribute.name) ? attribute.name === "__proto__" ? "__Proto__" : attribute.name[0]!.toUpperCase() + attribute.name.slice(1) : svgAttributeName(attribute.name)))}: ${parsed?.ok ? JSON.stringify(parsed.value) : quote(attribute.value)}`);
      continue;
    }
    if (!component && attribute.kind === "attribute" && !attribute.twoWay && (attribute.target === "class" || attribute.target === undefined && attribute.name === "class")) {
      const value = attribute.expressionPlan!.ast;
      classes.push(`[${attribute.target === "class" ? quote(attribute.name) : "null"}, ${attribute.target === "class" ? lowering.condition(value, names.template) : lowering.attribute(value, names.template, "class")}]`);
      continue;
    }
    if (attribute.kind === "literal") {
      if (keyedClasses && attribute.name === "class") continue;
      if (!component && attributeNamespace(attribute.name) !== undefined) {
        namespacedAttributes.push(namespacedAttributeSource(attribute.name, quote(attribute.value)));
        continue;
      }
      const propertyOwnsControl = nativeControl && ["value", "checked"].includes(attribute.name) &&
        node.attributes.some((candidate) => candidate.kind === "property" && candidate.name === attribute.name);
      const typed = component ? literalPropBinding(attribute.name, attribute.value, context.propContractsByTag?.get(node.name)) : undefined;
      if (typed !== undefined) literals.push(typed);
      else if (nativeControl && ["value", "checked"].includes(attribute.name) && !propertyOwnsControl && !reflectedNames.has(attribute.name)) literals.push(`:${attribute.name}.attr=${bound(quote(attribute.value))}`);
      else if (attribute.name === "__proto__") attributeInputs.push(`${objectKey(component ? "__Proto__" : attribute.name)}: ${quote(attribute.value)}`);
      else if (!reflectedNames.has(attribute.name) && !propertyOwnsControl) literals.push(`${attribute.name}=${attributeValue(attribute.value)}`);
    } else if (attribute.kind === "attribute" && reflectedNames.has(attribute.name) && attribute.twoWay !== true) {
      // The runtime's prop reflection is the final writer for this data-* attribute.
      continue;
    } else if (attribute.kind === "directive") {
      const plan = attribute.expressionPlan;
      if (attribute.name === "html") {
        const guarded = plan === undefined ? undefined : guardedBinding(plan, names, context, (scope) => lowering.text(plan.ast, scope));
        const value = guarded ?? lowering.text(ast(plan, attribute.expression), names.template);
        context.usesHtml = true;
        content = `<SanitizedHtml :value=${bound(`(${value}) ?? ''`)}${context.owner === undefined ? "" : ` owner=${attributeValue(context.owner)}`} />`;
      } else {
        ast(plan, attribute.expression);
        content = renderNode({ kind: "text", value: "", expressionPlan: plan! }, names, context);
      }
    } else if (attribute.kind === "property") {
      const value = ast(attribute.expressionPlan, attribute.expression);
      const type = typeOf(value, names.template);
      // DOM property types are narrower than an absent or untyped HTML Next value.
      const code = lowering.value(value, names.template);
      const guarded = attribute.expressionPlan === undefined ? undefined : guardedBinding(attribute.expressionPlan, names, context, (scope) => lowering.value(value, scope));
      const nativeProperty = nativeControl && ["value", "checked"].includes(attribute.name);
      if (!nativeProperty) attributes.push(`:${attribute.name}.prop=${bound(guarded ?? (type.nullable || category(type.type) === "unknown" ? `${code} as any` : code))}`);
    } else if (attribute.target === "class") {
      const value = ast(attribute.expressionPlan, attribute.expression);
      const guarded = attribute.expressionPlan === undefined ? undefined : guardedBinding(attribute.expressionPlan, names, context, (scope) => lowering.condition(value, scope));
      classes.push(`{ kind: "class", name: ${quote(attribute.name)}, read: () => ${guarded === undefined ? lowering.condition(value, names.template) : `${guarded} ?? Symbol.for("html-next.invalid-result")`} }`);
    } else if (attribute.target === "style") {
      const value = ast(attribute.expressionPlan, attribute.expression);
      const code = lowering.text(value, names.template);
      const guarded = attribute.expressionPlan === undefined ? undefined : guardedBinding(attribute.expressionPlan, names, context, (scope) => lowering.text(value, scope));
      // Vue types a style value as never null. A number is the text the DOM stores, and TypeScript
      // reads `?? undefined` after arithmetic as dead code.
      const styleType = typeOf(value, names.template);
      const property = `${quote(attribute.name)}: ${guarded ?? (!styleType.nullable ? code : category(styleType.type) === "number" ? `(${code})?.toString()` : `(${code} ?? undefined)`)}`;
      if (orderedStyles) orderedStyleValue = `{ ...(${orderedStyleValue}), ${property} }`;
      else styles.push(property);
    } else if (attribute.twoWay === true && attribute.writablePath !== undefined) {
      const writable = writableTarget(attribute.writablePath, names.template, lowering);
      const available = attribute.writablePath.slice(0, -1).map((_, index) => `${writableTarget(attribute.writablePath!.slice(0, index + 1), names.template, lowering)} != null && `).join("");
      if (nativeControl && ["value", "checked"].includes(attribute.name)) {
        const event = node.name === "select" || node.name === "input" && attribute.name === "checked" ||
          node.name === "input" && node.attributes.some((entry) => entry.kind === "literal" && entry.name === "type" && ["checkbox", "radio", "file"].includes(entry.value))
          ? "change" : "input";
        const control = "($event.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)";
        // An emptied control's null reverts the state to its declared value, which the control is not echoed.
        const revert = revertSource(context.definition, attribute.writablePath, (segment) => lowering.value(segment.expression, names.template));
        const read = revert === undefined ? `readBoundControl(${control}) as any` : `revertBoundControl(${control}, readBoundControl(${control}), ${revert}) as any`;
        const update = node.name === "input" && attribute.name === "checked"
          // Only an <input> binds checked, so the radio guard reads it as one.
          ? `(($event.currentTarget as HTMLInputElement).type !== 'radio' || ($event.currentTarget as HTMLInputElement).checked) && (${writable} = ${read})`
          : `${writable} = ${read}`;
        const value = ast(attribute.expressionPlan, attribute.expression);
        attributes.push(`v-bind-control=${bound(`{ tag: ${quote(node.name)}, name: ${quote(attribute.name as "value" | "checked")}, value: ${lowering.value(value, names.template)}, ${authoredDefault(attribute.name as "value" | "checked")} }`)}`);
        attributes.push(`@${event}=${bound(`${available}(${update})`)}`);
      } else {
        const value = ast(attribute.expressionPlan, attribute.expression);
        attributes.push(`:${svgAttributeName(attribute.name)}.attr=${bound(lowering.attribute(value, names.template, attribute.name))}`);
        const revert = revertSource(context.definition, attribute.writablePath, (segment) => lowering.value(segment.expression, names.template));
        const read = `((($event.currentTarget as Element & { value?: any }).value ?? ($event.currentTarget as Element).getAttribute('value')) as any)`;
        attributes.push(`@input=${bound(`${available}(${writable} = ${revert === undefined ? read : `(${read} ?? ${revert})`})`)}`);
      }
    } else if (isRoot && context.model && attribute.name === "value") {
      // The model supplies the root's value (below).
    } else {
      const plan = attribute.expressionPlan;
      const value = ast(plan, attribute.expression);
      const nativeAttribute = nativeControl && ["value", "checked"].includes(attribute.name);
      const attributeValueFor = (scope: Scope): string =>
        nativeAttribute && attribute.name === "checked" && category(typeOf(value, scope).type) === "boolean"
          ? `${lowering.condition(value, scope)} ? true : undefined`
          : lowering.attribute(value, scope, attribute.name);
      const propName = component ? Object.keys(context.propContractsByTag?.get(node.name) ?? {}).find(name =>
        asciiLowerCase(name) === attribute.name || kebabCase(name) === attribute.name) : undefined;
      const observed = context.observe(names.template);
      if (propName !== undefined && plan !== undefined && value.kind !== "id" && plan.dependencies.some(path => {
        const root = path.split(".")[0]!;
        return observed.code.get(root) !== names.template.code.get(root);
      })) {
        context.usesInputStatus = true; context.usesInputExpressions = true;
        const input = context.identifiers.take("boundInput", "Snapshot");
        const read = lowering.value(value, observed);
        inputSnapshots.push({ name: input, source: `evaluateInput(() => (${read}) as any, READY_INPUT)` });
        bindingInputs.push(`${quote(propName)}: () => ${input}`);
        attributes.push(`:${propName}=${bound(`${input}.value`)}`);
        continue;
      }
      const namespaced = !component && attributeNamespace(attribute.name) !== undefined;
      const fallback = node.attributes.find(binding => binding.kind === "literal" && binding.name === attribute.name);
      const initial = !forwards ? "null" : fallback?.kind === "literal" ? quote(fallback.value) : "Symbol.for('html-next.invalid-result')";
      const guarded = plan === undefined || namespaced ? undefined : guardedBinding(plan, names, context, (scope) =>
        component ? lowering.value(value, scope) : attributeValueFor(scope), false, initial);
      const adjusted = component ? attribute.name : svgAttributeName(attribute.name);
      if (propName !== undefined && value.kind === "id") {
        const read = names.template.code.get(value.name);
        const prop = Object.hasOwn(context.definition.contract.props, value.name) && (read === `checkedProps.${value.name}` || read === `checkedProps[${quote(value.name)}]`);
        const computed = (context.definition.declarations ?? []).some(declaration => declaration.kind === "computed" && declaration.name === value.name);
        const availability = observed.code.get(value.name) !== read ? context.availability.get(value.name) : undefined;
        if (prop || availability !== undefined || computed && read?.endsWith(".get()")) bindingInputs.push(`${quote(propName)}: () => ({ value: ${guarded ?? lowering.value(value, names.template)}, status: ${availability ?? (prop ? `inputStatus(${quote(value.name)}, true)` : read!.replace(/\.get\(\)$/, ".status()"))} })`);
      }
      const rendered = guarded ?? (component ? lowering.value(value, names.template) : attributeValueFor(names.template));
      if (namespaced) namespacedAttributes.push(namespacedAttributeSource(adjusted, rendered));
      else if (!component && !forwards && guarded === undefined && plan !== undefined && mayProduceInvalidResult(plan.ast, names.template)) {
        retainedAttributes.push(`[${quote(adjusted)}, ${rendered}${fallback?.kind === "literal" ? `, ${quote(fallback.value)}` : ""}]`);
      }
      else if (component && propName === undefined && (adjusted === "class" || adjusted === "style" || adjusted === "__proto__")) attributeInputs.push(`...(${rendered} == null ? {} : { ${objectKey(adjusted === "__proto__" && component ? "__Proto__" : adjusted)}: ${rendered} })`);
      else if (orderedStyles && attribute.name === "style") orderedStyleValue = `(${rendered} === Symbol.for('html-next.invalid-result') ? ${orderedStyleValue} : (normalizeStyle([${rendered}]) as CSSProperties))`;
      else if (forwards || declaredStyle && attribute.name === "style") ordered.push(guarded === undefined ? `${objectKey(adjusted === "__proto__" && component ? "__Proto__" : adjusted)}: ${rendered}` : `...(${rendered} === Symbol.for('html-next.invalid-result') ? {} : { ${objectKey(adjusted === "__proto__" && component ? "__Proto__" : adjusted)}: ${rendered} })`);
      else attributes.push(`:${adjusted}${nativeAttribute || adjusted !== attribute.name ? ".attr" : ""}=${bound(rendered)}`);
    }
  }
  if (componentStyle) {
    const rules = styleWriteRules(node.attributes, (attribute, fallback) => {
      const plan = attribute.expressionPlan!;
      const read = (scope: Scope) => attribute.target === "style" ? lowering.text(plan.ast, scope) : lowering.attribute(plan.ast, scope, "style");
      return guardedBinding(plan, names, context, read, false, fallback === undefined ? "Symbol.for('html-next.invalid-result')" : quote(fallback)) ?? read(names.template);
    }, context.modulePreparation ? "nativeAttrs(moduleBindings.attributes($attrs))" : "nativeAttrs($attrs)");
    const value = `styleText("", ${rules})`;
    ordered.push(htmlInputs === undefined ? `style: ${value}` : `...htmlAttributeInputs({ style: ${value} }, ${htmlInputs})`);
  }
  if (namespacedAttributes.length > 0) attributes.push(`v-namespaced-attributes=${bound(`[${namespacedAttributes.join(", ")}]`)}`);
  if (retainedAttributes.length > 0) attributes.push(`v-attribute-bindings=${bound(`[${retainedAttributes.join(", ")}]`)}`);
  const inputs = bindingInputs.length === 0 ? undefined : `[BINDING_INPUTS_PROP]: { ${bindingInputs.join(", ")} }`;
  // A delegated root's inputs join its consumer's attributes: Vue rejects a second object `v-bind`.
  if (forwards || isRoot || ordered.length > 0 || attributeInputs.length > 0 || inputs !== undefined) {
    const record = `{ ${[...isRoot ? [`...rootMetadata(${context.modulePreparation ? "moduleBindings.attributes($attrs)" : "$attrs"})`] : [], ...ordered, ...attributeInputs, ...inputs === undefined ? [] : [inputs]].join(", ")} }`;
    const values = htmlInputs === undefined ? record : `invocationProps(${record}, ${htmlInputs})`;
    attributes.push(`v-bind=${bound(preservedStyle ? `preservePropInput(${values}, "style")` : values)}`);
  }
  if (classes.length > 0) {
    if (component) attributes.push(`:class=${bound(`${lowering.use("classText")}(${literalClass?.kind === "literal" ? quote(literalClass.value) : "undefined"}, [${classes.join(", ")}])`)}`);
    else {
      attributes.push(`v-class-bindings=${bound(`{ ${orderedAttributeWrites(node.attributes) ? "ordered: true, " : ""}base: ${forwards ? "undefined" : literalClass?.kind === "literal" ? quote(literalClass.value) : "undefined"}, scope: ${isRoot && context.hostClass ? quote(context.definition.contract.tag) : "undefined"}, bindings: [${classes.join(", ")}] }`)}`);
    }
  }
  if (orderedStyles) attributes.push(`:style=${bound(orderedStyleValue)}`);
  else if (styles.length > 0) attributes.push(`:style=${bound(`{ ${styles.join(", ")} }`)}`);
  for (const event of node.events ?? []) {
    const handler = context.handlers.get(event.handler);
    if (handler === undefined) fail("HT033", `Handler \`${event.handler}\` is not declared.`);
    // Vue evaluates action modifiers in source order and rewrites click.middle/right to a
    // different event type. HTML Next first checks every filter, then prevents/stops the
    // original event, regardless of modifier order. Keep only native listener options in Vue.
    if (event.modifiers.length > 0) {
      const options = event.modifiers.filter((modifier) => ["once", "capture", "passive"].includes(modifier));
      attributes.push(`@${event.name}${options.map((modifier) => `.${modifier}`).join("")}=${bound(`($event: Event) => runFilteredEvent($event, ${JSON.stringify(event.modifiers)}, ${handler})`)}`);
    } else {
      attributes.push(`@${event.name}${event.modifiers.map((modifier) => `.${modifier}`).join("")}=${attributeValue(handler)}`);
    }
  }
  if (node.ref !== undefined) {
    if (!context.refs.has(node.ref)) context.refs.set(node.ref, context.identifiers.take(`${node.ref}Element`, ""));
    // Keep Vue's template-ref namespace separate from authored state and props.
    attributes.push(`ref=${quote(context.refs.get(node.ref)!)}`);
  }
  if (isRoot) {
    const tag = context.definition.contract.tag;
    if (context.validityValues !== undefined) {
      attributes.push(`v-prop-validity=${bound(`{ contract: propValidityContract, values: ${context.validityValues} }`)}`);
    }
    for (const { propName, attributeName, existing } of reflected) {
      const value = /^[A-Za-z_$][\w$]*$/.test(propName) ? `checkedProps.${propName}` : `checkedProps[${quote(propName)}]`;
      const fallback = existing?.kind === "literal" ? quote(existing.value) : "undefined";
      const type = normalizeType(context.definition.contract.props[propName]!.type);
      const separator = type.kind === "separated-list" ? `, ${quote(type.separator === "space" ? " " : ", ")}` : "";
      attributes.push(`:${attributeName}=${bound(`reflectedProp(${quote(propName)}, ${quote(kebabCase(propName))}, ${value}, ${fallback}, ${existing?.kind === "attribute"}${separator})`)}`);
    }
    // Keep the Vue-facing modelValue/update:modelValue API, but use native control semantics below.
    if (context.model && nativeControl && !twoWayControl) {
        const event = node.name === "select" || node.name === "input" && node.attributes.some((entry) => entry.kind === "literal" && entry.name === "type" && ["checkbox", "radio", "file"].includes(entry.value))
          ? "change" : "input";
        const control = "($event.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)";
        attributes.push(`v-bind-control=${bound(`{ tag: ${quote(node.name)}, name: 'value', value: model, optionalValue: true, ${authoredDefault("value")} }`)}`);
        attributes.push(`@${event}=${bound(`model = readBoundControl(${control}) as any`)}`);
    }
    if (context.hostState) attributes.push(`:${stateAttribute(tag)}="hostState || undefined"`);
    if (context.root && node.ref === undefined) attributes.push(`ref=${quote(context.rootArmRef ?? "root")}`);
  }
  // A <template> without structural flow produces its content with no wrapper element.
  if (node.name === "template" && !isRoot) return content ?? renderChildren(node.children, names, context);
  // Every converted root bounds the styles of the components around it; the component's own
  // markup, and a delegated root, carry the attribute its styles test.
  const element = !component && node.name !== "template";
  if (isRoot && element) literals.push(VUE_ROOT_ATTRIBUTE);
  if (context.owner !== undefined && (element || isRoot && component)) literals.push(context.owner);
  // The styles' root is the root's tag, as a class; a component they select by tag carries its own.
  const styled = [
    ...(isRoot && context.hostClass ? [context.definition.contract.tag] : []),
    ...(component && context.styledComponents.has(node.name) ? [node.name] : []),
  ];
  if (styled.length > 0 && component) {
    attributes.push(`v-component-classes=${bound(JSON.stringify(styled))}`);
  } else if (styled.length > 0 && classes.length === 0) {
    const index = literals.findIndex((literal) => literal.startsWith("class="));
    if (index < 0) literals.unshift(`class=${attributeValue(styled.join(" "))}`);
    else literals[index] = `class="${styled.join(" ")} ${literals[index]!.slice('class="'.length)}`;
  }
  // An input snapshot reads the element's own loop and branch names, so the element's structural
  // directives move to a template around the snapshots, which then sit inside their scope.
  const outer = inputSnapshots.length > 0 ? directives : [];
  attributes.unshift(...(outer.length > 0 ? [] : directives), ...literals);
  const open = `<${name}${attributes.length === 0 ? "" : ` ${attributes.join(" ")}`}>`;
  if (!component && isVoidElement(node.name)) return open;
  const outerPreformatted = context.preformatted;
  context.preformatted ||= isPreformattedElement(node.name);
  const renderedChildren = content ?? (component ? renderProjection(node.children, names, context, node.name) : renderChildren(node.children, names, context));
  context.preformatted = outerPreformatted;
  const selectBinding = node.name === "select" && twoWayControl
    ? node.attributes.find((attribute) => attribute.kind === "attribute" && attribute.twoWay === true && attribute.name === "value")
    : undefined;
  const selectProperty = node.name === "select"
    ? node.attributes.find((attribute) => attribute.kind === "property" && attribute.name === "value")
    : undefined;
  const selectedValue = selectBinding?.kind === "attribute" && selectBinding.writablePath !== undefined
    ? lowering.value(ast(selectBinding.expressionPlan, selectBinding.expression), names.template)
    : selectProperty?.kind === "property"
      ? `String(${lowering.value(ast(selectProperty.expressionPlan, selectProperty.expression), names.template)})`
      : "model";
  const multipleBinding = node.name === "select"
    ? node.attributes.find((attribute) => attribute.name === "multiple")
    : undefined;
  const selectedMultiple = multipleBinding?.kind === "literal" ? "true"
    : multipleBinding?.kind === "attribute"
      ? lowering.condition(ast(multipleBinding.expressionPlan, multipleBinding.expression), names.template)
      : multipleBinding?.kind === "property"
        ? `Boolean(${lowering.value(ast(multipleBinding.expressionPlan, multipleBinding.expression), names.template)})`
        : "false";
  // SelectedOptions marks authored and slotted options for SSR without making Vue's
  // v-model the owner of the live control value.
  const children = node.name === "select" && (selectProperty !== undefined ||
    twoWayControl || isRoot && context.model)
    ? `<SelectedOptions :value=${bound(selectedValue)} :multiple=${bound(selectedMultiple)} :native-property=${bound(selectProperty !== undefined && !twoWayControl ? "true" : "false")}${isRoot && context.model && !twoWayControl && selectProperty === undefined ? " :optional-value=\"true\"" : ""}>${renderedChildren}</SelectedOptions>`
    : renderedChildren;
  // An empty component closes itself, as Vue's style guide has it.
  const markup = component && children === "" ? `${open.slice(0, -1)} />` : `${open}${children}</${name}>`;
  const snapshotted = inputSnapshots.reduceRight((body, input) => `<template v-for=${bound(`${input.name} in [${input.source}]`)}>${body}</template>`, markup);
  return outer.length === 0 ? snapshotted : `<template ${outer.join(" ")}>${snapshotted}</template>`;
}

function handlerSource(handler: HandlerDeclaration, name: string, names: Names, events: readonly EventDeclaration[], context: Context): string {
  const { lowering } = context;
  const lines: string[] = [];
  const local = withLocal(names, [["$$event", { type: { kind: "terminal", name: "event" }, nullable: false }, "event"]]);
  const element = (ref: string): string => {
    if (!context.refs.has(ref)) context.refs.set(ref, context.identifiers.take(`${ref}Element`, ""));
    return context.refs.get(ref)!;
  };
  for (const [index, step] of handler.steps.entries()) {
    const guard = step.guard === undefined ? "" : `if (${mayProduceInvalidResult(step.guard.ast, local.script)
      ? `${lowering.value(step.guard.ast, local.script)} !== Symbol.for("html-next.invalid-result") && ` : ""}${lowering.condition(step.guard.ast, local.script)}) `;
    if (step.kind === "set") {
      const nested = step.writablePath.length > 1;
      // Capture the existing owner before a checked setter closure; missing owners are not created.
      const destination = nested ? context.identifiers.take("destination", "Target") : "";
      if (nested) lines.push(`  ${guard}{ const ${destination} = ${writableTarget(step.writablePath.slice(0, -1), local.script, lowering, true)}; if (${destination} != null) {`);
      const target = nested ? writableTarget([destination, step.writablePath.at(-1)!], { ...local.script, code: new Map([...local.script.code, [destination, destination]]) }, lowering)
        : writableTarget(step.writablePath, local.script, lowering);
      const prefix = nested ? "" : guard;
      const value = lowering.value(step.value.ast, local.script);
      const mayBeInvalid = mayProduceInvalidResult(step.value.ast, local.script);
      const proven = !mayBeInvalid && provenWrite(step, context.definition);
      // A proven write is never null; any other null or undefined reverts to the declared value.
      const written = proven ? value : withRevert(value, step.value.ast,
        revertSource(context.definition, step.writablePath, (segment) => lowering.value(segment.expression, local.script)));
      const destinationCheck = proven ? undefined : refusing(handlerDestinationCheck(local.script.types.get(String(step.writablePath[0]))?.type,
        step.writablePath, 1, "value", local.script, lowering));
      if (destinationCheck === undefined && !mayBeInvalid) {
        lines.push(`  ${prefix}${(proven ? increment(step, context.definition, target) : undefined) ?? `${target} = ${written}`};`);
      } else {
        // A state's ref takes the write itself; a path below it is written through a setter.
        const to = /^[\w$]+\.value$/.test(target) ? target.slice(0, -".value".length) : `(next) => (${target} = next)`;
        lines.push(`  ${prefix}${lowering.use("write")}(${to}, ${written}${writeCheck(destinationCheck, context.definition, handler, step)});`);
      }
      if (nested) lines.push("  } }");
    } else if (step.kind === "dispatch") {
      const declaration = events.find((event) => event.name === step.event);
      if (declaration === undefined) fail("HT034", `Handler \`${handler.name}\` dispatches undeclared event \`${step.event}\`.`);
      const destination = step.target === undefined ? "" : `, ${element(step.target)}.value ?? []`;
      if (step.value !== undefined && mayProduceInvalidResult(step.value.ast, local.script)) {
        const detail = `detail${index}`;
        lines.push(`  ${guard}{ const ${detail}: any = ${lowering.value(step.value.ast, local.script)}; if (${detail} !== Symbol.for("html-next.invalid-result")) dispatch(${quote(step.event)}, ${detail}${destination}); }`);
      } else {
        const detail = step.value === undefined ? (step.target === undefined ? "" : ", undefined") : `, ${lowering.value(step.value.ast, local.script)}`;
        lines.push(`  ${guard}dispatch(${quote(step.event)}${detail}${destination});`);
      }
    } else if (step.kind === "focus") {
      lines.push(`  ${guard}${element(step.target)}.value?.focus();`);
    } else {
      lines.push(`  ${guard}(${element(step.target)}.value as HTMLInputElement | null)?.reportValidity?.();`);
    }
  }
  const parameter = lines.some((line) => /\bevent\b/.test(line)) ? "event: Event" : "";
  return [`function ${name}(${parameter}): void {`, ...lines, "}"].join("\n");
}

/** One `data-<tag>-state` token source per styled name: the bare name when truthy, and name=value. */
function stateTokens(name: string, scope: Scope, lowering: Lowering): string[] {
  const node: ExpressionNode = { kind: "id", name };
  const type = typeOf(node, scope);
  const code = lowering.value(node, scope);
  const kind = category(type.type);
  const keywords = type.type.kind === "keyword" ? [type.type.value]
    : type.type.kind === "union" && type.type.members.every((member) => member.kind === "keyword")
      ? type.type.members.map((member) => (member as { value: string }).value)
      : undefined;
  if (kind === "boolean") return [`${code} && ${quote(name)}`];
  if (keywords !== undefined && keywords.every((keyword) => keyword !== "" && encodeURIComponent(keyword) === keyword)) {
    return [`${code} && \`${name} ${name}=\${${code}}\``];
  }
  if (kind === "string" || kind === "number") {
    const value = kind === "string" ? `encodeURIComponent(${code})` : code;
    return [`${code} && ${quote(name)}`, type.nullable ? `${code} != null && \`${name}=\${${value}}\`` : `\`${name}=\${${value}}\``];
  }
  const value = lowering.value(node, scope);
  return [
    `${lowering.condition(node, scope)} && ${quote(name)}`,
    `(typeof ${value} === "string" || typeof ${value} === "number") && \`${name}=\${encodeURIComponent(String(${value}))}\``,
  ];
}

export interface VueConversionOptions {
  /** Opt into the existing binding module prepare/adopt protocol; the application owns its source revision. */
  readonly modulePreparation?: { readonly source: string };
  /** Resolve projected slot props from the receiving component, including names shadowing consumer state. */
  readonly slotsByTag?: ReadonlyMap<string, readonly SlotContract[]>;
  /** Type an invocation's literal props, as the live runtime parses its attributes. */
  readonly propContractsByTag?: ReadonlyMap<string, Readonly<Record<string, PropContract>>>;
  /** Original controller resource before the public converter relocates its module. */
  readonly controllerSpecifier?: string;
  /** Emit the live runtime's nested-component lowering bound for a graph that can exceed it. */
  readonly guardNestedDepth?: boolean;
  /** Public graph output can relocate components into nested source-mirrored directories. */
  readonly importSpecifier?: (tag: string) => string;
  readonly helperSpecifier?: (name: "attributes" | "host" | "html" | "control" | "props" | "requests" | "head" | "bindings" | "style") => string;
  /**
   * The linked graph's definitions, by tag. A `:state()` condition on another component resolves
   * against them, and the component's root carries the states their styles test on it.
   */
  readonly componentGraph?: ReadonlyMap<string, ComponentDefinition>;
  /** The states a `<context>` reader can read, from `publishedStates`; without it, every state is published. */
  readonly publishedStates?: ReadonlySet<string> | undefined;
}

export function generateVue(definition: ComponentDefinition, version: string, options: VueConversionOptions = {}): string {
  if (options.modulePreparation !== undefined && (definition.module === undefined || options.modulePreparation.source.trim() === "")) {
    throw new TypeError("Module preparation requires a component module and a nonempty source revision.");
  }
  definition = condenseWhitespace(definition);
  const { contract, template } = definition;
  const target = targetComponent(definition);
  const presetLowering = new Lowering("warnUnless");
  const generics = selectorGenerics(contract.props);
  const parameters = new Map(generics.map(({ from, parameter }) => [from, parameter]));
  const propType = (prop: (typeof target.props)[number]): string =>
    parameters.get(prop.name) ?? dependentPropTypeSource(prop.contract, parameters);
  const selectedNode = (prop: (typeof target.props)[number], values?: string): string =>
    prop.contract.select === undefined
      ? JSON.stringify(normalizeType(prop.contract.type))
      : `selectedPropNode(${contract.props[prop.contract.select.from] === undefined
        ? `${stateNames.get(states.find((state) => state.name === prop.contract.select!.from)!)}.value`
        : values === undefined ? `propInputs.value<unknown>(${quote(prop.contract.select.from)}, props[${quote(prop.contract.select.from)}], props[BINDING_INPUTS_PROP])` : `${values}[${quote(prop.contract.select.from)}]`}, ${JSON.stringify(prop.contract.select.options)})`;
  const declarations = definition.declarations ?? [];
  const states = declarations.filter((declaration): declaration is ReactiveDeclaration => declaration.kind === "state");
  const seeded = states.filter(state => state.initializer !== undefined);
  const hasStateSelected = target.props.some((prop) => prop.contract.select !== undefined &&
    contract.props[prop.contract.select.from] === undefined);
  const data = declarations.filter((declaration): declaration is DataDeclaration => declaration.kind === "data");
  const computedValues = declarations.filter((declaration): declaration is ReactiveDeclaration => declaration.kind === "computed");
  const contexts = declarations.filter((declaration) => declaration.kind === "context");
  const handlers = declarations.filter((declaration): declaration is HandlerDeclaration => declaration.kind === "handler");
  const events = declarations.filter((declaration): declaration is EventDeclaration => declaration.kind === "event");
  const arms = rootArms(template);
  if (template.flow !== undefined && arms === undefined && template.flow.kind !== "with" && !(template.flow.kind === "match" && template.name !== "template")) {
    fail("HT021", `A component root must always select exactly one native or delegated element.`);
  }

  // A native form-control root with a `value` prop exposes Vue's component v-model API.
  // Its underlying element uses the HTML Next native-control bridge, not Vue's v-model directive.
  const modelProp = ["input", "textarea", "select"].includes(template.name)
    ? target.props.find((prop) => prop.name === "value")
    : undefined;
  const identifiers = new Identifiers(target.props.map((prop) => prop.name));
  const lowering = new Lowering("warnUnless");
  const templateScope = { ...referenceContext(definition), code: new Map<string, string>(), types: new Map<string, Static>() };
  const script = { ...referenceContext(definition), code: new Map<string, string>(), types: new Map<string, Static>() };
  const names: Names = { template: templateScope, script };
  const define = (name: string, templateCode: string, scriptCode: string, type: Static): void => {
    templateScope.code.set(name, templateCode);
    script.code.set(name, scriptCode);
    templateScope.types.set(name, type);
    script.types.set(name, type);
  };
  for (const prop of target.props) {
    const identifier = /^[A-Za-z_$][\w$]*$/.test(prop.name);
    const read = prop === modelProp
      ? "(checkedProps.value.modelValue ?? checkedProps.value.value)"
      : identifier ? `checkedProps.value.${prop.name}` : `checkedProps.value[${quote(prop.name)}]`;
    const templateRead = prop === modelProp ? "(checkedProps.modelValue ?? checkedProps.value)"
      : identifier ? `checkedProps.${prop.name}` : `checkedProps[${quote(prop.name)}]`;
    const type = present(normalizeType(prop.contract.type));
    const nullable = propValueIsNullable(prop.contract) || prop === modelProp;
    define(prop.name, templateRead, read, { type: type.type, nullable, null: nullable });
  }
  const stateNames = new Map<ReactiveDeclaration, string>();
  for (const state of states) {
    const name = identifiers.take(state.name, "State");
    stateNames.set(state, name);
    const inferred = state.expression === undefined ? UNKNOWN : typeOf(state.expression.ast, script);
    const declaredNode = declarationTypeNode(state.type, state.shape);
    const declared = declaredNode === undefined ? undefined : present(declaredNode);
    // A declared type wins; an absent initial value keeps the state nullable.
    const initial = declared === undefined ? UNKNOWN : { type: declared.type, nullable: declared.nullable || inferred === UNKNOWN, null: (declared.null ?? false) || inferred === UNKNOWN };
    define(state.name, name, `${name}.value`, initial);
  }
  const dataNames = new Map<DataDeclaration, string>();
  for (const declaration of data) {
    const name = identifiers.take(declaration.name, "Data");
    dataNames.set(declaration, name);
    const payload = declaration.type === undefined ? UNKNOWN.type
      : declaration.type === "text" ? { kind: "terminal", name: "string" } as const
      : parseTypeExpression(declaration.type);
    define(declaration.name, name, `${name}.value`, { type: { kind: "object", open: false, fields: [
      { name: "pending", type: { kind: "terminal", name: "boolean" }, optional: false },
      { name: "value", type: { kind: "union", members: [payload, { kind: "terminal", name: "null" }] }, optional: false },
      { name: "error", type: UNKNOWN.type, optional: false },
      { name: "ok", type: { kind: "terminal", name: "boolean" }, optional: false },
    ] }, nullable: false });
  }
  const scriptNames = new Map<string, string>();
  for (const script of definition.scripts ?? []) {
    if (script.name === undefined) continue;
    const name = identifiers.take(script.name, "Script");
    scriptNames.set(script.name, name);
    define(script.name, name, `${name}.value`, { type: { kind: "object", open: false, fields: [
      { name: "pending", type: { kind: "terminal", name: "boolean" }, optional: false },
      { name: "ok", type: { kind: "terminal", name: "boolean" }, optional: false },
      { name: "error", type: UNKNOWN.type, optional: false },
    ] }, nullable: false });
  }
  for (const value of computedValues) {
    const name = identifiers.take(value.name, "Computed");
    stateNames.set(value, name);
    const inferred = value.expression === undefined ? UNKNOWN : typeOf(value.expression.ast, script);
    define(value.name, `${name}.get()`, `${name}.get()`, { ...inferred, nullable: true, null: true });
  }
  const contextNames = new Map(contexts.map((declaration) => [declaration, identifiers.take(declaration.as ?? declaration.name, "Context")]));
  for (const declaration of contexts) {
    const name = contextNames.get(declaration)!;
    define(declaration.as ?? declaration.name, name, `${name}.value`, UNKNOWN);
  }
  // A slot's `as` list (components#columns-as-markup): read-only, like a context.
  const childLists = Object.entries(contract.slots ?? {}).flatMap(([slot, declared]) => declared.accepts === undefined || declared.as === undefined ? [] : [{
    slot, accepts: declared.accepts, as: declared.as, name: identifiers.take(declared.as, "List"), nodes: identifiers.take(`${declared.as}Nodes`, ""),
    type: childListType(declared.accepts, options.componentGraph),
  }]);
  for (const list of childLists) define(list.as, list.name, `${list.name}.value`, list.type);
  const accepted = [...options.componentGraph?.values() ?? []].some(other => Object.values(other.contract.slots ?? {}).some(slot => slot.as !== undefined && slot.accepts?.includes(contract.tag)));
  const sharedSlots = new Set(repeatedSlotNames(definition));
  if (accepted) for (const name of [...Object.keys(contract.slots ?? {}), ...(definition.slots ?? []).map(slot => slot.name ?? "")]) sharedSlots.add(name);
  for (const list of childLists) sharedSlots.delete(list.slot);
  for (const name of sharedSlots) if (Object.keys(contract.slots?.[name]?.props ?? {}).length > 0 ||
    definition.slots?.some(slot => (slot.name ?? "") === name && (slot.props?.length ?? 0) > 0)) sharedSlots.delete(name);
  const plainSlots = sharedSlots.size === 0 ? undefined : { state: identifiers.take("plainSlots", ""), names: sharedSlots };
  const handlerNames = new Map(handlers.map((handler) => [handler.name, identifiers.take(handler.name, "Handler")]));

  const selectorStateNames = new Set(target.props.flatMap((prop) => {
    const source = prop.contract.select?.from;
    return source !== undefined && contract.props[source] === undefined ? [source] : [];
  }));
  const selectorPropNames = new Set(target.props.flatMap((prop) => {
    const source = prop.contract.select?.from;
    return source !== undefined && contract.props[source] !== undefined ? [source] : [];
  }));
  const validityValues = target.props.length === 0 ? undefined : [
    "{ ...props",
    ...[...selectorPropNames].map((name) => `, ${propKey(name)}: checkedProps[${quote(name)}]`),
    ...[...selectorStateNames].map((name) => {
      const state = states.find((candidate) => candidate.name === name)!;
      return `, ${propKey(name)}: ${stateNames.get(state)}`;
    }),
    " }",
  ].join("");

  const styles = compileComponentStylesForVue(definition.css, definition, undefined, options.componentGraph);
  const preset = presetSource(definition, options.componentGraph, presetLowering, styles.owner, states, script);
  const presetScopeName = preset?.states.length ? identifiers.take("presetScope", "") : undefined;
  const hostStateNames = componentStateNames(definition, options.componentGraph);
  const controlled = (definition.module ?? definition.controller) !== undefined;
  const dispatches = events.length > 0 || controlled;
  const headed = declaresHead(definition);
  const needsRoot = dispatches || arms !== undefined || definition.lifecycle !== undefined || headed || accepted;
  const availability = new Map([...seeded.map(state => [state.name, `declarationStatus(${quote(state.name)})`] as const),
    ...contexts.map(context => [context.as ?? context.name, `declarationStatus(${quote(context.as ?? context.name)})`] as const)]);
  const context: Context = {
    modulePreparation: options.modulePreparation !== undefined,
    availability,
    definition,
    observe: source => inputScope(source, (name, read) => read !== templateScope.code.get(name) ? undefined
      : Object.hasOwn(contract.props, name) ? `inputStatus(${quote(name)}, true)`
        : availability.get(name) ?? (computedValues.some(value => value.name === name) ? read.replace(/\.get\(\)$/, ".status()") : undefined)),
    ...(options.slotsByTag === undefined ? {} : { slotsByTag: options.slotsByTag }),
    ...(options.propContractsByTag === undefined ? {} : { propContractsByTag: options.propContractsByTag }),
    ...(options.componentGraph === undefined ? {} : { componentGraph: options.componentGraph }),
    childNodes: new Map(childLists.map((list) => [list.slot, list.nodes])),
    childLists: new Set(childLists.map((list) => list.as)),
    plainSlots,
    outletProps: [],
    lowering,
    imports: new Set(),
    refs: new Map(),
    identifiers,
    handlers: handlerNames,
    root: needsRoot,
    ...(arms === undefined ? {} : { rootArmRef: "@html-next/root" }),
    hostState: hostStateNames.length > 0,
    hostClass: styles.components !== undefined,
    ...(styles.owner === undefined ? {} : { owner: styles.owner }),
    styledComponents: new Set(styles.components ?? []),
    model: modelProp !== undefined,
    ...(validityValues === undefined ? {} : { validityValues }),
    guarded: [],
    globals: new Set(script.code.keys()),
    usesHtml: false,
    usesHydrationControl: false,
    usesKeyedBoundary: false,
    usesRetainedInlineText: false,
    preformatted: false,
  };
  // A root `$with` always renders one element. Keep its alias reactive in setup instead of
  // adding a v-for fragment around the component's native root.
  const rootWith = template.flow?.kind === "with" ? template.flow : undefined;
  const rootWithValue = rootWith === undefined ? undefined : ast(rootWith.expressionPlan, rootWith.expr);
  const rootWithName = rootWith === undefined ? undefined : identifiers.take("rootWith", "");
  if (rootWith?.binding !== undefined) context.usesInputStatus = true;
  const rootNames: Names = rootWith === undefined ? names : (() => {
    const local = withLocal(names, [[rootWith.alias, rootWith.aliasType === undefined ? typeOf(rootWithValue!, names.template) : present(rootWith.aliasType), undefined, rootWith.binding === undefined ? referenceType(rootWithValue!, names.template) : undefined]]);
    return {
      ...local,
      template: { ...local.template, code: new Map([...local.template.code, [rootWith.alias, rootWithName!] as const]) },
      script: { ...local.script, code: new Map([...local.script.code, [rootWith.alias, `${rootWithName}.value`] as const]) },
    };
  })();
  // A root `$match` is a v-if chain of native roots, which Vue treats as a single root.
  const rootMarkup = arms !== undefined
    ? arms.map((arm, index) => {
      const flow = arm.flow!;
      const test = flow.kind === "when" ? ast(flow.testPlan, flow.test) : undefined;
      const guarded = flow.kind === "when" && flow.testPlan !== undefined && mayProduceInvalidResult(flow.testPlan.ast, names.script)
        ? guardedBinding(flow.testPlan, names, context, (scope) => lowering.condition(test!, scope)) : undefined;
      const directive = flow.kind === "when"
        ? `${index === 0 ? "v-if" : "v-else-if"}=${bound(guarded ?? lowering.condition(test!, names.template))}`
        : "v-else";
      return renderElement(arm, names, context, true, [directive]);
    }).join("\n")
    : renderElement(elementMatchRoot(template), rootNames, context, true);
  // A delegated component checks its own selected native root during setup.
  const hydrationRoot = (element: ElementNode): string => options.componentGraph?.has(element.name) === true ? "null" : quote(element.name);
  const hydrationExpectedTag = arms === undefined ? hydrationRoot(elementMatchRoot(template))
    : arms.reduceRight((fallback, arm) => {
      const flow = arm.flow!;
      if (flow.kind === "else") return hydrationRoot(arm);
      if (flow.kind !== "when") fail("HT018", `A root $match child in <${contract.tag}> must be a $when or $else arm.`);
      const test = lowering.condition(ast(flow.testPlan, flow.test), names.script);
      return `(${test}) ? ${hydrationRoot(arm)} : (${fallback})`;
    }, "undefined");
  const hydrationInstanceName = identifiers.take("hydrationInstance", "");
  const nestedDepthName = options.guardNestedDepth ? identifiers.take("nestedDepth", "") : undefined;
  const nestedDepthLimit = nestedDepthName === undefined ? undefined : definitionMayInvokeComponents(definition) ? 32 : 33;
  const rootArmRefs = arms === undefined ? [] : [...new Set(arms.map((arm) => arm.ref ?? context.rootArmRef!))];
  const unnamedRootRef = rootArmRefs.includes(context.rootArmRef ?? "")
    ? identifiers.take("rootArmElement", "") : undefined;
  const rootValues = rootArmRefs.map((name) => name === context.rootArmRef ? unnamedRootRef! : context.refs.get(name)!);
  const reflectsProps = rootMarkup.includes("reflectedProp(");
  // Runtime declarations deliberately use `type: null`: Vue's Boolean casting and type warnings
  // would otherwise change HTML Next's absent/bare-attribute and diagnostic semantics. Every
  // declared optional prop has a default (authored or null), so its resolved type excludes undefined.
  // The separate optional modelValue has no default and retains undefined.
  const optionalType = (source: string, required: boolean): string => required ? source
    : `${source.includes(" extends ") ? `(${source})` : source} | undefined`;
  const propDefinitions = target.props.map((prop) =>
    `  ${propKey(prop.name)}: { type: null as unknown as PropType<${propType(prop)}> },`);
  if (target.props.length > 0) propDefinitions.push("  [BINDING_INPUTS_PROP]: { type: null as unknown as PropType<InputBindings> },");
  if (modelProp !== undefined) propDefinitions.push(`  modelValue: { type: null as unknown as PropType<${optionalType(propType(modelProp), false)}> },`);
  // Each request is a function prop that answers it, and an event form (`@mention-query`) that hears it.
  const requestPropDefinitions = target.requests.flatMap((request) => [
    `  ${propKey(request.propName)}: { type: null as unknown as PropType<${responderType(request)} | null>, default: null },`,
    `  ${propKey(request.callbackName)}: { type: null as unknown as PropType<(${requestListenerType(request)}) | null>, default: null },`,
  ]);
  const checkedPropSources = propInputOrder(target.props).map((prop) => {
    const type = prop.contract.select === undefined
      ? parameters.get(prop.name) ?? (prop.contract.values === undefined ? typeSource(prop.contract.type)
        : prop.contract.values.map((value) => JSON.stringify(value)).join(" | "))
      : propType(prop);
    const valueType = propValueIsNullable(prop.contract) ? optionalType(type, false) : `NonNullable<${type}>`;
    const value = `propInputs.value<${valueType}>(${quote(prop.name)}, props[${quote(prop.name)}], props[BINDING_INPUTS_PROP])`;
    return hasStateSelected ? `  get ${propKey(prop.name)}() { return ${value}; },`
      : `  ${propKey(prop.name)}: ${value},`;
  });
  if (modelProp !== undefined) checkedPropSources.push(
    `  modelValue: checkedProp<${propType(modelProp)}>(props.modelValue, ${selectedNode(modelProp)}, false, "modelValue", acceptedProps),`);
  // An event whose detail reports a prop's new value (query-change's { query }, open and close's
  // { open }) also updates that prop, so Vue consumers can write v-model:query and v-model:open.
  const modeled = target.props.filter((prop) => prop !== modelProp && events.some((event) => {
    const detail = declarationTypeNode(event.type, event.shape)!;
    return detail.kind === "object" && detail.fields.some((field) => field.name === prop.name);
  }));
  const emits = [
    ...modeled.map((prop) => `  ${quote(`update:${prop.name}`)}: [value: ${typeSource(prop.contract.type)}];`),
    ...(modelProp === undefined ? [] : [`  "update:modelValue": [value: ${modelProp.contract.select === undefined ? "string" : propType(modelProp)}];`]),
    ...events.map((event) => `  ${quote(event.name)}: [event: CustomEvent<${typeScriptType(declarationTypeNode(event.type, event.shape)!)}>];`),
  ];
  const handlerSources = handlers.map((handler) => handlerSource(handler, handlerNames.get(handler.name)!, names, events, context));

  // One check per distinct declared detail type, named once and shared by the events that declare it.
  const checkSources: string[] = [];
  const checkNames = new Map<EventDeclaration, string>();
  const checksBySource = new Map<string, string>();
  for (const event of events) {
    const type = declarationTypeNode(event.type, event.shape)!;
    // A scalar detail uses the host's named predicate; other types get one generated check each.
    const named = WRITE_PREDICATES[typeCheck(type, "value")];
    if (named !== undefined) {
      checkNames.set(event, named);
      continue;
    }
    const source = typeCheck(type, "detail");
    let name = checksBySource.get(source);
    if (name === undefined) {
      name = identifiers.take(`is${pascal(event.name)}Detail`, "Check");
      checksBySource.set(source, name);
      checkSources.push(`const ${name} = (detail: unknown): boolean => ${source};`);
    }
    checkNames.set(event, name);
  }
  // createDispatch already dispatches a bubbling, composed, uncancelable event; only an event that
  // differs from that needs to declare its own init.
  const declared = events.filter((event) => !(event.bubbles && event.composed && !event.cancelable));
  const dispatchSource = events.length === 0 ? "const dispatch = createDispatch(root);" : [
    "const dispatch = createDispatch(root, emit as (name: string, detail: unknown) => void, {",
    ...(declared.length === 0 ? [] : [
      `  declared: ${JSON.stringify(Object.fromEntries(declared.map((event) => [event.name, { bubbles: event.bubbles, composed: event.composed, cancelable: event.cancelable }])))},`,
    ]),
    "  checks: {",
    ...events.map((event) => `    ${propKey(event.name)}: ${checkNames.get(event)},`),
    "  },",
    ...(modeled.length === 0 ? [] : [`  modeled: [${modeled.map((prop) => quote(prop.name)).join(", ")}],`]),
    "});",
  ].join("\n");
  const stateSource = (declaration: ReactiveDeclaration): string => {
    const name = stateNames.get(declaration)!;
    const initial = declaration.expression === undefined ? "null" : lowering.value(declaration.expression.ast, uncheckedReferences(script));
    if (declaration.kind === "computed" || declaration.initializer !== undefined) {
      const observed = inputScope(script, (name, read) => Object.hasOwn(contract.props, name) ? `propInputs.status(${quote(name)})`
        : availability.get(name) ?? (computedValues.some(value => value.name === name) ? read.replace(/\.get\(\)$/, ".status()")
          : states.some(state => state.name === name) || contexts.some(context => (context.as ?? context.name) === name)
            ? `((${read}) === undefined ? UNRESOLVED_INPUT : READY_INPUT)` : undefined));
      if (declaration.initializer !== undefined) {
        const expression = lowering.value(declaration.initializer.ast, observed);
        const node = declarationTypeNode(declaration.type, declaration.shape);
        const accepts = node === undefined ? "true" : destinationTypeCheck(node, "next");
        const prepared = presetScopeName !== undefined && preset?.states.includes(declaration)
          ? `, preparedPresetSeed(${presetScopeName}, ${quote(declaration.name)})` : "";
        return `const ${name} = initializedState<${node === undefined ? "unknown" : typeScript(present(node))}>(() => evaluateInput(() => { return ${expression}; }), (next: unknown) => ${accepts}, copyStateSeed, () => ${lowering.use("warnUnless")}(false, ${quote(`initializer:${declaration.name}`)}, ${quote(`State \`${declaration.name}\` does not satisfy its declared type.`)})${prepared});`;
      }
      const expression = declaration.expression === undefined ? "undefined" : lowering.value(declaration.expression.ast, observed);
      const retains = declaration.expression !== undefined && mayProduceInvalidResult(declaration.expression.ast, script);
      const make = `(read) => { const value = cycleCheckedComputed(read); return { get: () => value.value }; }`;
      const type = typeScript(script.types.get(declaration.name)!);
      if (retains) return `let ${name}Previous: ${type} = null;\nconst ${name}: ReturnType<typeof inputComputed<${type}>> = inputComputed<${type}>(() => { return ${expression} as any; }, ${make}, next => ${lowering.use("acceptsBindingResult")}(next) ? (${name}Previous = next) : ${name}Previous);`;
      return `const ${name}: ReturnType<typeof inputComputed<${type}>> = inputComputed<${type}>(() => ${expression} as any, ${make});`;
    }
    const type = script.types.get(declaration.name)!;
    // Scalars infer their own type; structured and unknown initial values declare what they hold.
    const plain = ["boolean", "string", "number"].includes(category(type.type)) && !type.nullable;
    return `const ${name} = ref${plain ? "" : `<${typeScript(type)}>`}(${initial});`;
  };
  const dataSource = (declaration: DataDeclaration): string[] => {
    const name = dataNames.get(declaration)!;
    const lines = [`const ${name} = ref<${typeScript(script.types.get(declaration.name)!)}>({ pending: true, value: null, error: null, ok: false });`];
    if (declaration.source !== undefined) {
      const parameters = declaration.parameters.map((parameter) =>
        `${propKey(parameter.name)}: ${lowering.value(parameter.expression.ast, script)}`).join(", ");
      const sources = declaration.parameters.filter((parameter) => parameter.mode === "from")
        .map((parameter) => lowering.value(parameter.expression.ast, script)).join(", ");
      lines.push(`useDataRead(${name}, { source: ${quote(declaration.source)}, definition: ${quote(definition.source.file)}, ${declaration.type === undefined ? "" : `type: ${quote(declaration.type)}, `}${declaration.debounce === undefined ? "" : `debounce: ${parseDuration(declaration.debounce)}, `}${declaration.poll === undefined ? "" : `poll: ${parseDuration(declaration.poll)}, `}sources: () => [${sources}], parameters: () => ({ ${parameters} }) });`);
    }
    return lines;
  };

  const childEntrySource = `useChildEntry({ ${states.filter(state => options.publishedStates?.has(state.name) ?? true)
    .map(state => `${quote(`html-next:${contract.tag}:${state.name}`)}: ${stateNames.get(state)!}`).join(", ")} }, root)`;
  const body: string[] = [];
  body.push(
    ...(nestedDepthName === undefined ? [] : [
      `const ${nestedDepthName} = inject<number>('html-next:nested-depth', 0);`,
      `if (${nestedDepthName} >= ${nestedDepthLimit}) {`,
      "  const message = 'Component invocations nested deeper than the lowering limit.';",
      "  throw Object.assign(new Error(`HR008: ${message}`), { name: 'HtmlDiagnosticError', diagnostic: Object.freeze({ code: 'HR008', message }) });",
      "}",
      `provide('html-next:nested-depth', ${nestedDepthName} + 1);`,
    ]),
    ...(target.props.length > 0 || requestPropDefinitions.length === 0 ? [] : ["const props = defineProps({", ...requestPropDefinitions, "});"]),
    ...(target.props.length === 0 ? [] : [
      `const propValidityContract = ${literalValueSource({ props: Object.fromEntries(Object.entries(contract.props).map(([name, prop]) => [name, { ...prop, type: normalizeType(prop.type) }])) })} as const;`,
      "const props = defineProps({",
      ...propDefinitions,
      ...requestPropDefinitions,
      "});",
      `const acceptedProps: Record<string, unknown> = { ${target.props.map((prop) =>
        `${propKey(prop.name)}: ${"default" in prop.contract ? JSON.stringify(prop.contract.default) : "null"}`).join(", ")} };`,
      `const inputTracking = vuePropInputs(acceptedProps, { ${target.props.filter(prop => "default" in prop.contract).map(prop => `${propKey(prop.name)}: ${JSON.stringify(prop.contract.default)}`).join(", ")} }, (name, value, source, values) => { switch (name) {`,
      ...target.props.map(prop => `  case ${quote(prop.name)}: return checkPropInput(value, ${selectedNode(prop, "values")}, true, ${!prop.contract.required});`),
      "  default: return { ok: false }; } }, () => { void checkedProps.value; });",
      "const propInputs = inputTracking.inputs;",
      "const checkedProps = computed(() => { void inputTracking.version.value; return ({",
      ...checkedPropSources,
      "}); });",
      "const inputStatus = (name: string, handlesError: boolean) => { void checkedProps.value; void inputTracking.version.value; return requireInputStatus(propInputs.status(name), handlesError); };",
      ...(hasStateSelected ? [] : ["void checkedProps.value;", "watchSyncEffect(() => { void checkedProps.value; });"]),
    ]),
    ...(!reflectsProps ? [] : ["const reflectedProp = useReflectedProp();"]),
    ...((definition.module ?? definition.controller) !== undefined && target.props.length > 0 ? [`const ${hydrationInstanceName} = getCurrentInstance();`] : []),
    ...(emits.length === 0 ? [] : ["const emit = defineEmits<{", ...emits, "}>();"]),
    ...(modelProp === undefined ? [] : [
      "const model = computed({",
      "  get: () => checkedProps.value.modelValue ?? checkedProps.value.value ?? undefined,",
      `  set: (value) => emit("update:modelValue", value as ${modelProp === undefined || modelProp.contract.select === undefined ? "string" : propType(modelProp)}),`,
      "});",
    ]),
    "",
    ...(arms === undefined && needsRoot && template.ref === undefined ? ["const root = ref<HTMLElement | null>(null);"] : []),
    ...(unnamedRootRef === undefined ? [] : [`const ${unnamedRootRef} = useTemplateRef<HTMLElement>(${quote(context.rootArmRef!)});`]),
    ...[...context.refs.values()].map((name) => `const ${name} = useTemplateRef<HTMLElement>(${quote(name)});`),
    ...(arms === undefined && needsRoot && template.ref !== undefined ? [`const root = ${context.refs.get(template.ref)!};`] : []),
    ...(arms === undefined ? [] : [`const root = ${rootValues.length === 1 ? rootValues[0] : `computed(() => ${rootValues.map((name) => `${name}.value`).join(" ?? ")} ?? null)`};`]),
    ...(arms === undefined ? [] : ["preserveRootFocus(root);"]),
    ...(presetScopeName === undefined ? [] : [`const ${presetScopeName} = usePresetScope(${quote(contract.tag)});`]),
    ...states.map(stateSource),
    ...(presetScopeName === undefined ? [] : preset!.states.map(state => `bindPresetState(${presetScopeName}, ${quote(state.name)}, ${stateNames.get(state)});`)),
    ...data.flatMap(dataSource),
    ...computedValues.map(stateSource),
    ...(rootWith === undefined ? [] : [`const ${rootWithName} = computed(() => ${rootWith.binding === undefined ? lowering.value(rootWithValue!, names.script)
      : Object.hasOwn(definition.contract.props, rootWith.binding.name) ? `inputStatus(${quote(rootWith.binding.name)}, ${rootWith.binding.handlesError})`
        : availability.has(rootWith.binding.name) ? `requireInputStatus(${availability.get(rootWith.binding.name)}, ${rootWith.binding.handlesError})`
        : computedValues.some(value => value.name === rootWith.binding!.name) ? `requireInputStatus(${names.script.code.get(rootWith.binding.name)!.replace(/\.get\(\)$/, ".status()")}, ${rootWith.binding.handlesError})`
        : `requireInputStatus((${lowering.value(rootWithValue!, names.script)}) === undefined ? UNRESOLVED_INPUT : READY_INPUT, ${rootWith.binding.handlesError})`});`]),
    ...context.guarded,
    ...states.filter((state) => options.publishedStates?.has(state.name) ?? true).map((state) =>
      `provide(${quote(`html-next:${contract.tag}:${state.name}`)}, ${stateNames.get(state)!});`),
    ...contexts.flatMap((declaration) => {
      const name = contextNames.get(declaration)!;
      return [`const ${name} = injectContext(${quote(contract.tag)}, ${quote(declaration.from)}, ${quote(declaration.name)});`];
    }),
    ...childLists.map((list) => `const [${list.name}, ${list.nodes}] = ${childListSource(list, contract.tag, context, options)};`),
    ...(plainSlots === undefined ? accepted ? [`${childEntrySource};`] : [] : [`const ${plainSlots.state} = usePlainSlots(${JSON.stringify([...plainSlots.names])}${accepted ? `, ${childEntrySource}` : ""});`]),
    ...context.outletProps.map((shapes, index) => `const outletProps${index} = ${shapes};`),
    ...(availability.size === 0 ? [] : [`const declarationStatuses = { ${[...seeded.map(state => `${quote(state.name)}: () => ${stateNames.get(state)}.status()`),
      ...contexts.map(context => { const variable = contextNames.get(context)!; return `${quote(context.as ?? context.name)}: () => ${variable}.status?.() ?? (${variable}.value === undefined ? UNRESOLVED_INPUT : READY_INPUT)`; })].join(", ")} } as Record<string, () => typeof READY_INPUT>;`, "const declarationStatus = (name: string) => declarationStatuses[name]!();"]),
    ...(hasStateSelected ? [
      ...target.props.map((prop) => `void checkedProps.value[${quote(prop.name)}];`),
      "watchSyncEffect(() => {",
      ...target.props.map((prop) => `  void checkedProps.value[${quote(prop.name)}];`),
      "});",
    ] : []),
    ...seeded.map(state => `${stateNames.get(state)}.start();`),
    ...(!(definition.slots ?? []).some((slot) => (slot.props?.length ?? 0) > 0) ? [] : ["const scopedSlotName = useScopedSlotName();"]),
    // Declared slot props type each slot's props for a consumer's slot templates.
    ...(!(definition.slots ?? []).some((slot) => slot.declared !== undefined) ? [] : [`defineSlots<{ ${(definition.slots ?? []).map((slot) => {
      const scoped = (slot.props?.length ?? 0) > 0;
      // A scoped default slot is the receiving host's `""`; an unscoped one, Vue's `default`.
      const key = slot.name ?? (scoped ? "" : "default");
      const props = !scoped ? "Record<string, never>" : slot.declared === undefined ? "Record<string, any>" : slotPropsType(slot.declared);
      return `${quote(key)}?(props: ${props}): any;`;
    }).join(" ")} }>();`]),
    `checkHydratedRoot(${hydrationExpectedTag}, ${quote(contract.tag)});`,
    ...(hostStateNames.length === 0 ? [] : [
      "",
      "/** The values the styles' :host() and :state() rules test. */",
      "const hostState = computed(() => [",
      ...hostStateNames.flatMap((name) => stateTokens(name, script, lowering)).map((token) => `  ${token},`),
      "].filter(Boolean).join(\" \"));",
    ]),
    ...(!dispatches ? [] : ["", ...checkSources, dispatchSource]),
    ...handlerSources.flatMap((source) => ["", source]),
    ...(!headed ? [] : ["",
      ...[...scriptNames.values()].map((name) => `const ${name} = shallowRef<ScriptStatus>({ pending: false, ok: false, error: null });`),
      ...(definition.head === undefined ? [] : ["const headKept: unknown[] = [];", `useHead(root, () => ${headEntriesSource(definition, (expression) => {
        const value = lowering.value(expression.ast, script);
        return value;
      })});`]),
      ...(definition.scripts === undefined ? [] : [`const headScripts = useScripts(root, ${headScriptsSource(definition, (name, event) => {
        const handler = handlers.findIndex((candidate) => candidate.name === name);
        const call = handlerNames.get(name)!;
        return handlerSources[handler]!.startsWith(`function ${call}(event`) ? `${call}(${event})` : `${call}()`;
      }, (name) => ({ read: `${scriptNames.get(name)}.value`, write: (value) => `${scriptNames.get(name)}.value = ${value}` }))});`])]),
    ...(definition.lifecycle === undefined ? [] : ["", `useLifecycle(root, ${(["connect", "disconnect"] as const).map((type) => {
      const handler = handlers.findIndex((candidate) => candidate.name === definition.lifecycle![type]);
      if (handler < 0) return "undefined";
      const name = handlerNames.get(handlers[handler]!.name)!;
      // A handler that reads $event gets a connection event, as a controller's host.on callback does.
      return `() => ${name}(${handlerSources[handler]!.startsWith(`function ${name}(event`) ? `new Event(${quote(type)})` : ""})`;
    }).join(", ")});`]),
    "",
    ...hostSource(definition, {
      props: target.props.length > 0,
      refs: context.refs,
      state: new Map(states.map((state) => [state.name, stateNames.get(state)!])),
      computed: new Map(computedValues.map((value) => [value.name, stateNames.get(value)!])),
      availability: new Map([...availability, ...computedValues.map(value => [value.name, `${stateNames.get(value)}.status()`] as const)]),
      data: new Map(data.map((value) => [value.name, dataNames.get(value)!])),
      context: new Map([...contexts.map((value) => [value.as ?? value.name, contextNames.get(value)!] as const), ...childLists.map((list) => [list.as, list.name] as const)]),
      hydrationInstanceName,
      scripts: scriptNames.size > 0,
    }, options.controllerSpecifier ?? (definition.module ?? definition.controller), options.modulePreparation),
  );
  // `props` is named only when the script reads it; the template reads props by name.
  if (!body.some((line) => /\bprops\b/.test(line) && !line.startsWith("const props = ")) && !/\bprops\b/.test(rootMarkup)) {
    const index = body.findIndex((line) => line.startsWith("const props = "));
    if (index !== -1) body[index] = body[index]!.replace("const props = ", "");
  }
  body.unshift(...lowering.referenceDeclarations());
  const code = `${body.join("\n")}\n${rootMarkup}\n${preset?.source ?? ""}`;
  const apis = VUE_APIS.filter((api) => new RegExp(`\\b${api}[<(]`).test(code));
  // The shared module holds what every component's host and dispatcher do the same way.
  const shared = [...["createDispatch", "useComponentHost", "useLifecycle", "useDataRead", "runFilteredEvent", "preserveRootFocus",
    "nativeAttrs", "rootMetadata", "checkHydratedRoot", "injectContext", "cycleCheckedComputed", "initializedState", "useReflectedProp", "useScopedSlotName",
    "inlineTextSegment", "RetainedInlineText", "RetainedSlotValues", "ScopedSlotOutlet", "KeyedBoundary", "useChildList", "useChildEntry", "usePlainSlots", "PlainSlot", "ChildNodes", "ChildSlot",
    "presetValue", "presetInitialValue", "preparedPresetSeed", "usePresetScope", "bindPresetState", ...Object.values(WRITE_PREDICATES)]
    .filter((name) => new RegExp(`\\b${name}\\b`).test(code)),
    ...new Set([...lowering.helpers(), ...presetLowering.helpers(), ...context.usesSlotPropChecks || context.outletProps.length > 0 ? ["warnUnless"] : []])].sort();
  const vueTypes = [...(target.props.length === 0 && target.requests.length === 0 ? [] : ["PropType"]), ...apis.includes("normalizeStyle") ? ["CSSProperties"] : [], ...preset === undefined ? [] : ["Slots"]];
  const requestHelpers = (definition.module ?? definition.controller) === undefined ? [] : REQUEST_HELPERS.filter((name) => new RegExp(`\\b${name}\\(`).test(code));
  const lines: string[] = [
    `<!-- Generated by HTML Next ${version} for Vue 3.5. Do not edit. -->`,
    `<script setup lang="ts"${generics.length === 0 ? "" : ` generic="${generics.map(({ declaration }) => declaration.replaceAll('"', "'")).join(", ")}"`}>`,
    ...(apis.length === 0 ? [] : [`import { ${apis.join(", ")} } from "vue";`]),
    ...(vueTypes.length === 0 ? [] : [`import type { ${vueTypes.join(", ")} } from "vue";`]),
    ...((definition.module ?? definition.controller) !== undefined && states.some((state) => state.type !== undefined || state.shape !== undefined)
      ? [`import { acceptsControllerWrite } from ${quote(options.helperSpecifier?.("props") ?? VUE_PROPS_SPECIFIER)};`] : []),
    ...(!context.usesSlotPropChecks ? [] : [`import { ${SLOT_PROP_IMPORT} } from ${quote(options.helperSpecifier?.("props") ?? VUE_PROPS_SPECIFIER)};`]),
    ...(!context.usesEntryProps && preset === undefined ? [] : [`import { entryProp${preset?.readsInputs ? ", PropInputs" : ""} } from ${quote(options.helperSpecifier?.("props") ?? VUE_PROPS_SPECIFIER)};`]),
    ...(target.props.length === 0 && !context.usesInputStatus && computedValues.length === 0 && seeded.length === 0 && availability.size === 0 ? [] : [`import { ${target.props.length === 0 ? computedValues.length === 0 && seeded.length === 0 && availability.size === 0 && !context.usesInputExpressions ? "" : "BINDING_INPUTS_PROP, " : "checkedProp, vPropValidity, checkPropInput, vuePropInputs, BINDING_INPUTS_PROP, type InputBindings, "}requireInputStatus, READY_INPUT, UNRESOLVED_INPUT${computedValues.length === 0 ? "" : ", inputComputed"}${computedValues.length === 0 && seeded.length === 0 && !context.usesInputExpressions ? "" : ", inputRead, inputDefault"}${context.usesInputExpressions || seeded.length > 0 ? ", evaluateInput" : ""}${seeded.length > 0 ? ", copyStateSeed" : ""}${(definition.module ?? definition.controller) === undefined || target.props.length === 0 ? "" : ", propValidityState"}${target.props.some((prop) => prop.contract.select !== undefined) ? ", selectedPropNode" : ""} } from ${quote(options.helperSpecifier?.("props") ?? VUE_PROPS_SPECIFIER)};`]),
    ...(shared.length === 0 ? [] : [`import { ${shared.join(", ")}${presetScopeName === undefined ? "" : ", type PresetScope"} } from ${quote(options.helperSpecifier?.("host") ?? VUE_HOST_SPECIFIER)};`]),
    ...(options.modulePreparation === undefined ? [] : [`import { usePreparedModule } from ${quote(options.helperSpecifier?.("bindings") ?? VUE_BINDINGS_SPECIFIER)};`]),
    ...(target.requests.length === 0 ? [] : [
      ...(requestHelpers.length === 0 ? [] : [
        `import { ${REQUEST_CHECK} } from ${quote(options.helperSpecifier?.("props") ?? VUE_PROPS_SPECIFIER)};`,
        `import { ${requestHelpers.join(", ")} } from ${quote(options.helperSpecifier?.("requests") ?? VUE_REQUESTS_SPECIFIER)};`,
      ]),
      `import type { ${REQUEST_TYPES.join(", ")} } from ${quote(options.helperSpecifier?.("requests") ?? VUE_REQUESTS_SPECIFIER)};`,
    ]),
    ...(!rootMarkup.includes("v-namespaced-attributes=") ? [] : [`import { applyNamespacedAttributes, namespacedAttributeProps, type NamespacedAttribute } from ${quote(options.helperSpecifier?.("attributes") ?? "./attributes")};`]),
    ...(!rootMarkup.includes("v-attribute-bindings=") ? [] : [`import { applyOrderedAttributes, attributeBindingProps, type AttributeBinding, type AttributeWriteState } from ${quote(options.helperSpecifier?.("attributes") ?? "./attributes")};`]),
    ...(context.usesHtml ? [`import { SanitizedHtml } from ${quote(options.helperSpecifier?.("html") ?? VUE_HTML_SPECIFIER)};`] : []),
    ...(!headed ? [] : [
      `import { ${["headAttribute", "headAttributes", "headJson", "headText", "useHead", "useScripts"].filter((name) => new RegExp(`\\b${name}\\(`).test(code)).join(", ")} } from ${quote(options.helperSpecifier?.("head") ?? VUE_HEAD_SPECIFIER)};`,
      `import type { ${["DeclaredScript", "HeadEntry", "HeadScript", "ScriptStatus"].filter((name) => new RegExp(`\\b${name}\\b`).test(code)).join(", ")} } from ${quote(options.helperSpecifier?.("head") ?? VUE_HEAD_SPECIFIER)};`,
    ]),
    ...(context.usesHydrationControl ? [`import { ${[
      ...(rootMarkup.includes("readBoundControl(") ? ["readBoundControl"] : []),
      ...(rootMarkup.includes("revertBoundControl(") ? ["revertBoundControl"] : []),
      ...(rootMarkup.includes("v-bind-control=") ? ["vBindControl"] : []),
      ...(rootMarkup.includes("<SelectedOptions ") ? ["SelectedOptions"] : []),
    ].join(", ")} } from ${quote(options.helperSpecifier?.("control") ?? VUE_CONTROL_SPECIFIER)};`] : []),
    ...(!rootMarkup.includes("v-class-bindings=") ? [] : [`import { classBindingText, initializeClassBindings, applyClassBindings, type ClassBindingInput } from ${quote(options.helperSpecifier?.("attributes") ?? "./attributes")};`]),
    ...[...context.imports].sort().map((tag) => `import ${componentName(tag)} from ${quote(options.importSpecifier?.(tag) ?? `./${componentName(tag)}.vue`)};`),
    "",
    ...(!rootMarkup.includes("v-attribute-bindings=") ? [] : [
      'const attributeBindingsState = new WeakMap<Element, AttributeWriteState>();',
      'const writeAttributeBindings = (element: Element, binding: { value: readonly AttributeBinding[] }): void => {',
      '  let state = attributeBindingsState.get(element);',
      '  if (state === undefined) { state = { values: [], forwarded: [] }; attributeBindingsState.set(element, state); }',
      '  applyOrderedAttributes(element, binding.value.map(([name, value, fallback]) => [name, value, undefined, fallback] as const), state);',
      '};',
      'const vAttributeBindings = { getSSRProps: (binding: { value: readonly AttributeBinding[] }) => attributeBindingProps(binding.value), mounted: writeAttributeBindings, updated: writeAttributeBindings };',
    ]),
    ...(!rootMarkup.includes("v-namespaced-attributes=") ? [] : [
      'const vNamespacedAttributes = {',
      '  getSSRProps: (binding: { value: readonly NamespacedAttribute[] }) => namespacedAttributeProps(binding.value),',
      '  mounted: (element: Element, binding: { value: readonly NamespacedAttribute[] }) => applyNamespacedAttributes(element, binding.value),',
      '  updated: (element: Element, binding: { value: readonly NamespacedAttribute[]; oldValue: readonly NamespacedAttribute[] }) => applyNamespacedAttributes(element, binding.value, binding.oldValue),',
      '};',
    ]),
    ...(!rootMarkup.includes("v-class-bindings=") ? [] : [
      'const classBindingsState = new WeakMap<Element, unknown[]>();',
      'const vClassBindings = {',
      '  getSSRProps: (binding: { value: ClassBindingInput }) => ({ className: classBindingText(binding.value) }),',
      '  mounted: (element: Element, binding: { value: ClassBindingInput }) => { const input = binding.value; const previous = initializeClassBindings(element, input); classBindingsState.set(element, previous); applyClassBindings(element, input, previous); },',
      '  updated: (element: Element, binding: { value: ClassBindingInput }) => applyClassBindings(element, binding.value, classBindingsState.get(element)!),',
      '};',
    ]),
    ...(!rootMarkup.includes("v-component-classes=") ? [] : [
      'const applyComponentClasses = (element: Element, binding: { value: readonly string[] }): void => { element.classList.add(...binding.value); };',
      'const vComponentClasses = { getSSRProps: (binding: { value: readonly string[] }) => ({ class: binding.value.join(" ") }), mounted: applyComponentClasses, updated: applyComponentClasses };',
    ]),
    ...(templateForwardsAttributes(definition.template) ? [`import { forwardedAttributes } from ${quote(options.helperSpecifier?.("attributes") ?? "./attributes")};`] : []),
    ...(!context.usesStyle ? [] : [`import { styleText } from ${quote(options.helperSpecifier?.("style") ?? "./style/style.js")};`]),
    ...(!context.usesPreservedProps ? [] : [`import { preservePropInput } from ${quote(options.helperSpecifier?.("props") ?? "./props")};`]),
    ...(!context.usesHtmlInputs ? [] : [`import { htmlAttributeInputs, invocationProps } from ${quote(options.helperSpecifier?.("props") ?? "./props")};`]),
    `defineOptions({ inheritAttrs: false${preset === undefined ? "" : `, htmlNextPreset: ${preset.source}`} });`,
    "",
    ...body,
    "</script>",
    "",
    "<template>",
    rootMarkup,
    "</template>",
  ];
  // The SFC parser recognizes a script end tag even inside a JavaScript string.
  const scriptEnd = lines.indexOf("</script>");
  for (let index = 2; index < scriptEnd; index++) lines[index] = lines[index]!.replace(/<\/script/gi, match => "<\\/" + match.slice(2));
  if (styles.css !== "") lines.push("", "<style scoped>", styles.css, "</style>");
  const source = `${lines.join("\n").replace(/\n{3,}/g, "\n\n").replace(/(?<=<script setup lang="ts">\n)\n/, "").replace(/\n\n(?=<\/script>)/, "\n")}\n`;
  return formatVue(source, `${componentName(contract.tag)}.vue`);
}

/** The controller host shares namespace and connection behavior across components. */
function hostSource(
  definition: ComponentDefinition,
  values: {
    readonly props: boolean;
    readonly refs: ReadonlyMap<string, string>;
    readonly state: ReadonlyMap<string, string>;
    readonly computed: ReadonlyMap<string, string>;
    readonly availability: ReadonlyMap<string, string>;
    readonly data: ReadonlyMap<string, string>;
    readonly context: ReadonlyMap<string, string>;
    readonly hydrationInstanceName: string;
    readonly scripts: boolean;
  },
  controllerSpecifier?: string,
  modulePreparation?: { readonly source: string },
): string[] {
  if ((definition.module ?? definition.controller) === undefined) return [];
  const { requests } = targetComponent(definition);
  const record = (entries: ReadonlyMap<string, string>): string =>
    `{ ${[...entries].map(([name, identifier]) => name === identifier ? name : `${propKey(name)}: ${identifier}`).join(", ")} }`;
  const stateTypes = Object.fromEntries((definition.declarations ?? []).flatMap((declaration) =>
    declaration.kind === "state" && declarationTypeNode(declaration.type, declaration.shape) !== undefined
      ? [[declaration.name, declarationTypeNode(declaration.type, declaration.shape)]] : []));
  const call = [
    `${modulePreparation === undefined ? "" : "const host = "}useComponentHost(${modulePreparation === undefined ? `() => import(${quote((definition.module ?? definition.controller)!)})` : "moduleBindings.load"}, {`,
    "  root,",
    ...(definition.module === undefined ? [] : ["  module: true,"]),
    "  dispatch,",
    ...(Object.keys(stateTypes).length === 0 ? [] : [`  acceptsState: (name: string, keys: readonly string[], value: unknown) => acceptsControllerWrite(value, (${JSON.stringify(stateTypes)} as Record<string, any>)[name], keys),`]),
    ...controllerInitials(definition, "  "),
    `  controllerSource: { specifier: ${quote(controllerSpecifier ?? (definition.module ?? definition.controller)!)}, definition: ${quote(definition.source.file)} },`,
    ...(values.props ? [
      "  props: checkedProps,",
      "  inputs: propInputs, inputTracking,",
      "  propInputs: (name: string) => {",
      `    const incoming = ${values.hydrationInstanceName}?.vnode.props;`,
      "    const kebab = name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());",
      "    return incoming !== null && incoming !== undefined ? (incoming[name] ?? incoming[kebab] ?? null) : null;",
      "  },",
      `  propNames: ${JSON.stringify(Object.keys(definition.contract.props))},`,
      `  propValidity: (name: string) => propValidityState({ contract: propValidityContract, values: { ...props${[...new Set(Object.values(definition.contract.props).flatMap((prop) =>
        prop.select !== undefined ? [prop.select.from] : []))]
        .filter((name) => definition.contract.props[name] !== undefined)
        .map((name) => `, ${propKey(name)}: checkedProps.value[${quote(name)}]`).join("")}${[...new Set(Object.values(definition.contract.props).flatMap((prop) =>
        prop.select !== undefined && definition.contract.props[prop.select.from] === undefined ? [prop.select.from] : []))]
        .map((name) => `, ${propKey(name)}: ${values.state.get(name)}.value`).join("")} } }, name),`,
    ] : []),
    ...(values.refs.size === 0 ? [] : [`  refs: ${record(values.refs)},`]),
    ...(values.state.size === 0 ? [] : [`  state: ${record(values.state)},`]),
    ...(values.computed.size === 0 ? [] : [`  computed: ${record(values.computed)},`]),
    ...(values.availability.size === 0 ? [] : [`  availability: { ${[...values.availability].map(([name, read]) => `${propKey(name)}: () => ${read}`).join(", ")} },`]),
    ...(values.data.size === 0 ? [] : [`  data: ${record(values.data)},`]),
    ...(values.context.size === 0 ? [] : [`  context: ${record(values.context)},`]),
    ...(values.scripts ? ["  scripts: headScripts,"] : []),
    ...(requests.length === 0 ? [] : [
      `  request: ${frameworkRequestSource(requests, definition.source.file)},`,
      `  responders: ${respondersSource(requests, (name) => `props.${name}`, (request) => `props.${request.callbackName}`)},`,
    ]),
    "})",
  ].join("\n");
  return modulePreparation === undefined ? [`${call};`] : [
    `const moduleBindings = usePreparedModule(() => import(${quote(definition.module!)}), { tag: ${quote(definition.contract.tag)}, source: ${quote(modulePreparation.source)} });`,
    `${call};`,
    "moduleBindings.attach(host);",
  ];
}

/** `query-change` as `QueryChange`, for a name derived from a declared event. */
function pascal(name: string): string {
  return name.replace(/(?:^|[^A-Za-z0-9])([A-Za-z0-9])/g, (_match, character: string) => character.toUpperCase());
}

/** An `as` list's type: entries holding the accepted component's props, when the slot accepts one known component. */
function childListType(accepts: readonly string[], graph: ReadonlyMap<string, ComponentDefinition> | undefined): Static {
  const props = accepts.length === 1 ? graph?.get(accepts[0]!)?.contract.props : undefined;
  const item: TypeNode = props === undefined ? UNKNOWN.type : { kind: "object", open: false, fields: Object.entries(props).map(([name, prop]) => {
    const type = normalizeType(prop.type);
    const present = prop.required || prop.default !== undefined && prop.default !== null;
    return { name, type: present ? type : { kind: "union", members: [type, { kind: "terminal", name: "null" }] }, optional: false };
  }) };
  return { type: { kind: "list", item }, nullable: false };
}

/**
 * The `useChildList` call for an accepting slot, with what it knows of each accepted component from the
 * graph: its props as its own instance resolves them, and its slots. An accepted component the
 * conversion does not include is an error, since its entries could not hold its props.
 */
function childListSource(list: { readonly slot: string; readonly accepts: readonly string[]; readonly type: Static }, tag: string, context: Context, options: VueConversionOptions): string {
  const graph = options.componentGraph;
  const listed = (names: readonly string[]): string => {
    const quoted = names.map((name) => `\`${name}\``);
    return quoted.length < 2 ? quoted.join("") : `${quoted.slice(0, -1).join(", ")} and ${quoted.at(-1)}`;
  };
  const kinds = list.accepts.map((accepted) => {
    const definition = graph?.get(accepted);
    if (definition === undefined) fail("HT030", `\`${tag}\` accepts \`${accepted}\`, which this conversion does not include; convert \`${accepted}\` with it.`);
    context.imports.add(accepted);
    // A null, absent or rejected prop takes its default, as the child's own instance resolves it.
    const props = Object.entries(definition.contract.props).map(([name, prop]) => {
      context.usesEntryProps ||= prop.select === undefined;
      return `${propKey(name)}: ${entryPropSource(prop, `g[${quote(name)}]`)}`;
    });
    const declared = definition.contract.slots ?? {};
    const outlets = (definition.slots ?? []).map((slot) => slot.name ?? "");
    const scoped = [...new Set([...Object.keys(declared).filter((name) => Object.keys(declared[name]!.props).length > 0),
      ...(definition.slots ?? []).filter((slot) => (slot.props?.length ?? 0) > 0).map((slot) => slot.name ?? "")])];
    const known = [...new Set([...Object.keys(declared), ...outlets])];
    return `[${componentName(accepted)}, ${quote(accepted)}, (g: Record<string, unknown>) => ({ ${props.join(", ")} }), ${JSON.stringify([outlets, scoped, known, listed(known)])}]`;
  });
  const named = `\`${tag}\`'s ${list.slot === "" ? "default slot" : `\`${list.slot}\` slot`}`;
  const file = context.definition.source.file;
  const prefix = file === "" ? "HR007: " : `${file}: HR007: `;
  return `useChildList<${typeScript(list.type)}>(${quote(list.slot)}, [${kinds.join(", ")}], ${quote(prefix)}, ${quote(named)}, ${quote(listed(list.accepts))}${repeatedSlotNames(context.definition).has(list.slot) ? ", true" : ""})`;
}

function entryPropSource(prop: PropContract, read: string, selector?: string): string {
  const absent = literalValueSource(prop.default ?? null);
  if (prop.select !== undefined && selector === undefined) return `${read} ?? ${absent}`;
  const type = prop.select === undefined ? JSON.stringify(normalizeType(prop.type)) : `selectedPropNode(${selector}, ${JSON.stringify(prop.select.options)})`;
  return `entryProp(${read}, ${type}, ${absent}, ${!prop.required})`;
}

// A pure description of the next invocation is available while the accepting component renders,
// before Vue calls the preset's setup. The preset itself still renders through its ordinary SFC.
function presetSource(definition: ComponentDefinition, graph: ReadonlyMap<string, ComponentDefinition> | undefined, lowering: Lowering,
  owner: string | undefined, states: readonly ReactiveDeclaration[], script: Scope): { source: string; states: readonly ReactiveDeclaration[]; readsInputs: boolean } | undefined {
  const root = definition.template;
  if (definition.root?.kind !== "component" || graph === undefined || root.flow !== undefined) return undefined;
  const delegates = componentLineage(definition.contract.tag, tag => graph.get(tag)).slice(1);
  if (![...graph.values()].some(other => Object.values(other.contract.slots ?? {}).some(slot =>
    slot.as !== undefined && slot.accepts?.some(tag => delegates.includes(tag)) === true))) return undefined;
  const target = graph.get(definition.root.tag);
  if (target === undefined) return undefined;
  const entries = Object.entries(definition.contract.props);
  const inputName = (path: string): string => path.split(".")[0]!;
  // A declared value is a parsed literal, including structured values. A from initializer
  // can be prepared here when its only prerequisites are ordinary invocation props.
  const seedable = states.filter(state => state.initializer === undefined
    ? (state.expression?.dependencies.length ?? 0) === 0
    : state.initializer.dependencies.every(path => {
      const name = inputName(path);
      return Object.hasOwn(definition.contract.props, name) && definition.contract.props[name]!.select === undefined;
    }));
  const stateRead = (name: string): string => `prepared[${quote(name)}]`;
  const scope: Scope = {
    ...referenceContext(definition),
    code: new Map([...entries.map(([name]) => [name, `p[${quote(name)}]`] as const),
      ...seedable.map(state => [state.name, stateRead(state.name)] as const)]),
    types: new Map([...entries.map(([name, prop]) => [name, { type: normalizeType(prop.type), nullable: propValueIsNullable(prop) }] as const),
      ...seedable.map(state => [state.name, script.types.get(state.name)!] as const)]),
  };
  const inputs: string[] = [];
  for (const attribute of root.attributes) {
    if (attribute.kind === "forward") {
      inputs.push(`...Object.fromEntries(Object.entries(g).filter(([name]) => !Object.hasOwn(p, name)))`);
      continue;
    }
    if (attribute.kind !== "literal" && attribute.kind !== "property" && (attribute.kind !== "attribute" || attribute.target !== undefined)) continue;
    const prop = Object.keys(target.contract.props).find(name => asciiLowerCase(name) === attribute.name || kebabCase(name) === attribute.name);
    if (attribute.kind === "property" && prop === undefined) continue;
    const name = prop ?? attribute.name;
    if (attribute.kind === "literal") {
      const parsed = prop === undefined ? undefined : parseTypedValue(attribute.value, target.contract.props[prop]!.type, "$", "html");
      inputs.push(`${propKey(name)}: ${parsed?.ok ? literalValueSource(parsed.value) : quote(attribute.value)}`);
    } else {
      const plan = attribute.expressionPlan!;
      if (plan.dependencies.some(path => !scope.code.has(path.split(".")[0]!))) return undefined;
      const value = lowering.value(plan.ast, scope);
      inputs.push(`...((value: unknown) => value === Symbol.for('html-next.invalid-result') ? {} : { ${propKey(name)}: value })(${value})`);
    }
  }
  const slots = new Map<string, TemplateNode[]>();
  for (const node of root.children) {
    const name = assignedSlot(node);
    if (name === "") continue;
    const nodes = slots.get(name) ?? [];
    nodes.push(node);
    slots.set(name, nodes);
  }
  const projected: string[] = [];
  for (const [name, nodes] of slots) {
    const carrier = nodes.find(isSlotTemplate);
    const props = Object.entries(target.contract.slots?.[name]?.props ?? {});
    const slotScope: Scope = {
      ...scope,
      code: new Map([...scope.code, ...props.map(([prop]) => [prop, `s[${quote(prop)}]`] as const)]),
      types: new Map([...scope.types, ...props.map(([prop, contract]) => [prop, { type: normalizeType(contract.type), nullable: propValueIsNullable(contract) }] as const)]),
    };
    const body = (carrier?.children ?? nodes).map(node => presetSlotNode(node, slotScope, lowering, owner));
    if (body.some(node => node === undefined)) continue;
    const source = body.join(", ");
    projected.push(`${propKey(name)}: (${/\bs\b/.test(source) ? "s" : "_s"}: Record<string, unknown>) => [${source}].flat()`);
    if (carrier !== undefined) projected.push(`${propKey(`html-next-template-${name}`)}: () => []`);
  }
  const usesSlots = projected.some(source => /\bslots\[/.test(source));
  const expression = `{ component: ${componentName(target.contract.tag)}, props: { ${inputs.join(", ")} }, slots: { ${projected.join(", ")} } }`;
  const used = seedable.filter(state => expression.includes(stateRead(state.name)));
  const inputNames = new Set(used.flatMap(state => state.initializer?.dependencies.map(inputName) ?? []));
  const inputProps = entries.filter(([name]) => inputNames.has(name));
  const readsInputs = inputProps.length > 0;
  const prepareInputs = !readsInputs ? "" : `const presetInputs = new PropInputs({
    names: ${JSON.stringify(inputProps.map(([name]) => name))}, values: p,
    defaults: { ${inputProps.filter(([, prop]) => "default" in prop).map(([name, prop]) => `${propKey(name)}: ${literalValueSource(prop.default)}`).join(", ")} },
    check: (name, value) => { switch (name) {
      ${inputProps.map(([name, prop]) => `case ${quote(name)}: return checkPropInput(value, ${JSON.stringify(normalizeType(prop.type))}, true, ${!prop.required});`).join(" ")}
      default: return { ok: false };
    } }, invalidate: () => {},
  });`;
  const read = propInputOrder(entries.map(([name, contract]) => ({ name, contract }))).map(({ name, contract }) => {
    if (inputNames.has(name)) return `p[${quote(name)}] = ${literalValueSource(contract.default ?? null)};
      presetInputs.value(${quote(name)}, g[${quote(name)}], g[BINDING_INPUTS_PROP] as InputBindings | undefined);`;
    const selector = contract.select?.from;
    const source = selector !== undefined && Object.hasOwn(definition.contract.props, selector) ? `p[${quote(selector)}]` : undefined;
    return `p[${quote(name)}] = ${entryPropSource(contract, `g[${quote(name)}]`, source)};`;
  });
  const observed = inputScope(scope, name => inputNames.has(name) ? `presetInputs.status(${quote(name)})` : undefined);
  const prepare = used.length === 0 ? "" : `const scope = prepare(${quote(definition.contract.tag)});
    const prepared: Record<string, unknown> = { ${used.map(state => {
    if (state.initializer !== undefined) {
      const initial = lowering.value(state.initializer.ast, observed);
      const node = declarationTypeNode(state.type, state.shape);
      const accepts = node === undefined ? "true" : destinationTypeCheck(node, "next");
      return `${propKey(state.name)}: presetInitialValue(scope, ${quote(state.name)}, () => evaluateInput(() => ${initial}), (next: unknown) => ${accepts}, copyStateSeed)`;
    }
    const initial = state.expression === undefined ? "null" : lowering.value(state.expression.ast, uncheckedReferences(script));
    return `${propKey(state.name)}: presetValue(scope, ${quote(state.name)}, ${initial})`;
  }).join(", ")} };`;
  const source = `(g: Record<string, unknown>, ${usesSlots ? "slots" : "_slots"}: Slots${used.length === 0 ? "" : ", prepare: (tag: string) => PresetScope"}) => { ${lowering.referenceDeclarations().join(" ")}
    const p: Record<string, unknown> = Object.create(null); ${prepareInputs} ${read.join(" ")} void p; void g;
    ${prepare}
    return ${expression};
  }`;
  return { source, states: used, readsInputs };
}

function presetSlotNode(node: TemplateNode, scope: Scope, lowering: Lowering, owner: string | undefined): string | undefined {
  if (node.kind === "text") {
    const segments = (node.segments ?? [node]).map(segment => {
      const plan = segment.expressionPlan;
      return plan === undefined ? quote(segment.value) : plan.dependencies.some(path => !scope.code.has(path.split(".")[0]!))
        ? undefined : lowering.text(plan.ast, scope);
    });
    return segments.some(segment => segment === undefined) ? undefined : `createTextVNode([${segments.join(", ")}].join(""))`;
  }
  if (node.kind === "slot" && node.of === undefined && node.flow === undefined && node.props === undefined) {
    return `(slots[${quote(node.name ?? "default")}]?.(s) ?? [])`;
  }
  if (node.kind !== "element" || isComponentTag(node.name) || node.flow !== undefined || node.events?.length || node.ref !== undefined) return undefined;
  const attributes: string[] = owner === undefined ? [] : [`${objectKey(owner)}: ""`];
  for (const attribute of node.attributes) {
    if (attribute.kind !== "literal") return undefined;
    attributes.push(`${objectKey(attribute.name)}: ${quote(attribute.value)}`);
  }
  const children = node.children.map(child => presetSlotNode(child, scope, lowering, owner));
  if (children.some(child => child === undefined)) return undefined;
  return `h(${quote(node.name)}, { ${attributes.join(", ")} }, [${children.join(", ")}])`;
}
