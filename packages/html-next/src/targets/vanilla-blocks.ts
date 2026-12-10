import { entryLists } from "../entry-origin.js";
import { ITERATION_INDEX } from "../expression.js";
/**
 * The direct-extend Vanilla planner: components with a controller, declared state, `$if` and keyed
 * `$each` compile to cloned prototypes, compile-time site walks and fused, compare-before-write
 * updates. Every feature the live runtime supports is meant to reach this path; until one does, a
 * component that uses it returns undefined and keeps the general-runtime fallback, so it still
 * builds and behaves exactly as live. Each feature lowers on its own, so widening coverage adds
 * cases here without changing the generated shape of components already on the direct path.
 */

import { declaredExpressionType, declaredTypeAt, declareLayerTypes, declareTypes } from "../declared-types.js";
import { propInputOrder } from "./backend.js";
import {
  compileExpression,
  dimensionType,
  finiteStep,
  expressionFormattingType,
  mathArity,
  referencePath,
  type ReferencePath,
  wholeNumber,
  type CompiledExpression,
  type ExpressionNode,
  type Scope as TypeScope,
} from "../expression.js";
import { ReferenceSchemas } from "./reference-schema.js";
import type { ArmRoot, CompactType } from "../generated-runtime.js";
import { componentStateNames } from "../component-styles-build.js";
import type { ComponentStyleGraph } from "../component-styles.js";
import { PROJECTED_ATTRIBUTE, stateAttribute } from "../component-styles.js";
import { objectKey, svgAttributeName } from "./shared.js";
import { attributeNamespace } from "../dom-attributes.js";

import { isUrlAttribute } from "../sanitize.js";
import { keyedEquality } from "../selection.js";
import { componentLineage, repeatedSlotNames, orderedAttributeWrites, definitionMayInvokeComponents, elementMatchRoot, iteratedRefNames, rootArms, type ComponentDefinition, type DataDeclaration, type ElementNode, type ScriptDeclaration, type ElementTransition, type Flow, type TemplateNode } from "../template.js";
import { fail } from "../diagnostics.js";
import { parseTransitionValue, transitionClass, transitionCss, TRANSITIONS_EXTENSION } from "../transition-syntax.js";
import { parseDuration } from "../duration.js";
import type { WritablePath } from "../expression.js";
import { declarationTypeNode, formatType, normalizeType, parseTypedValue, textForm, typeAtKey, type TypeInput, type TypeNode } from "../type-system.js";
import { hasBounds } from "../validate.js";
import { invocationValue } from "../prop-values.js";
import { asciiLowerCase, kebabCase, propAttribute } from "../names.js";
import { conformingStates, declaredStateLiteral, literalInitial, NotLiteral } from "./state-roots.js";
import type { Invoked } from "../generate.js";

/** Item data, or anything reached through a controller facade, changed. */
const NESTED = 1 << 30;
/** Roots from index 29 on share this bit; which of them changed is in the written map (`d`). */
const OVERFLOW = 1 << 29;
/** A row's position changed: what reads an index re-runs (keyed.ts `POSITION`). */
const POSITION = 1 << 31;

/** A loop's bit in a position mask, by its rows' level; levels past 30 share one bit, which only over-approximates. */
const levelBit = (level: number): number => 1 << Math.min(level, 30);

/** A root's change bit. */
const rootBit = (index: number): number => index < 29 ? 1 << index : OVERFLOW;

/** Elements whose children the live runtime manages itself (scoped slot and `$match` carriers). */
const EXCLUDED = new Set(["template"]);

interface Root {
  readonly prop?: boolean;
  readonly name: string;
  readonly type: CompactType;
  /** JavaScript source for a fresh initial value (`null` when an initializer computes it). */
  readonly initial: string;
  /** An initial-value expression the factory evaluates in declaration order, as live does. */
  readonly init?: CompiledExpression | undefined;
  readonly initializer?: CompiledExpression | undefined;
  /**
   * The value may not satisfy the declared type (an initializer, a nonconforming literal, a
   * computed), so expressions check the root itself where they read it, as `evalConforming` does.
   */
  readonly checked?: boolean;
  /** An untyped or `unknown` root may hold undefined, which its read fails with (HB001). */
  readonly undefinable?: boolean;
  /** A computed's expression; computeds follow the writable state roots. */
  readonly computed?: CompiledExpression | undefined;
  /** A `<context>`: the providing component's tag and the state it reads; these follow the computeds. */
  readonly context?: { readonly from: string; readonly name: string };
  /** A slot's `as` list of accepted children, read-only like a context; these follow the contexts. */
  readonly list?: { readonly slot: string; readonly accepts: readonly string[] };
  /** A `<data>` read, whose state roots follow the props. */
  readonly data?: DataDeclaration;
  /** A root `$with`'s expression: the alias keeps its last conforming value, and follows the reads. */
  readonly alias?: CompiledExpression;
  /** A named declared script's status, by its index among the definition's scripts; these follow the reads. */
  readonly script?: number;
}

/** A lowered expression in the supported subset. */
interface Lowered {
  readonly source: string;
  /** Root bits read directly. */
  readonly bits: number;
  /** Reads data below a root (a member path or a converted container root): needs NESTED. */
  readonly nested: boolean;
  /** Reads the loop item: needs NESTED, which marks item data. */
  readonly item: boolean;
  /** The result is already a boolean, so truthiness needs no conversion. */
  readonly boolean: boolean;
  /** The result may be a list or object, whose conversion reads its contents. */
  readonly deep: boolean;
  /** A truthiness conversion inside reads the contents of a possible container from the item. */
  readonly contents: boolean;
  /** May evaluate to NONCONFORMING, which a binding then does not write. */
  readonly fails: boolean;
  /** The loops whose index it reads, one `levelBit` each. */
  readonly positional?: number;
  /** The blocks whose item or alias value it reads, one `levelBit` each: rows below an outer one follow its item. */
  readonly items?: number;
  /** Roots from index 29 on that it reads, whose changes share the overflow bit. */
  readonly overflow?: readonly number[];
  /** Structural identity, so equal expressions in one update share an evaluation. */
  readonly key: string;
}

type BindingKind = "forward" | "prop" | "attribute" | "url" | "class" | "style" | "property" | "value" | "text" | "mixed" | "control" | "html" | "range" | "hoststate";

interface Binding {
  readonly receiver?: number;
  readonly ordered?: boolean;
  readonly fallback?: string;
  readonly prop?: { readonly index: number; readonly name: string; readonly input: boolean };
  readonly site: number;
  readonly kind: BindingKind;
  readonly name: string;
  readonly expression: Lowered;
  /** JavaScript source for the converted value the prototype already shows. */
  readonly initial: string;
  /**
   * The name of the reads array of a binding that writes whenever what it read changed, as a live
   * effect re-runs, rather than when its converted output differs: properties and bound control
   * values, which the element itself may have changed.
   */
  readonly exact?: string | undefined;
  /** Mixed text: literal strings and lowered segments, joined in order. */
  readonly parts?: readonly (string | Lowered)[];
  /** A `<select>`'s bound value, re-applied once its options exist and whenever their regions change. */
  readonly select?: boolean;
  /** The select binding's value as `applySelection` evaluates it, without recording reads. */
  readonly apply?: Lowered;
  /** A two-way binding's destination: a function resolving its path, written by the control's listener. */
  readonly path?: string;
}

interface Region {
  readonly kind: "if" | "each" | "with" | "match" | "slot";
  /** The start anchor's site; the end anchor follows it in the prototype. */
  readonly site: number;
  /** The body (`$if`, `$with`, `$each` rows); a `$match` has one per arm instead. */
  readonly block: Block;
  readonly arms?: readonly Block[];
  /**
   * What decides the body: an `$if` test, a `$with` value, or a `$match` selection (an arm index,
   * -1 for none, or NONCONFORMING), with the match value in `m` when it has one.
   */
  readonly test?: Lowered;
  readonly list?: Lowered;
  /** Keyed rows' key, or undefined for rows that follow positions. */
  readonly key?: Lowered | undefined;
  readonly alias?: string;
  /** Something in the rows, below them, or their key reads their index. */
  readonly positional?: boolean;
  /** A slot's name. */
  readonly slot?: string;
  /** The slot the region's element names (`slot`), which its marks and content are projected into. */
  readonly projected?: string;
  /** A slot has fallback content, which renders when nothing is projected into it. */
  readonly fallback?: boolean;
  /** A scoped slot's props: the values a consumer's template reads, by its names. */
  readonly props?: readonly Lowered[];
  readonly propNames?: readonly string[];
  /** Each bound slot prop's declared type, which its value must fit to be given. */
  readonly propTypes?: readonly (TypeNode | undefined)[];
  /** Each prop's declared default as source, which a null or rejected value takes. */
  readonly propDefaults?: readonly (string | undefined)[];
  /** `<slot of>`: the entry whose slot it places, and the root of the `as` list that entry is in. */
  readonly of?: Lowered;
  /** `<slot of>`: each static prop's text, which converts by the type the child's slot declares. */
  readonly propRaws?: readonly (string | undefined)[];
  readonly listRoots?: readonly number[];
  /** A consumer region at the top of content for a slot with `accepts`: that slot's list follows it. */
  readonly listed?: boolean;
}

interface Block {
  readonly id: number;
  /** The prototype, as the JSON `buildTemplate` reads. */
  readonly spec: unknown;
  /** Child-index paths from the block's base node. */
  readonly sites: number[][];
  readonly bindings: Binding[];
  readonly regions: Region[];
  readonly row: boolean;
  /** The prototype is built in the SVG namespace (its base element sits inside `<svg>`). */
  readonly svg: boolean;
  /** `on:` listeners: the site, the event, its handler's function name and the modifiers. */
  readonly events: { readonly site: number; readonly name: string; readonly handler: string; readonly modifiers: readonly string[] }[];
  /** `<select>` sites whose value bindings re-apply after their option regions change. */
  readonly selects: number[];
  /** `$ref` names recorded for a site; iterated ones (inside rows) collect into a list. */
  readonly refs: { readonly site: number; readonly name: string; readonly iterated: boolean }[];
  /** A row, or a `$with` or `$match` body: its record holds the item or alias value in `i`. */
  readonly alias: boolean;
  /** A row whose position something reads, in it or below it: its record keeps its index and the row count. */
  positional?: boolean;
  readonly level: number;
  readonly parent: Block | undefined;
  /** A read below walks up through this block's record, which then links its parent's (`u`). */
  needsParent?: boolean;
  /** Components the block invokes, each where a placeholder holds its place. */
  readonly invocations: Invocation[];
  /** A row of several nodes (`<template $each>`), delimited by item markers. */
  ranged?: boolean;
  /** A consumer's scoped-slot templates projected from this block: the carrier's site and its content's block. */
  readonly scopes: { readonly site: number; readonly block: Block }[];
  /** A parent's content projected into a component it invokes. */
  projection?: boolean;
  /** A consumer's <template slot> content, which renders only when an outlet renders it. */
  template?: boolean;
  /** The body of a consumer region at the top of content for a slot with `accepts` (`Region.listed`). */
  listing?: boolean;
  /** An element here carries the `transitions` extension's directives. */
  transitions?: boolean;
}

/**
 * Whether a block renders projected content, where invoked components wait for a slot to place
 * them; a consumer's template content creates its components when an outlet renders it.
 */
const inProjection = (block: Block | undefined): boolean =>
  block !== undefined && block.template !== true && (block.projection === true || inProjection(block.parent));

/**
 * A component the template invokes, created through its factory where the placeholder sits, as
 * live lowering puts the component's root in place of the invocation.
 */
interface Invocation {
  readonly ordered: boolean;
  /** A fresh delegated root can use unclaimed caller bindings while its props are first parsed. */
  readonly initialAttributes: boolean;
  /** Dependent props must see the effective selector after the ordered attribute replay. */
  readonly selected: readonly string[];
  readonly names: readonly (readonly [string, string])[];
  readonly site: number;
  readonly factory: string;
  /** Literal prop attributes, which the component reads as HTML input. */
  readonly html: readonly (readonly [string, string])[];
  /** Literal attributes that are not props: the component's root takes them as an invocation's. */
  readonly attributes: readonly (readonly [string, string])[];
  /** Bound props: each starts as its attribute text, then applies as its value whenever what it read changes. */
  readonly props: readonly { readonly name: string; readonly attribute: string; readonly expression: Lowered; readonly record: string;
    readonly fallback?: string;
    readonly availability?: string;
    readonly snapshot?: boolean;
    /** The prop's compact type, as source, which a bound value must satisfy to be written (none, 0, for a select prop). */
    readonly type: string }[];
  readonly events: Block["events"];
  readonly ref?: { readonly name: string; readonly iterated: boolean } | undefined;
  /** The parent's own content, projected into the component's slots. */
  readonly projection?: Block | undefined;
  /** The template's root: the parent delegates its root to this component and shares it. */
  readonly root: boolean;
  /** Two-way props' destinations, written when the component's root reports its control's value. */
  readonly controls: readonly string[];
  /** `$value` or `$html` on the invocation: its first value is the content projected into the component. */
  readonly content?: { readonly kind: "value" | "html"; readonly expression: Lowered } | undefined;
  /**
   * A component at the top of the content projected into a slot with `accepts` is created at once.
   * If it delegates, the matching tag owns the receiver's list entry and borrowed slots.
   */
  readonly accepted?: string;
}

/** Whether a block, or a region below it, listens: removing it must stop those listeners. */
function disposable(block: Block): boolean {
  // Any slot may render a consumer's <template slot>, which its outlet lets go of.
  return block.events.length > 0 || block.invocations.length > 0 || block.regions.some((region) => region.kind === "slot") ||
    block.regions.some((region) => [region.block, ...region.arms ?? []].some(disposable));
}

export interface BlockPlan {
  readonly roots: readonly Root[];
  readonly root: Block;
  readonly blocks: readonly Block[];
  /** Initializer statements, in declaration order. */
  readonly initializers: readonly string[];
  readonly handlers: readonly HandlerPlan[];
  /** Immutable reference checks emitted once per module. */
  readonly referenceSchemas: readonly string[];
  /** Each computed root's index and lowered expression. */
  readonly computeds: readonly { readonly index: number; readonly source: string }[];
  readonly seeds: readonly { readonly index: number; readonly source: string }[];
  /** How many roots are `<state>`, and how many the controller's host shows; props' roots follow them. */
  readonly states: number;
  readonly shown: number;
  /** A root `$with`: its alias's root, and its value, refreshed before each render. */
  readonly aliased: readonly { readonly index: number; readonly value: Lowered }[];
  /** `<data>` reads: their state's root, declaration and parameters (a `from` one also recorded). */
  readonly reads: readonly { readonly index: number; readonly declaration: DataDeclaration;
    readonly parameters: readonly { readonly name: string; readonly from: boolean; readonly value: Lowered; readonly recorded: Lowered | undefined; readonly record: string }[] }[];
  /** A root `$match`: one root block per arm, and the arm index its tests choose. */
  readonly arms?: { readonly blocks: readonly Block[]; readonly nodes: readonly ElementNode[]; readonly select: Lowered };
  /** The `transitions` extension's document-level rules for this component's values. */
  readonly transitions?: string;
  /** The compiled handlers the root's `on:connect` and `on:disconnect` run. */
  readonly lifecycle: readonly { readonly type: "connect" | "disconnect"; readonly handler: string }[];
  /** Each head declaration's element, as a source evaluated after each render (src/head.ts). */
  readonly head: readonly string[];
  /** Each declared script: its status root (-1 for an unnamed one) and the handlers its `on:load` and `on:error` run. */
  readonly scripts: readonly { readonly declaration: ScriptDeclaration; readonly root: number; readonly load?: string; readonly error?: string }[];
  /** What `<slot of>` outlets know of each accepted child's slots (`ChildSlots` in generated-runtime). */
  readonly children?: Readonly<Record<string, readonly [readonly string[], readonly string[], readonly string[], string]>>;
  /** Each accepted child's definition, by tag, whose slot declarations check `<slot of>` props. */
  readonly accepted?: Readonly<Record<string, ComponentDefinition>>;
}

/** "`a`", "`a` and `b`", "`a`, `b` and `c`". */
function listed(names: readonly string[]): string {
  const quoted = names.map((name) => `\`${name}\``);
  return quoted.length < 2 ? quoted.join("") : `${quoted.slice(0, -1).join(", ")} and ${quoted.at(-1)}`;
}

/** What the parser already rules out; reaching it is a compiler defect, reported at build time. */
function unreachable(what: string): never {
  throw new Error(`HTML Next compiler invariant: ${what}`);
}

/** A build-time stand-in for a check function, written into the module as `source`. */
interface CompactCheck { readonly js: string }

const FORMAT_CHECKS: Readonly<Record<string, string>> = {
  keyword: "keywordFormat", url: "urlFormat", email: "emailFormat", date: "dateFormat", month: "monthFormat",
  week: "weekFormat", time: "timeFormat", "datetime-local": "datetimeLocalFormat", datetime: "datetimeFormat",
  color: "colorFormat", "color-hex": "colorHexFormat", length: "lengthFormat", percentage: "percentageFormat",
  duration: "durationFormat",
};

/** The compact form of a declared type; kinds without a structure of their own check through a predicate. */
export function compactType(node: TypeNode): CompactType {
  switch (node.kind) {
    case "terminal": {
      const names: Readonly<Record<string, CompactType>> = {
        string: "s", boolean: "b", number: "n", integer: "i", null: "z", absent: "a", unknown: "?",
      };
      const plain = names[node.name];
      if (plain !== undefined) return plain;
      const format = FORMAT_CHECKS[node.name];
      const check: CompactCheck = format !== undefined ? { js: `formatOf(${format})` }
        : node.name === "function" ? { js: "isFunctionValue" }
        : node.name === "event" ? { js: "isNativeEvent" }
        : { js: `detailCheck(${checkSource(node)})` };
      return ["p", check];
    }
    case "keyword": return ["k", node.value];
    case "list": {
      return ["l", compactType(node.item)];
    }
    case "record": {
      return ["r", compactType(node.value)];
    }
    case "object": {
      const fields: unknown[] = [];
      for (const field of node.fields) {
        fields.push(field.name, compactType(field.type));
      }
      return node.open ? ["o", fields, 1] : ["o", fields];
    }
    case "union": {
      const members: CompactType[] = [];
      for (const member of node.members) {
        members.push(compactType(member));
      }
      return ["u", ...members];
    }
    // A write's immediate check is its base type's; null is never wrong-typed.
    case "constrained": return compactType(node.base);
    default:
      // A selected type depends on another declaration; a separated list checks its items.
      return ["p", { js: `detailCheck(${checkSource(node)})` } satisfies CompactCheck];
  }
}

function compactReferenceType(type: TypeNode): CompactType {
      switch (type.kind) {
        case "list": return ["l"];
        case "record": return ["r"];
        case "object": return ["o"];
        case "union": return ["u", ...type.members.map(compactReferenceType)];
        case "constrained": return compactReferenceType(type.base);
        default: return compactType(type);
      }
}

/** JavaScript for a compact type: JSON, with each predicate's check written as code. */
export function compactSource(type: unknown): string {
  if (Array.isArray(type)) return `[${type.map(compactSource).join(",")}]`;
  if (type !== null && typeof type === "object" && "js" in type) return (type as CompactCheck).js;
  return JSON.stringify(type);
}

const PLAIN_CHECKS: Readonly<Record<string, string>> = {
  string: "checkString", boolean: "checkBoolean", number: "checkNumber", integer: "checkInteger", null: "checkNull",
  absent: "checkAbsent", function: "checkFunction", event: "checkEvent", unknown: "checkUnknown",
};

/** JavaScript building a declared type's `TypeCheck` from the combinators it uses, as `typeCheck` builds it. */
export function checkSource(type: TypeInput): string {
  const node = normalizeType(type);
  switch (node.kind) {
    case "terminal":
      return PLAIN_CHECKS[node.name] ?? (node.name === "trusted-html" || node.name === "trusted-script"
        ? `checkTrusted(${JSON.stringify(node.name)})`
        : `checkFormat(${JSON.stringify(node.name)}, ${FORMAT_CHECKS[node.name] ?? unreachable(`a format check for \`${node.name}\``)})`);
    case "separated-list": return `checkSeparated(${checkSource(node.item)}, ${node.separator === "space"})`;
    case "keyword": return `checkKeyword(${JSON.stringify(node.value)})`;
    case "union": return `checkUnion([${node.members.map(checkSource).join(", ")}], ${JSON.stringify(formatType(node))})`;
    case "selected": return `checkSelectedType(${JSON.stringify(node.from)})`;
    case "constrained": {
      const { kind: _kind, base, ...constraint } = node;
      return `checkConstrained(${checkSource(base)}, ${JSON.stringify(base.kind === "terminal" ? base.name : "")}, ${JSON.stringify(constraint)})`;
    }
    case "list": return `checkList(${checkSource(node.item)})`;
    case "record": return `checkRecord(${checkSource(node.value)})`;
    case "object": return `checkObject([${node.fields.map((field) => `[${JSON.stringify(field.name)}, ${checkSource(field.type)}, ${field.optional}]`).join(", ")}], ${node.open})`;
  }
}

/** Whether `valueCheck` writes a type's check itself; a separated list or a selected type takes `checkSource`'s. */
const specialized = (node: TypeNode): boolean => {
  switch (node.kind) {
    case "terminal": case "keyword": return true;
    case "union": return node.members.every(specialized);
    case "constrained": return specialized(node.base);
    case "list": return specialized(node.item);
    case "record": return specialized(node.value);
    case "object": return node.fields.every((field) => specialized(field.type));
    default: return false;
  }
};

/**
 * JavaScript deciding what `parseTypedValue(value, type, "$", "value").ok` decides, written out for
 * one declared type: a JavaScript value, never HTML text, so it needs no literal parser.
 */
function valueCheck(node: TypeNode, value: string, depth: number): string {
  const item = `v${depth + 1}`;
  switch (node.kind) {
    case "terminal": {
      const plain: Readonly<Record<string, string>> = {
        string: `typeof ${value} == "string"`, boolean: `typeof ${value} == "boolean"`, number: `Number.isFinite(${value})`,
        integer: `Number.isInteger(${value})`, null: `${value} === null`, absent: `${value} === void 0`, unknown: "true",
        function: `typeof ${value} == "function"`, event: `isNativeEvent(${value})`,
      };
      const format = FORMAT_CHECKS[node.name];
      return plain[node.name] ?? (format === undefined ? `${checkSource(node)}(${value}, "$", "value").ok`
        : `(typeof ${value} == "string" && ${format}(${value}))`);
    }
    case "keyword": return `${value} === ${JSON.stringify(node.value)}`;
    case "union": return `(${node.members.map((member) => valueCheck(member, value, depth)).join(" || ")})`;
    case "constrained": {
      const { kind: _kind, base, values, ...bounds } = node;
      return `(${[valueCheck(base, value, depth), ...values === undefined ? [] : [`${JSON.stringify(values)}.includes(${value})`],
        ...Object.keys(bounds).length === 0 ? [] : [`!boundFailures(${value}, ${JSON.stringify(base.kind === "terminal" ? base.name : "")}, ${JSON.stringify(bounds)}).length`]].join(" && ")})`;
    }
    case "list": return `(Array.isArray(${value}) && ${value}.every((${item}) => ${valueCheck(node.item, item, depth + 1)}))`;
    case "record": return `(plainObject(${value}) && Object.values(${value}).every((${item}) => ${valueCheck(node.value, item, depth + 1)}))`;
    case "object": {
      // A declared field is present when `in` finds it, as `checkObject` reads it.
      const fields = node.fields.map((field) => {
        const name = JSON.stringify(field.name);
        const check = valueCheck(field.type, `${value}[${name}]`, depth);
        // An optional field that is missing or null is not present (types#null-and-missing-values).
        return field.optional ? `(${value}[${name}] == null || ${check})` : `${name} in ${value} && ${check}`;
      });
      const closed = node.open ? [] : [`Object.keys(${value}).every((${item}) => ${JSON.stringify(node.fields.map((field) => field.name))}.includes(${item}))`];
      return `(${[`plainObject(${value})`, ...fields, ...closed].join(" && ")})`;
    }
    default: return unreachable("a specialized check for this type");
  }
}

/** A request detail's or answer's check as source: specialized to its type, or the full check where `valueCheck` defers. */
export function valueCheckSource(type: TypeNode): string {
  return specialized(type) ? `(v0) => ${valueCheck(type, "v0", 0)}` : `detailCheck(${checkSource(type)})`;
}

/** A prop type's compiled checks (`PropChecks`) as source. */
function propChecks(type: TypeInput): string {
  const node = normalizeType(type);
  return `c: ${checkSource(node)}${node.kind === "terminal" ? `, t: ${JSON.stringify(node.name)}` : ""}, j: ${JSON.stringify(textForm(node))}, m: ${compactSource(compactType(node))}`;
}

/** Whether values of `type` may be lists or objects, whose conversion reads their contents. */
function mayContain(type: CompactType): boolean {
  if (typeof type !== "object") return type === 0 || type === "?";
  return type[0] !== "u" || type.some((member, index) => index > 0 && mayContain(member as CompactType));
}

function numberSource(value: number): string {
  if (Number.isNaN(value)) return "Number.NaN";
  if (value === Infinity) return "Infinity";
  if (value === -Infinity) return "-Infinity";
  return Object.is(value, -0) ? "-0" : String(value);
}

/** Source for a literal JSON-like value; objects and arrays are fresh at each evaluation. */
function valueSource(value: unknown): string {
  if (value === null || typeof value === "boolean") return String(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") return numberSource(value);
  if (Array.isArray(value)) return `[${value.map(valueSource).join(", ")}]`;
  return `{ ${Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => `${objectKey(key)}: ${valueSource(item)}`).join(", ")} }`;
}

/** A local name: a row's item, index, or a `$with`/`$match` alias. */
interface AliasEntry {
  readonly name: string;
  /** The level of the block whose record holds it. */
  readonly level: number;
  readonly kind: "item" | "index";
  /** A variable that holds it where it is evaluated (a function's parameter), not the record chain. */
  readonly source?: string;
  /** The holder record's field for it, as a scoped slot's prop values are held. */
  readonly field?: string;
}

interface Scope {
  readonly observesInputs?: boolean;
  readonly reference?: (node: ExpressionNode, path: ReferencePath, scope: Scope) => Lowered;
  readonly roots: readonly Root[];
  /** Local names, innermost last. */
  readonly aliases: readonly AliasEntry[];
  /** The nesting level of the block an expression is evaluated in; the root block is 0. */
  readonly level: number;
  /** The block at `level`, whose ancestors keep a parent link when a read walks up to them. */
  readonly block?: Block | undefined;
  /** Evaluated in a function whose `o` is its own parameter, so the block's own item is `r.i`. */
  readonly closure?: boolean | undefined;
  /** Declared types at build time, as the live scope answers them (`declareTypes`). */
  readonly types: TypeScope;
  /** The reads array an exact binding records every value it reads into (see `Binding.exact`). */
  readonly record?: string | undefined;
  /** An initializer of root N: roots from N on, and computeds, still read null, as live sets them. */
  readonly initializing?: number | undefined;
  /** A handler step: `$$event` is the event being handled. */
  readonly event?: boolean | undefined;
  /** A computed root's lowered expression (reads, result flags). */
  readonly computed?: ((index: number) => Lowered) | undefined;
}

/** Where a local name's value is read from the block evaluating it. */
function aliasSource(scope: Scope, entry: AliasEntry): string {
  if (entry.source !== undefined) return entry.source;
  const up = scope.level - entry.level;
  // Every block between the reader and the holder keeps a link to its parent's record.
  for (let block = scope.block, step = 0; step < up && block !== undefined; step += 1, block = block.parent) block.needsParent = true;
  const record = `r${".u".repeat(up)}`;
  if (entry.field !== undefined) return `${record}.${entry.field}`;
  if (entry.kind === "index") return `${record}.j`;
  return up === 0 && scope.closure !== true ? "o" : `${record}.i`;
}

/** A read, recorded when the binding is exact. */
const read = (scope: Scope, source: string): string => scope.record === undefined ? source : `rec(${scope.record}, ${source})`;

const ARITHMETIC = new Set(["+", "-", "*", "/"]);
/** The decimal operation `binaryValue` receives for each operator that rounds to its operands' places. */
const DECIMAL: Readonly<Record<string, string>> = { "+": "add", "-": "subtract", "*": "multiply", "%": "remainder" };

/** Source for a build-time dimension, which the shared helpers test against `undefined`. */
const dimensionSource = (dimension: string | undefined): string => dimension === undefined ? "undefined" : JSON.stringify(dimension);
const MATH = new Set(["abs", "round", "min", "max", "clamp"]);
const FORMAT = new Set(["format", "formatRange", "formatParts"]);

/** Lowered reads with nothing read yet: literals, and the base other results extend. */
function none(key: string, source: string): Lowered {
  return { source, bits: 0, nested: false, item: false, boolean: false, deep: false, contents: false, fails: false, key };
}

function lower(node: ExpressionNode, scope: Scope, base = false): Lowered {
  const path = !base && scope.reference !== undefined ? referencePath(node) : undefined;
  if (path !== undefined) return scope.reference!(node, path, scope);
  return lowerUnchecked(node, scope);
}

function lowerUnchecked(node: ExpressionNode, scope: Scope): Lowered {
  // A recorded evaluation is never shared: its reads array is its own.
  const key = `${scope.record ?? ""}${JSON.stringify(node)}`;
  switch (node.kind) {
    case "literal": {
      const value = node.value;
      if (value !== null && typeof value !== "string" && typeof value !== "boolean" && typeof value !== "number") unreachable("an expression's literal is null, a string, a boolean or a number");
      return { ...none(key, valueSource(value)), boolean: typeof value === "boolean" };
    }
    case "id": {
      // The innermost local of that name: an item, an index, which follow positions.
      const entry = scope.aliases.findLast((candidate) => candidate.name === node.name);
      if (entry !== undefined && entry.field !== undefined) {
        // A scoped slot's prop, by name; one this rendering's slot does not give is the consumer's own.
        const outer = lower(node, { ...scope, aliases: scope.aliases.filter((alias) => alias !== entry) });
        const holder = aliasSource(scope, entry);
        const name = JSON.stringify(node.name);
        return { ...outer, ...none(key, read(scope, `(${name} in ${holder} ? ${holder}[${name}] : ${outer.source})`)),
          bits: outer.bits, nested: outer.nested, item: true, deep: true, fails: outer.fails };
      }
      if (entry !== undefined) {
        const source = read(scope, aliasSource(scope, entry));
        return entry.kind === "index" ? { ...none(key, source), item: true, positional: levelBit(entry.level) }
          : { ...none(key, source), item: true, deep: true,
            items: levelBit(entry.level) };
      }
      if (node.name === "$$event" && scope.event === true) return { ...none(key, "e"), deep: true };
      const index = scope.roots.findIndex((root) => root.name === node.name);
      // Only a consumer's scoped-slot template defers names; one nothing provides fails when read, as live's does.
      if (index < 0) return none(key, `undeclared(${JSON.stringify(node.name)})`);
      const root = scope.roots[index]!;
      if (scope.initializing !== undefined && (index >= scope.initializing || root.computed !== undefined)) return none(key, "null");
      if (root.computed !== undefined) {
        // A computed reads what its expression reads; its bindings recompute it lazily, as live does.
        const value = scope.computed!(index);
        return { ...value, key, item: false, source: read(scope, scope.observesInputs
          ? `inputRead(g(${index}), inputStatus(${index}))` : `g(${index})`) };
      }
      const raw = root.initializer === undefined ? `v[${index}]` : `E.read(${index})`;
      const source = root.undefinable === true ? `rootValue(${raw}, ${JSON.stringify(root.name)})` : raw;
      // A boolean root is only ever a boolean once its initial value is one (an absent value is null).
      return {
        ...none(key, read(scope, scope.observesInputs ? `inputRead(${source}, inputStatus(${index}))` : source)), bits: rootBit(index), ...index >= 29 ? { overflow: [index] } : {},
        boolean: root.type === "b" && root.initial !== "null" && root.checked !== true, deep: mayContain(root.type),
      };
    }
    case "member": {
      const object = lower(node.object, scope, true);
      return {
        ...object, key, boolean: false, deep: true,
        source: read(scope, `${object.fails ? "readFailing" : "readMember"}(${object.source}, ${JSON.stringify(node.key)})`),
        // A read below a root follows that root's data; a read below the item is item data.
        nested: object.nested || !object.item && object.bits !== 0,
      };
    }
    case "index": {
      const object = lower(node.object, scope, true);
      const index = lower(node.index, scope);
      const both = merge(object, index);
      return {
        ...none(key, read(scope, `readIndex(${object.source}, ${index.source})`)), ...both, deep: true,
        nested: both.nested || !object.item && object.bits !== 0,
      };
    }
    case "unary": {
      if (node.op === "-") {
        const operand = lower(node.operand, scope);
        const dimension = dimensionType(node.operand, scope.types);
        return { ...operand, key, boolean: false, deep: false, source: `negate(${operand.source}, ${dimensionSource(dimension)})` };
      }
      const operand = truthiness(lower(node.operand, scope), scope.record);
      return operand.fails
        ? { ...operand, source: `notValue(${operand.source})`, boolean: false, deep: false, key }
        : { ...operand, source: `!${operand.source}`, boolean: true, deep: false, key };
    }
    case "binary": {
      const left = lower(node.left, scope);
      const right = lower(node.right, scope);
      const fails = left.fails || right.fails;
      if (node.op === "and" || node.op === "or") {
        const a = truthiness(left, scope.record);
        const b = truthiness(right, scope.record);
        return fails
          ? { ...none(key, `((q) => q === NONCONFORMING ? q : ${node.op === "and" ? `q ? ${b.source} : false` : `q ? true : ${b.source}`})(${a.source})`), ...merge(a, b), fails: true }
          : { ...none(key, `(${a.source} ${node.op === "and" ? "&&" : "||"} ${b.source})`), ...merge(a, b), boolean: true };
      }
      if (node.op === "=" || node.op === "!=") {
        const present = (node: ExpressionNode, value: Lowered): boolean =>
          node.kind === "literal" && typeof node.value !== "symbol" || value.boolean && !value.fails;
        const direct = !fails && present(node.left, left) && present(node.right, right);
        return { ...none(key, direct ? `(${left.source} ${node.op === "=" ? "===" : "!=="} ${right.source})`
          : `equalValue(${left.source}, ${right.source}${node.op === "!=" ? ", true" : ""})`), ...merge(left, right), boolean: direct };
      }
      const arithmetic = ARITHMETIC.has(node.op);
      const dimensional = arithmetic || ["<", "<=", ">", ">="].includes(node.op);
      const leftDimension = dimensional ? dimensionType(node.left, scope.types) : undefined;
      const rightDimension = dimensional ? dimensionType(node.right, scope.types) : undefined;
      const whole = (operand: ExpressionNode): boolean =>
        wholeNumber(operand, (read) => declaredExpressionType({ ast: read }, scope.types));
      const decimal = DECIMAL[node.op] !== undefined && !(whole(node.left) && whole(node.right)) ? DECIMAL[node.op] : undefined;
      const dimensions = leftDimension === undefined && rightDimension === undefined ? decimal === undefined ? "" : ", undefined, undefined"
        : `, ${dimensionSource(leftDimension)}, ${dimensionSource(rightDimension)}`;
      return {
        ...none(key, `binaryValue(${JSON.stringify(node.op)}, ${left.source}, ${right.source}${dimensions}${decimal === undefined ? "" : `, ${decimal}`})`),
        ...merge(left, right), fails: fails || arithmetic && !finiteStep(node, operand => {
          const type = declaredExpressionType({ ast: operand }, scope.types);
          return type?.kind === "terminal" && (type.name === "number" || type.name === "integer");
        }),
      };
    }
    case "conditional": {
      const test = truthiness(lower(node.test, scope), scope.record);
      const consequent = lower(node.consequent, scope);
      const alternate = lower(node.alternate, scope);
      const both = merge(test, merge(consequent, alternate));
      return {
        ...none(key, test.fails
          ? `((q) => q === NONCONFORMING ? q : q ? ${consequent.source} : ${alternate.source})(${test.source})`
          : `(${test.source} ? ${consequent.source} : ${alternate.source})`),
        ...both, boolean: consequent.boolean && alternate.boolean, deep: consequent.deep || alternate.deep,
      };
    }
    case "call": {
      const args = node.args.map((argument) => lower(argument, scope));
      const reads = args.reduce<Reads>((all, argument) => merge(all, argument), NO_READS);
      if (node.fn === "default") {
        if (args.length !== 2) return { ...none(key, "NONCONFORMING"), fails: true };
        const [value, fallback] = args as [Lowered, Lowered];
        return {
          ...none(key, scope.observesInputs
            ? `inputDefault(() => ${value.source}, () => ${fallback.source}, ABSENT)`
            : `((q) => q === ABSENT || q == null ? ${fallback.source} : q)(${value.source})`), ...reads,
          boolean: value.boolean && fallback.boolean, deep: value.deep || fallback.deep,
        };
      }
      // Text and formatting read a list's or object's contents, as a converting binding does.
      const values = (): string => `[${args.map((argument) =>
        scope.record !== undefined && argument.deep ? `recContents(${scope.record}, ${convertible(argument)})` : convertible(argument)).join(", ")}]`;
      const contents = args.reduce<Reads>((all, argument) => {
        const read = converted(argument);
        return merge(all, { ...read, contents: read.contents || itemContainer(argument) });
      }, NO_READS);
      if (node.fn === "concat" || node.fn === "join") {
        return { ...none(key, `textCall(${JSON.stringify(node.fn)}, ${values()})`), ...contents, fails: true };
      }
      if (FORMAT.has(node.fn)) {
        const type = node.args.length === 0 ? undefined : expressionFormattingType(node.args[0]!, scope.types);
        return {
          ...none(key, `formatCall(${JSON.stringify(node.fn)}, ${values()}, ${dimensionSource(type)})`), ...contents,
          fails: true, deep: node.fn === "formatParts",
        };
      }
      if (!MATH.has(node.fn) || !mathArity(node.fn, args.length)) return { ...none(key, "NONCONFORMING"), fails: true };
      const dimension = dimensionType(node.args[0]!, scope.types);
      const dimensions = dimension === undefined ? "[]"
        : `[${node.args.map((argument) => dimensionSource(dimensionType(argument, scope.types))).join(", ")}]`;
      return {
        ...none(key, `mathCall(${JSON.stringify(node.fn)}, [${args.map((argument) => argument.source).join(", ")}], ${dimensionSource(dimension)}, ${dimensions})`),
        ...reads, fails: true,
      };
    }
    case "object": {
      const values = node.pairs.map((pair) => lower(pair.value, scope));
      const reads = values.reduce<Reads>((all, value) => merge(all, value), NO_READS);
      const source = reads.fails
        ? `recordValue(${JSON.stringify(node.pairs.map((pair) => pair.key))}, [${values.map((value) => value.source).join(", ")}])`
        : `{ ${node.pairs.map((pair, index) => `${JSON.stringify(pair.key)}: ${values[index]!.source}`).join(", ")} }`;
      return { ...none(key, source), ...reads, deep: true };
    }
    case "array": {
      const items = node.items.map((item) => lower(item, scope));
      const reads = items.reduce<Reads>((all, item) => merge(all, item), NO_READS);
      const list = `[${items.map((item) => item.source).join(", ")}]`;
      return { ...none(key, reads.fails ? `listValue(${list})` : list), ...reads, deep: true };
    }
  }
}

type Reads = Pick<Lowered, "bits" | "nested" | "item" | "contents" | "fails" | "positional" | "items" | "overflow">;

/** What reads nothing: the seed of reads merged over a literal's or call's parts, which may be none. */
const NO_READS: Reads = { bits: 0, nested: false, item: false, contents: false, fails: false };

function merge(left: Reads, right: Reads): Reads {
  return {
    bits: left.bits | right.bits, nested: left.nested || right.nested, item: left.item || right.item,
    contents: left.contents || right.contents, fails: left.fails || right.fails,
    positional: (left.positional ?? 0) | (right.positional ?? 0),
    items: (left.items ?? 0) | (right.items ?? 0),
    ...left.overflow === undefined && right.overflow === undefined ? {}
      : { overflow: [...new Set([...left.overflow ?? [], ...right.overflow ?? []])] },
  };
}

/** The parameters a key function reads: its item, then its position and count, then the owner record. */
function keyParameters(source: string): string {
  return /\br\b/.test(source) ? "o, j, l, r" : /\b[jl]\b/.test(source) ? "o, j, l" : "o";
}

/** Whether a list's rows or key reach the record of the block holding it. */
function listOwned(region: Region): boolean {
  return region.block.needsParent === true || region.key !== undefined && /\br\b/.test(region.key.source);
}

/** Every expression a block, or anything below it (nested rows included), evaluates. */
function* expressionsBelow(block: Block): Generator<Lowered> {
  for (const binding of block.bindings) {
    yield binding.expression;
    for (const part of binding.parts ?? []) if (typeof part !== "string") yield part;
  }
  for (const invocation of block.invocations) {
    for (const prop of invocation.props) yield prop.expression;
    if (invocation.projection !== undefined) yield* expressionsBelow(invocation.projection);
  }
  for (const region of block.regions) {
    for (const value of [region.test, region.list, region.key, ...region.props ?? []]) if (value !== undefined) yield value;
    for (const body of [region.block, ...region.arms ?? []]) yield* expressionsBelow(body);
  }
}

/** Whether converting the value may read the contents of a list or object the row's item reached. */
function itemContainer(value: Lowered): boolean {
  return value.item && value.deep;
}

/** Source that converts `value`, flagging the row when an item-reached container is converted. */
function convertible(value: Lowered): string {
  return itemContainer(value) ? `trackContainer(r, ${value.source})` : value.source;
}

/** Applies the interpreter's truthiness; converting a possible container reads its contents. */
function truthiness(value: Lowered, record?: string): Lowered {
  const operand = record !== undefined && value.deep ? `recLength(${record}, ${convertible(value)})` : convertible(value);
  return value.boolean ? value : {
    ...converted(value), source: `${value.fails ? "truthyValue" : "truthy"}(${operand})`,
    boolean: !value.fails, deep: false, contents: value.contents || itemContainer(value),
  };
}

/** A conversion of a possible container depends on its contents, so it also follows NESTED. */
function converted(value: Lowered): Lowered {
  return { ...value, nested: value.nested || value.deep && !value.item };
}

function maskOf(value: Lowered): number {
  return value.bits | (value.nested || value.item ? NESTED : 0) | (value.positional ? POSITION : 0);
}

/** The mask of an outer-state sweep: what a row at `level` reads that is not its own item or position. */
function outerOf(value: Lowered, level: number): number {
  const outer = levelBit(level) - 1;
  return value.bits | (value.nested || (value.items ?? 0) & outer ? NESTED : 0) | ((value.positional ?? 0) & outer ? POSITION : 0);
}

/** A root the template and the controller only read: a context, or a slot's `as` list. */
const readOnlyRoot = (root: Root): boolean => root.context !== undefined || root.list !== undefined;

function compileRoots(definition: ComponentDefinition): Root[] {
  const declarations = definition.declarations ?? [];
  const conforming = conformingStates(definition);
  const states: Root[] = [];
  const computeds: Root[] = [];
  const contexts: Root[] = [];
  const reads: Root[] = [];
  for (const declaration of declarations) {
    if (declaration.kind === "handler" || declaration.kind === "event") continue;
    // A declared read's state starts pending, as live's does, until its request settles.
    if (declaration.kind === "data") {
      reads.push({ name: declaration.name, type: "?", initial: "{ pending: true, value: null, error: null, ok: false }", data: declaration });
      continue;
    }
    // A context reads an ancestor's state, which says nothing about its type here.
    if (declaration.kind === "context") {
      contexts.push({ name: declaration.as ?? declaration.name, type: "?", initial: "null", context: { from: declaration.from, name: declaration.name } });
      continue;
    }
    if (declaration.kind !== "state" && declaration.kind !== "computed") unreachable(`a ${declaration.kind} declaration is compiled`);
    const node = declarationTypeNode(declaration.type, declaration.shape);
    // An untyped root says nothing about its value, so it may also hold undefined.
    const type = node === undefined ? "?" : compactType(node);
    const undefinable = node === undefined || parseTypedValue(undefined, node, "$", "value").ok;
    if (declaration.kind === "computed") {
      computeds.push({ name: declaration.name, type, initial: "undefined", computed: declaration.expression, checked: node !== undefined });
      continue;
    }
    if (declaration.initializer !== undefined) {
      states.push({ name: declaration.name, type, initial: "null", initializer: declaration.initializer, checked: node !== undefined, undefinable });
      continue;
    }
    const literal = declaration.expression === undefined ? { value: null } : literalInitial(declaration.expression.ast);
    if (literal === undefined) {
      states.push({ name: declaration.name, type, initial: "null", init: declaration.expression, checked: node !== undefined, undefinable });
      continue;
    }
    // A literal that conforms keeps every read of the root free of the reference check.
    states.push({
      name: declaration.name, type, initial: valueSource(literal.value), undefinable,
      checked: node !== undefined && !conforming.has(declaration.name),
    });
  }
  // Each slot's `as` list follows, read-only.
  const lists: Root[] = Object.entries(definition.contract.slots ?? {}).flatMap(([slot, declaration]) => declaration.as === undefined ? []
    : [{ name: declaration.as, type: "?" as const, initial: "null", list: { slot, accepts: declaration.accepts ?? [] } }]);
  // Props follow, read-only: an accepted value always satisfies its type, so reads need no check.
  const props: Root[] = Object.entries(definition.contract.props).map(([name, prop]) => {
    // A select prop's type follows its selector, so every read checks it against the current choice.
    if (prop.select !== undefined) return { name, type: "?", initial: "null", checked: true, prop: true };
    const type = compactType(normalizeType(prop.type));
    return { name, type, initial: "null", prop: true };
  });
  // A named declared script's status reads as a `<data>` read's state does, starting before insertion.
  const scripts: Root[] = (definition.scripts ?? []).flatMap((script, index) => script.name === undefined ? []
    : [{ name: script.name, type: "?" as const, initial: "{ pending: false, ok: false, error: null }", script: index }]);
  return [...states, ...computeds, ...contexts, ...lists, ...props, ...reads, ...scripts];
}


interface HandlerPlan {
  readonly name: string;
  readonly lines: readonly string[];
}

class Planner {
  readonly blocks: Block[] = [];
  readonly scope: Scope;
  private recordings = 0;
  private readonly computeds = new Map<number, Lowered>();
  private readonly computing = new Set<number>();
  /** Initializer statements, in declaration order. */
  readonly initializers: string[] = [];
  private readonly referenceMetadata = new ReferenceSchemas(type => compactSource(compactReferenceType(type)), "RC");
  readonly referenceSchemas = this.referenceMetadata.sources;
  readonly handlers = new Map<string, HandlerPlan>();
  /** The projection being planned, and the component it is projected into, whose slots name its carriers' props. */
  private projecting: { block: Block; readonly definition: ComponentDefinition } | undefined;
  /** The next block planned is a consumer's <template slot> content. */
  private templateContent = false;
  /** The next block planned is the body of a region whose children a slot's `as` list reads. */
  private listingContent = false;
  /** The `transitions` extension's rules, by the class each value's elements carry. */
  readonly transitionRules = new Map<string, string>();

  constructor(readonly roots: readonly Root[], readonly definition: ComponentDefinition,
    readonly invocations: ReadonlyMap<string, Invoked> = new Map(), readonly transitions = false) {
    const types: TypeScope = { get: () => undefined };
    declareTypes(types, definition);
    this.scope = { roots, aliases: [], level: 0, types, computed: (index) => this.computedLowered(index) };
    roots.forEach((root, index) => {
      // Live evaluates initializers with `evalValue`, without reference checks.
      if (root.init !== undefined) this.initializers.push(`  v[${index}] = ${lower(root.init.ast, { ...this.scope, initializing: index }).source};`);
    });
  }

  /** A computed's lowered expression; a cycle reads nothing more and fails HR006 when it computes. */
  computedLowered(index: number): Lowered {
    const known = this.computeds.get(index);
    if (known !== undefined) return known;
    if (this.computing.has(index)) return none(`computed:${index}`, "undefined");
    this.computing.add(index);
    try {
      const expression = this.roots[index]!.computed;
      const value = expression === undefined ? none(`computed:${index}`, "null") : this.checked(expression, { ...this.scope, observesInputs: true });
      this.computeds.set(index, value);
      return value;
    } finally { this.computing.delete(index); }
  }

  /** Compiles a handler's steps once, as `runHandler` runs them: `(e) => { … }`. */
  handler(name: string): HandlerPlan {
    const known = this.handlers.get(name);
    if (known !== undefined) return known;
    const declaration = (this.definition.declarations ?? []).find((candidate) => candidate.kind === "handler" && candidate.name === name);
    if (declaration?.kind !== "handler") unreachable(`an event names the declared handler \`${name}\``);
    const scope: Scope = { ...this.scope, event: true };
    const lines: string[] = [];
    const events = this.definition.declarations ?? [];
    for (const step of declaration.steps) {
      const body: string[] = [];
      if (step.kind === "set") {
        const value = this.checked(step.value, scope);
        const segments = step.writablePath.map((segment) => typeof segment === "object"
          ? lower(segment.expression, scope).source : JSON.stringify(segment));
        const dynamic = step.writablePath.some((segment) => typeof segment === "object");
        body.push(`const x = ${value.source};`);
        const write = `setState(I, p, x, ${JSON.stringify(`handler:${name}:${step.path}`)}, ${JSON.stringify(step.path)});`;
        const resolved = dynamic ? "if (p.every((k) => typeof k === \"string\" || typeof k === \"number\")) " : "";
        body.push(value.fails ? `if (x !== NONCONFORMING) { const p = [${segments.join(", ")}]; ${resolved}${write} }`
          : `const p = [${segments.join(", ")}]; ${resolved}${write}`);
      } else if (step.kind === "dispatch") {
        const detail = step.value === undefined ? undefined : this.checked(step.value, scope);
        const declared = events.find((candidate) => candidate.kind === "event" && candidate.name === step.event);
        const target = step.target === undefined ? "element" : `refTargets(I.r[${JSON.stringify(step.target)}])`;
        body.push(`const x = ${detail === undefined ? "undefined" : detail.source};`);
        const dispatch = `dispatchDeclared(${target}, ${JSON.stringify(step.event)}, x, S.d?.[${JSON.stringify(step.event)}]);`;
        body.push(detail?.fails === true ? `if (x !== NONCONFORMING) ${dispatch}` : dispatch);
        void declared;
      } else {
        const target = `I.r[${JSON.stringify(step.target)}]`;
        body.push(`const t = ${target}; const x = Array.isArray(t) ? t[0] : t;`,
          step.kind === "focus" ? "x?.focus();" : "x?.reportValidity?.();");
      }
      if (step.guard === undefined) lines.push(`    { ${body.join(" ")} }`);
      else {
        const guard = this.checked(step.guard, scope);
        lines.push(`    { const q = ${guard.source}; if (q !== NONCONFORMING && truthy(q)) { ${body.join(" ")} } }`);
      }
    }
    const plan = { name: `h${this.handlers.size}`, lines };
    this.handlers.set(name, plan);
    return plan;
  }

  /** Reuses the compiler's finite, immutable schema encoding. */
  private schema(type: TypeNode | undefined, depth: number): string {
    return this.referenceMetadata.reference(type, depth);
  }

  /** Checks the final reference where it executes, without checking intermediate containers. */
  private reference(expression: string, node: ExpressionNode, path: ReferencePath, scope: Scope): Lowered {
    const shadow = scope.aliases.findLast(candidate => candidate.name === path.root);
    const type = shadow === undefined ? declaredTypeAt(this.definition, [path.root]) : scope.types.typeOfDeclaredPath?.(path.root);
    const select = shadow === undefined ? this.definition.contract.props[path.root]?.select : undefined;
    const root = this.roots.findIndex(root => root.name === path.root);
    if (select === undefined && (type === undefined || shadow === undefined && path.steps.length === 0 && this.roots[root]?.checked !== true)) {
      return lower(node, scope, true);
    }
    const dynamic = path.staticKeys === undefined;
    const schema = (root: TypeNode | undefined): string => {
      if (!dynamic) for (const key of path.staticKeys!) root = root === undefined ? undefined : typeAtKey(root, key);
      return this.schema(root, dynamic ? path.steps.length : 0);
    };
    let descriptor = select === undefined ? schema(type) : "0";
    let selector: Reads = NO_READS;
    if (select !== undefined) {
      const index = this.roots.findIndex(root => root.name === select.from);
      if (index < 0) unreachable(`a select prop's selector \`${select.from}\` is a root`);
      selector = { ...NO_READS, bits: rootBit(index), ...index >= 29 ? { overflow: [index] } : {} };
      descriptor = `(${select.options.map(option => `v[${index}] === ${JSON.stringify(option.value)} ? ${schema(normalizeType(option.type))} : `).join("")}${schema({ kind: "terminal", name: "null" })})`;
    }
    const key = JSON.stringify(`expression:${expression}:${path.name}`);
    const name = JSON.stringify(path.name);
    if (descriptor === "0") return lower(node, scope, true);
    if (!dynamic) {
      const value = lower(node, scope, true);
      return { ...value, ...merge(value, selector), fails: true,
        source: `checkedReferenceValue(S, ${value.source}, ${descriptor}, ${key}, ${name})` };
    }
    let value = lower({ kind: "id", name: path.root }, scope, true);
    const lines = [`let x = ${value.source}, t = ${descriptor}, k;`];
    for (const step of path.steps) {
      const key = typeof step.key === "object" ? lower(step.key, scope) : none("", valueSource(step.key));
      lines.push(`k = ${key.source}; x = ${read(scope, `${step.member ? "readFailing" : "readIndex"}(x, k)`)}; t = referenceSchemaAt(t, k);`);
      value = { ...value, ...merge(value, key), deep: true, boolean: false,
        nested: value.nested || !value.item && value.bits !== 0 };
    }
    return { ...value, ...merge(value, selector), fails: true,
      source: `(() => { ${lines.join(" ")} return checkedReferenceValue(S, x, t, ${key}, ${name}); })()` };
  }

  /** Lowers with actual-read checks; static dependency discovery remains a separate compiler pass. */
  checked(plan: CompiledExpression, scope: Scope): Lowered {
    return lower(plan.ast, { ...scope, reference: (node, path, active) => this.reference(plan.source, node, path, active) });
  }

  /**
   * A two-way destination, resolved when the control reports as `setWritablePath` resolves it: an
   * outer local's object, or a root's name, then each key; an index that is not a string or number
   * writes nothing. It runs in the control's listener, where the block's own item is `r.i`.
   */
  /** A two-way path's resolver, and the loops whose positions it reads (`rows[$i]`), which their lists must then keep. */
  writable(path: WritablePath, scope: Scope): { source: string; positional: number } {
    const closure: Scope = { ...scope, closure: true };
    // A field of a loop item is written through the item itself, so the row needs no live position.
    const at = path.findLastIndex((step, index) => index < path.length - 1 && typeof step === "object" && step.item !== undefined &&
      scope.aliases.some((alias) => alias.kind === "item" && alias.name === step.item));
    const through = at < 0 ? undefined : scope.aliases.findLast((alias) => alias.kind === "item" && alias.name === (path[at] as { item: string }).item);
    const [root, ...steps] = through === undefined ? path : [undefined, ...path.slice(at + 1)];
    const local = through ?? scope.aliases.findLast((alias) => alias.name === root);
    const first = local === undefined ? JSON.stringify(root) : aliasSource(closure, local);
    const lowered = steps.map((step) => typeof step === "object" ? lower(step.expression, closure) : undefined);
    const keys = steps.map((step, index) => lowered[index]?.source ?? JSON.stringify(step));
    const dynamic = steps.some((step) => typeof step === "object");
    return {
      source: `() => { const p = [${[first, ...keys].join(", ")}]; return ${dynamic
        ? 'p.every((k, i) => i === 0 || typeof k === "string" || typeof k === "number") ? p : undefined' : "p"}; }`,
      positional: lowered.reduce((mask, key) => mask | (key?.positional ?? 0), 0),
    };
  }

  /** A fresh reads array name for an exact binding. */
  recording(scope: Scope): Scope {
    return { ...scope, record: `f${this.recordings++}` };
  }

  block(element: ElementNode, row: boolean, outer: Scope, root: boolean, svg: boolean, alias = row,
    projecting?: { block: Block; definition: ComponentDefinition }): Block {
    // The root's prototype is a fragment of its children, which are SVG when the root is `<svg>`;
    // a `<template>` body is a fragment of its children too.
    const fragment = root || element.name === "template";
    const block: Block = {
      id: this.blocks.length, spec: undefined, sites: [], bindings: [], regions: [], row,
      svg: root ? element.name === "svg" : svg, events: [], refs: [], selects: [], alias, level: outer.level, parent: root ? undefined : outer.block,
      invocations: [], scopes: [],
    };
    this.blocks.push(block);
    if (projecting !== undefined) {
      projecting.block = block;
      block.projection = true;
    }
    if (this.templateContent) {
      this.templateContent = false;
      block.template = true;
    }
    if (this.listingContent) {
      this.listingContent = false;
      block.listing = true;
    }
    const scope: Scope = { ...outer, block };
    if (fragment && !root) {
      // A `<template $each>` row is several nodes, between item markers as live renders them.
      if (row) block.ranged = true;
      const spec: unknown[] = ["", []];
      spec.push(...this.children(block, element, element.children, [], 0, scope, svg));
      (block as { spec: unknown }).spec = spec;
      return block;
    }
    const spec = this.element(block, element, [], scope, root, svg);
    // The root's own element is the factory's; its children clone from a fragment. An invocation's
    // block starts from its placeholder, and its node becomes the component's root.
    (block as { spec: unknown }).spec = spec === 5 ? 5 : root ? ["", [], ...spec.slice(2)] : spec;
    return block;
  }

  site(block: Block, path: readonly number[]): number {
    const key = path.join(".");
    const index = block.sites.findIndex((candidate) => candidate.join(".") === key);
    if (index >= 0) return index;
    block.sites.push([...path]);
    return block.sites.length - 1;
  }

  /**
   * The `transitions` extension: the element's name and class, as style bindings that also apply
   * when it hydrates, and the rules that animate its class.
   */
  transition(block: Block, transition: ElementTransition, path: readonly number[], scope: Scope): void {
    const source = this.definition.source.file;
    const location = transition.line === undefined || transition.column === undefined ? undefined : { line: transition.line, column: transition.column };
    if (!this.transitions) {
      fail("HT024", `\`$transition\` and \`$transition-name\` use the \`${TRANSITIONS_EXTENSION}\` extension, which this build does not enable. Enable it with the html-next Vite plugin's \`extensions: ["${TRANSITIONS_EXTENSION}"]\` option.`, source, location);
    }
    const timing = parseTransitionValue(transition.value ?? "", source, location);
    const cls = transitionClass(timing);
    if (!this.transitionRules.has(cls)) this.transitionRules.set(cls, transitionCss(timing, cls));
    const site = this.site(block, path);
    block.bindings.push({ site, kind: "style", name: "view-transition-class", expression: none("transition-class", JSON.stringify(cls)), initial: "undefined" });
    let name = none("transition-name", JSON.stringify("match-element"));
    if (transition.namePlan !== undefined) {
      const value = this.checked(transition.namePlan, scope);
      // A nonconforming name falls back to the element's own identity rather than leaving the last one.
      name = { ...value, source: `transitionName(${value.source})`, fails: false };
    }
    block.bindings.push({ site, kind: "style", name: "view-transition-name", expression: name, initial: "undefined" });
    block.transitions = true;
  }

  element(block: Block, node: ElementNode, path: readonly number[], scope: Scope, root: boolean, parentSvg: boolean, ordered = false): unknown[] | 5 {
    if (EXCLUDED.has(node.name)) unreachable("a <template> without a flow renders as its content");
    // A component the graph compiles renders through its factory; any other custom element is an
    // element, as an unregistered one is to live lowering.
    // A root that is another component's invocation delegates to it: they share its root.
    const invoked = (!root || this.definition.root?.kind === "component") && node.name.includes("-") ? this.invocations.get(node.name) : undefined;
    if (invoked !== undefined) return this.invocation(block, node, path, scope, invoked, parentSvg);
    if (node.ref !== undefined) {
      block.refs.push({ site: this.site(block, path), name: node.ref, iterated: iteratedRefNames(this.definition).has(node.ref) });
    }
    for (const event of node.events ?? []) {
      block.events.push({ site: this.site(block, path), name: event.name, handler: this.handler(event.handler).name, modifiers: event.modifiers });
    }
    if (node.transition !== undefined) this.transition(block, node.transition, path, scope);
    const literals = node.attributes.filter((attribute) => attribute.kind === "literal");
    const svg = parentSvg || node.name === "svg";
    const literal = (name: string): string | undefined =>
      literals.find((attribute) => attribute.name === name)?.value;
    let content: Lowered | undefined;
    let html: Lowered | undefined;
    const selectValue = (name: string): boolean => node.name === "select" && name === "value";
    const forwards = ordered || orderedAttributeWrites(node.attributes);
    const bindingStart = block.bindings.length;
    for (const attribute of node.attributes) {
      if (attribute.kind === "forward") {
        block.bindings.push({ site: this.site(block, path), kind: "forward", name: "", expression: none("attribute-inputs", "attributes"), initial: "undefined", ordered: true });
        continue;
      }
      if (attribute.kind === "literal" && forwards) {
        if (node.attributes.some(binding => binding.kind === "attribute" && binding.target === undefined && binding.name === attribute.name)) continue;
        block.bindings.push({ site: this.site(block, path), kind: "attribute", name: attribute.name, expression: none(`literal:${attribute.name}:${attribute.value}`, JSON.stringify(attribute.value)), initial: "undefined", ordered: true });
        continue;
      }
      if (attribute.kind === "literal") continue;
      // A property (a bound control's value included) is written with each new result, as the element
      // may have changed it; every other binding writes only a result that differs from its last.
      const exact = attribute.kind === "property" || attribute.kind === "attribute" && attribute.twoWay === true;
      const bindingScope = exact ? this.recording(scope) : scope;
      const plan = attribute.expressionPlan ?? compileExpression(attribute.expression);
      const expression = this.checked(plan, bindingScope);
      if (attribute.kind === "directive") {
        if (attribute.name === "html") html = expression;
        else content = expression;
        continue;
      }
      const site = this.site(block, path);
      if (attribute.kind === "property") {
        block.bindings.push({
          site, kind: "property", name: attribute.name, expression, initial: "undefined", exact: bindingScope.record, select: selectValue(attribute.name),
          ...selectValue(attribute.name) ? { apply: this.checked(plan, { ...scope, closure: true }) } : {},
        });
        continue;
      }
      if (attribute.twoWay === true) {
        if (attribute.writablePath === undefined || attribute.writablePath.length < 2 && scope.aliases.some((alias) => alias.name === attribute.writablePath![0])) unreachable("a two-way binding writes a state-rooted path");
        const writable = this.writable(attribute.writablePath, scope);
        block.bindings.push({
          site, kind: "control", name: svg ? svgAttributeName(attribute.name) : attribute.name,
          expression: writable.positional ? { ...expression, positional: (expression.positional ?? 0) | writable.positional } : expression, initial: "undefined",
          exact: bindingScope.record, select: selectValue(attribute.name), path: writable.source,
          ...selectValue(attribute.name) ? { apply: this.checked(plan, { ...scope, closure: true }) } : {},
        });
        continue;
      }
      if (attribute.target === "class") {
        // The root's invocation may carry the class, so its first evaluation always writes.
        const initial = root || node.attributes.some(attribute => attribute.kind === "attribute" && attribute.name === "class" && attribute.target === undefined)
          ? "undefined" : String((literal("class") ?? "").split(/[\t\n\f\r ]+/).includes(attribute.name));
        block.bindings.push({ site, kind: "class", name: attribute.name, expression, initial });
        continue;
      }
      if (attribute.target === "style") {
        block.bindings.push({ site, kind: "style", name: attribute.name, expression, initial: "undefined" });
        continue;
      }
      const name = svg ? svgAttributeName(attribute.name) : attribute.name;
      const value = literal(attribute.name);
      block.bindings.push({
        site, kind: isUrlAttribute(name) ? "url" : "attribute", name, expression,
        initial: root ? "undefined" : value === undefined ? "null" : JSON.stringify(value),
      });
    }
    const spec: unknown[] = [node.name, literals.flatMap((attribute) => {
      const namespace = attributeNamespace(attribute.name);
      return [namespace === undefined ? attribute.name : [namespace, attribute.name], attribute.value];
    })];
    if (html !== undefined) {
      // `$html` replaces the element's content with sanitized markup when that markup changes.
      block.bindings.push({ site: this.site(block, path), kind: "html", name: "", expression: html, initial: "undefined" });
      return spec;
    }
    if (content !== undefined) {
      // `$value` replaces the element's content, so its authored children never render.
      block.bindings.push({ site: this.site(block, path), kind: "value", name: "", expression: content, initial: "undefined" });
      spec.push(0);
      return spec;
    }
    spec.push(...this.children(block, node, node.children, path, 0, scope, svg && node.name !== "foreignObject"));
    if (forwards) for (let index = bindingStart; index < block.bindings.length; index += 1) {
      const binding = block.bindings[index]!;
      if (binding.site === this.site(block, path)) block.bindings[index] = { ...binding, ordered: true, ...(!node.attributes.some(attribute => attribute.kind === "forward") || literal(binding.name) === undefined ? {} : { fallback: JSON.stringify(literal(binding.name)) }) };
    }
    if (node.name === "select" && block.bindings.some((binding) => binding.site === this.site(block, path) && binding.select === true)) {
      block.selects.push(this.site(block, path));
    }
    return spec;
  }

  /**
   * Plans invocation inputs separately from the rendered root. Declared props use their receiving
   * contract; remaining attributes reach authored forwarding destinations. Listeners and refs follow
   * the rendered root, and children retain this template's projection scope.
   */
  invocation(block: Block, node: ElementNode, path: readonly number[], scope: Scope, invoked: Invoked, svg: boolean): 5 {
    const site = this.site(block, path);
    const contract = invoked.definition.contract;
    const forwards = orderedAttributeWrites(node.attributes, true);
    const modified = new Set(node.attributes.flatMap(attribute => attribute.kind === "attribute" && attribute.target !== undefined ? [attribute.target] : []));
    const propOf = (name: string): string | undefined => modified.has(name as "class" | "style") ? undefined
      : Object.keys(contract.props).find((prop) => kebabCase(prop) === asciiLowerCase(name));
    const html: [string, string][] = [];
    const attributes: [string, string][] = [];
    const props: { name: string; attribute: string; expression: Lowered; record: string; type: string; availability?: string; snapshot?: boolean; fallback?: string }[] = [];
    const controls: string[] = [];
    let content: Invocation["content"];
    const rest: ElementNode["attributes"][number][] = [];
    for (const attribute of node.attributes) {
      const prop = attribute.kind === "property" || attribute.kind === "directive" || attribute.kind === "attribute" && attribute.target !== undefined
        ? undefined : propOf(attribute.name);
      if (attribute.kind === "literal") {
        (prop === undefined ? attributes : html).push([prop ?? attribute.name, attribute.value]);
        if (forwards) rest.push(attribute);
      }
      else if (attribute.kind === "directive") {
        // Live writes it into the invocation before lowering, so it is what the component is given.
        content = { kind: attribute.name === "html" ? "html" : "value", expression: this.checked(attribute.expressionPlan!, scope) };
      } else if (prop !== undefined && attribute.kind === "attribute") {
        // A two-way prop applies as a value, and its control on the component's root writes back.
        let positional = 0;
        if (attribute.twoWay === true) {
          if (attribute.writablePath === undefined || attribute.writablePath.length < 2 && scope.aliases.some((alias) => alias.name === attribute.writablePath![0])) unreachable("a two-way binding writes a state-rooted path");
          const writable = this.writable(attribute.writablePath, scope);
          controls.push(writable.source);
          positional = writable.positional;
        }
        // Re-applied exactly when what it read changes, as its live effect re-runs.
        const recording = this.recording(scope);
        const contract = invoked.definition.contract.props[prop]!;
        const ast = attribute.expressionPlan!.ast;
        const inputIndex = ast.kind === "id" && !scope.aliases.some(alias => alias.name === ast.name)
          ? scope.roots.findIndex(root => root.name === ast.name) : -1;
        const input = scope.roots[inputIndex];
        const availability = input?.prop ? `awaitInput(B, ${JSON.stringify(input.name)}, true)`
          : input?.computed !== undefined || input?.context !== undefined || input?.initializer !== undefined ? `inputStatus(${inputIndex})` : undefined;
        const snapshot = availability === undefined && attribute.expressionPlan!.dependencies.some(path => {
          const name = path.split(".")[0]!;
          if (scope.aliases.some(alias => alias.name === name)) return false;
          const root = scope.roots.find(root => root.name === name);
          return root?.prop || root?.computed !== undefined || root?.context !== undefined || root?.initializer !== undefined;
        });
        const expression = this.checked(attribute.expressionPlan!, snapshot ? { ...recording, observesInputs: true } : recording);
        props.push({ name: prop, attribute: attribute.name, expression: positional ? { ...expression, positional: (expression.positional ?? 0) | positional } : expression, record: recording.record!,
          ...(availability === undefined ? {} : { availability }),
          ...(snapshot ? { snapshot: true } : {}),
          type: contract.select === undefined ? compactSource(compactType(normalizeType(contract.type))) : "0" });
        if (forwards) rest.push(attribute);
      } else rest.push(attribute);
    }
    const order = new Map(propInputOrder(Object.entries(invoked.definition.contract.props).map(([name, contract]) => ({ name, contract })))
      .map((prop, index) => [prop.name, index]));
    props.sort((left, right) => order.get(left.name)! - order.get(right.name)!);
    if (forwards) for (const prop of props) {
      const literal = html.find(([name]) => name === prop.name);
      if (literal === undefined) continue;
      const value = invocationValue(invoked.definition.contract.props[prop.name]!, literal[1], "html", true);
      if (value !== undefined) prop.fallback = JSON.stringify(value);
    }
    // Attribute bindings use the child's logical invocation; properties and controls use its root.
    const restStart = block.bindings.length;
    this.element(block, { kind: "element", name: "div", attributes: rest, children: [] }, path, scope, true, svg, forwards);
    for (let index = restStart; index < block.bindings.length; index += 1) {
      const binding = block.bindings[index]!;
      if (binding.kind !== "property" && binding.kind !== "control") {
        const receiver = block.invocations.length;
        const propIndex = props.findIndex(prop => prop.attribute === binding.name && (binding.kind === "attribute" || binding.kind === "url"));
        if (propIndex >= 0) {
          const prop = props[propIndex]!;
          const cache = `r.t${receiver}_${propIndex}`;
          block.bindings[index] = { ...binding, receiver, kind: "prop", prop: { index: propIndex, name: prop.name, input: prop.snapshot === true || prop.availability !== undefined },
            expression: { ...binding.expression, source: `${cache} === undefined ? NONCONFORMING : ${cache}.value`, key: `invocation-prop:${receiver}:${propIndex}`, fails: true } };
        } else block.bindings[index] = { ...binding, receiver };
      }
    }
    let projection: Block | undefined;
    if (node.children.length > 0 && content === undefined) {
      const outer = this.projecting;
      // The projection's own scoped-slot templates take the props the component's slots give them.
      this.projecting = { block: undefined as never, definition: invoked.definition };
      projection = this.block({ kind: "element", name: "template", attributes: [], children: node.children },
        false, { ...scope, level: scope.level + 1 }, false, svg, false, this.projecting);
      this.projecting = outer;
    }
    const accepts = (block.projection === true ? path.length === 1 : block.listing === true && path.length <= 1) ? this.accepts(node) : [];
    block.invocations.push({
      site, ordered: forwards,
      initialAttributes: !forwards && invoked.definition.root?.kind === "component" &&
        invoked.definition.template.attributes.some(attribute => attribute.kind === "forward") &&
        block.bindings.slice(restStart).some(binding => binding.kind === "attribute" || binding.kind === "url"),
      selected: node.attributes.some(attribute => attribute.kind === "forward") ? Object.keys(contract.props).filter(name => {
        const selector = contract.props[name]!.select?.from;
        return selector !== undefined && contract.props[selector] !== undefined;
      }) : [],
      names: Object.keys(contract.props).flatMap(name => [[name, name], [kebabCase(name), name]] as const), factory: `create${contract.name}`, html, attributes, props, projection, root: path.length === 0 && block.parent === undefined, controls, content,
      ...(accepts.length === 0 ? {} : { accepted: componentLineage(node.name, (tag) => this.invocations.get(tag)?.definition)
        .find((tag) => accepts.includes(tag)) ?? node.name }),
      events: (node.events ?? []).map((event) => ({ site, name: event.name, handler: this.handler(event.handler).name, modifiers: event.modifiers })),
      ref: node.ref === undefined ? undefined : { name: node.ref, iterated: iteratedRefNames(this.definition).has(node.ref) },
    });
    return 5;
  }

  /** The tags the slot `node` is projected into accepts, in the component the content is projected into. */
  accepts(node: ElementNode): readonly string[] {
    const slot = node.attributes.find((attribute) => attribute.kind === "literal" && attribute.name === "slot");
    const declared = this.projecting?.definition.contract.slots?.[slot?.kind === "literal" ? slot.value : ""];
    return declared?.as === undefined ? [] : declared.accepts ?? [];
  }

  /**
   * Plans children from position `start` under `path`. A `<template>` without a flow is a fragment
   * carrier: its children take its place (`$value` a text node, `$html` a range of its own).
   */
  children(block: Block, parent: ElementNode, nodes: readonly TemplateNode[], path: readonly number[], start: number, scope: Scope, svg: boolean): unknown[] {
    const items: unknown[] = [];
    let index = start;
    for (const child of nodes) {
      const planned = child.kind === "element" && child.name === "template" && child.flow === undefined
        ? this.carrier(block, child, path, index, scope, svg)
        : [this.child(block, parent, child, [...path, index], scope, svg)];
      for (const item of planned) {
        // An invoked component's placeholder is an empty Text, which its root replaces. In projected
        // content it is the invocation element, as live leaves it until a slot renders it.
        items.push(item !== 5 ? item : child.kind === "element" && inProjection(block)
          ? [child.name, child.attributes.flatMap((attribute) => attribute.kind === "literal" ? [attribute.name, attribute.value] : [])] : 0);
        // A region is an anchor pair, so the next child sits two nodes on; an invocation's placeholder is one.
        index += item === 1 || item === 2 || item === 3 || item === 4 ? 2 : 1;
      }
    }
    return items;
  }

  carrier(block: Block, node: ElementNode, path: readonly number[], index: number, scope: Scope, svg: boolean): unknown[] {
    const slot = node.attributes.find((attribute): attribute is Extract<typeof attribute, { kind: "literal" }> =>
      attribute.kind === "literal" && attribute.name === "slot")?.value;
    if (slot !== undefined) {
      // A consumer's scoped-slot template stays an inert carrier. Projected into a compiled component,
      // its content renders where that component's slot asks, reading the slot's props by name.
      const projecting = this.projecting;
      if (projecting === undefined || projecting.block !== block || path.length > 0) return [["template", ["slot", slot]]];
      const contracts = (projecting.definition.slots ?? []).filter((contract) => (contract.name ?? "") === slot);
      // A slot another component places (`<slot of>`) gives the props its declaration names.
      const declaredSlot = projecting.definition.contract.slots?.[slot]?.props ?? {};
      const props = [...new Set([...contracts.flatMap((contract) => contract.props ?? []), ...Object.keys(declaredSlot)])];
      const inner: Scope = { ...scope, level: scope.level + 1 };
      const types: TypeScope = { get: () => undefined };
      // A declared slot prop has its declared type; the template reads it as its outlet gave it.
      const declared = (name: string): TypeNode | undefined => {
        const prop = contracts.find((contract) => contract.declared?.[name] !== undefined)?.declared?.[name] ?? declaredSlot[name];
        return prop === undefined ? undefined : normalizeType(prop.type);
      };
      declareLayerTypes(types, inner.types, Object.fromEntries(props.map((name) => [name, declared(name)])));
      this.templateContent = true;
      const content = this.block({ kind: "element", name: "template", attributes: [], children: node.children }, false,
        { ...inner, types, aliases: [...inner.aliases, ...props.map((name) => ({ name, level: inner.level, kind: "item" as const, field: `s` }))] },
        false, svg, false);
      block.scopes.push({ site: this.site(block, [...path, index]), block: content });
      return [["template", ["slot", slot]]];
    }
    const directive = node.attributes.find((attribute) => attribute.kind === "directive");
    if (directive?.kind === "directive" && directive.expressionPlan !== undefined) {
      const site = this.site(block, [...path, index]);
      if (directive.name === "value") {
        block.bindings.push({ site, kind: "text", name: "", expression: this.checked(directive.expressionPlan, scope), initial: '""' });
        return [0];
      }
      block.bindings.push({ site, kind: "range", name: "", expression: this.checked(directive.expressionPlan, scope), initial: "undefined" });
      return [3];
    }
    return this.children(block, node, node.children, path, index, scope, svg);
  }

  child(block: Block, parent: ElementNode, node: TemplateNode, path: number[], scope: Scope, svg: boolean): unknown {
    if (node.kind === "slot") {
      // An `$each` slot renders the slot once per row, as rows of several nodes.
      if (node.flow !== undefined) {
        const { flow, ...slot } = node;
        return this.child(block, parent, { kind: "element", name: "template", attributes: [], children: [slot], flow }, path, scope, svg);
      }
      const slot = node.name ?? "";
      const fallback = this.block({ kind: "element", name: "template", attributes: [], children: node.fallback ?? [] },
        false, { ...scope, level: scope.level + 1 }, false, svg, false);
      if (node.of !== undefined) {
        // A static prop is given as its text; the child's slot declaration converts it (`outletProps`).
        const given = (node.props ?? []).map((prop) => prop.raw !== undefined ? none(`raw:${prop.raw}`, JSON.stringify(prop.raw)) : this.checked(prop.expressionPlan, scope));
        block.regions.push({ kind: "slot", site: this.site(block, path), block: fallback, slot, fallback: (node.fallback?.length ?? 0) > 0,
          of: this.checked(node.of.expressionPlan, scope), listRoots: entryLists(node.of).map(name => this.roots.findIndex(root => root.name === name)),
          props: given, propNames: (node.props ?? []).map((prop) => prop.name), propRaws: (node.props ?? []).map((prop) => prop.raw) });
        return 4;
      }
      const props = (node.props?.length ?? 0) > 0 ? node.props!.map((prop) => this.checked(prop.expressionPlan, scope)) : undefined;
      block.regions.push({ kind: "slot", site: this.site(block, path), block: fallback, slot, fallback: (node.fallback?.length ?? 0) > 0,
        ...props === undefined ? {} : { props, propNames: node.props!.map((prop) => prop.name),
          propTypes: node.props!.map((prop) => prop.type === undefined ? undefined : normalizeType(prop.type)),
          propDefaults: node.props!.map((prop) => prop.default === undefined ? undefined : JSON.stringify(prop.default)) } });
      return 4;
    }
    if (node.kind === "text") {
      if (node.segments !== undefined) {
        const parts = node.segments.map((segment) => segment.expressionPlan === undefined ? segment.value : this.checked(segment.expressionPlan, scope));
        const reads = parts.reduce<Reads>((all, part) => typeof part === "string" ? all
          : merge(all, { ...converted(part), contents: part.contents || itemContainer(part) }), none("", ""));
        block.bindings.push({
          site: this.site(block, path), kind: "mixed", name: "", initial: '""', parts,
          expression: { ...none(JSON.stringify(node.segments), ""), ...reads, deep: false },
        });
        return 0;
      }
      if (node.expressionPlan === undefined) return node.value;
      const expression = this.checked(node.expressionPlan, scope);
      block.bindings.push({ site: this.site(block, path), kind: "text", name: "", expression, initial: '""' });
      return 0;
    }
    const flow = node.flow;
    // Outside a `$match`, a `$when` or `$else` marker is ignored and the element renders as written.
    if (flow === undefined || flow.kind === "when" || flow.kind === "else") {
      const { flow: _ignored, ...plain } = node;
      return this.element(block, plain, path, scope, false, svg);
    }
    const { flow: _flow, ...authored } = node;
    const site = this.site(block, path);
    // A region among a component's children, for an element with `slot`, is projected into that slot.
    const slotted = block.projection === true && path.length === 1
      ? node.attributes.find((attribute) => attribute.kind === "literal" && attribute.name === "slot") : undefined;
    const listed = block.projection === true && path.length === 1 && this.accepts(node).length > 0;
    const projected = { ...slotted?.kind === "literal" ? { projected: slotted.value } : {}, ...listed ? { listed } : {} };
    // Content for a named slot is projected content wherever it renders, as `:slotted()` selects it.
    const body: typeof authored = slotted === undefined || node.name === "template" || authored.attributes.some((attribute) => attribute.name === PROJECTED_ATTRIBUTE) ? authored
      : { ...authored, attributes: [...authored.attributes, { kind: "literal", name: PROJECTED_ATTRIBUTE, value: "" }] };
    const plan = (compiled: CompiledExpression | undefined, source: string): CompiledExpression => compiled ?? compileExpression(source);
    // A body rebuilds only when its decision changes, as live's region compares it: the `$if` result or the `$match` arm.
    const inner: Scope = { ...scope, level: scope.level + 1 };
    if (flow.kind === "if") {
      const decision = { test: truthiness(this.checked(plan(flow.testPlan, flow.test), scope)) };
      this.listingContent = listed;
      block.regions.push({ kind: "if", site, block: this.block(body, false, inner, false, svg, false), ...decision, ...projected });
      return 1;
    }
    if (flow.kind === "with") {
      const expression = plan(flow.expressionPlan, flow.expr);
      const type = flow.aliasType ?? declaredExpressionType(expression, scope.types);
      const value = this.checked(expression, scope);
      const binding = flow.binding;
      const prop = binding !== undefined && Object.hasOwn(this.definition.contract.props, binding.name);
      const inputIndex = binding === undefined ? -1 : scope.roots.findIndex(root => root.name === binding.name);
      const input = scope.roots[inputIndex];
      const decision = { test: binding === undefined ? value : {
        ...value, key: `await:${binding.name}:${binding.handlesError}`, fails: false,
        source: input?.computed !== undefined || input?.context !== undefined || input?.initializer !== undefined
          ? `requireInputStatus(inputStatus(${inputIndex}), ${binding.handlesError})`
          : `awaitInput(${prop ? "B" : "undefined"}, ${JSON.stringify(binding.name)}, ${binding.handlesError}${prop ? "" : `, ${value.source}`})`,
      } };
      const aliasScope = this.layer(inner, flow.alias, type, "item");
      this.listingContent = listed;
      block.regions.push({ kind: "with", site, block: this.block(body, false, aliasScope, false, svg, true), ...decision, alias: flow.alias, ...projected });
      return 1;
    }
    if (flow.kind === "match") {
      const expression = flow.expr === undefined ? undefined : plan(flow.expressionPlan, flow.expr);
      const alias = flow.alias;
      const armScope = alias === undefined ? inner
        : this.layer(inner, alias, expression === undefined ? undefined : declaredExpressionType(expression, scope.types), "item");
      // The arms' tests run in a function of the match value, `o`, inside the region's own block,
      // so a row's own item reads as `r.i` there.
      const testBase: Scope = {
        ...alias === undefined ? scope
          : this.layer(scope, alias, expression === undefined ? undefined : declaredExpressionType(expression, scope.types), "item", "o"),
        closure: true,
      };
      const arms = node.children.filter((child): child is ElementNode =>
        child.kind === "element" && (child.flow?.kind === "when" || child.flow?.kind === "else"));
      const chosen: ElementNode[] = [];
      for (const arm of arms) {
        chosen.push(arm);
        if (arm.flow?.kind === "else") break;
      }
      const value = expression === undefined ? undefined : this.checked(expression, scope);
      // The arms' tests run in order until one is truthy, so only those are read.
      let reads: Reads = value ?? NO_READS;
      const lines = chosen.map((arm, index) => {
        if (arm.flow?.kind === "else") return `return ${index};`;
        const armTest = this.checked(plan((arm.flow as { testPlan?: CompiledExpression }).testPlan, (arm.flow as { test: string }).test), testBase);
        reads = merge(reads, converted(armTest));
        return `{ const t = ${armTest.source}; if (t === NONCONFORMING) return t; if (truthy(t)) return ${index}; }`;
      });
      const source = `((o) => { ${lines.join(" ")} return -1; })(${value === undefined ? "undefined" : "mv"})`;
      const selection = value === undefined ? source : `((mv = ${value.source}) === NONCONFORMING ? mv : ${source})`;
      const decision = { test: { ...none(`match:${site}`, selection), ...reads, fails: true } };
      const armBlocks = chosen.map((arm) => {
        const { flow: _armFlow, ...armBody } = arm;
        this.listingContent = listed;
        return this.block(armBody, false, armScope, false, svg, alias !== undefined);
      });
      block.regions.push({ kind: "match", site, block: armBlocks[0] ?? this.block({ ...body, children: [] }, false, inner, false, svg, false),
        arms: armBlocks, ...decision, ...alias === undefined ? {} : { alias }, ...projected });
      return 1;
    }
    const listPlan = plan(flow.listPlan, flow.list);
    const list = this.checked(listPlan, scope);
    const listType = declaredExpressionType(listPlan, scope.types);
    const itemType = listType?.kind === "list" ? listType.item : undefined;
    // Internal writable paths and authored index aliases read the same private row position.
    const positions = (base: Scope, item?: string, index?: string): Scope => {
      const layered = this.layer(base, flow.item, itemType, "item", item);
      const types: TypeScope = flow.index === undefined ? layered.types : { get: () => undefined };
      if (flow.index !== undefined) declareLayerTypes(types, layered.types, { [flow.index]: { kind: "terminal", name: "number" } });
      return {
        ...layered, types,
        aliases: [
          ...layered.aliases,
          ...flow.index === undefined ? [] : [{ name: flow.index, level: inner.level, kind: "index" as const, ...index === undefined ? {} : { source: index } }],
          { name: ITERATION_INDEX, level: inner.level, kind: "index" as const, ...index === undefined ? {} : { source: index } },
        ],
      };
    };
    const rowScope = positions(inner);
    // A key is a function of the item and its position, run beside the row's owner: `(o, j, l, r)`.
    const keyScope: Scope = { ...positions(scope, "o", "j"), closure: true };
    const key = flow.key === undefined ? undefined : lower(plan(flow.keyPlan, flow.key).ast, keyScope);
    const shaped = this.shape(flow, scope, list, itemType);
    this.listingContent = listed;
    const rows = this.block(body, true, rowScope, false, svg);
    // Rows keep their position when something in them, below them, or their key reads it.
    const own = levelBit(rows.level);
    const reads = [...expressionsBelow(rows), ...key === undefined ? [] : [key]];
    const positional = reads.some((value) => ((value.positional ?? 0) & own) !== 0);
    rows.positional = positional;
    block.regions.push({ kind: "each", site, block: rows, list: shaped.list, key, alias: flow.item, positional,
      ...projected });
    return 2;
  }

  /** A local layer over `scope`: a row's item, or a `$with` or `$match` alias, at the scope's level. */
  layer(scope: Scope, alias: string, type: TypeNode | undefined, kind: AliasEntry["kind"], source?: string): Scope {
    const types: TypeScope = { get: () => undefined };
    declareLayerTypes(types, scope.types, { [alias]: type });
    return { ...scope, types, aliases: [...scope.aliases, { name: alias, level: scope.level, kind, ...source === undefined ? {} : { source } }] };
  }

  /** `$where`, `$sort` and `$limit` around a list, through the shared `shapeItems`. */
  shape(flow: Extract<Flow, { kind: "each" }>, scope: Scope, list: Lowered, itemType: TypeNode | undefined): { list: Lowered; positional: boolean } {
    if (flow.where === undefined && flow.sortKeys === undefined && flow.limit === undefined) return { list, positional: false };
    let reads: Reads = list;
    let where = "0";
    if (flow.where !== undefined) {
      // `$where`, `$sort` and `$limit` use `evalValue`, without reference checks.
      // `$where` runs per item in a function of it, `(o)`, beside the list's owner.
      const whereScope: Scope = { ...this.layer(scope, flow.item, itemType, "item", "o"), closure: true };
      const lowered = lower((flow.wherePlan ?? compileExpression(flow.where)).ast, whereScope);
      reads = merge(reads, { ...converted(lowered), item: false, nested: true });
      where = `(o) => ${lowered.source}`;
    }
    const sorts = (flow.sortKeys ?? []).map(({ path, descending }) =>
      `[(o) => ${path.reduce((source, step) => `readMember(${source}, ${JSON.stringify(step)})`, "o")}, ${descending}]`);
    if (sorts.length > 0) reads = merge(reads, { bits: 0, nested: true, item: false, contents: false, fails: false });
    let limit = "undefined";
    if (flow.limit !== undefined) {
      const lowered = lower((flow.limitPlan ?? compileExpression(flow.limit)).ast, scope);
      reads = merge(reads, lowered);
      limit = lowered.source;
    }
    return {
      list: { ...list, ...reads, source: `shapeItems(${list.source}, ${where}, [${sorts.join(", ")}], ${limit})`, deep: true },
      positional: false,
    };
  }
}

/**
 * Plans a component for direct-extend emission, or returns undefined when it uses a feature the
 * subset does not cover yet (the caller keeps the general-runtime fallback).
 */
export function blockPlan(definition: ComponentDefinition, invocations?: ReadonlyMap<string, Invoked>, transitions = false, graph?: ComponentStyleGraph): BlockPlan {
    const arms = rootArms(definition.template);
    // A real element's `$match` keeps the element and switches its content, as live's `elementMatchRoot`.
    const flow = arms === undefined ? definition.template.flow : undefined;
    const template = flow?.kind === "match" ? elementMatchRoot(definition.template) : definition.template;

    // A root `$with` names a value for the whole template; it is not the controller's state.
    const roots = [...compileRoots(definition), ...flow?.kind === "with"
      ? [{ name: flow.alias, type: "?" as const, initial: "null", alias: flow.expressionPlan ?? compileExpression(flow.expr) }] : []];
    const planner = new Planner(roots, definition, invocations, transitions);
    // A root `$match` renders the arm its tests choose (read with `evalValue`, unchecked), each its own root.
    const nodes = (arms ?? [template]).map((arm) => { const { flow: _flow, ...body } = arm; return body; });
    const armBlocks = nodes.map((node) => planner.block(node, false, planner.scope, true, false));
    const root = armBlocks[0]!;
    let select: Lowered | undefined;
    if (arms !== undefined) {
      let reads: Reads = none("", "");
      let source = "";
      for (const [index, arm] of arms.entries()) {
        if (arm.flow?.kind !== "when") { source += `${index}`; break; }
        const test = truthiness(lower((arm.flow.testPlan ?? compileExpression(arm.flow.test)).ast, planner.scope));
        reads = merge(reads, converted(test));
        source += `${test.source} ? ${index} : `;
      }
      select = { ...reads as Lowered, source: `(${source})` };
    }
    // `:host()` and `:state()` rules test `data-<tag>-state`, kept in step with the props and state they name.
    const states = componentStateNames(definition, graph);
    if (states.length > 0) {
      const values = states.map((name) => lower({ kind: "id", name }, planner.scope));
      const reads = values.reduce<Reads>((all, value) => merge(all, value), none("", ""));
      for (const block of armBlocks) {
        block.bindings.push({
          site: planner.site(block, []), kind: "hoststate", name: stateAttribute(definition.contract.tag), initial: "undefined",
          expression: { ...none(`hoststate`, `hostState(${JSON.stringify(states)}, [${values.map((value) => value.source).join(", ")}])`), ...reads },
        });
      }
    }
    const props = Object.keys(definition.contract.props).length + roots.filter((item) => item.data !== undefined || item.alias !== undefined || item.script !== undefined).length;
    // Each read's parameters, checked as live's `evalConforming` reads them; `from` ones also recorded,
    // so a change to what they read re-requests, as live's request effect re-runs. A whole list or
    // object sent as a parameter also records its contents, so an in-place change re-requests too.
    const reads = roots.flatMap((item, index) => item.data === undefined ? [] : [{
      index, declaration: item.data,
      parameters: item.data.parameters.map((parameter) => {
        const recording = planner.recording(planner.scope);
        const recorded = parameter.mode === "from" ? planner.checked(parameter.expression, recording) : undefined;
        return {
          name: parameter.name, from: parameter.mode === "from",
          value: planner.checked(parameter.expression, planner.scope),
          recorded: recorded?.deep === true ? { ...converted(recorded), source: `recContents(${recording.record!}, ${recorded.source})` } : recorded,
          record: recording.record!,
        };
      }),
    }]);
    const lifecycle = (["connect", "disconnect"] as const).flatMap((type) => {
      const name = definition.lifecycle?.[type];
      return name === undefined ? [] : [{ type, handler: planner.handler(name).name }];
    });
    const scripts = (definition.scripts ?? []).map((declaration, at) => ({
      declaration, root: roots.findIndex((item) => item.script === at),
      ...declaration.load === undefined ? {} : { load: planner.handler(declaration.load).name },
      ...declaration.error === undefined ? {} : { error: planner.handler(declaration.error).name },
    }));
    let slots = 0;
    // A binding keeps the value it last accepted when a result is invalid, as live's head effects do (HK).
    const bound = (expression: CompiledExpression, convert: string): string =>
      `headValue(HK, ${slots++}, ${planner.checked(expression, planner.scope).source}, ${convert})`;
    const head = (definition.head ?? []).map((declaration): string => {
      if (declaration.kind === "title") {
        const parts = declaration.text.flatMap((node) => node.segments ?? [node]).map((segment) =>
          segment.expressionPlan === undefined ? JSON.stringify(segment.value) : `(${bound(segment.expressionPlan, "toText")} ?? "")`);
        return `["title", [], ${parts.length === 0 ? '""' : parts.join(" + ")}]`;
      }
      if (declaration.kind === "json") {
        if (declaration.value === undefined) return `["script", [["type", "application/ld+json"]], ${JSON.stringify(declaration.text)}]`;
        return `((t) => t === null ? undefined : ["script", [["type", "application/ld+json"]], t])(headJson(S, HK, ${slots++}, ${planner.checked(declaration.value, planner.scope).source}, ${JSON.stringify(declaration.value.source)}))`;
      }
      return `[${JSON.stringify(declaration.kind)}, headAttributes([${declaration.attributes.map((attribute) => attribute.kind === "literal"
        ? `[${JSON.stringify(attribute.name)}, ${JSON.stringify(attribute.value)}]`
        : `[${JSON.stringify(attribute.name)}, ${bound(attribute.expressionPlan!, `(x) => toAttribute(x, ${JSON.stringify(attribute.name)})`)}]`).join(", ")}])]`;
    });
    // Each accepted child's slots, which `<slot of>` outlets place: its own outlets, those with props, and all it declares.
    const outlets = planner.blocks.some((block) => block.regions.some((region) => region.of !== undefined));
    const accepted: Record<string, ComponentDefinition> = {};
    const children = !outlets ? undefined : Object.fromEntries(roots.flatMap((item) => item.list?.accepts ?? []).flatMap((tag) => {
      const definition = graph?.get(tag) ?? invocations?.get(tag)?.definition;
      if (definition === undefined) return [];
      accepted[tag] = definition;
      const own = (definition.slots ?? []).map((slot) => slot.name ?? "");
      const declared = Object.entries(definition.contract.slots ?? {});
      const known = [...new Set([...declared.map(([name]) => name), ...own])];
      return [[tag, [own, declared.flatMap(([name, slot]) => Object.keys(slot.props).length > 0 ? [name] : []), known,
        listed(known.filter((name) => name !== ""))] as const]];
    }));
    return { roots, root, blocks: planner.blocks, initializers: planner.initializers, referenceSchemas: planner.referenceSchemas, handlers: [...planner.handlers.values()], lifecycle, head, scripts,
      ...children === undefined ? {} : { children, accepted },
      computeds: roots.flatMap((item, index) => item.computed === undefined ? [] : [{ index, source: planner.computedLowered(index).source }]),
      seeds: roots.flatMap((item, index) => item.initializer === undefined ? [] : [{ index, source: convertible(planner.checked(item.initializer, { ...planner.scope, observesInputs: true })) }]),
      states: roots.length - props - roots.filter((item) => item.computed !== undefined || readOnlyRoot(item)).length, shown: roots.length - props, reads,
      aliased: roots.flatMap((item, index) => item.alias === undefined ? [] : [{ index, value: planner.checked(item.alias, planner.scope) }]),
      ...select === undefined ? {} : { arms: { blocks: armBlocks, nodes, select } },
      ...planner.transitionRules.size === 0 ? {} : { transitions: [...planner.transitionRules.values()].filter(Boolean).join("\n") } };
}

interface Trie {
  site?: number;
  readonly children: Map<number, Trie>;
}

/**
 * Emits `const` walks from `base` to every site with firstChild/nextSibling getters, naming only
 * the nodes later walks start from. Returns each site's expression. A hydrating block (`spec`) reads
 * each named node from the server nodes `adoptTree` matched to its prototype (`z`) when it adopts.
 */
function walk(base: string, sites: readonly (readonly number[])[], lines: string[], prefix: string, spec?: unknown): string[] {
  const root: Trie = { children: new Map() };
  sites.forEach((path, index) => {
    let node = root;
    for (const step of path) {
      let next = node.children.get(step);
      if (next === undefined) node.children.set(step, next = { children: new Map() });
      node = next;
    }
    node.site = index;
  });
  const expressions: string[] = [];
  let count = 0;
  const visit = (expression: string, node: Trie, path: readonly number[] = []): void => {
    if (node.site !== undefined) expressions[node.site] = expression;
    const steps = [...node.children.keys()].sort((left, right) => left - right);
    let previous: string | undefined;
    let previousStep = 0;
    steps.forEach((step, index) => {
      const child = node.children.get(step)!;
      const reached = previous === undefined
        ? `${expression}.firstChild${".nextSibling".repeat(step)}`
        : `${previous}${".nextSibling".repeat(step - previousStep)}`;
      const named = child.site !== undefined || child.children.size > 1 || index < steps.length - 1;
      let current = reached;
      if (named) {
        current = `${prefix}${count++}`;
        lines.push(`const ${current} = ${spec === undefined ? reached : `z ? z[${preorder(spec, [...path, step])}] : ${reached}`};`);
      }
      previous = current;
      previousStep = step;
      visit(current, child, [...path, step]);
    });
  };
  visit(base, root);
  return expressions;
}

/**
 * A prototype node's index in `adoptTree`'s list: document order, with a region as its two marks.
 * `path` steps through prototype nodes from the block's base, whose own element (not a fragment) is 0.
 */
function preorder(spec: unknown, path: readonly number[]): number {
  const size = (child: unknown): number => typeof child === "string" || child === 0 ? 1 : typeof child === "number" ? 2
    : 1 + (child as unknown[]).slice(2).reduce<number>((all, item) => all + size(item), 0);
  if (path.length === 0) return 0;
  let node = spec as unknown[];
  let index = node[0] === "" ? 0 : 1;
  for (const [depth, step] of path.entries()) {
    let position = 0;
    for (const child of node.slice(2)) {
      const width = typeof child === "number" && child !== 0 ? 2 : 1;
      if (position + width > step) {
        if (depth === path.length - 1) return index + step - position;
        node = child as unknown[];
        index += 1;
        break;
      }
      position += width;
      index += size(child);
    }
  }
  return unreachable("a site's path reaches a prototype node");
}

function guard(mask: number): string {
  return mask === 0 ? "c === -1" : `c & ${mask}`;
}

/** The binding's expression after the conversion its kind applies. */
function finalExpression(binding: Binding): Lowered {
  return binding.kind === "class" ? truthiness(binding.expression) : converted(binding.expression);
}

/** Whether a block's bindings convert a list or object its row's item reached (see `KeyedRow.w`). */
function tracks(block: Block): boolean {
  return block.bindings.some((binding) => binding.expression.contents || itemContainer(binding.expression));
}

/** The `<select>` site holding a region's site, whose bound value its changes re-apply. */
function selectOf(block: Block, site: number): number | undefined {
  const path = block.sites[site]!;
  let found: number | undefined;
  for (const select of block.selects) {
    const prefix = block.sites[select]!;
    if (prefix.length < path.length && prefix.every((step, index) => path[index] === step) &&
      (found === undefined || block.sites[found]!.length < prefix.length)) found = select;
  }
  return found;
}

/** A select's `applySelection`: its value bindings, applied as they evaluate now. */
function selection(block: Block, select: number, siteOf: (site: number) => string, hydrate = false): string {
  const writes = block.bindings.filter((binding) => binding.select === true && binding.site === select).map((binding) => {
    const value = binding.apply!;
    const write = binding.kind === "property" ? `${siteOf(select)}.value = x;` : `writeControl(${siteOf(select)}, "value", x);`;
    return `{ const x = ${value.source}; ${value.fails ? `if (x !== NONCONFORMING) ` : ""}${hydrate ? `if (canWriteControl(${siteOf(select)}, "value")) ` : ""}${write} }`;
  });
  return `() => { ${writes.join(" ")} }`;
}

/**
 * Whether a root the expression reads was written in this batch: its bit, or for a root sharing the
 * overflow bit, its index in the written map. Root writes notify even when restored later.
 */
function rootsWritten(reads: Reads): string {
  const direct = reads.bits & ~OVERFLOW;
  const parts = [...direct === 0 ? [] : [`c & ${direct}`], ...(reads.overflow ?? []).map((index) => `d.has(${index})`)];
  return parts.length === 0 ? "" : ` || ${parts.join(" || ")}`;
}

/** What the regions inside a row read besides the row's own item: those changes patch every row. */
function regionOuter(block: Block, level: number): number {
  let mask = 0;
  for (const region of block.regions) {
    for (const value of [region.test, region.list, region.key, region.of, ...region.props ?? []]) if (value !== undefined) mask |= outerOf(value, level);
    // A `<slot of>` range carries its entry's index in the list.
    for (const root of region.listRoots ?? []) mask |= root < 29 ? rootBit(root) : OVERFLOW;
    // Rows below follow the same outer changes: a sweep reaches them through each row between.
    for (const body of [region.block, ...region.arms ?? []]) mask |= blockOuter(body, level);
  }
  return mask;
}

/** What a block (the rows of a list at `level`, or a block below them) reads besides those rows' items and positions. */
function blockOuter(block: Block, level: number): number {
  return block.bindings.reduce((all, binding) => all | outerOf(finalExpression(binding), level), 0) |
    invocationOuter(block, level) | regionOuter(block, level);
}

/** What a block's invocations read besides its item: their bound props and projected content. */
function invocationOuter(block: Block, level: number): number {
  let mask = 0;
  for (const invocation of block.invocations) {
    for (const prop of invocation.props) mask |= outerOf(prop.expression, level);
    if (invocation.projection !== undefined) mask |= blockOuter(invocation.projection, level);
  }
  return mask;
}

/** Emits the direct-extend module for a plan from `blockPlan`. */
export function emitBlocks(
  plan: BlockPlan,
  definition: ComponentDefinition,
  version: string,
  rootLines: readonly string[],
  invocations?: ReadonlyMap<string, Invoked>,
  noContextReaders = false,
  /** The factory also adopts a server-rendered root (see `adoptTree`). */
  hydrate = false,
  /** A bundler module whose default export is a relative declared script's URL (`GenerationOptions.scriptURL`). */
  scriptURL?: (src: string, definition: ComponentDefinition) => string | undefined,
  guardNestedDepth = false,
  modulePreparation?: { readonly source: string },
  /** Record what the template writes on its root, which replacing this module's definition reads (`GenerationOptions.hot`). */
  hot = false,
): string {
  const { contract } = definition;
  // A script relative to the definition resolves at build time, through the bundler, to the URL it serves.
  const scriptImports = (definition.scripts ?? []).map((script) => /^\.\.?\//.test(script.src) ? scriptURL?.(script.src, definition) : undefined);
  const blocks = plan.blocks;
  // Each declared slot prop's full check, made once for the module: `K0`, `K1`, …
  const slotPropChecks: string[] = [];
  // A slot prop's value as live's `renderScopedTemplate` gives it: a typed one is checked in full, as a prop's
  // input is, and one its type does not accept warns once (HR007). It, and absent input, take the default, or null.
  const slotPropGiven = (value: string, slot: string | undefined, prop: string, type: TypeNode | undefined, fallback: string | undefined, check: () => string): string => {
    if (type === undefined) return `(${value} == null || ${value} === ABSENT ? ${fallback ?? "null"} : ${value})`;
    const name = typeof slot === "string" && slot !== "" ? `Slot \`${slot}\`` : "The default slot";
    const message = `${name} prop \`${prop}\` does not satisfy its declared type \`${formatType(type)}\`.`;
    return `(${value} != null && ${value} !== ABSENT && (${check()}(${value}) || (warnOnce(S, ${JSON.stringify(`slot:${slot ?? ""}:${prop}`)}, ${JSON.stringify(message)}), false)) ? ${value} : ${fallback ?? "null"})`;
  };
  // Each `<slot of>` outlet's props, by accepted tag, as live's `childSlotProps` checks them against the
  // child's slot declaration: `OP0`, `OP1`, …, or undefined when no tag declares or is given any.
  const outletProps: string[] = [];
  const outletPropsSource = (region: Region): string => {
    const name = region.slot!;
    const names = region.propNames ?? [];
    const outlet = `<slot of name="${name}">`;
    const shapes = ([...new Set((region.listRoots ?? []).flatMap(root => plan.roots[root]?.list?.accepts ?? []))]).flatMap((tag) => {
      const declared = plan.accepted?.[tag]?.contract.slots?.[name]?.props ?? {};
      if (plan.accepted?.[tag] === undefined || names.length + Object.keys(declared).length === 0) return [];
      const warn = (prop: string, message: string): string => `warnOnce(S, ${JSON.stringify(`of:${name}:${prop}`)}, ${JSON.stringify(message)}); `;
      let warnings = "";
      const values = names.map((prop, at) => {
        const key = JSON.stringify(prop);
        const contract = declared[prop];
        const raw = region.propRaws?.[at];
        if (contract === undefined) {
          warnings += warn(prop, `${outlet} gives prop \`${prop}\`, which \`${tag}\`'s slot \`${name}\` does not declare.`);
          return `if (${key} in s) t[${key}] = s[${key}];`;
        }
        if (raw !== undefined) return `t[${key}] = ${valueSource(invocationValue(contract, raw, "html", true) ?? null)};`;
        const node = normalizeType(contract.type);
        const type = node.kind === "terminal" && node.name === "unknown" ? undefined : node;
        const fallback = contract.default === undefined ? undefined : JSON.stringify(contract.default);
        return `if (${key} in s) { const y = s[${key}]; t[${key}] = ${slotPropGiven("y", name, prop, type, fallback, () => `K${slotPropChecks.push(valueCheckSource(type!)) - 1}`)}; }`;
      });
      for (const [prop, contract] of Object.entries(declared)) {
        if (names.includes(prop)) continue;
        if (contract.required) warnings += warn(prop, `${outlet} must give prop \`${prop}\`, which \`${tag}\`'s slot \`${name}\` declares as required.`);
        if (contract.default !== undefined) values.push(`t[${JSON.stringify(prop)}] = ${JSON.stringify(contract.default)};`);
      }
      return [`${JSON.stringify(tag)}: (s) => { ${warnings}const t = {}; ${values.join(" ")} return t; }`];
    });
    return shapes.length === 0 ? "undefined" : `OP${outletProps.push(`{ ${shapes.join(", ")} }`) - 1}`;
  };
  const selectorRoot = (binding: Binding, region: Region): number => {
    if (binding.kind !== "class" || region.key === undefined || binding.exact !== undefined) return -1;
    const name = keyedEquality(JSON.parse(binding.expression.key), JSON.parse(region.key!.key), region.alias!);
    return plan.roots.findIndex((root) => root.name === name && !mayContain(root.type));
  };
  const selectors = (region: Region): number[] => [...new Set(region.block.bindings
    .map((binding) => selectorRoot(binding, region)).filter((index) => index >= 0))];
  const selected = [...new Set(blocks.flatMap((block) => block.regions
    .flatMap((region) => region.kind === "each" ? selectors(region) : [])))];
  const field = (block: Block, site: number): string =>
    block.sites[site]!.length === 0 ? "r.n" : `r.a${site}`;
  const participates = (block: Block): boolean => block.transitions === true ||
    block.regions.some((region) => region.kind !== "slot" && [region.block, ...region.arms ?? []].some(participates));
  const transitioned = (block: Block, site: number): boolean =>
    block.bindings.some((binding) => binding.site === site && binding.kind === "style" && binding.name === "view-transition-name");
  const participating = (region: Region): boolean => region.kind !== "slot" && [region.block, ...region.arms ?? []].some(participates);
  // What a scheduler's pending changes must touch to hold its flush for a transition.
  const transitionMask = plan.transitions === undefined ? 0 : blocks.reduce((mask, block) => block.regions.reduce((inner, region) =>
    !participating(region) ? inner : inner | (region.kind === "each" ? maskOf(region.list!) | NESTED : maskOf(region.test!)), mask), 0);
  /** Record fields for a block: sites the patch writes, last values, and region state. */
  const fields = (block: Block, sites: readonly string[]): string[] => {
    const written = new Set(block.bindings.map((binding) => binding.site));
    const entries: string[] = [];
    sites.forEach((expression, site) => {
      if (written.has(site) && block.sites[site]!.length > 0) entries.push(`a${site}: ${expression}`);
    });
    if (tracks(block)) entries.push("w: 0");
    block.bindings.forEach((binding, index) => {
      // An adopted block's first render writes every binding, as live hydration's effects run once each.
      entries.push(`v${index}: ${hydrate && binding.initial !== "undefined" ? `z ? undefined : ${binding.initial}` : binding.initial}`);
      if (binding.ordered && binding.kind !== "prop" && binding.expression.fails) entries.push(`g${index}: ${binding.fallback ?? "NONCONFORMING"}`);
      // A nonconforming segment keeps the text it last accepted.
      binding.parts?.forEach((part, segment) => {
        if (typeof part !== "string" && part.fails) entries.push(`m${index}_${segment}: ""`);
      });
    });
    block.scopes.forEach((_scope, index) => entries.push(`k${index}: undefined`));
    block.invocations.forEach((invocation, index) => {
      if (block.sites[invocation.site]!.length > 0 && !written.has(invocation.site)) entries.push(`a${invocation.site}: ${sites[invocation.site]}`);
      entries.push(`h${index}: undefined`, ...invocation.projection === undefined ? [] : [`j${index}: undefined`],
        ...invocation.props.flatMap((prop, at) => [`q${index}_${at}: undefined`, ...invocation.ordered ? [`t${index}_${at}: ${prop.fallback === undefined ? "undefined" : `{ value: ${prop.fallback}${prop.snapshot || prop.availability !== undefined ? ", status: READY_INPUT" : ""} }`}`] : []]));
    });
    block.regions.forEach((region, index) => {
      const start = sites[region.site]!;
      // An adopting block's region ends where the server's content does, and adopts it on its first render.
      const end = hydrate ? `z ? z[${preorder(block.spec, block.sites[region.site]!) + 1}] : ${start}.nextSibling` : `${start}.nextSibling`;
      // Projected content's region for an element with `slot` goes to that slot whole (`projected`).
      const marked = region.projected === undefined ? start : `slotRegion(${start}, ${end}, ${JSON.stringify(region.projected)})`;
      if (region.kind !== "each") {
        entries.push(`a${region.site}: ${marked}`, `e${index}: ${end}`, `b${index}: ${hydrate ? "z && ADOPT" : "undefined"}`,
          ...region.kind === "slot" ? [`f${index}: undefined`, ...region.props === undefined || region.of !== undefined ? [] : [`x${index}: undefined`]] : []);
      } else {
        const child = region.block.id;
        const key = region.key === undefined ? "undefined" : `(${keyParameters(region.key.source)}) => ${region.key.source}`;
        const positional = region.positional === true || Boolean(region.key?.positional);
        const type = `${region.block.ranged === true ? "Ranged" : ""}${region.key === undefined ? "IndexedList" : positional ? "PositionalList" : "KeyedList"}`;
        entries.push(`L${index}: new ${type}(${marked}, ${end}, m${child}, p${child}, ${key}, ${JSON.stringify(region.alias)})`,
          ...hydrate ? [`b${index}: z && 1`] : []);
      }
    });
    return entries;
  };
  /**
   * Creates the block's invocations when it first renders, as live lowering puts each component's
   * root in its invocation's place, then applies their bound props whenever those re-run.
   */
  const canBeListed = (tag: string): boolean => [...invocations?.values() ?? []].some(({ definition: parent }) =>
    Object.values(parent.contract.slots ?? {}).some(slot => slot.as !== undefined && slot.accepts?.includes(tag)));
  const acceptedBy = canBeListed(contract.tag);
  const repeated = repeatedSlotNames(definition);
  const sharedPlain = acceptedBy || repeated.size > 0;
  const projectionHelper = acceptedBy ? "projectAccepted" : "project";
  const projectionTag = acceptedBy ? ", S.g" : "";
  const invoke = (block: Block): string[] => block.invocations.flatMap((invocation, index) => {
    const cacheProp = (prop: Invocation["props"][number], at: number, value: string, status?: string): string[] => !invocation.ordered ? [] : [
      `{ const accepted = propValue(${prop.type}, ${value}); if (${status === undefined ? "" : `!${status}.ready || `}accepted !== NONCONFORMING) r.t${index}_${at} = { value: accepted${status === undefined ? "" : `, status: ${status}`} }; }`,
    ];
    const initialExpressions = new Map<string, string>();
    const initialDefaults = (invocation.ordered ? [...invocation.attributes, ...invocation.html].filter(([name]) => name === "class" || name === "style")
      : invocation.attributes)
      .map(([name, value]) => `[${JSON.stringify(name)}, ${JSON.stringify(value)}]`);
    const initialWrites = !invocation.ordered && !invocation.initialAttributes ? [] : [...initialDefaults, ...block.bindings.flatMap((binding, at) => {
      if (binding.receiver !== index) return [];
      if (binding.kind === "forward") return ["attributes"];
      if (binding.kind !== "attribute" && binding.kind !== "url" &&
        (!invocation.ordered || !["prop", "class", "style"].includes(binding.kind))) return [];
      let value = convertible(binding.expression);
      if (binding.kind !== "prop" && !binding.expression.key.startsWith("literal:")) {
        const cached = initialExpressions.get(binding.expression.key);
        if (cached !== undefined) value = `${cached}.value`;
        else {
          const cache = `r.o${at}`;
          initialExpressions.set(binding.expression.key, cache);
          value = `(${cache} = { value: ${value} }).value`;
        }
      }
      return [`[${JSON.stringify(binding.name)}, ${value}, ${binding.kind === "prop" ? '"value"' : binding.kind === "class" || binding.kind === "style" ? JSON.stringify(binding.kind) : "undefined"}${binding.fallback === undefined ? "" : `, ${binding.fallback}`}]`];
    })];
    const site = field(block, invocation.site);
    const projection = invocation.projection;
    // A hydrating block adopts the server's root of the component, and the content it projected there.
    const make = projection === undefined ? undefined
      : hydrate ? `m${projection.id}(d, undefined, r, ay ? ${site} : undefined)` : `m${projection.id}(d${projection.needsParent === true ? ", undefined, r" : ""})`;
    const adoption = `ay${make === undefined ? "" : " && !j.n.firstChild"}`;
    const attributes = `{ ${invocation.attributes.map(([name, value]) => `${objectKey(name)}: ${JSON.stringify(value)}`).join(", ")} }`;
    const ref = invocation.ref;
    const refKey = ref === undefined ? "" : JSON.stringify(ref.name);
    // What the parent bound on the invocation moves with the component's root when a root switch replaces it.
    const follow = [
      `${site} = root;`,
      ...invocation.root ? ["followShared(I, previous, root);"] : [],
      ...ref === undefined ? [] : [ref.iterated
        ? `{ const list = I.r[${refKey}]; const at = list?.indexOf(previous) ?? -1; if (at >= 0) list[at] = root; }`
        : `if (I.r[${refKey}] === previous) I.r[${refKey}] = root;`],
      ...block.bindings.filter((binding) => binding.site === invocation.site && binding.kind === "property").flatMap((binding) => {
        const value = `x${block.bindings.indexOf(binding)}`;
        return [`const ${binding.exact} = [];`, `const ${value} = ${convertible(binding.expression)};`,
          `r.v${block.bindings.indexOf(binding)} = ${binding.exact};`,
          `${binding.expression.fails ? `if (${value} !== NONCONFORMING) ` : ""}root[${JSON.stringify(binding.name)}] = ${value};`];
      }),
    ];
    // In projected content a component waits until a slot places it, as live lowering does.
    const waits = inProjection(block) && invocation.accepted === undefined;
    const call = invocation.accepted !== undefined ? "invokeAccepted" : "invoke";
    const adoptCall = invocation.accepted !== undefined ? "adoptAcceptedInvoke" : "adoptInvoke";
    const acceptedTag = invocation.accepted === undefined ? "" : `, ${JSON.stringify(invocation.accepted)}`;
    return [
      waits ? `  if (r.h${index} === undefined) { if (placed(${site}, () => p${block.id}(r, -1, new Map()))) {` : `  if (r.h${index} === undefined) {`,
      ...hydrate ? [`    const ay = ${site}.nodeType === 1 && ${site}.matches(':is([component]:not(template), [data-component]:not([component]))');`] : [],
      ...make === undefined ? [] : [`    const j = r.j${index} = ${make};`],
      `    const H = { ${invocation.html.map(([name, value]) => `${objectKey(name)}: ${JSON.stringify(value)}`).join(", ")} };`,
      ...hydrate && invocation.props.length > 0 ? ["    const V = {};"] : [],
      // Adoption reads typed current inputs before comparing prepared producer identities.
      ...invocation.props.flatMap((prop, at) => [
        prop.snapshot ? `    const ${prop.record} = [], t${at} = evaluateInput(() => ${convertible(prop.expression)}, READY_INPUT, NONCONFORMING), s${at} = rec(${prop.record}, t${at}.status), y${at} = t${at}.value;`
          : prop.availability === undefined ? `    const ${prop.record} = [], y${at} = ${convertible(prop.expression)};`
          : `    const ${prop.record} = [], s${at} = rec(${prop.record}, ${prop.availability}), y${at} = s${at}.ready ? ${convertible(prop.expression)} : undefined;`,
        `    r.q${index}_${at} = ${prop.record};`,
        ...cacheProp(prop, at, `y${at}`, prop.snapshot || prop.availability !== undefined ? `s${at}` : undefined),
        hydrate ? `    { const t = propValue(${prop.type}, y${at}); if (${prop.snapshot || prop.availability !== undefined ? `s${at}.ready && ` : ""}t !== NONCONFORMING) V[${JSON.stringify(prop.name)}] = t; }`
          : `    { const t = propText(${prop.type}, y${at}, ${JSON.stringify(prop.attribute)}); if (t !== null) H[${JSON.stringify(prop.name)}] = t; }`,
      ]),
      ...invocation.ordered ? [`    const W = initialInvocationInputs([${initialWrites.join(", ")}], ${JSON.stringify(invocation.names)});`] : [],
      // Adopted roots keep their carried inputs. A fresh delegated root needs these caller
      // attributes before the delegate uses them to choose how to parse its first props.
      ...invocation.initialAttributes ? [`    const A = ${hydrate ? `${adoption} ? ${attributes} : ` : ""}initialInvocationInputs([${initialWrites.join(", ")}], []).attributes;`] : [],
      ...invocation.content === undefined ? [] : [
        `    const k = document.createElement("div"), y = ${convertible(invocation.content.expression)};`,
        `    if (y !== NONCONFORMING) ${invocation.content.kind === "html" ? "writeHtml(k, toText(y))" : "k.textContent = toText(y)"};`,
      ],
      `    r.h${index} = ${hydrate ? `(${adoption} ? ${adoptCall} : ${call})` : call}(I, ${invocation.factory}, ${site}, { attributes: ${invocation.ordered ? "W.attributes" : invocation.initialAttributes ? "A" : attributes}${
        make !== undefined ? ", ...projected(j.n)" : invocation.content !== undefined ? ", children: [...k.childNodes]" : ""}${invocation.ordered ? ", ...W.props" : hydrate && invocation.props.length > 0 ? ", ...V" : ""} }, ${invocation.ordered ? "W.html" : "H"}, (root, previous) => { ${follow.join(" ")} }, r.z ??= []${acceptedTag});`,
      `    ${site} = r.h${index}.e;`,
      // The shared root carries both markers, and this component's lifecycle rides its owner's.
      ...invocation.root ? [
        `    I.e = ${site};`,
        `    I.L = delegateLifecycle(r.h${index});`,
        // Outer to inner, as live's lineage lists a delegated root's components; an adopted root lists them already.
        hydrate ? `    { const t = I.e.getAttribute("component") ?? I.e.getAttribute("data-component") ?? ""; if (!t.split(/\\s+/).includes(${JSON.stringify(contract.tag)})) I.e.setAttribute("component", \`${contract.tag} \${t}\`); }`
          : `    I.e.setAttribute("component", \`${contract.tag} \${I.e.getAttribute("component") ?? I.e.getAttribute("data-component")}\`);`,
      ] : [],
      ...invocation.ordered ? [] : invocation.props.map((prop, at) => `    ${prop.expression.fails ? `if (${prop.snapshot ? `!s${at}.ready || ` : ""}y${at} !== NONCONFORMING) ` : ""}${prop.availability === undefined && !prop.snapshot
        ? `bindProp(r.h${index}, ${JSON.stringify(prop.name)}, y${at});`
        : `bindInput(r.h${index}, ${JSON.stringify(prop.name)}, { value: y${at}, status: s${at} });`}`),
      ...ref === undefined ? [] : [ref.iterated ? `    (I.r[${refKey}] ??= []).push(${site});` : `    I.r[${refKey}] = ${site};`],
      ...invocation.events.map((event) => `    r.z.push(${listener(event, `r.h${index}`, true)});`),
      // Two-way bindings listen on the component's root, wherever it is.
      ...[...invocation.controls, ...block.bindings.filter((binding) => binding.site === invocation.site && binding.kind === "control").map((binding) => binding.path!)]
        .map((path) => `    r.z.push(bindRootControl(I, r.h${index}, ${path}));`),
      ...projection === undefined ? [] : [`    r.z.push(() => dispose(r.j${index}));`],
      // Placement can finish during an outer-only update, before its deferred callback runs.
      // The block's native bindings still need their first write, including loop-alias reads.
      ...waits ? ["    c = -1;"] : [],
      waits ? `  } else return; } else {` : `  } else {`,
      ...projection === undefined ? [] : [`    p${projection.id}(r.j${index}, c, d);`],
      ...invocation.props.flatMap((prop, at) => [
        `    if (${guard(maskOf(prop.expression) | NESTED)}) {`,
        prop.snapshot ? `      const ${prop.record} = [], t = evaluateInput(() => ${convertible(prop.expression)}, READY_INPUT, NONCONFORMING), s = rec(${prop.record}, t.status), x = t.value;`
          : prop.availability === undefined ? `      const ${prop.record} = [], x = ${convertible(prop.expression)};`
          : `      const ${prop.record} = [], s = rec(${prop.record}, ${prop.availability}), x = s.ready ? ${convertible(prop.expression)} : undefined;`,
        // A nested write anywhere in the value re-applies it, as live's parse at the destination reads it all.
        `      if (c === -1${rootsWritten(prop.expression)} || readsChanged(r.q${index}_${at}, ${prop.record}) || touches(x, d)) {`,
        `        r.q${index}_${at} = ${prop.record};`,
        ...cacheProp(prop, at, "x", prop.snapshot || prop.availability !== undefined ? "s" : undefined),
        ...invocation.ordered ? [] : [`        ${prop.expression.fails ? `if (${prop.snapshot ? "!s.ready || " : ""}x !== NONCONFORMING) ` : ""}${prop.availability === undefined && !prop.snapshot
          ? `bindProp(r.h${index}, ${JSON.stringify(prop.name)}, x);`
          : `bindInput(r.h${index}, ${JSON.stringify(prop.name)}, { value: x, status: s });`}`],
        "      }",
        "    }",
      ]),
      "  }",
    ];
  });
  /** The update body: invocations, guard groups in first-binding order, then regions. */
  const patch = (block: Block): string[] => {
    const lines: string[] = [...invoke(block)];
    // One group per mask, except that writes to one element's attributes and classes keep their
    // authored order (it decides the order attributes and class tokens are created in).
    const groups: Array<{ mask: number; readonly bindings: Binding[] }> = [];
    const ordered = (binding: Binding): boolean =>
      binding.kind === "forward" || binding.kind === "attribute" || binding.kind === "url" || binding.kind === "class" || binding.kind === "style";
    for (const binding of block.bindings) {
      const mask = maskOf(finalExpression(binding));
      const orderedGroup = binding.ordered ? groups.find(group => group.bindings.some(other => other.site === binding.site && other.ordered)) : undefined;
      if (orderedGroup !== undefined) { orderedGroup.mask |= mask; orderedGroup.bindings.push(binding); continue; }
      const at = groups.findLastIndex((group) => group.mask === mask);
      const later = ordered(binding) && groups.slice(at + 1).some((group) =>
        group.bindings.some((other) => other.site === binding.site && ordered(other)));
      if (at < 0 || later) groups.push({ mask, bindings: [binding] });
      else groups[at]!.bindings.push(binding);
    }
    // Rows showing a container are flagged afresh whenever their item bindings all re-run.
    const reset = tracks(block);
    if (reset && groups[0]!.mask !== NESTED) lines.push(`  if (${guard(NESTED)}) r.w = 0;`);
    let temporary = 0;
    for (const { mask, bindings: group } of groups) {
      lines.push(`  if (${guard(mask)}) {`);
      if (reset && mask === NESTED && group === groups[0]!.bindings) lines.push("    r.w = 0;");
      const shared = new Map<string, string>();
      const selections = new Set(group.flatMap(binding => binding.receiver !== undefined &&
        block.invocations[binding.receiver]!.selected.length > 0 ? [binding.receiver] : []));
      const defer = (receiver: number | undefined): string => receiver !== undefined && selections.has(receiver) ? `, selected${receiver}` : "";
      for (const receiver of selections) lines.push(`    const selected${receiver} = [];`);
      for (const binding of group) if (binding.kind === "forward") {
        const index = block.bindings.indexOf(binding);
        lines.push(binding.receiver === undefined ? `    resetForwardedAttributes(${field(block, binding.site)}, attributes, r.v${index});`
          : `    resetForwardedInvocationAttributes(r.h${binding.receiver}, attributes, r.v${index}${defer(binding.receiver)});`);
      }
      for (const binding of group) {
        const index = block.bindings.indexOf(binding);
        const last = `r.v${index}`;
        const site = field(block, binding.site);
        if (binding.kind === "forward") {
          const forward = binding.receiver === undefined ? `forwardAttributes(${site}` : `forwardInvocationAttributes(r.h${binding.receiver}`;
          lines.push(`    ${last} = ${forward}, attributes${defer(binding.receiver)});`);
          continue;
        }
        const output = `s${index}`;
        if (binding.kind === "mixed") {
          const pieces = binding.parts!.map((part, segment) => {
            if (typeof part === "string") return JSON.stringify(part);
            const value = `x${temporary++}`;
            lines.push(`    const ${value} = ${convertible(part)};`);
            if (!part.fails) return `toText(${value})`;
            lines.push(`    if (${value} !== NONCONFORMING) r.m${index}_${segment} = toText(${value});`);
            return `r.m${index}_${segment}`;
          });
          lines.push(`    const ${output} = ${pieces.length === 0 ? '""' : pieces.join(" + ")};`,
            `    if (${output} !== ${last}) ${site}.data = ${last} = ${output};`);
          continue;
        }
        if (binding.exact !== undefined) {
          // Written whenever what it read changed, as its live effect re-runs (see `Binding.exact`).
          const value = `x${temporary++}`;
          const expression = binding.expression;
          lines.push(`    const ${binding.exact} = [];`, `    const ${value} = ${convertible(expression)};`,
            // A full render (a reconnect) re-runs every live effect, and a root write notifies its
            // readers even when a later write in the batch restores it; nested reads compare values.
            `    if (c === -1${rootsWritten(expression)} || readsChanged(${last}, ${binding.exact})) {`,
            `      ${last} = ${binding.exact};`);
          const name = JSON.stringify(binding.name);
          const write = binding.kind === "property" ? `${site}[${name}] = ${value};` : `writeControl(${site}, ${name}, ${value});`;
          const guardedWrite = hydrate && ["value", "checked", "selected", "selectedIndex", "files"].includes(binding.name!) ? `if (canWriteControl(${site}, ${name})) ${write}` : write;
          lines.push(expression.fails ? `      if (${value} !== NONCONFORMING) ${guardedWrite}` : `      ${guardedWrite}`, "    }");
          continue;
        }
        let value = shared.get(binding.expression.key);
        const initial = binding.receiver === undefined || !(binding.ordered ||
          block.invocations[binding.receiver]!.initialAttributes && (binding.kind === "attribute" || binding.kind === "url")) ||
          binding.kind === "prop" || binding.expression.key.startsWith("literal:") ? -1
          : block.bindings.findIndex(other => other.receiver === binding.receiver && other.expression.key === binding.expression.key);
        if (value === undefined) {
          value = `x${temporary++}`;
          shared.set(binding.expression.key, value);
          // Every binding sharing an expression converts it, so an item-reached container is flagged here.
          if (initial < 0) lines.push(`    const ${value} = ${convertible(binding.expression)};`);
          else lines.push(`    const first${temporary} = r.o${initial}; r.o${initial} = undefined;`, `    const ${value} = first${temporary} === undefined ? ${convertible(binding.expression)} : first${temporary}.value;`);
        }
        else if (initial >= 0) lines.push(`    r.o${initial} = undefined;`);
        if (binding.ordered && binding.kind !== "prop" && binding.expression.fails) {
          const kept = `r.g${block.bindings.indexOf(binding)}`;
          lines.push(`    if (${value} !== NONCONFORMING) ${kept} = ${value};`);
          value = kept;
        }
        // A nonconforming result leaves what the binding last wrote, as the live runtime does.
        const fails = finalExpression(binding).fails;
        if (fails) lines.push(`    if (${value} !== NONCONFORMING) {`);
        const start = lines.length;
        switch (binding.kind) {
          case "prop": {
            const receiver = binding.receiver!;
            const prop = binding.prop!;
            const write = prop.input ? `bindInput(r.h${receiver}, ${JSON.stringify(prop.name)}, r.t${receiver}_${prop.index})`
              : `bindProp(r.h${receiver}, ${JSON.stringify(prop.name)}, ${value})`;
            lines.push(block.invocations[receiver]!.selected.includes(prop.name) ? `    selected${receiver}.push(() => ${write});` : `    ${write};`);
            break;
          }
          case "attribute":
          case "url": {
            // A bound style attribute would drop the transition's own properties, written once.
            const namespace = attributeNamespace(binding.name);
            const write = binding.receiver !== undefined ? `writeInvocationAttribute(r.h${binding.receiver}, ${JSON.stringify(binding.name)}, ` : namespace !== undefined ? `writeNamespaced${binding.kind === "url" ? "Url" : ""}Attribute(${site}, ${JSON.stringify(namespace)}, ${JSON.stringify(binding.name)}, ${JSON.stringify(binding.name.slice(binding.name.indexOf(":") + 1))}, `
              : binding.kind === "url" ? `writeUrlAttribute(${site}, ${JSON.stringify(binding.name)}, `
              : binding.name === "style" && transitioned(block, binding.site) ? `writeTransitionStyle(${site}, `
              : `writeAttribute(${site}, ${JSON.stringify(binding.name)}, `;
            lines.push(`    const ${output} = toAttribute(${value}, ${JSON.stringify(binding.name)});`,
              `    ${binding.ordered ? "" : `if (${output} !== ${last}) `}${write}${last} = ${output}${defer(binding.receiver)});`);
            break;
          }
          case "value":
            lines.push(`    const ${output} = toText(${value});`, `    if (${output} !== ${last}) writeText(${site}, ${last} = ${output});`);
            break;
          case "html":
          case "range":
            lines.push(`    const ${output} = toText(${value});`,
              `    if (${output} !== ${last}) ${binding.kind === "html" ? "writeHtml" : "writeHtmlRange"}(${site}, ${last} = ${output});`);
            break;
          case "text":
            lines.push(`    const ${output} = toText(${value});`, `    if (${output} !== ${last}) ${site}.data = ${last} = ${output};`);
            break;
          case "hoststate":
            lines.push(`    const ${output} = ${value};`,
              `    if (${output} !== ${last}) writeAttribute(${site}, ${JSON.stringify(binding.name)}, (${last} = ${output}) === "" ? null : ${output});`);
            break;
          case "style":
            lines.push(`    const ${output} = toText(${value});`,
              `    ${binding.ordered ? "" : `if (${output} !== ${last}) `}${binding.receiver === undefined ? `${site}.style.setProperty(${JSON.stringify(binding.name)}, ${last} = ${output})` : `writeInvocationModifier(r.h${binding.receiver}, "style", ${JSON.stringify(binding.name)}, ${last} = ${output}${defer(binding.receiver)})`};`);
            break;
          case "class":
            lines.push(`    const ${output} = ${binding.expression.boolean ? value : `truthy(${value})`};`,
              `    ${binding.ordered ? "" : `if (${output} !== ${last}) `}${binding.receiver === undefined ? `${site}.classList.toggle(${JSON.stringify(binding.name)}, ${last} = ${output})` : `writeInvocationModifier(r.h${binding.receiver}, "class", ${JSON.stringify(binding.name)}, ${last} = ${output}${defer(binding.receiver)})`};`);
            break;
        }
        if (fails) {
          for (let line = start; line < lines.length; line += 1) lines[line] = `  ${lines[line]}`;
          lines.push("    }");
        }
      }
      for (const receiver of selections) lines.push(`    for (const write of selected${receiver}) write();`);
      lines.push("  }");
    }
    // Regions place their content in authored order, including the slots nested in each body.
    const sequence = [...block.regions.keys()];
    sequence.map((index) => [block.regions[index]!, index] as const).forEach(([region, index]) => {
      const child = region.block.id;
      if (region.kind === "slot") {
        // Filled once, when its block first renders; then only its fallback updates.
        const body = `r.b${index}`;
        const name = JSON.stringify(region.slot ?? "");
        const make = hydrate ? `m${child}(d, undefined, r, ad ? at : undefined)` : `m${child}(d${region.block.needsParent === true ? ", undefined, r" : ""})`;
        // An adopting block's slot keeps what the server rendered in it; its fallback adopts the range it rendered.
        const fill = hydrate ? `const ad = ${body} === ADOPT; ${body} = undefined; const at = (ad ? adoptSlot : fillSlot)` : "const at = fillSlot";
        const place = hydrate ? `if (${body}.n !== at) placeFallback(at, ${body}.n);` : `at.before(${body}.n);`;
        const props = region.props;
        if (region.of !== undefined) {
          // `<slot of>` places an accepted child's slot, and renders again when `of` names another entry.
          lines.push(
            `  if (r.f${index} === undefined) r.f${index} = childOutlet(r, r.a${region.site}, r.e${index}, ${name}, OF, S, (d, at) => m${child}(d, undefined, r${hydrate ? ", at" : ""}), p${child}, ${(props?.length ?? 0) > 0}, ${outletPropsSource(region)}${hydrate ? `, ${body} === ADOPT` : ""});`,
            `  r.f${index}(${convertible(region.of)}, ${region.listRoots?.length === 1 ? `v[${region.listRoots[0]}]` : `[${(region.listRoots ?? []).map(root => `v[${root}]`).join(", ")}]`}, { ${(props ?? []).map((prop, at) => `${JSON.stringify(region.propNames![at])}: ${convertible(prop)}`).join(", ")} }, c, d);`,
          );
          return;
        }
        if (props === undefined) {
          lines.push(
            // A consumer's <template slot> renders here afresh, and is let go when this outlet goes.
            `  if (r.f${index} === undefined) { r.f${index} = 1; ${sharedPlain ? fill.replaceAll("adoptSlot", "adoptPlainSlot").replaceAll("fillSlot", "initializeSlot") : fill}(r.a${region.site}, r.e${index}, ${name}, J, ${region.fallback === true}, undefined, d${region.fallback === true ? ", r.z ??= []" : ""});`,
            `    ${sharedPlain ? `if (typeof at === "function") r.f${index} = at(r, (d, at) => m${child}(d, undefined, r${hydrate ? ", at" : ""}), p${child}); else ` : ""}if (Array.isArray(at)) (r.z ??= []).push(() => { at[0].l.delete(at[1]); dispose(at[1]); }); else if (at !== undefined) { ${body} = ${make}; ${place} } }`,
            `  else ${sharedPlain ? `if (typeof r.f${index} === "function") r.f${index}(c, d); else ` : ""}if (${body} !== undefined) p${child}(${body}, c, d);`,
          );
          return;
        }
        // A scoped slot renders the consumer's template with its props, and patches that rendering
        // when a prop changes or nested data may have: an expression that fails keeps its last value.
        const rendering = `r.x${index}`;
        const checks = new Map<number, string>();
        const given = (value: string, at: number): string => slotPropGiven(value, region.slot, region.propNames![at]!, region.propTypes?.[at], region.propDefaults?.[at], () => {
          if (!checks.has(at)) checks.set(at, `K${slotPropChecks.push(valueCheckSource(region.propTypes![at]!)) - 1}`);
          return checks.get(at)!;
        });
        lines.push(
          `  if (r.f${index} === undefined) {`,
          `    r.f${index} = 1;`,
          `    const s = { ${props.map((_, at) => `${objectKey(region.propNames![at]!)}: ${region.propDefaults?.[at] ?? "null"}`).join(", ")} }; ${props.map((prop, at) => `{ const y = ${convertible(prop)}; if (y !== NONCONFORMING) s[${JSON.stringify(region.propNames![at])}] = ${given("y", at)}; }`).join(" ")}`,
          `    ${fill}(r.a${region.site}, r.e${index}, ${name}, J, ${region.fallback === true}, s, d${region.fallback === true ? ", r.z ??= []" : ""});`,
          `    if (Array.isArray(at)) { ${rendering} = at; (r.z ??= []).push(() => { at[0].l.delete(at[1]); dispose(at[1]); }); }`,
          `    else if (at !== undefined) { ${body} = ${make}; ${place} }`,
          `  } else if (${rendering} !== undefined) {`,
          `    if (${guard(props.reduce((mask, prop) => mask | maskOf(prop), 0) | NESTED)}) {`,
          `      const t = ${rendering}[1].s;`,
          `      let w = c & ${NESTED};`,
          ...props.map((prop, at) => {
            const key = JSON.stringify(region.propNames![at]);
            return `      { let y = ${convertible(prop)}; if (y !== NONCONFORMING && (y = ${given("y", at)}, !(${key} in t && Object.is(t[${key}], y)))) { t[${key}] = y; w = 1; } }`;
          }),
          `      if (w) ${rendering}[0].p(${rendering}[1], ${NESTED}, d);`,
          "    }",
          `  } else if (${body} !== undefined) p${child}(${body}, c, d);`,
        );
        return;
      }
      if (region.kind !== "each") {
        const test = region.test!;
        const body = `r.b${index}`;
        const patchBody = (changes: string): string => region.kind === "match"
          ? `{ ${region.arms!.map((arm, armIndex) => `if (${body}.s === ${armIndex}) p${arm.id}(${body}, ${changes}, d);`).join(" ")} }`
          : `p${child}(${body}, ${changes}, d);`;
        // What a rebuilt body is made from: nothing, the `$with` value, or the chosen arm and match value.
        const linked = [region.block, ...region.arms ?? []].some((body) => body.needsParent === true) ? ", r" : "";
        const make = region.kind === "if" ? `m${child}(d${linked === "" ? "" : ", undefined, r"})`
          : region.kind === "with" ? `m${child}(d, t${index}${linked})`
          : `[${region.arms!.map((arm) => `m${arm.id}`).join(", ")}][t${index}](d${region.alias !== undefined ? `, mv${linked}` : linked === "" ? "" : ", undefined, r"})`;
        const show = region.kind === "if" ? `t${index}` : region.kind === "with" ? "true" : `t${index} >= 0`;
        const shown = region.kind === "match" ? `(${body} === undefined ? -1 : ${body}.s)` : `(${body} !== undefined)`;
        const marked = participating(region);
        const rebuild = [
          ...marked ? [`      const vt${index} = ${shown};`] : [],
          ...([region.block, ...region.arms ?? []].some(disposable) ? [`      dispose(${body});`] : []),
          `      ${body} = undefined;`,
          `      clearRegion(r.a${region.site}, r.e${index});`,
          `      if (${show}) { ${body} = ${make};${region.kind === "match" ? ` ${body}.s = t${index};` : ""} r.e${index}.before(${body}.n); }`,
          // A rebuild that keeps the same decision (a slot name changed) replaces nothing a transition should show.
          ...marked ? [`      if (vt${index} !== ${shown}) transitionChanged();`] : [],
        ];
        // An adopting block's first render binds the server's content, or creates the body where it does not match.
        const adopt: string[] = [];
        if (hydrate) {
          // The first render of an adopting block binds the server's content, or creates the body where it does not match.
          const base = (body: Block): string => (body.spec as unknown[])[0] === "" ? `r.a${region.site}` : `r.a${region.site}.nextSibling`;
          const bases = [region.block, ...region.arms ?? []].map(base);
          const from = region.kind !== "match" || new Set(bases).size === 1 ? bases[0]! : `[${bases.slice(1).join(", ")}][t${index}]`;
          adopt.push(`if (${body} === ADOPT) {`, `  ${body} = undefined;`,
            `  if (${region.kind === "if" ? `${test.fails ? `t${index}` : test.source}` : show}) { const h = ${from}; ${body} = ${region.kind === "if" ? `m${child}(d, undefined, r, h)`
              : region.kind === "with" ? `m${child}(d, t${index}, r, h)` : `[${region.arms!.map((arm) => `m${arm.id}`).join(", ")}][t${index}](d, ${region.alias === undefined ? "undefined" : "mv"}, r, h)`};${
              region.kind === "match" ? ` ${body}.s = t${index};` : ""} if (${body}.n !== h) { clearRegion(r.a${region.site}, r.e${index}); r.e${index}.before(${body}.n); } }`,
            `  else clearRegion(r.a${region.site}, r.e${index});`, "}");
          rebuild.unshift(...adopt.map((line) => `      ${line}`), "      else {");
          rebuild.push("      }");
        }
        const reselect = selectOf(block, region.site);
        if (reselect !== undefined) rebuild.push(`      queueMicrotask(r.c${reselect});`);
        // The body rebuilds when its decision flips, as live's region compares it; otherwise it is
        // patched, and a `$with` or `$match` body given another value updates against it in full.
        // An adopting body (`ADOPT`) has no decision yet: its first render takes the adopt branch, and a
        // decision that does not conform leaves the server's content unbound.
        const adopting = hydrate ? `${body} === ADOPT || ` : "";
        const settle = hydrate ? `{ if (${body} === ADOPT) ${body} = undefined; else ${patchBody("c")} }` : patchBody("c");
        const flip = `${adopting}${region.kind === "if" ? `!t${index} !== !${body}` : region.kind === "with" ? `${body} === undefined` : `t${index} !== ${shown}`}`;
        if (region.kind === "if" && !test.fails) {
          // An `$if` flips by building its body or tearing it down.
          lines.push(
            `  if (${guard(maskOf(test))} && ${hydrate ? `(${adopting}!(${test.source}) !== !${body})` : `!(${test.source}) !== !${body}`}) {`,
            ...adopt.map((line) => `    ${line}`),
            `    ${hydrate ? "else " : ""}if (${body}) { ${disposable(region.block) ? `dispose(${body}); ` : ""}${body} = undefined; clearRegion(r.a${region.site}, r.e${index}); }`,
            `    else { ${body} = ${make}; r.e${index}.before(${body}.n); }`,
            ...marked ? ["    transitionChanged();"] : [],
            ...reselect === undefined ? [] : [`    queueMicrotask(r.c${reselect});`],
            `  } else if (${body} !== undefined) ${patchBody("c")}`,
          );
          return;
        }
        if (region.kind === "if" || region.alias === undefined) {
          // Without an alias, a decision that holds, fails to conform or was not reached patches alike.
          const decided = hydrate ? `(${flip})` : flip;
          lines.push(
            `  let t${index};`,
            `  if (${guard(maskOf(test))} && ${test.fails ? `(t${index} = ${test.source}) !== NONCONFORMING && ${decided}` : `(t${index} = ${test.source}, ${decided})`}) {`,
            ...rebuild.map((line) => line.slice(2)),
            `  } else if (${body} !== undefined) ${settle}`,
          );
          return;
        }
        // A `$with` or `$match` body that stays takes the new value, and updates against it in full.
        const value = region.kind === "with" ? `t${index}` : "mv";
        const keep = `${region.kind === "match" ? `if (${body} !== undefined) ` : ""}{ if (${body}.i !== ${value}) { ${body}.i = ${value}; ${patchBody("-1")} } else ${patchBody("c")} }`;
        lines.push(
          `  if (${guard(maskOf(test))}) {`,
          ...(region.kind === "match" ? ["    let mv;"] : []),
          `    const t${index} = ${test.source};`,
          // A nonconforming decision leaves the region as it is, and its body keeps updating.
          test.fails ? `    if (t${index} === NONCONFORMING) { if (${body} !== undefined) ${settle} } else {` : "    {",
          `      if (${flip}) {`,
          ...rebuild.map((line) => `  ${line}`),
          `      } else ${keep}`,
          "    }",
          `  } else if (${body} !== undefined) ${patchBody("c")}`,
        );
        return;
      }
      const list = region.list!;
      const key = region.key;
      // Keys that read roots, nested data or positions are re-read for every item when those change.
      const rekey = key === undefined ? 0 : key.bits | (key.nested ? NESTED : 0) | (key.positional ? POSITION : 0);
      const full = key?.positional ? "true" : rekey === 0 ? undefined : `(c & ${rekey}) !== 0`;
      const update = (value: string): string => full === undefined ? `r.L${index}.update(${value}, d, c)`
        : `if (c === -1 || ${full}) r.L${index}.set(${value}, d, true); else r.L${index}.update(${value}, d, c)`;
      // An adopting block's list adopts the server's rows on its first conforming value.
      const apply = (value: string): string => !hydrate ? update(value)
        : `if (r.b${index}) { r.b${index} = 0; adoptRows(r.L${index}, ${value}, ${region.block.ranged === true}); } else { ${update(value)}; }`;
      // A nonconforming list leaves the rows as they are; a list inside a select re-applies its selection.
      const reselect = selectOf(block, region.site);
      const queue = reselect === undefined ? "" : ` queueMicrotask(r.c${reselect});`;
      const rows = participating(region) ? [`const vt${index} = transitionRows(r.L${index}); `, ` transitionRowsChanged(r.L${index}, vt${index});`] : ["", ""];
      lines.push(list.fails || full !== undefined || reselect !== undefined
        ? `  if (${guard(maskOf(list) | NESTED | rekey)}) { ${rows[0]}const l = ${list.source}; ${list.fails ? "if (l !== NONCONFORMING) " : ""}{ ${apply("l")};${queue} }${rows[1]} }`
        : rows[0] === "" ? hydrate ? `  if (${guard(maskOf(list) | NESTED)}) { ${apply(list.source)} }` : `  if (${guard(maskOf(list) | NESTED)}) ${apply(list.source)};`
        : `  if (${guard(maskOf(list) | NESTED)}) { ${rows[0]}${apply(list.source)};${rows[1]} }`);
      const level = region.block.level;
      const outer = region.block.bindings.reduce((mask, binding) => mask |
        (selectorRoot(binding, region) < 0 ? outerOf(finalExpression(binding), level) : 0), 0) | invocationOuter(region.block, level) | regionOuter(region.block, level);
      if (outer !== 0) lines.push(`  if (c !== -1 && c & ${outer}) r.L${index}.each(c, d);`);
      for (const root of selectors(region)) {
        lines.push(`  if (c !== -1 && c & ${rootBit(root)}${outer === 0 ? "" : ` && !(c & ${outer})`}) visitSelected(r.L${index}.m, s${root}, v[${root}], p${child}, c);`);
      }
    });
    // Renderings of this block's scoped-slot templates follow its own changes too.
    block.scopes.forEach((scope, index) => lines.push(`  for (const x of r.k${index}.l) p${scope.block.id}(x, c, d);`));
    // A region for a named slot tells that slot it rendered, which shows its fallback or the region's content.
    block.regions.forEach((region, index) => {
      if (region.projected !== undefined) lines.push(`  regionChanged(${region.kind === "each" ? `r.L${index}.s` : `r.a${region.site}`});`);
      // A region whose children a slot's `as` list reads tells that list it rendered.
      if (region.listed === true) lines.push(`  listChanged(${region.kind === "each" ? `r.L${index}.s` : `r.a${region.site}`});`);
    });
    return lines;
  };

  const prototype = (block: Block): string => block.spec === 5 ? 'document.createTextNode("")'
    : `buildTemplate(T${block.id}${block.svg ? ", document, 1" : ""})`;
  const body: string[] = [];
  /** Listeners and refs of a block, and what disposing its record stops. */
  const ownership = (block: Block, sites: readonly string[], record: string, indent: string): string[] => {
    const lines: string[] = [];
    const siteOf = (site: number): string => block.sites[site]!.length === 0 ? "n" : sites[site]!;
    for (const ref of block.refs) {
      lines.push(ref.iterated
        ? `${indent}(I.r[${JSON.stringify(ref.name)}] ??= []).push(${siteOf(ref.site)});`
        : `${indent}I.r[${JSON.stringify(ref.name)}] = ${siteOf(ref.site)};`);
    }
    block.regions.forEach((region, index) => {
      if (region.kind === "each" && listOwned(region)) lines.push(`${indent}${record}.L${index}.u = ${record};`);
    });
    // A consumer's scoped-slot templates, which the component it projects into renders with its props.
    block.scopes.forEach((scope, index) => lines.push(`${indent}${record}.k${index} = scopedTemplate(${siteOf(scope.site)}, { m: ${hydrate
      ? `(d, s, h) => m${scope.block.id}(d, s, ${record}, h)` : `(d, s) => m${scope.block.id}(d, s, ${record})`}, p: p${scope.block.id}, l: new Set() });`));
    // A select's `applySelection` runs once its options exist and after its option regions change.
    for (const select of block.selects) lines.push(`${indent}${record}.c${select} = ${selection(block, select, (site) => block.sites[site]!.length === 0 ? `${record}.n` : `${record}.a${site}`, hydrate)};`);
    const stops = block.events.map((event) => listener(event, siteOf(event.site)));
    const invoked = new Set(block.invocations.map((invocation) => invocation.site));
    for (const binding of block.bindings) if (binding.kind === "control" && !invoked.has(binding.site)) stops.push(`bindControl(I, ${siteOf(binding.site)}, ${binding.path})`);
    // A cleared region or removed row stops its listeners and the regions and rows below it.
    block.regions.forEach((region, index) => {
      if (![region.block, ...region.arms ?? []].some(disposable)) return;
      stops.push(region.kind === "each" ? `() => { for (const row of ${record}.L${index}.r) dispose(row); }` : `() => dispose(${record}.b${index})`);
    });
    if (stops.length > 0) lines.push(`${indent}${record}.z = [${stops.join(", ")}];`);
    return lines;
  };
  /** A listener; on an invocation (`invoked`), `target` is the component's handle and it follows its root. */
  const listener = (event: Block["events"][number], target: string, invoked = false): string => {
    const element = invoked ? "event.currentTarget" : target;
    const filter = event.modifiers.some((modifier) => !["capture", "once", "passive", "prevent", "stop"].includes(modifier))
      ? `if (!eventPasses(event, ${element}, ${JSON.stringify(event.modifiers)})) return; ` : "";
    const effects = `${event.modifiers.includes("prevent") ? "event.preventDefault(); " : ""}${event.modifiers.includes("stop") ? "event.stopPropagation(); " : ""}`;
    return `${invoked ? "listenRoot" : "listen"}(I, ${target}, ${JSON.stringify(event.name)}, (event) => { ${filter}${effects}${event.handler}(event); }, ${event.modifiers.includes("capture")}, ${event.modifiers.includes("passive")}, ${event.modifiers.includes("once")})`;
  };
  const armIds = new Set(plan.arms?.blocks.map((block) => block.id) ?? []);
  const scopedIds = new Set(blocks.flatMap((block) => block.scopes.map((scope) => scope.block.id)));
  /**
   * A hydrating block's server nodes, when it is given the node it adopts at (`h`): its element, the
   * mark its fragment follows, or, for content projected into a component, that component's root.
   */
  const adoption = (block: Block): string[] => {
    if (!hydrate) return [];
    const at = block.invocations.map((invocation) => preorder(block.spec, block.sites[invocation.site]!));
    const invoked = at.length === 0 ? "" : `, [${at.join(", ")}]`;
    const into = blocks.flatMap((owner) => owner.invocations).find((invocation) => invocation.projection === block);
    if (into === undefined) return [`    const z = h && adoptTree(${block.spec === 5 ? "5" : `T${block.id}`}, h${invoked});`];
    const tag = [...invocations?.values() ?? []].find((candidate) => `create${candidate.definition.contract.name}` === into.factory)!.definition.contract.tag;
    // Each top-level region's slot, by its position among the prototype's children (a region's two marks are one).
    const children = (block.spec as unknown[]).slice(2);
    const position = (node: number): number => {
      for (let index = 0, at = 0; index < children.length; at += typeof children[index] === "number" && children[index] !== 0 ? 2 : 1, index += 1) if (at === node) return index + 2;
      return -1;
    };
    const regions = block.regions.flatMap((region) => region.projected === undefined || block.sites[region.site]!.length !== 1 ? []
      : [`${position(block.sites[region.site]![0]!)}: ${JSON.stringify(region.projected)}`]);
    const slotted = regions.length === 0 ? "" : `${invoked === "" ? ", []" : ""}, { ${regions.join(", ")} }`;
    // An accepted child's plain content its parent's `<slot of>` outlet rendered is found in that outlet's range.
    const borrow = into.accepted === tag ? "borrowedSlots" : into.root && canBeListed(tag)
      ? `(root) => borrowedAcceptedSlots(root, ${JSON.stringify(tag)})` : undefined;
    const borrowed = borrow === undefined ? "" : `${invoked === "" && slotted === "" ? ", []" : ""}${slotted === "" ? ", {}" : ""}, ${borrow}`;
    return [`    const z = h && adoptProjection(T${block.id}, h, ${JSON.stringify(tag)}${invoked}${slotted}${borrowed});`];
  };
  /** The block's node: the one it adopted, or its prototype's clone. Projected content leaves its nodes where the server put them. */
  const node = (block: Block): string => {
    const clone = `(P${block.id} ??= ${prototype(block)}).cloneNode(true)`;
    if (!hydrate) return `    const n = ${clone};`;
    return blocks.some((owner) => owner.invocations.some((invocation) => invocation.projection === block))
      ? `    const n = z ? document.createDocumentFragment() : ${clone};` : `    const n = z ? h : ${clone};`;
  };
  for (const block of blocks.slice(1)) {
    if (armIds.has(block.id)) continue;
    const lines: string[] = [];
    const sites = walk("n", block.sites, lines, "t", hydrate ? block.spec : undefined);
    const entries = fields(block, sites);
    const reads = block.alias;
    if (scopedIds.has(block.id)) {
      // A rendering of a consumer's scoped-slot template holds the slot's prop values in `s`.
      body.push(
        `  const m${block.id} = (d, s, u${hydrate ? ", h" : ""}) => {`,
        ...adoption(block),
        node(block),
        ...lines.map((line) => `    ${line}`),
        `    const r = { n, s, u${entries.map((entry) => `, ${entry}`).join("")} };`,
        ...ownership(block, sites, "r", "    "),
        `    p${block.id}(r, -1, d);`,
        ...block.selects.map((select) => `    r.c${select}();`),
        "    return r;",
        "  };",
      );
    } else if (block.row) {
      body.push(
        `  const m${block.id} = (o, j, l${hydrate ? ", u, h" : block.needsParent === true ? ", u" : ""}) => {`,
        ...adoption(block),
        node(block),
        ...lines.map((line) => `    ${line}`),
        // A ranged row's nodes sit between item markers, which the list moves them by.
        ...block.ranged !== true ? [] : hydrate ? [
          '    const s = z ? h : document.createComment("html-next:item-start"), t = z ? regionEnd(h) : document.createComment("html-next:item-end");',
          "    if (!z) { n.prepend(s); n.append(t); }",
        ] : ['    const s = document.createComment("html-next:item-start"), t = document.createComment("html-next:item-end");', "    n.prepend(s);", "    n.append(t);"],
        `    const r = { k: undefined, i: o, n${block.ranged === true ? ": s, t" : ""}, x: 0, y: 0${block.positional === true ? ", j, l" : ""}${block.needsParent === true ? ", u" : ""}${entries.map((entry) => `, ${entry}`).join("")} };`,
        ...ownership(block, sites, "r", "    "),
        `    p${block.id}(r, -1, emptyDirty);`,
        ...block.selects.map((select) => `    r.c${select}();`),
        "    return r;",
        "  };",
      );
    } else {
      body.push(
        `  const m${block.id} = (d${hydrate ? ", o, u, h" : `${block.alias || block.needsParent === true ? ", o" : ""}${block.needsParent === true ? ", u" : ""}`}) => {`,
        ...adoption(block),
        node(block),
        ...lines.map((line) => `    ${line}`),
        `    const r = { n${block.alias ? ", i: o" : ""}${block.needsParent === true ? ", u" : ""}${entries.map((entry) => `, ${entry}`).join("")} };`,
        ...ownership(block, sites, "r", "    "),
        `    p${block.id}(r, -1, d);`,
        ...block.selects.map((select) => `    r.c${select}();`),
        "    return r;",
        "  };",
      );
    }
    body.push(
      `  const p${block.id} = (r, c, d) => {`,
      ...(reads ? ["    const o = r.i;"] : []),
      ...patch(block).map((line) => `  ${line}`),
      "  };",
    );
  }
  const propNames = Object.keys(contract.props);
  const delegated = plan.root.spec === 5;
  // A slot's `as` list reads the projection, outlet or not; so does a parent's `<slot of>` outlet, through
  // a declared slot (components#columns-as-markup).
  const lists = plan.roots.flatMap((item, index) => item.list === undefined ? [] : [{ index, ...item.list }]);
  const slotted = lists.length > 0 || Object.keys(contract.slots ?? {}).length > 0 || blocks.some((block) => block.regions.some((region) => region.kind === "slot"));


  /** Whether the props' `data-<tag>-prop-<name>` the root's template binds itself, which is then its output. */
  const boundProps = (node: ElementNode): string[] => propNames.filter((name) =>
    node.attributes.some((attribute) => attribute.kind === "attribute" && attribute.name === propAttribute(contract.tag, name)));
  if (plan.arms !== undefined) {
    // Each arm's root block is made on an element: the factory's, or the one a switch creates.
    for (const block of plan.arms.blocks) {
      const lines: string[] = [];
      const sites = walk("n", block.sites, lines, "t", hydrate ? block.spec : undefined);
      body.push(
        // A hydrating factory's first arm adopts the server root's content (`z`).
        `  const m${block.id} = (n, d${hydrate ? ", z" : ""}) => {`,
        ...(block.spec as unknown[]).length > 2 ? [`    ${hydrate ? "if (!z) " : ""}n.append((P${block.id} ??= ${prototype(block)}).cloneNode(true));`] : [],
        ...lines.map((line) => `    ${line}`),
        `    const r = { n${fields(block, sites).map((entry) => `, ${entry}`).join("")} };`,
        ...ownership(block, sites, "r", "    "),
        `    p${block.id}(r, -1, d);`,
        ...block.selects.map((select) => `    r.c${select}();`),
        "    return r;",
        "  };",
        `  const p${block.id} = (r, c, d) => {`,
        ...patch(block).map((line) => `  ${line}`),
        "  };",
      );
    }
    const select = plan.arms.select;
    const ids = plan.arms.blocks.map((block) => block.id);
    body.push(
      `  const M = [${ids.map((id) => `m${id}`).join(", ")}], N = [${ids.map((id) => `p${id}`).join(", ")}];`,
      "  let R;",
      // The arm decision runs first, as live's priority-0 root switch does; a switch renders the new arm whole.
      "  const p = (c, d) => {",
      // A switch whose new arm failed leaves the old one inert, as live's (it does not try again).
      "    if (R === null) return;",
      `    if (R === undefined) { R = M[a](element, d${hydrate ? ", z" : ""}); return; }`,
      `    if (${guard(maskOf(select))}) {`,
      `      const t = ${select.source};`,
      "      if (t !== a) {",
      "        dispose(R);",
      "        for (const key in I.r) delete I.r[key];",
      "        const previous = I.e, next = armElement(previous, A[a], A[t]);",
      ...propNames.length > 0 ? ["        I.B.b = Q[t];"] : [],
      "        a = t;",
      "        R = null;",
      "        R = M[t](next, d);",
      "        replaceRoot(I, previous, next);",
      "        return;",
      "      }",
      "    }",
      "    N[a](R, c, d);",
      ...selected.map((root) => `    s${root} = v[${root}];`),
      "  };",
    );
  }
  const root = plan.root;
  const rootChildren = plan.arms === undefined && (root.spec as unknown[]).length > 2;
  const rootWalk: string[] = [];
  const rootSites = walk("element", root.sites, rootWalk, "t", hydrate && plan.arms === undefined && !delegated ? root.spec : undefined);
  const rootEntries = fields(root, rootSites);
  if (delegated || root.bindings.some((binding) => root.sites[binding.site]!.length === 0)) rootEntries.unshift("n: element");
  if (plan.arms === undefined) body.push(
    "  const p0 = (r, c, d) => {",
    ...patch(root).map((line) => `  ${line}`),
    ...selected.map((root) => `    s${root} = v[${root}];`),
    "  };",
    ...rootWalk.map((line) => `  ${line}`),
    `  const R = { ${rootEntries.join(", ")} };`,
    ...root.selects.map((select) => `  R.c${select} = ${selection(root, select, (site) => root.sites[site]!.length === 0 ? "element" : `R.a${site}`, hydrate)};`),
    ...root.regions.flatMap((region, index) => region.kind === "each" && listOwned(region) ? [`  R.L${index}.u = R;`] : []),
  );
  // Contexts and `as` lists are read-only: the host reads them as it reads a computed.
  const contextStart = plan.roots.findIndex(readOnlyRoot);
  const channel = plan.computeds.length > 0 || contextStart >= 0 || plan.seeds.length > 0;
  const observesBindings = blocks.some(block => block.invocations.some(invocation => invocation.props.some(prop => prop.snapshot)));
  // A component another's <context> may read tells it about its renders (`noContextReaders` proves none does).
  const provides = !noContextReaders && plan.states > 0;
  const drawn = plan.arms === undefined ? "((c, d) => p0(R, c, d))" : "p";
  // An entry whose props changed is marked in the render's written objects first.
  const render = lists.length === 0 ? drawn : `((c, d) => { ${lists.map((list) => `c |= L${list.index}(c, d);`).join(" ")} ${drawn}(c, d); })`;
  // Declared reads re-request before the template renders, as live's priority-0 request effects run first.
  // A root `$with` keeps its last conforming value, refreshed before the template renders.
  const aliased = plan.aliased.map(({ index, value }) => `{ const x = ${convertible(value)}; if (x !== NONCONFORMING && !Object.is(x, v[${index}])) { v[${index}] = x; ${
    index < 29 ? `c |= ${rootBit(index)};` : `c |= ${OVERFLOW}; d.set(${index}, 1);`} } }`);
  const rendered = plan.reads.length === 0 && aliased.length === 0 ? render
    : `((c, d) => { ${aliased.join(" ")}${plan.reads.length === 0 ? "" : " DU(c, d);"} ${render}(c, d); })`;
  // Head declarations are read again after each render, once their head joins (HU).
  const headed = plan.head.length > 0;
  const update = headed ? `((c, d) => { ${rendered}(c, d); HU?.(); })` : rendered;
  // A component that declares requests gives its controller a host with `host.request`, which reads the instance.
  const scripted = (definition.scripts ?? []).some((script) => script.name !== undefined);
  const asks = (definition.module ?? definition.controller) !== undefined && (Object.keys(contract.requests ?? {}).length > 0 || scripted);
  const forwards = blocks.some(block => block.bindings.some(binding => binding.kind === "forward"));
  const tracksAttributes = forwards || hot;
  const instance = tracksAttributes || asks || hydrate || provides || contextStart >= 0 || lists.length > 0 || plan.seeds.length > 0 || plan.reads.length > 0 || plan.arms !== undefined || propNames.length > 0 || slotted || plan.handlers.length > 0 ||
    blocks.some((block) => block.refs.length > 0 || block.events.length > 0 || block.invocations.length > 0 || block.bindings.some((binding) => binding.kind === "control")) ||
    transitionMask !== 0 || headed || plan.scripts.length > 0;
  const siteOf = (site: number): string => root.sites[site]!.length === 0 ? "element" : rootSites[site]!;
  body.push(
    ...(instance ? [plan.seeds.length === 0 ? `  const I = {${propNames.length > 0 ? " B " : ""}};`
      : `  const I = { ${[...propNames.length > 0 ? ["B"] : [], "U: E"].join(", ")} };`] : []),
    ...(instance && guardNestedDepth ? ["  I.nd = __htmlNextDepth + 1;"] : []),
    // An adopted root connects once the outermost adoption has finished.
    ...hydrate ? ["  if (h) I.L = adoptLifecycle;"] : [],
    ...(slotted ? [hydrate ? `  const J = Y ? ${projectionHelper}(I, ...Y${projectionTag}) : ${projectionHelper}(I, children, slots${projectionTag});` : `  const J = ${projectionHelper}(I, children, slots${projectionTag});`] : []),
    ...repeated.size === 0 ? [] : [`  sharePlainSlots(I, J, ${JSON.stringify([...repeated])});`],
    // Each `as` list is read from the projection before the template first renders.
    ...lists.map((list) => {
      const named = `\`${contract.tag}\`'s ${list.slot === "" ? "default slot" : `\`${list.slot}\` slot`}`;
      return `  const L${list.index} = childList(I, S, v, ${list.index}, J, ${JSON.stringify(list.slot)}, ${JSON.stringify(list.accepts)}, ${JSON.stringify(named)}, ${JSON.stringify(listed(list.accepts))});`;
    }),
    ...provides ? ["  I.R = new Set();"] : [],
    // host.data shows each declared read's state; reading one tracks it by name.
    ...plan.reads.length === 0 ? [] : [`  const DT = { ${plan.reads.map((read) => `${JSON.stringify(read.declaration.name)}: ${read.index}`).join(", ")} };`,
      "  I.A = dataHandles(S, v, DT);"],
    ...plan.reads.flatMap((read, at) => {
      // A parameter that does not conform keeps the value it last accepted, and a `from` one holds the request.
      const parameter = (value: Lowered, name: string, from: boolean, into = "p"): string =>
        `const x = ${convertible(value)}; if (x === NONCONFORMING) { ${into}[${JSON.stringify(name)}] = DP${at}[${JSON.stringify(name)}] ?? null;${from ? " ok = false;" : ""} } else ${into}[${JSON.stringify(name)}] = DP${at}[${JSON.stringify(name)}] = x === ABSENT ? null : x;`;
      return [
        `  const DP${at} = {};`,
        `  const DQ${at} = {};`,
        `  let DR${at};`,
        // The `from` parameters, recorded so a change to what they read re-requests, and compared so an
        // unchanged one requests nothing. The others only record what they accept.
        `  const DF${at} = () => { const p = {}, s = {}; let ok = true; ${read.parameters.map((item) => item.from
          ? `{ const ${item.record} = []; ${parameter(item.recorded!, item.name, true)} DQ${at}.${item.record} = ${item.record}; }`
          : `{ ${parameter(item.value, item.name, false, "s")} }`).join(" ")} return [p, ok]; };`,
        // Every parameter, sampled again when the request is sent.
        `  const DS${at} = () => { const p = {}; ${read.parameters.map((item) => `{ ${parameter(item.value, item.name, false)} }`).join(" ")} return p; };`,
      ];
    }),
    ...plan.reads.length === 0 ? [] : [
      "  const DU = (c, d) => {",
      "    if (c === -1) return;",
      ...plan.reads.flatMap((read, at) => read.parameters.filter((item) => item.from).map((item) =>
        `    if (${guard(maskOf(item.recorded!))}) { const ${item.record} = []; ${convertible(item.recorded!)}; if (${rootsWritten(item.recorded!).replace(/^ \|\| /, "") || "false"} || readsChanged(DQ${at}.${item.record}, ${item.record})) DR${at}(); }`)),
      "  };",
    ],
    ...headed ? ["  const HK = [];", "  let HU;"] : [],
    // A context provider tells its readers after each render.
    ...tracksAttributes ? [`  I.F = { values: attributes, draw: () => ${update}(-1) };`] : [],
    `  attachGeneratedController(element, S, v, ${provides ? `(c, d) => { ${update}(c, d); for (const f of I.R) f(c, d); }` : update}, ${definition.controller === undefined ? "undefined" : asks ? "(host) => C(host, I)" : "C"}${
      channel || instance ? `, ${channel ? "X" : "undefined"}` : ""}${instance ? ", I" : ""});`,
    ...transitionMask === 0 ? [] : [`  holdTransitions(I, ${transitionMask});`],
    ...plan.roots.flatMap((item, index) => item.context === undefined ? []
      : [`  readContext(I, X, ${index}, ${JSON.stringify(item.context.from)}, ${JSON.stringify(item.context.name)}, (d) => ${update}(${NESTED}, d));`]),
    ...plan.reads.map((read, at) => `  DR${at} = manageData(I, ${read.index}, DA[${at}], DF${at}, DS${at}, DT);`),
    ...headed ? [`  HU = manageHead(I, () => [${plan.head.join(", ")}]);`] : [],
    ...plan.scripts.length > 0 ? [`  manageScripts(I, [${plan.scripts.map((script, at) => {
      const { load: _load, error: _error, name, ...attributes } = script.declaration;
      const { src: _src, ...fetched } = attributes;
      const declared = `{ ...${JSON.stringify(scriptImports[at] === undefined ? attributes : fetched)}, ${scriptImports[at] === undefined ? "" : `src: SU${at}, `}base: S.f, source: S.f }`;
      const run = script.load === undefined && script.error === undefined ? "() => {}"
        : `(l, e) => { ${script.load === undefined ? "" : `if (l) ${script.load}(e);`}${script.load !== undefined && script.error !== undefined ? " else " : ""}${
          script.error === undefined ? "" : `${script.load === undefined ? "if (!l) " : ""}${script.error}(e);`} }`;
      return `[${declared}, ${script.root}, ${name === undefined ? "undefined" : JSON.stringify(name)}, ${run}]`;
    }).join(", ")}]);`] : [],
    ...(propNames.length > 0 ? ["  manageProps(I);"] : []),
    ...(modulePreparation === undefined ? [] : [`  adoptNativeModule(${[asks ? "requestHost" : "", scripted ? "scriptHost" : ""].filter(Boolean).reduce((host, wrap) => `${wrap}(${host}, I)`, "I.H")}, controller, ${JSON.stringify({ tag: contract.tag, source: modulePreparation.source })});`]),
    ...plan.arms !== undefined ? [] : root.refs.map((ref) => `  I.r[${JSON.stringify(ref.name)}] = ${siteOf(ref.site)};`),
    ...plan.arms !== undefined ? [] : root.selects.map((select) => `  R.c${select}();`),
    ...plan.arms !== undefined ? [] : root.events.map((event) => `  ${listener(event, siteOf(event.site))};`),
    // The host runs connection subscriptions on each connect and disconnect, as live's instance effect does.
    ...plan.lifecycle.map(({ type, handler }) => `  I.H.on(${JSON.stringify(type)}, (event) => { ${handler}(event); });`),
    ...plan.arms === undefined && root.bindings.some((binding) => binding.kind === "control") ? [
      "  {",
      // A destination function reads the root record as `r`, as listeners in other blocks do.
      "    const r = R;",
      ...root.bindings.filter((binding) => binding.kind === "control" && !root.invocations.some((invocation) => invocation.site === binding.site))
        .map((binding) => `    bindControl(I, ${siteOf(binding.site)}, ${binding.path});`),
      "  }",
    ] : [],
    // Edits made before startup survive the first render; a root that could not be adopted replaces the server's.
    ...hydrate ? ["  if (W) W();", ...delegated ? [] : ["  if (h && !z) h.replaceWith(element);"]] : [],
    delegated ? "  return I.e;" : "  return element;",
    "}",
  );
  /** Creates the root with the factory's attributes, then the template's literals, then its marker. */
  function element(name: string, literals: readonly string[], indent = "  ", declare = "const "): string[] {
    return [
      name === "svg"
        ? `${indent}${declare}element = document.createElementNS("http://www.w3.org/2000/svg", "svg");`
        : `${indent}${declare}element = document.createElement(${JSON.stringify(name)});`,
      ...literals,
      `${indent}element.setAttribute("component", ${JSON.stringify(contract.tag)});`,
    ];
  }
  /** An arm's literals merged with the factory's attributes, as the root's are: the factory's win; class and style combine. */
  function armLiterals(node: ElementNode): string[] {
    return node.attributes.flatMap((attribute) => {
      if (attribute.kind !== "literal") return [];
      const name = JSON.stringify(attribute.name);
      const value = JSON.stringify(attribute.value);
      return [`  element.setAttribute(${name}, ${value});`];
    });
  }
  /** The prop inputs: the factory's, or an adopted root's restored ones. */
  const accept = hydrate ? "acceptHydratedProps" : "acceptProps";
  const inputs = "componentProps";
  /** Where a block's invoked components' roots stand among its prototype's nodes. */
  function invokedAt(block: Block): number[] {
    return block.invocations.map((invocation) => preorder(block.spec, block.sites[invocation.site]!));
  }
  const factory = [
    // `html` is an invocation's literal props, which a compiled parent passes as HTML input.
    `export function create${contract.name}(options${Object.values(contract.props).some((prop) => prop.required) ? "" : " = {}"}${propNames.length > 0 || hydrate ? ", html" : ""}${hydrate ? ", h" : ""}) {`,
    propNames.length === 0 && !slotted && !delegated ? `  const { attributes: ${tracksAttributes ? "authoredAttributes" : "attributes"} = {} } = options;` : `  const { attributes: ${tracksAttributes ? "authoredAttributes" : "attributes"} = {}, children = [], slots = {}, ...componentProps } = options;`,
    // An adopted root's props, prop inputs and state are the server instance's, and its controls keep what a reader typed.
    // Its projection is what the server rendered in its slot ranges and carried, read before its content is adopted,
    // except each slot its caller gives content.
    ...hydrate ? [`  const Z = h && renderedInstanceRecord(h, ${JSON.stringify(contract.tag)}), W = h && holdControls(h)${
      slotted ? `, Y = h && serverProjection(h, ${JSON.stringify(contract.tag)}, children, slots)` : ""};`] : [],
    ...tracksAttributes ? [`  const attributes = Object.fromEntries([...${hydrate ? "Z?.attributes ?? []" : "[]"}, ...Object.entries(authoredAttributes)].filter(([name]) => !${JSON.stringify(propNames.map(kebabCase))}.includes(name)));`] : [],
    ...delegated ? [
      // The root is the invoked component's, created when the root block first renders.
      hydrate ? "  const element = h ?? document.createTextNode(\"\");" : "  const element = document.createTextNode(\"\");",
      `  const v = [${plan.roots.map((item) => item.initial).join(", ")}];`,
      ...(propNames.length === 0 ? [] : [`  const B = ${accept}(undefined, D, S.n, v, ${inputs}, [], html${hydrate ? ", Z" : ""});`]),
    ] : plan.arms === undefined ? [
      ...hydrate ? [
        `  const z = h && adoptTree(${rootChildren ? "T0" : '["", []]'}, h, [${invokedAt(root).join(", ")}], ${JSON.stringify(definition.template.name)});`,
        ...element(definition.template.name, rootLines).map((line, index) => index === 0 ? line.replace("const element = ", "const element = z ? h : ") : line)
          .flatMap((line, index) => index === 1 ? ["  if (!z) {", `  ${line}`] : index === 0 ? [line] : [`  ${line}`]),
        ...(rootChildren ? [`    element.append((P0 ??= ${prototype(plan.root)}).cloneNode(true));`] : []),
        "  }",
      ] : [
        ...element(definition.template.name, rootLines),
        ...(rootChildren ? [`  element.append((P0 ??= ${prototype(plan.root)}).cloneNode(true));`] : []),
      ],
      `  const v = [${plan.roots.map((item) => item.initial).join(", ")}];`,
      ...(propNames.length === 0 ? [] : [`  const B = ${accept}(element, D, S.n, v, ${inputs}, ${JSON.stringify(boundProps(definition.template))}, html${hydrate ? ", Z" : ""});`]),
    ] : [
      // The props choose the arm, as live's factory chooses it, before the root exists.
      `  const v = [${plan.roots.map((item) => item.initial).join(", ")}];`,
      ...(propNames.length === 0 ? [] : [`  let B = ${accept}(undefined, D, S.n, v, ${inputs}, [], html${hydrate ? ", Z" : ""});`]),
    ],
    ...plan.initializers,
    ...hydrate ? [`  if (Z) restoreInstance(Z, S, v${propNames.length > 0 ? ", D, { ...html, ...componentProps }" : ""});`] : [],
    // A context's value is its own: the host reads it as it reads a computed.
    ...(channel || observesBindings ? [
      "  const CS = [];",
      `  const inputStatus = (j) => { ${plan.seeds.map(seed => `if (j === ${seed.index}) return E.status(j); `).join("")}${plan.computeds.length === 0 ? "" : `if (j >= ${plan.computeds[0]!.index} && j < ${plan.computeds.at(-1)!.index + 1}) { g(j); return CS[j] ?? UNRESOLVED_INPUT; } `}${!plan.roots.some((root) => root.context !== undefined) ? "" : `if (j >= ${contextStart} && j < ${contextStart + plan.roots.filter(root => root.context !== undefined).length}) return CS[j] ?? UNRESOLVED_INPUT; `}${plan.roots.flatMap((root, index) => root.prop ? [`if (j === ${index}) return awaitInput(B, ${JSON.stringify(root.name)}, true); `] : []).join("")}return v[j] === undefined ? UNRESOLVED_INPUT : READY_INPUT; };`,
    ] : []),
    ...((contextStart >= 0 || plan.seeds.length > 0) && plan.computeds.length === 0 ? ["  const X = { e: 0, g: (j) => v[j], w: new Set(), a: CS, i: inputStatus };"] : []),
    ...(plan.computeds.length === 0 ? [] : [
      "  const X = { e: 0, g: (j) => g(j), w: new Set(), a: CS, i: inputStatus };",
      "  const ke = [];",
      `  const K = [${plan.computeds.map((computed) => `() => ${computed.source}`).join(", ")}];`,
      // Computed lazily on read, once per write epoch; a change tells the controller's effects.
      "  const g = (j) => {",
      ...contextStart >= 0 ? [`    if (j >= ${contextStart}) return v[j];`] : [],
      `    const i = j - ${plan.computeds[0]!.index};`,
      "    if (ke[i] === X.e) return v[j];",
      "    if (ke[i] === -1) computedCycle();",
      "    ke[i] = -1;",
      "    let next;",
      "    try { const result = evaluateInput(K[i], CS[j], NONCONFORMING), previousStatus = CS[j]; CS[j] = result.status; notifyPropertySet(CS, j, previousStatus, result.status, undefined); next = !result.status.ready ? null : result.value === NONCONFORMING ? v[j] : result.value; } catch (error) { ke[i] = undefined; throw error; }",
      "    ke[i] = X.e;",
      "    const previous = v[j];",
      "    if (!Object.is(previous, next)) { v[j] = next; X.n?.(j, previous, next); }",
      "    return next;",
      "  };",
    ]),
    ...(plan.seeds.length === 0 ? [] : [`  const E = stateInitializers(S, v, X, { ${plan.seeds.map(seed => `${seed.index}: () => (${seed.source})`).join(", ")} }${hydrate ? ", Z" : ""});`]),
    ...plan.handlers.map((handler) => [`  const ${handler.name} = (e) => {`, ...handler.lines, "  };"].join("\n")),
    ...(selected.length === 0 ? [] : [`  let ${selected.map((root) => `s${root} = v[${root}]`).join(", ")};`]),
    ...plan.arms === undefined ? [] : [
      `  let a = ${plan.arms.select.source};`,
      // An adopted root is the arm its restored values choose, with that arm's content.
      ...hydrate ? [
        "  let element = h && h.localName === A[a][0] ? h : undefined;",
        `  const z = element && (${plan.arms.blocks.map((block, index) =>
          `${index === plan.arms!.blocks.length - 1 ? "" : `a === ${index} ? `}adoptTree(${(block.spec as unknown[]).length > 2 ? `T${block.id}` : '["", []]'}, element, [${invokedAt(block).join(", ")}])`).join(" : ")});`,
        "  if (!z) {",
      ] : ["  let element;"],
      ...plan.arms.nodes.flatMap((node, index) => [
        index === 0 ? "  if (a === 0) {" : index === plan.arms!.nodes.length - 1 ? "  } else {" : `  } else if (a === ${index}) {`,
        ...element(node.name, armLiterals(node), "  ", "").map((line) => `  ${line}`),
      ]),
      "  }",
      ...hydrate ? ["  }"] : [],
      ...(propNames.length === 0 ? [] : [`  B = ${accept}(element, D, S.n, v, ${inputs}, Q[a], html${hydrate ? ", Z" : ""});`]),
    ],
    ...body,
  ];
  if (guardNestedDepth) {
    factory.splice(1, 0, `  const __htmlNextDepth = enterComponentCreation(${definitionMayInvokeComponents(definition) ? 32 : 33});`, "  try {");
    factory.splice(factory.length - 1, 0, "  } finally { leaveComponentCreation(__htmlNextDepth); }");
  }
  const source = factory.join("\n");
  // Declared events: the controller's `host.dispatch` and handler dispatches check and flag them as live does.
  const events = (definition.declarations ?? []).flatMap((declaration) => {
    if (declaration.kind !== "event") return [];
    const type = declarationTypeNode(declaration.type, declaration.shape);
    return [`${JSON.stringify(declaration.name)}: [${type === undefined ? "0" : `detailCheck(${checkSource(type)})`}, ${declaration.bubbles}, ${declaration.composed}, ${declaration.cancelable}]`];
  });
  // Declared requests: `host.request` checks the detail and answer as live does; only a controller
  // asks, and only these modules bundle the request steps.
  const requests = (definition.module ?? definition.controller) === undefined ? [] : Object.entries(contract.requests ?? {}).map(([name, request]) =>
    `${JSON.stringify(name)}: [${valueCheckSource(request.type)}, ${valueCheckSource(request.returns)}]`);
  const shown = plan.roots.slice(0, plan.shown);
  // Each writable state's declared value, which a null write and `host.reset` restore.
  const initials = shown.slice(0, plan.states).map((item) => declaredStateLiteral(definition, item.name));
  // The transitions extension's rules, registered once per document when the module loads.
  const registration = plan.transitions === undefined || plan.transitions === "" ? "" : `transitionStyles(${JSON.stringify(plan.transitions)});`;
  const stateSpec = `const S = { n: ${JSON.stringify(shown.map((item) => item.name))}, t: [${shown.map((item) => compactSource(item.type)).join(",")}], f: import.meta.url, g: ${JSON.stringify(contract.tag)}${
    plan.states === plan.shown ? "" : `, k: ${plan.states}`}${events.length === 0 ? "" : `, d: { ${events.join(", ")} }, x: dispatchDeclared`}${
    requests.length === 0 ? "" : `, q: { ${requests.join(", ")} }`}${
    blocks.some((block) => block.refs.some((ref) => ref.iterated)) ? ", z: iteratedRef" : ""}${plan.states === plan.shown ? "" : ", r: readonlyView"}${definition.module === undefined ? "" : ", a: (host, I) => C(host, I)"}${propNames.length === 0 ? "" : ", b: generatedInputs"}${initials.every((value) => value === null) ? "" : `, i: [${initials.map(valueSource).join(", ")}]`} };`;
  // What the shared prop boundary reads (`CompiledProp`): each prop's rule as data and its type as compiled checks.
  const propsSpec = propNames.length === 0 ? undefined : `const D = { g: ${JSON.stringify(contract.tag)}, props: { ${Object.entries(contract.props).map(([name, prop]) => {
      const { type, select, target: _target, description: _description, ...rule } = prop;
      const data = JSON.stringify(rule).slice(1, -1);
      const typed = select === undefined ? propChecks(type)
        : `select: { from: ${JSON.stringify(select.from)}, options: [${select.options.map((option) => `{ value: ${JSON.stringify(option.value)}, ${propChecks(option.type)} }`).join(", ")}] }`;
      return `${objectKey(name)}: { ${data}${data === "" ? "" : ", "}${typed}${hasBounds(prop) ? ", k: boundFailures" : ""} }`;
    }).join(", ")} } };`;
  const helpers = ["attachGeneratedController", "checkedReferenceValue", "referenceSchemaAt", "equalValue", "stateInitializers", "binaryValue", "buildTemplate", "checkReference", "chooseValue", "clearRegion",
    "defaultValue", "formatCall", "KeyedList", "listValue", "logicValue", "mathCall", "negate", "NONCONFORMING", "notValue",
    "readDeclared", "readFailing", "readIndex", "readMember", "readsChanged", "rec", "recContents", "recLength", "recordValue",
    "textCall", "toAttribute", "toText", "trackContainer", "truthy", "truthyValue", "visitSelected", "writeAttribute", "writeText",
    "writeUrlAttribute", "writeNamespacedAttribute", "writeNamespacedUrlAttribute", "computedCycle", "dispatchDeclared", "detailCheck", "plainObject", "eventPasses", "listen", "refTargets", "rootValue", "setState",
    "dispose", "shapeItems", "IndexedList", "PositionalList", "iteratedRef", "writeControl", "writeHtml", "writeHtmlRange",
    "bindControl", "formatOf", "isFunctionValue", "isNativeEvent", "keywordFormat", "urlFormat", "emailFormat", "dateFormat",
    "monthFormat", "weekFormat", "timeFormat", "datetimeLocalFormat", "datetimeFormat", "colorFormat", "colorHexFormat",
    "lengthFormat", "percentageFormat", "durationFormat", "hostState", "acceptProps", "acceptHydratedProps", "manageProps", "generatedInputs", "awaitInput", "evaluateInput", "inputRead", "inputDefault", "requireInputStatus", "READY_INPUT", "UNRESOLVED_INPUT", "notifyPropertySet", "checkSelected", "project", "fillSlot", "armElement", "replaceRoot", "invoke", "propValue",
    "bindProp", "bindInput", "listenRoot", "projected", "propText", "delegateLifecycle", "followShared", "passThrough",
    "RangedKeyedList", "RangedPositionalList", "RangedIndexedList", "scopedTemplate", "touches", "readContext", "manageData", "dataHandles", "manageHead", "manageScripts", "headValue", "headAttributes", "headJson", "ABSENT", "bindRootControl", "undeclared", "readonlyView", "placed",
    "checkAbsent", "checkBoolean", "checkConstrained", "checkEvent", "checkFormat", "checkFunction", "checkInteger", "checkKeyword", "checkList",
    "checkNull", "checkNumber", "checkObject", "checkRecord", "checkSelectedType", "checkSeparated", "checkString", "checkTrusted", "checkUnion",
    "checkUnknown", "boundFailures", "holdTransitions", "transitionChanged", "transitionName", "transitionRows", "transitionRowsChanged",
    "ADOPT", "adoptInvoke", "adoptLifecycle", "adoptProjection", "adoptRows", "adoptSlot", "adoptTree", "holdControls", "canWriteControl", "placeFallback", "recordInputs",
    "regionEnd", "renderedInstanceRecord", "restoreInstance", "serverProjection", "slotRegion", "regionChanged", "warnOnce", "childList", "childOutlet", "listChanged", "borrowedSlots", "borrowedAcceptedSlots", "initializeSlot", "adoptPlainSlot", "invokeAccepted", "adoptAcceptedInvoke", "sharePlainSlots", "projectAccepted",
    "transitionStyles", "writeTransitionStyle", "forwardAttributes", "resetForwardedAttributes", "writeInvocationAttribute", "forwardInvocationAttributes", "initialInvocationInputs", "writeInvocationModifier", "resetForwardedInvocationAttributes"]
    .filter((name) => name === "attachGeneratedController" || new RegExp(`\\b${name}\\b`).test(`${source}\n${stateSpec}\n${propsSpec ?? ""}\n${registration}\n${slotPropChecks.join("\n")}\n${plan.referenceSchemas.join("\n")}\n${outletProps.join("\n")}`));
  // The controller of a component that declares requests receives `requestHost`'s host, and of one that names scripts `scriptHost`'s.
  if (requests.length > 0) helpers.push("requestHost");
  if (scripted && (definition.module ?? definition.controller) !== undefined) helpers.push("scriptHost");
  // Evaluating the module defines the component in the document's componentRegistry.
  helpers.push(hot ? "replaceComponent" : "defineComponent");
  if (guardNestedDepth) helpers.push("enterComponentCreation", "leaveComponentCreation");
  if (definition.module !== undefined) helpers.push("activateModule");
  // Decimal operations are `binaryValue`'s last argument; their names are also common authored names.
  helpers.push(...Object.values(DECIMAL).filter((name) => `${source}\n${stateSpec}`.includes(`, ${name})`)));
  // A root without children, and an arm without them, build no prototype.
  const built = (block: Block): boolean => armIds.has(block.id) ? (block.spec as unknown[]).length > 2 : block.id !== 0 || rootChildren;
  const specs = blocks.flatMap((block) => built(block) && block.spec !== 5 ? [`const T${block.id} = ${JSON.stringify(block.spec)};`] : []);

  const prototypes = blocks.filter(built).map((block) => `P${block.id}`);
  return [
    `// Generated by HTML Next ${version} for Vanilla DOM. Do not edit.`,
    `import { ${helpers.map(name => guardNestedDepth && (name === "invoke" || name === "adoptInvoke" || name === "invokeAccepted" || name === "adoptAcceptedInvoke") ? `${({ invoke: "invokeNested", adoptInvoke: "adoptNestedInvoke", invokeAccepted: "invokeAcceptedNested", adoptAcceptedInvoke: "adoptAcceptedNestedInvoke" })[name]} as ${name}` : name).join(", ")} } from "@nextwebwg/html-next/generated-runtime";`,
    ...(modulePreparation === undefined ? [] : ['import { adoptNativeModule } from "@nextwebwg/html-next/bindings";']),
    // Each invoked component's factory, from its own module; a component that invokes itself has its own.
    ...[...new Set(blocks.flatMap((block) => block.invocations.map((invocation) => invocation.factory)))].filter((factory) => factory !== `create${contract.name}`).map((factory) => {
      const invoked = [...invocations?.values() ?? []].find((candidate) => `create${candidate.definition.contract.name}` === factory)!;
      return `import { ${factory} } from ${JSON.stringify(invoked.module)};`;
    }),
    ...((definition.module ?? definition.controller) === undefined ? [] : [`import * as controller from ${JSON.stringify((definition.module ?? definition.controller))};`]),
    ...scriptImports.flatMap((specifier, at) => specifier === undefined ? [] : [`import SU${at} from ${JSON.stringify(specifier)};`]),
    `import "../styles/${contract.tag}.css";`,
    "",
    ...registration === "" ? [] : [registration],
    ...specs,
    ...slotPropChecks.map((check, at) => `const K${at} = ${check};`),
    ...plan.referenceSchemas.map((schema, at) => `const RC${at} = ${schema};`),
    ...outletProps.map((shapes, at) => `const OP${at} = ${shapes};`),
    ...plan.children === undefined ? [] : [`const OF = ${JSON.stringify(plan.children)};`],
    ...(prototypes.length === 0 ? [] : [`let ${prototypes.join(", ")};`]),
    // A fresh row's first patch has nothing written yet.
    ...(blocks.some((block) => block.row) ? ["const emptyDirty = new Map();"] : []),
    stateSpec,
    ...(plan.arms === undefined ? [] : [
      `const A = ${JSON.stringify(plan.arms.nodes.map((node) => armRoot(node, definition)))};`,
      ...(propNames.length === 0 ? [] : [`const Q = ${JSON.stringify(plan.arms.nodes.map(boundProps))};`]),
    ]),
    ...(plan.reads.length === 0 ? [] : [`const DA = ${JSON.stringify(plan.reads.map(({ declaration }) => ({
      n: declaration.name, ...declaration.source === undefined ? {} : { s: declaration.source }, ...declaration.type === undefined ? {} : { t: declaration.type },
      ...declaration.debounce === undefined ? {} : { d: parseDuration(declaration.debounce) ?? 0 }, ...declaration.poll === undefined ? {} : { p: parseDuration(declaration.poll) ?? 0 },
    })))};`]),
    ...(propsSpec === undefined ? [] : [propsSpec]),
    // The legacy initializer runs once; a module registers connection-owned activation on its host.
    // A component that declares requests gives its controller the host with `host.request`.
    // A component that declares named scripts gives it the host with `host.scripts`.
    ...((definition.module ?? definition.controller) === undefined ? [] : definition.module !== undefined ? [requests.length === 0 && !scripted
      ? "const C = (host) => activateModule(controller, host);"
      : `const C = (host, I) => activateModule(controller, ${[requests.length > 0 ? "requestHost" : "", scripted ? "scriptHost" : ""].filter(Boolean).reduce((wrapped, wrap) => `${wrap}(${wrapped}, I)`, "host")});`] : [requests.length === 0 && !scripted ? "const C = (host) => controller.default(host);"
      : `const C = (host, I) => controller.default(${[requests.length > 0 ? "requestHost" : "", scripted ? "scriptHost" : ""].filter(Boolean)
        .reduce((wrapped, wrap) => `${wrap}(${wrapped}, I)`, "host")});`]),
    "",
    source,
    `${hot ? "replaceComponent" : "defineComponent"}(${JSON.stringify(contract.tag)}, create${contract.name}, ${JSON.stringify(propNames)}${!hot || plan.root.spec === 5 ? ""
      : `, ${plan.arms === undefined ? JSON.stringify([armRoot(definition.template as ElementNode, definition)]) : "A"}`});`,
    "",
  ].join("\n");
}

/**
 * What a root `$match` arm writes on its root, as live's root switch reads it: its literals, class
 * tokens and style (shared with the consumer), and the attributes its bindings, props and state own.
 */
function armRoot(node: ElementNode, definition: ComponentDefinition): ArmRoot {
  const literals: Record<string, string> = {};
  const classes: string[] = [];
  const styles: string[] = [];
  let style = "";
  const written = [stateAttribute(definition.contract.tag), ...Object.keys(definition.contract.props).map((name) => propAttribute(definition.contract.tag, name))];
  for (const attribute of node.attributes) {
    // Every literal renders on the arm's root; class and style are also the arm's own tokens and properties.
    if (attribute.kind === "literal") literals[attribute.name] = attribute.value;
    if (attribute.kind === "literal" && attribute.name === "class") classes.push(...attribute.value.split(/\s+/));
    else if (attribute.kind === "attribute" && attribute.target === "class") classes.push(attribute.name);
    else if (attribute.kind === "literal" && attribute.name === "style") style += `;${attribute.value}`;
    else if (attribute.kind === "attribute" && attribute.target === "style") styles.push(attribute.name);
    else if (attribute.kind === "attribute") written.push(attribute.name);
    // A reflecting property writes its attribute: `.disabled` writes `disabled`.
    else if (attribute.kind === "property") written.push(attribute.name === "htmlFor" ? "for" : asciiLowerCase(attribute.name));
  }
  return [node.name, literals, classes, style, styles, written];
}

/** @internal The lowered source of an expression (roots are `v[i]`, the item `o`), or undefined. */
export function lowerExpression(
  node: ExpressionNode,
  roots: readonly { readonly name: string; readonly type: CompactType }[],
  alias?: string,
): string | undefined {
  try {
    return lower(node, {
      roots: roots.map((root) => ({ ...root, initial: "undefined" })), level: 0, types: { get: () => undefined },
      aliases: alias === undefined ? [] : [{ name: alias, level: 0, kind: "item" }],
    }).source;
  } catch (error) {
    if (error instanceof NotLiteral) return undefined;
    throw error;
  }
}
