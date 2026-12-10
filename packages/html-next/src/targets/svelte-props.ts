/** Target-neutral typed-prop rules, emitted only for Svelte components with props. */
import type { GeneratedArtifact } from "../generate.js";
import { typedPropsModule } from "./vue-props.js";
import { DECLARED_EVENT_TYPE_SOURCE, DECLARED_REFERENCE_TYPE_SOURCE } from "./shared-generated.js";

export function sveltePropsArtifact(version: string): GeneratedArtifact {
  return Object.freeze({ path: "svelte/props.ts", content: typedPropsModule(version) + DECLARED_EVENT_TYPE_SOURCE + DECLARED_REFERENCE_TYPE_SOURCE + `
interface BoundInput { readonly value: unknown; readonly raw: unknown; readonly html: boolean }
interface ParentInput { readonly value: unknown; readonly attribute: string | undefined }

/** The first rejected status input is still the invocation's initial raw value. */
export function selectedStatusValidity() {
  let initial: { value: unknown } | undefined;
  return (input: InputSnapshot | undefined, supplied: boolean, accepted: () => unknown, otherwise: () => unknown): unknown => {
    if (input === undefined) initial = undefined;
    if (!input?.status.ready) return otherwise();
    if (supplied) return accepted();
    initial ??= { value: input.value };
    return initial.value;
  };
}

// Several delegated stages can validate the same native root. Share its validity API and
// listeners, and combine each stage's current errors without replacing another stage's input.
const svelteRootValidity = new WeakMap<Element, { owners: Map<object, PropValidity>; dispose: () => void }>();
const serverAriaOwner = "data-hn-prop-invalid";

function reflectSvelteRootValidity(element: Element, owners: ReadonlyMap<object, PropValidity>): void {
  const state = validityStates.get(element)!;
  const errors = [...owners.values()].flatMap(validity => validity.errors);
  state.validity = { valid: errors.length === 0, errors };
  reflectValidity(element, state);
}

export function mountSveltePropValidity(element: Element, owner: object, binding: PropValidityBinding): () => void {
  let root = svelteRootValidity.get(element);
  if (root === undefined) {
    if (element.hasAttribute(serverAriaOwner)) {
      element.removeAttribute(serverAriaOwner);
      if (element.getAttribute("aria-invalid") === "true") ariaMirrors.add(element);
    }
    root = { owners: new Map(), dispose: mountPropValidity(element, binding) };
    svelteRootValidity.set(element, root);
    root.owners.set(owner, validityStates.get(element)!.validity);
  } else {
    root.owners.set(owner, propValidity(binding));
    reflectSvelteRootValidity(element, root.owners);
  }
  const { owners, dispose } = root;
  return () => {
    owners.delete(owner);
    if (owners.size > 0) reflectSvelteRootValidity(element, owners);
    else { dispose(); svelteRootValidity.delete(element); }
  };
}

export function updateSveltePropValidity(element: Element, owner: object, binding: PropValidityBinding): void {
  const root = svelteRootValidity.get(element);
  if (root === undefined || !root.owners.has(owner)) return;
  root.owners.set(owner, propValidity(binding));
  reflectSvelteRootValidity(element, root.owners);
}

/** Seed validity markup for a selected status input, preserving an authored ARIA value. */
export function serverSelectedValidity(attrs: Record<string, unknown>, binding: PropValidityBinding | undefined): Record<string, unknown> {
  if (binding === undefined || propValidity(binding).valid) return attrs;
  return attrs["aria-invalid"] != null ? { ...attrs, "data-invalid": "" }
    : { ...attrs, "data-invalid": "", "aria-invalid": "true", [serverAriaOwner]: "" };
}

/** The invocation is HTML until an accepted parent write replaces its input handle. */
export function retainedBindingInput(initialize: (value: unknown) => void, fallback: unknown, structured?: (value: unknown) => unknown):
  (read: (() => ParentInput | symbol) | undefined, initial: () => BoundInput, type: Parameters<typeof acceptsBindingDestination>[1]) => BoundInput {
  let initialized = false;
  let previous: BoundInput | undefined;
  const retain = (value: unknown, raw: unknown, html: boolean): BoundInput => {
    if (previous === undefined || !Object.is(previous.value, value) || !Object.is(previous.raw, raw) || previous.html !== html) previous = { value, raw, html };
    return previous;
  };
  return (read, initial, type) => {
    if (read === undefined) { initialized = false; const input = initial(); return retain(input.value, input.raw, input.html); }
    const candidate = read();
    const accepted = typeof candidate !== "symbol" && acceptsBindingDestination(candidate.value, type, fallback !== null && fallback !== undefined);
    if (!initialized) {
      if (accepted && (candidate.value === null || type === null || parse(candidate.value, type, "$").ok)) retain(candidate.value, candidate.value ?? null, false);
      else if (typeof candidate === "symbol") previous = initial();
      else {
        const raw = candidate.attribute;
        const result = raw === undefined ? { ok: true as const, value: fallback }
          : type === null ? { ok: true as const, value: raw } : parseHtmlProp(raw, type, structured);
        retain(result.ok ? result.value : fallback, raw ?? null, raw !== undefined);
      }
      initialize(previous!.value);
      initialized = true;
    }
    if (accepted) return retain(candidate.value, candidate.value ?? null, false);
    return previous!;
  };
}

` });
}
