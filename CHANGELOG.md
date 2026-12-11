# Changelog

## 1.0.0-alpha.96

- Resolve local Vite component imports and Angular AOT output on Windows using native filesystem paths.
- Keep local HTML imports and type declarations in the shared application graph when Windows uses a short directory path.

- Give fresh compiled native presets their caller attributes before the delegate checks its initial props.

- Check dependent prop bindings against the effective forwarded selector in live, server-rendered and compiled native components.

- Resolve React and Preact accepted presets from synchronous prop seeds and structured initial state before the receiver renders.

- Prepare Vue accepted presets from synchronous prop seeds and structured initial state, keeping the accepted value in the mounted preset's own state.

- Preserve a forwarded Svelte value attribute when a native component root switches from an output back to a textarea.

- Expose initial selected-prop validity on Svelte delegated roots and keep later rejected writes from invalidating the accepted value.

- Resolve bound Svelte accepted-preset props against the delegate's checked selector before rendering borrowed slots.

- Document native CSS `@scope` in live and compiled Vite output and distinguish browser feature support from packed runtime observations.

- Document the generated Vue peer floor and the TypeScript range and tested version for the Angular compiler baseline.

- Preserve the direction of text selections made before live or compiled native hydration.

- Keep focus on controls in matching server-rendered list rows during live hydration.

- Rebuild connected native owners when a delegated definition changes, preserving projected controls, compatible state and parent bindings.

- Include Svelte presets in accepted-child lists through fixed delegation chains when their delegate bindings read declared props and their named slot content is static.

- Resolve forwarded props in Svelte accepted-child lists at their authored position and keep the delegate's previous write when an input is invalid.

- Give borrowed named Svelte preset snippets the typed outlet props and the declaring preset's checked props.

- Include directly authored Angular presets in accepted-child lists with their resolved delegate props and borrowed slot content.

- Preserve an earlier Angular delegate input when a later forwarded value is rejected, while reporting the invalid forwarded value.

- Prepare React and Preact accepted presets from literal boolean state and update their borrowed slots when that state changes.

- Keep React and Preact presets in accepted child lists when their delegation is independent of local state.

- Resolve accepted React and Preact presets before rendering their receiver, including typed delegated inputs and borrowed slots.

- Include prop-driven Vue presets in accepted child lists with their resolved delegate props, and let a borrowed named outlet place the preset's content while its default content stays at the delegate's root.

- Resolve Vue accepted presets from their literal local state on the first render and keep the list, borrowed named content and mounted preset in sync as that state changes.

- Exercise rejected Vue column content through public consumers and check authored stray text separately.

- Preserve Svelte output text when writing value attributes, and retain explicit host styles on delegated roots.

- Resolve accepted presets to their matching component's props and slots in live, Node, and compiled native output.

- Report authored children that a receiving slot rejects when checking or building a component graph.

- Preserve literal Angular consumer children at the first repeated plain outlet and render fallback at later outlets, including after server rendering and hydration.

- Run the manual converter corpus on the same GitHub-hosted Linux pool as required browser checks.

- Place implicit Svelte consumer children at the first repeated plain outlet and show fallback at later outlets.

- Build the SDK before local verification tests so Angular fixtures can resolve its published declarations in a clean checkout.

- Route eligible Linux checks through organization runners. Keep browser qualification, browser reuse planning, and the 36-shard catalog qualification on GitHub-hosted Linux. The organization pool remains available to smaller checks.

- Honor styled hour cycles and preserve locale hour width when overriding the clock in native .NET date formatting.

## 1.0.0-alpha.95

- Render nested package components as native controls when importing a standalone Vanilla factory.

- Show consistent import and render examples in the quick start, with full generated components available in expandable sections.

- Format generated React, Preact and Svelte components with two-space indentation and blank lines between code sections. Lay out JSX and Svelte markup across readable lines while preserving rendered whitespace.

## 1.0.0-alpha.94

- Preserve native .NET volume and compound measurement formatting across ICU releases in `NextWebWG.HtmlNext` `1.0.0-alpha.2`.

- Organize the tools guide into Vite/browser, converter and C# paths. Keep the NuGet README focused on a runnable C# quick start, with separate hydration documentation and an API reference.

- Add runnable full-stack Node and ASP.NET examples with identical HTML component dataflow, initial request rendering and JavaScript hydration. Publish installation and deployment guides for the NuGet renderer.
- Use the official HTML Next logo across the npm packages and publish versioned rendering evidence for the native .NET renderer.

- Render simple inert .NET templates in one output pass. In the five repeated retained-template cases, native total rendering time fell 30.4%, and the computed cart changed from slower than Fluid to using about 23% less time. Publish this change in `NextWebWG.HtmlNext` `1.0.0-alpha.2`.

- Give the .NET NuGet package the HTML Next gallery icon and a branded README using the shared project assets.

## 1.0.0-alpha.93

- Package the native .NET renderer as `NextWebWG.HtmlNext` `1.0.0-alpha.1`, with NuGet metadata and an installed-package consumer check.

- Document the local .NET consumer and matching Vite hydration build, and align initial-rendering coverage and remaining limitations with the native tests.

- Preserve leading newlines in native authored and interpolated textarea content through HTML parsing, using the same initial-text serializer as `.value` bindings.

- Remove stale server content when a borrowed scoped-slot callback creates a fresh rendering during adoption, preventing duplicate cell content.

- Match native rendered trees to generated browser prototypes by omitting authored comments and non-rendering table/SVG whitespace. Preserve early edits and table rows during adoption.

- Record accepted native parent bindings as caller-provided inputs. Reserve producer ownership for completed module reads.

- Serialize native textarea `.value` bindings as initial text content with authored reset defaults. Preserve leading newlines through Node's textarea HTML serialization.

- Serialize native input `.value` bindings into initial HTML and preserve authored reset defaults in the existing client records. Compose ordered attributes, invocation forwarding and `.checked` records; let browser parsing normalize control values.

- Let native module preparation read accepted props, seeded state, computed values and availability lazily, and exchange completed values and input identities with JavaScript SDK services. Expose the input-port adapter through the public inputs entry point.

- Record explicit accepted native props in the existing SDK metadata attributes, including components pruned from client adoption. Preserve omitted defaults, null inputs, delegated ownership and structured JSON values.

- Serialize native input `.checked` bindings as initial checkedness and preserve authored reset defaults through the existing browser-adoption records. Keep invalid property writes inert and compose reset attributes with invocation forwarding.

- Keep a receiving native prop's default available when a binding reads a missing member of an available object. Preserve waiting upstream inputs and seed dependent state before rendering and browser adoption.

- Compile server-owned application carriers against a retained native component graph. Reuse typed component and slot contracts, compiled plans, matching assets and client selection across independent application compilations.

- Render keyed native styles in authored order with whole-style writes, invocation forwarding and consumed style props. Preserve shorthand priorities, empty custom properties and invalid-write retention; update Node's DOM implementation to preserve those values during server rendering and adoption.

- Format native duration records and CSS durations with ICU unit labels, digital groups and structured parts. Preserve fractional precision, single-sign output and native bidirectional isolation during browser adoption.

- Render native display names and precision-aware plural messages through ICU. Respect missing-name fallbacks, normalize language identifiers, substitute every message marker as text and preserve output nodes during browser adoption.

- Format native string lists and relative offsets through ICU, including locale list styles, named relative phrases and structured parts with normalized units. Keep adjacent list elements separate when the locale uses no separator.

- Bind native date and time prop types and format civil values and instants through ICU. Preserve locale-specific fields, styles, calendars, hour cycles, time zones, parts and historical ranges, and carry typed strings through browser adoption.

- Render native numeric `format`, `formatParts` and `formatRange` expressions through ICU, including currency, percentages, units, precision, signs and notation. Use the current request culture when the locale is omitted, and require selected types to agree before inferring a formatter.

- Read native declaration groups before or after the markup root, and compare string and keyword values in ordinal UTF-16 order without numeric coercion.
- Compile native select options, projected fallbacks and structural content into retained render plans. Use AngleSharp's token callbacks to preserve select children during source parsing, including comments, raw text, authored placeholder names and foreign namespaces.
- Keep native state seeds waiting for omitted or refused props, carry readiness through component bindings, and preserve that ownership through browser adoption.
- Preserve accepted-child borrowed slot ownership in native rendered markers so generated clients reclaim the original controls after reopening an outlet.
- Check native dependent prop defaults against the current selected type when expressions read them. Preserve valid sibling fields and raw prop values in adoption records and CSS prop selectors, and accept structured literal null inputs without a type diagnostic.
- Ignore inert authoring annotations on native prop declarations and expanded fields while retaining declaration validation.
- Check native accepted-child references against each child's active selected type, including mixed lists and aliases. Keep borrowed slot ownership and ordinary state-copy behavior when entries contain dependent props.
- Include compiler-owned prepared-module source revisions in server manifests and expose them to native .NET applications.
- Apply request-scoped prepared module values in the native renderer and transfer completed read identities through the existing browser bindings. Preserve caller inputs and initialized drafts, and complete waiting state seeds when their inputs become available.

## 1.0.0-alpha.92

### Breaking

- Bind iteration indices explicitly with `$each="item, index of $items"`. The implicit `$loop` value has been removed; list `.length` supplies the size.
- Apply unconsumed invocation attributes before authored root attributes by default. Use `noforward` and an explicit trailing `$attributes` when caller attributes must override authored defaults.

### Changes

- Preserve child-authored root classes through React and Preact delegation. Keep committed plain-slot claims when outlets reopen, release removed outlets through public hooks, and discard claims from abandoned renders.

- Keep native once listeners attached through React and Preact style-priority updates, and preserve authored order for mixed whole-class and keyed class writes. Resolve Vue accepted-child order from current template roots and keep Firefox component styles inside empty-class boundaries.

- Reject ready producer results that do not satisfy a prop's declared type, while preserving explicit null clears and the last accepted value.

- Preserve native and controller-owned control attributes across unrelated framework updates while retaining ordered forwarding precedence.

- Preserve authored empty `class` attributes in Svelte roots and compile guarded iteration filters with strict framework type checking. Restore visible document order when Angular slot destinations reconnect. Keep the photo morph guide's grid visible when no photo is selected.

- Connect React and Preact controller listeners when a previously detached subtree enters the document, before its first painted interaction.
- Retain Vue iteration output after invalid expressions and preserve delegated style ownership independently of caller class forwarding, including server markup.
- Keep native two-way control values separate from logical invocation attributes and authored reset defaults. Preserve those distinctions in Svelte mount, hydration and root switching.

- Keep application tooling in the independent Threadlabs MarkupKit repository. Publish and verify the three HTML Next SDK packages together. Pin catalog qualification to the compatible Looma migration and its three-package test loader.

- Compare text and keywords in lexical UTF-16 order across interpreted, compiled Vanilla and framework expressions, without numeric coercion. Preserve absence, quantity types and invalid-result retention.

- Release unreachable component callbacks held by shared script entries while keeping retained disconnected instances synchronized with shared script status.

- Compile React and Preact components when a keyed style precedes a trailing `$attributes` destination, preserving the authored style order.

- Bind native named and inline conditional prop types after their prop or initialized state selectors, preserving selected structured types, literal fallbacks, defaults and request isolation. Refuse non-null dependent inputs under null selectors in both shared JavaScript runtimes, and resolve selected dimensions from the current values in Node and live scopes.

- Consume the compiler-owned client plan in native .NET rendering and emit interoperable instance records on request. Preserve caller input ownership, state seeds, shared references, forwarded attributes, shared roots, structural ranges and keyed rows through generated-client adoption. Verify early control edits, hidden projection and subsequent prop updates in Chromium, Firefox and WebKit; keep native application preparation and full catalog qualification in progress.

- Preserve the live and Vanilla plain-slot owner through whole-mount disconnect and reconnect. Keep paused claims distinct from permanently stopped effects, and release stopped claims through their existing ownership registration.

- Use normal framework reconciliation and hydration in React, Preact, Vue, Svelte and Angular. Remove private tree rewrites, custom portal event relays, internal renderer hooks and detached view retention used for exact lifecycle matching. Keep ordinary slot content at one destination and render lazy templates afresh through supported framework APIs.
- Preserve generated Svelte slot and accepted-entry props during ordered attribute forwarding, including delegated component roots and presets.
- Refresh borrowed Svelte slot contexts when a populated outlet switches entries, and release the latest entry when that outlet closes.

- Share plain slot content between own, borrowed and repeated outlets in Node and compiled Vanilla. Retain native nodes and control edits through transfers, hydration and reconnect, and instantiate authored lazy templates at each outlet. Angular uses ordinary template view creation and destruction for those destinations.

- Preserve accepted-child entry identity through indexed, computed and structural aliases, conditional selection across lists, and null fallbacks in Node, native C# and generated targets. Select slot-prop conversion from every possible accepted tag. Keep Angular computed references intact, Vue slot props clear of generated helpers, and compiled Vanilla slot routing independent of root attributes.

- Render native accepted-child `as` lists and borrowed slots with caller scope, stable prop snapshots, preset resolution and shared plain-content ownership. Preserve aliases through structural collection, keep collection state specific to explicit lists, and support implicit slot declarations and repeated ordinary outlets.
- Preserve native controller changes to input names and types through React updates. Keep native input ownership in one component, retain dirty value/default behavior and StrictMode ref lifecycles, and avoid replacing style refs when no important declaration needs applying.
- Preserve non-ASCII case in public prop names, reflected attributes, invocation matching and style name resolution across Node, C# and generated targets. Allocate distinct React locals and emit valid JSX for Unicode prop inputs.
- Filter Node, live and native .NET slot content declared with `accepts`, including structural content and delegated component lineage, without creating an `as` list. Omit rejected ordinary content from carriers. Keep forwarded fallback subscriptions independent and follow fallback component roots through lowering.
- Enroll React and Svelte components in child-list bookkeeping only when a receiving slot declares an `as` list. Keep ordinary slot content on the frameworks' normal children paths.
- Forward unconsumed invocation attributes first on each rendered root by default. The defining template's boolean `noforward` attribute disables that default so authors can place `$attributes` explicitly. Preserve source-order precedence on roots, inner elements and delegated invocations, and retain whole-attribute class/style replacement. Keep application-owned layer identity on rendered roots, independently of authored forwarding.
- Apply native-element class bindings in authored order across generated targets, retaining each binding's accepted value and classes added through the DOM. Preserve raw class text for no-op toggles and scoped styles through replacements, server rendering and framework hydration. Keep class-only React and Preact rows as native elements with direct refs.
- Render native keyed class bindings with literal and `from:class` composition, authored binding order, invalid-result retention and DOM token semantics. Fold constants and reuse request storage across rows. Accept non-ASCII spaces within class tokens, and correct literal-token removal in generated Vanilla, React, Preact, Vue and Angular components. Share class serialization with Svelte.
- Bind only the authored item and optional index aliases in Node, native C# and compiled targets. Use list `.length` for size and CSS structural selectors for first/last presentation. Remove the implicit `$loop` binding, preserve lexical shadowing, and give item/index aliases their own types. Ordinary declarations named `loop` or `index` remain valid.
- Compile native iteration index aliases, stable `$sort`, `$limit`, and `$key` checks. Apply filtering, sorting and limits before row indices, reject duplicate keys, use a surrounding template for an iteration guard, and preserve nested scopes, projected content and deferred carriers. Keep simple loops on their existing allocation path and cache sort keys before comparison.

- Render caller-owned bindings, conditions, loops, fragments and forwarding slots inside native deferred component carriers while keeping unplaced component setup and original lazy templates deferred. Preserve literal prop fallbacks for invalid or waiting inputs, distinguish available null and absence, and verify placed prop bindings in either attribute order against Node output.

- Validate and consume native `$ref` directives on element and component roots, descendants, repeated content and lazy projections. Reject invalid names and authored duplicates, allow reuse across root `$match` alternatives, and retain reference directives in original inert template bodies. Keep reference validation out of request binding.

- Compile native scoped slot declarations and typed outlet props, preserving consumer guards, lazy outer bindings, repeated placement and request isolation. Cache constant conversions during compilation and dynamic snapshots between buffered output passes; report rejected types once per authored outlet and prop. Accepted-child projection remains in progress.
- Preserve scoped prop defaults/null on an initially invalid numeric expression and retain each outlet's previous accepted value through later invalid results in live, Vanilla, React, Preact, Vue, Svelte and Angular rendering. Normalize missing unknown inputs to default/null and preserve the consumer's outer binding when an optional prop is omitted. Share object-key generation for prototype-named props, ignore inherited entries in declared type lookup, and include null in accepted slot prop types when no default is declared. Add public red-to-green framework coverage and Node hydration checks across all three engines.

- Render native default, named and lazy template projection with fallback selection, consumer scope, parser-safe outlets and unused-content carriers. Preserve carrier ownership through delegated roots and defer unplaced child component setup. Retain inert consumer template source in Node carriers and freshly rendered browser instances. Complete rendered-form records and native hydration remain in progress.

- Validate native event and request declarations during compilation, including structured payloads, JavaScript-only payload types, answer forms, reserved names and collisions. Keep this metadata out of request binding and HTML output. Reject empty entries in native finite value choices. Align Node event-name checks and scalar interface constraints, reject obsolete `nullable` markers on compact requests, untyped state and computed declarations, and preserve browser parser warnings for fetched resources.
- Let native literal attributes supply the fallback for a `from:` binding that evaluates to an invalid value. Preserve removal for null, absence, false on ordinary attributes, and unsafe URLs; escape fallbacks once during compilation and keep streamed URL writes. Cache invalid constant expressions with their declared types so nested concatenation and joining compile without request storage.
- Preserve SVG XML/XLink attribute namespaces during live and compiled DOM creation, framework conversion, updates and server output. Share native DOM writers and URL filtering through standalone converter helpers; emit the helper in Vue CLI builds and retain authored fallbacks for invalid initial Vue bindings.
- Align native attribute binding with Node's boolean presence, enumerated values, token lists and URL filtering. Generate native attribute tables from the JavaScript owners and stream concatenated/joined URLs without temporary output strings. Preserve foreign attribute prefixes in the Node source parser and .NET output. Report malformed server asset versions through the asset diagnostic.
- Reject executable `on*` targets in JavaScript `from:` and `bind:` attribute bindings.
- Emit versioned server style metadata with source fingerprints and built stylesheet filenames. Let .NET plans consume matching assets, serialize the selected root values, and preserve style ownership through delegated roots. Validate stale assets and browser-compatible state-token encoding; recognize kebab-case child prop attributes. Standalone native CSS compilation and full hydration remain in progress.

- Share generated binding acceptance, declared-reference metadata, and native scalar format predicates. React, Preact, Vue, Svelte and Angular check executed fields once, preserve lazy branches and safe missing paths, and clear absent bindings while retaining invalid results. Avoid duplicate Preact host commits and repeated text evaluation; parenthesize object-valued framework state seeds. Preserve scalar and event checks when the compiler is bundled and minified.
- Keep missing and null fields absent through generated operators, preserve invalid results through text and attribute serialization, and read generic operands once during initialization and binding. Generate expression locals without shadowing authored names.
- Propagate missing operands through equality in Node and generated renderers while keeping explicit null distinct. Preserve ordinary binary operand order when a result is invalid. Prepare Svelte state seeds before template derived reads and preserve Angular seed fields for checks at their read locations.
- Preserve enumerated HTML attribute tokens such as `draggable="false"` in Preact output, with the same invalid-result retention as other bindings.
- Check live and Node references when their expression branch actually executes. Computed and quoted keys use the selected field's type, intermediate missing paths remain absent, and getters run once per read. Reuse cached reference plans without retaining request values.
- Apply actual-read checks in generated Vanilla DOM expressions, preserving lazy branches, computed field types, safe missing paths and single getter evaluation. Emit reusable schema metadata and retain the last accepted binding until recovery.
- Generate valid expression bodies for object-literal state seeds in Vanilla DOM output.
- Check typed references through loop aliases in the live, Node, and compiled native renderers, retaining valid siblings and the last accepted value until a conforming update arrives. Cache live checks per lexical type layer while sharing component-level checks across instances and rows.
- Align generated prop inputs, accepted-value types, and required-prop clearing with the public null/default contract. Required props report validity while their content renders; Angular no longer suppresses missing-input content. Exercise null writes across live, compiled native, and all five converter targets.
- Release native compiler/parser data after expression planning, and preserve valid sibling reads and shared identities in structured state seeds.
- Add request-local native state `from` initialization, structured seed copies, available fallbacks, and lazy derived declarations with actual-read cycle checks. Preparation and hydration ownership remain implementation work.
- Add shared compiler analysis for browser adoption and later component creation, with a native hydration entry and manifest retention reasons. Static component trees omit factory code while preserving CSS; retained factories keep future branches, projection, context, and native control edits. Opaque modules retain possible public API targets conservatively.
- Add an experimental native .NET rendering package with reusable inert template plans, typed C# data binding, conditions, loops, escaped HTML output, and concurrent rendering tests. Bind without per-row diagnostic strings or intermediate array buffers, and render to one exact-size string with stack-based numeric formatting. Include validated Fluid and Node template/data-binding benchmarks, allocation attribution, and native CI selection. Hydration and complete component-language support remain planned work.
- Extend the experimental native renderer with pure expressions, dimensional arithmetic, compact structured defaults, lexical aliases, wrapper-free templates, `$match` arms, and per-row `$where` filters. Whole-iteration `$if` guards read the enclosing scope, and authored text supports escaped braces and backslashes.
- Add native resource graph compilation through an application source resolver, with canonical-source deduplication, fingerprints, cancellation, inert metadata handling, and duplicate-definition checks. Basic nested and recursive component calls bind typed props once per buffered render and isolate request-local child snapshots.
- Resolve null and omitted native inputs through their declared defaults, preserve empty strings, zero and false, and report missing or nonconforming data through a per-render diagnostic callback while continuing to render.

- Initialize native literal state and computed declarations per instance, resolve forward dependencies, and reject computed cycles. Add root prop validity reporting for scalar choices, numeric bounds, text lengths, and required inputs; retain declared module metadata for client builds.
- Treat non-finite numeric expression results as invalid in Node rendering and generated components, matching native rendering. Preserve previous/default/null destinations through overflow, division by zero, and recovery.

- Bind native expanded list/object declarations, optional fields, open records, and nested scalar constraints. Preserve unknown-value aliases within request-local snapshots while reading getters once; keep closed typed binding on its existing allocation path.

- Export shared compiler style artifacts containing scoped CSS and the root values its local, imported, and foreign state selectors require. Compile shared styles once while preserving stylesheet order and conditions.

## 1.0.0-alpha.91

- Hand-written React and Preact consumers get complete `as` lists. An accepting component reads its accepted children from its own slot content, through arrays, fragments, conditions and keyed loops, on the first render, in server output and through hydration. Entries, `slots` content, `<slot of>` takeover, context, `host.state` and `HR007` warnings match a compiled consumer's.
- Hand-written Vue consumers fill a converted table's `as` list. An SFC template's `<template #cell="{ row }">` and a render function's `cell` render at every `<slot of>` outlet with its slot props. A render function's slot may return one node, text or nothing. A keyed column in a render function's flat or nested array keeps its entry and cells when it moves. A value the consumer reads outside the slot function updates the list when the consumer renders again.
- A column inside a React, Preact or Vue consumer's own wrapper component joins the nearest accepting ancestor's `as` list as the slot's outlet renders it. Wrapped and direct columns interleave in document order on the server, in hydration and after updates, and content after the outlet reads the whole list in all three. Content before the outlet reads the direct columns on the server and in hydration's first render, then the whole list. An add, removal, reorder, condition or prop change inside a wrapper reaches the list and the cells, a wrapped column's slot content, context, `host.state` and takeover match a direct column's, and React StrictMode and discarded concurrent renders leave one entry per mounted column. Another component among a slot's children renders at the outlet with no warning; presets, plain elements and text still warn.
- Converted Svelte components list accepted children that a consumer writes in Svelte. Each child joins its accepting parent's `as` list as the slot's outlet renders it, in content order on the server and through hydration, and the list follows `{#if}`, `{#each}`, keyed moves and changed props. Entries hold the child's resolved props, a child's `slots` snippets render through `<slot of>` with the outlet's slot props and the child's contexts, and `host.state` and the parent's `host.slots` list them. An accepted component's `slots` type includes the slots its parent's outlets place. Consumers compiled from HTML Next keep building the list themselves. Components that neither accept, list nor place children generate the same output as before.
- Converted Angular columns work from hand-written consumers. A plain `slot` element in an Angular template reaches `<slot of>` with its identity and takeover, or warns when the outlet gives props, and children that `ngTemplateOutlet` or a wrapper component renders into the table's content join `$columns` in document order, read the table's context, and render on the server and through hydration.
- A compiled factory that adopts a server-rendered root uses the content its caller gives a slot, and the server's for each other slot. A renderer that moves the server's projection into regions of its own and passes them as `children` or `slots` keeps that content, so an accepting table hydrates with its column header cells and body cells.
## 1.0.0-alpha.90

- Repeated native property bindings generate a ref callback type that compiles in both React and Preact. This fixes Preact type errors for controls inside keyed lists, including segmented controls.

## 1.0.0-alpha.88

- Columns as markup. A `<slot>` declaration in `<defs>` takes `accepts`, one or more component tags, and `as`, the name of a read-only list of the accepted children's resolved props in content order. `<slot of="$entry" name="x">`, or `<template $slot of>` in table parts, places that child's slot with slot props and a fallback. The live runtime, compiled output, React, Preact, Vue, Svelte and Angular support it, with server rendering and hydration. A preset of an accepted component is left out of the list with a warning.
- Compiled components support columns as markup. A slot declared with `accepts` and `as` gives the template a list of the accepted children in content order, including children from the consumer's `$if` and `$each` regions. Each entry keeps its identity and reads the child's props live. `<slot of>` renders a child's slot with slot props, plain content or fallback. Context lookup goes from placed content to the column and then the table. Server `of` ranges hydrate in place. Components without `as` slots or `<slot of>` generate the same output as before.
- Compiled `<slot of>` outlets check their props against the child's slot declaration as live does: a static prop converts by its declared type, a null or rejected prop and a prop left out take the declared default, and an undeclared or missing required prop warns (`HR007`).
- Converted Angular components support columns as markup. A table reads its accepted children with a content query, so `$columns` follows the consumer's `$if` and `$each` and is complete before the table renders, on the server too. Each entry is a stable read-only object of the child's resolved props, and `host.state` lists the entries. Accepted children inside `$match` arms and `<template>` wrappers count. `<slot of>` renders the consumer's template for that child's slot with the outlet's slot props, checked against the child's slot declaration as live checks them, or the fallback. Plain content renders at the first outlet that places it, and when that outlet goes, the next outlet showing its fallback takes it. Cell content reads context from the column and then the table. Children the slot does not accept, presets of accepted components and plain content for a slot with props are left out with the live runtime's warnings. Components without `accepts`, `as` or `<slot of>` convert as before.
- Converted Vue components support columns as markup. The table reads its `as` list from the consumer's slot vnodes, so the list is complete on the first render and on the server, and it follows the consumer's `$if`, `$each`, `$with`, `$match` and `<template>` regions. Each entry holds the column's props as the column resolves them, and controllers read the list from `host.state`. The accepting slot's outlet renders those vnodes as the column instances. `<slot of>` renders the column's `<template slot>` at every outlet and its plain content at the first, then at the next when that one goes, and content it places reads context from the column and then the table. Outlet props follow the column's slot declaration: static props convert by type, declared defaults fill in, and undeclared or missing required props warn with live's text. The table warns, as live does, for content it leaves out and for presets. An accepted component the conversion does not include is a conversion error (HT030). Two Vue fixes apply to every component: a nullable computed key such as `$row[$column.field]` type-checks, and plain elements given to a slot that declares props but has no outlet of its own stay out of that slot, as live leaves them out.
- Converted Svelte components support columns as markup. The consumer builds each `as` list before the receiving component renders, on the server too, following its `$if`, `$each`, `$with` and `$match`, and gives each child's slot content to `<slot of>` as a snippet. An entry's props are resolved as the column resolves them, and then read from the column. Plain slot content renders at the first `<slot of>` that places it, and the next outlet takes it over when that outlet goes; a `<template slot>` renders at each. `<slot of>` props convert and take defaults by the column's slot declaration, and undeclared or missing required props warn as in the live runtime. Controllers read the list as `host.state.<as>`, and a column's `host.slots` lists the content its table places. Placed content reads context from the column, then the table. Content an accepting slot leaves out, and presets among accepted children, warn as in the live runtime. Projected children of a `<template>` with a directive are marked as slotted, so `host.slots` lists them. A component that renders `<slot of>` imports the new `svelte/context.svelte` helper. Components that neither accept, list nor place children generate the same output as before.
- Plain content that a `<slot of>` outlet places is written once, in the outlet's `of` range. The child's carrier no longer holds a copy, and live hydration adopts that range. A projected component's lowered root keeps its `data-slotted` mark, so slotted styles reach it.
- React and Preact components support columns as markup. A consumer gives a slot declared with `accepts` and `as` one entry per accepted child, following its `$if`, `$each`, `$with` and `$match` and `<template>` regions, with the child's declared props and slot content, so the list is complete on the first render and in server output. Entries keep their identity by key, and a list keyed by an entry keys by that identity. `<slot of>` renders the child's `<template slot>` at every outlet, its plain content at the first outlet that places it, or the fallback, inside the child's context providers. The outlet's props follow the child's slot declaration: a static prop converts by its declared type, a declared default fills a prop the outlet leaves out, and an undeclared or missing required prop warns with live's text. Controllers read the list from `host.state`. Content an accepting slot leaves out, and a preset among accepted children, warn as live does, under the accepting component's file. A declared slot that no outlet renders is part of the component's `slots` type. Components that neither declare `as` nor are accepted generate the same output as before.
- When the outlet holding a child's plain content goes away, the next outlet that places it takes the content over, keeping its nodes, in the live runtime and compiled output.
- A compiled component that declares slots keeps its projected content when its template has no outlet, so a parent's `<slot of>` places it.

## 1.0.0-alpha.87

- A different definition of a registered tag replaces it instead of raising `HR001`, through `componentRegistry.define`, a discovered inline definition, or a compiled module evaluated again. Each connected instance disconnects, re-renders with its prop inputs, outside attributes and slotted children, and connects with its sub-components. The instance, and each component instance its template renders at any depth, keeps every state the new definitions still declare when its value has the declared type: the new template's nth instance of a tag takes the old template's nth instance's state. New state takes its default. The same definition changes nothing, a registered custom element still wins, and two definitions of one tag discovered together still raise `HR001`. Generation with `hot: true` emits `replaceComponent` for development servers; other output is unchanged.
- List all five framework targets in the JS Tools introduction and explain its Looma and cross-browser conversion checks.

## 1.0.0-alpha.86

- Qualify the complete Looma catalog with native page-keyboard navigation in its shared tooltip activation checks, retaining all tooltip assertions and explicitly checking the returning focus.

## 1.0.0-alpha.85

- Preserve Angular whitespace, dimensional computed values, invalid structural regions, public validity, ordinary two-way bindings, and sanitized fragment HTML through SSR and hydration.
- Preserve a Preact select's bound initial option in server-rendered HTML.
- Escape script-closing strings in Vue components and retain their original case in Vue and Svelte state and handlers.
- Exercise Angular's public converter against the shared HTML Next corpus in both delivery modes and all three browser engines; add shared fragment SVG, scoped-style, and interaction coverage.
- Qualify converters against the released Looma catalog and its final shared browser fixtures, including pagination controller readiness.

## 1.0.0-alpha.84

- Preserve authoring-component style ownership when Angular projects native children through a structural component. Existing slot markers survive server rendering and hydration.

## 1.0.0-alpha.83

- Publish the shared package set again after the alpha.82 converter tarball was unavailable from the registry.
- Verify that every published package tarball can be downloaded before the release workflow succeeds.

## 1.0.0-alpha.82

- Qualify dynamically mounted editor controls after their controllers activate, using the same shared readiness check as initial fixtures.

### Added

- Read current controller startup promises with `pendingControllers(root)` when preparing a DOM subtree for imperative interaction.
- Require the complete Looma catalog and shared browser behavior tests for native HTML Next and all five converter targets alongside the focused Vite and converter feature checks. Catalog preparation runs once and is reused by browser shards.

- Native Vite builds compile finite recursive component graphs and guard non-terminating invocations with the existing nesting diagnostic. Shared Vite builders reuse one native source snapshot across client and server output.
- Native Vite builds accept `hydrate: true` to generate factories that adopt server-rendered roots in place. Hydration-enabled factory declarations include the existing root argument.
- Native hydration builds expose producer preparation through `virtual:html-next/prepare`. Server output and factories share the same source revisions and adopt prepared binding reads before browser connection.
- Document Preact and Angular in the Usage and quick-start framework selectors, including Angular native hosts, switchable roots and compiler setup.
- Convert HTML component graphs to Angular 21.2 standalone components with `target: "angular"` or `html-next-convert angular`. Native attribute selectors preserve roots such as `<button ui-button>`; delegated roots compose into one component and retain identity attributes for CSS. The Vite adapter compiles generated components ahead of time, links Angular dependencies, and prepares compiler-visible input and slot types.

### Fixed

- Collapsed native roots retain every pending controller until all of their startup bodies finish.
- React and Preact controller effects run after rendered refs commit, retain detached refs for renderer disposal, and preserve connected controller lifetimes and data notifications when Suspense hides a root. Converted roots remain owned by their renderer when native HTML Next observation is active.
- Converted native prop validation preserves application-owned errors. React and Preact retain form reset defaults, user-edited textarea values and initial structured prop metadata; moved native roots return to their declared parent for renderer disposal.
- React and Preact publish consumer refs only when the native root or receiving ref changes, preventing reactive ref feedback loops during ordinary updates.
- Preact preserves explicit option value attributes even when their values equal the option text.
- React and Preact preserve native input, textarea and select value attributes, including pristine input updates, dirty values, controller-owned textarea reset defaults, plain server rendering, hydration and CSS attribute reads.
- React SVG output uses framework attribute names during client and server rendering.
- Svelte controller writes do not create reactive read dependencies, and iterated refs retain detached nodes until their renderer attachment is disposed.
- Svelte preserves initial structured prop metadata and applies mixed own/slotted CSS rules to each selector's intended nodes, including fallback images.
- Native package controllers activate after importing ancestors, so nested modal surfaces open in DOM order. Controller cleanup promises do not block child activation.
- React and Preact recheck connection when a controller module finishes loading and omit missing optional colors in repeated style bindings.
- Converted prop inputs retain accepted object and list identities when revalidation is unchanged, preventing controller render loops while still checking in-place edits.
- Native prop validity clears its own errors on controls barred from validation, whose platform validation messages are empty.
- Native hydration preserves incomplete date entries, current typed inputs and prepared calendar rows without replacing their server nodes. Repeated identical attribute writes no longer reset opaque native editing state.
- Keep application-owned native validation messages when prop validity refreshes, and normalize imported module CSS for canonical native roots.
- Repeated scoped slots in components with seeded state receive the initial empty dirty map independently of the state initializer.
- Native hydration preserves explicit current caller props, including null and undefined releases, while restoring server state and retaining DOM nodes.
- React and Preact controller refs retain their declared single or iterated shape, including absent single refs and empty iterations.
- Preserve Angular structural-root hydration, live default/named projection and parent ownership through native root changes. Controller-dispatched events render at the next microtask checkpoint before a following native event consumes their bound DOM.
- Normalize CSS imported by component modules for converted roots while keeping native roots supported in the same application.
- Format React and Preact output with the TypeScript printer to avoid excessive layout search on deeply nested component graphs.
- Angular native boolean bindings omit false attributes so controls remain editable and enabled. ARIA bindings preserve serialized false values.
- Angular prop inspection uses component data attributes instead of duplicating native bindings on the host. Disabled links keep their authored `href` removal through SSR, hydration and later updates.
- Keep Preact native attribute forwarding and serialized ARIA bindings type-correct for polymorphic component roots.
- Normalize canonical `component` and legacy `data-component` CSS identities in the shared framework conversion pipeline. Vue, React, Preact, Svelte, and Angular render those identities using their target root markers.
- Shared generated prop checks tolerate server Event implementations without a prototype type getter. Document-head rendering uses core DOM methods and URL resolution available in Angular SSR, and retains declared-script preloads through later reconciliation.

## 1.0.0-alpha.81

### Breaking

- Rendered component roots use `component` by default, following the 31 October 2026 proposal snapshot. Live and compiled hydration, scoped styles and HTMLKit accept legacy `data-component` roots. A present `component`, including an empty value, takes precedence; attributes are not merged or mirrored. Component-tag invocation and delegation lineage retain their existing meaning.

## 1.0.0-alpha.80

### Added

- Convert HTML component graphs to Preact 11.1 TSX with `target: "preact"` or `html-next-convert preact`. Generated components and feature helpers import `preact/compat`, use Preact JSX types and runtime, and preserve separate CSS. The Vite adapter discovers source libraries and local HTML imports, prepares consumer declarations, and prunes unused components and styles. Preact consumers do not need React installed.

## 1.0.0-alpha.79

### Fixed

- Vue source conversion recognizes modules exporting `prepare` and `adopt`, including relative re-exports, and uses the generator’s existing server preparation and hydration transfer helpers. Converted inputs are populated before server rendering instead of waiting for browser connection. Module detection and revision hashing share the package assembler’s implementation and do not execute component code.

## 1.0.0-alpha.78

### Fixed

- Serialize framework source preparation for the same project and target so parallel Vite projects cannot delete each other's generated components, dependency links or declarations. Independent project roots and framework targets can still prepare concurrently.

## 1.0.0-alpha.77

### Added

- HTMLKit prepares library-owned modules exporting the existing `connect`, `prepare` and `adopt` binding functions. Discovery follows runtime re-exports without executing browser behavior. Initial connection and rendered navigation adopt matching producer read identities while preserving caller values; libraries retain ownership of their binding instances.
- Converted Vue binding modules can prepare their outputs during server rendering and retain producer ownership through hydration. Modules export the existing `prepare` and `adopt` binding functions; package assembly discovers them without evaluating source and revisions their relative module graph. Direct converters can provide `modulePreparation.source`. The feature-specific helper uses Vue server-prefetch, existing typed inputs and the hydration codec, preserves caller overrides, and avoids repeating accepted reads on connection.

### Fixed

- Converted Vue components can initialize a state from a late input while a computed value reads it without reporting a false `HR006` dependency cycle. The first usable seed remains available synchronously; existing consumers are notified after the initializing read finishes. Subsequent edits keep Vue's nested reactivity and genuine computed cycles still report `HR006`.
- Vue component input subscriptions run during explicit server preparation before DOM connection. Preparing dependent providers through the existing binding API now produces their values before rendering; disposing the preparation releases those subscriptions without running browser behavior.
- Initially empty retained inline text has a comment placeholder during SSR, preserving slot fragment boundaries through Vue hydration. Later accepted text and invalid-result retention keep their existing behavior.
- Restoring a Vue-hydrated input's form-reset default preserves an unfinished native date/time or numeric entry. An input with native `badInput` already owns a dirty editing state, so updating its default no longer rewrites the opaque live value.
- HTMLKit development servers retain Vite's dependency optimization so a component's transitive CommonJS dependencies can be imported in the browser.

## 1.0.0-alpha.76

- Keep imports of components under hidden directories relative. A generated entry now imports `./.components/Card` instead of treating `.components/Card` as a package name; converter output and local Vite declarations cover all framework targets.

- Load Vue and Svelte compiler entry points through Node’s module loader when rewriting source-package imports. Packed Svelte builds now receive the compiler’s actual CommonJS exports instead of an ES-module namespace without `parse`.
- Admit Vite 7.2.7 alongside Vite 8 in the adapter peer range. Packed Vue and Svelte consumers verify their dependency graphs and compile single-file components through the public Vite plugin, using the application’s Vite version.

## 1.0.0-alpha.75

- Preserve shared controller modules as one module instance across converted components. Components that coordinate through an imported registry no longer receive isolated copies; each source package keeps its own relocation namespace. Regression cases verify shared object identity in Vue, React and Svelte output.

- Ship the Svelte compiler required by the framework conversion tools as a regular dependency. Vue-only consumers can install the Vite plugin with strict peer checks and peer auto-installation disabled without declaring an unused framework. A packed compiler dependency test verifies installation and conversion.

## 1.0.0-alpha.74

- Resolve named framework imports through generated component entries and pure re-export barrels before bundling. Ordinary controls no longer pull in unused editor controllers or require their optional peers. Vue and Svelte script blocks retain their native parser boundaries and source maps; imports of the optional component itself still fail when its peer is missing.

- Apply all initial bindings when a projected component finishes placement during an outer-state update. A repeated row no longer skips its own native attributes, such as a search destination, when its child first initializes while the selected result changes. Regression cases cover both fresh rendering and hydration against the live runtime.

## 1.0.0-alpha.73

- Expose checked implementation boundaries through the component graph and Node loader. Native generators can qualify the exact source definition and interface before replacing its browser implementation; unbound definitions keep their normal dependency, controller and style traversal.

## 1.0.0-alpha.72

- Model React computed reads as nullable while their inputs are unavailable. Native attribute forwarding now omits that absence instead of passing null to boolean-only React props such as `inert`; a converted composition is checked with strict TypeScript.

## 1.0.0-alpha.71

- Publish minimum-version HTML Next dependency ranges without a 1.0 or later major-version ceiling. Assembled packages use the same open-ended runtime peer; lockfiles retain the exact verified workspace graph.

- Defer all bindings on a projected component’s placeholder until its slot places the real element, then apply the complete initial binding set. Conditional controls created inside projected rows no longer try to set attributes on a text node.
- Generate strictly typed React compositions for recursive components, fixed selected-prop types and native attribute forwarding. Keep boolean concatenation precise, translate native boolean/numeric literals and React attribute names, preserve optional native values, and expose the native root’s attributes without importing a recursive component into itself.

- Keep structured prop hydration metadata as its initial wire snapshot in live, compiled and Vue components. Current props still drive rendering and validation, and explicit template attribute bindings remain live. Editing a document no longer serializes its full content into a root attribute on every keystroke.

- Compile hydration for a conditional named slot after dynamic text. An empty dynamic text prototype occupies one DOM node; treating it as a two-marker region produced an invalid negative slot index and prevented consumers from building. Regression cases hydrate both populated and empty slots in place and toggle them against the live runtime.

## 1.0.0-alpha.70

- Keep alternate-language head links distinct by their normalized hreflang, including a language and x-default sharing the same URL. Preserve those entries in parsing, server rendering, hydration and native head reconciliation.

- Reuse successful browser validation for unchanged tested inputs within one PR; retain all selected browser engines on a cache miss. Add local affected checks to support verified, batched pushes.

## 1.0.0-alpha.69

### Fixed

- A component's styles reach the markup it projects into a child component's slot, at any depth, in the live runtime, compiled output, Node rendering and converted Vue, React and Svelte components ([Styling](https://nextwebwg.org/declarative-components/styling#projected-content-is-the-consumers)). In `<demo-frame><span class="menu" slot="menu">Menu</span></demo-frame>`, the page's `.menu` rule matched nothing: its scope stopped at `<demo-frame>`'s root and at projected nodes. The elements a component with styles projects now carry its tag in `data-slotted`, and its styles compile a scope rooted at each of them with the same limits, so `.menu` styles the menu while the receiving component's own rules still do not, its `:slotted()` rules still stop at a projected component's root, and a projected component keeps its own scope.
  - A browser test projects a page's markup into a frame and a badge, and the frame's own markup into a badge, in the live runtime, compiled Vanilla output and converted Vue, React and Svelte components, in Chromium, Firefox and WebKit.
- HTMLKit's configuration and routing guides link a project component as `@/app/components/card.html`, in the `app/components/` folder the guide's project layout names. `@/` is the project root.

## 1.0.0-alpha.68

### Added

- `<template $slot>` is a slot outlet the HTML parser leaves in place inside `<table>`, `<thead>`, `<tbody>`, `<tfoot>`, `<tr>` and `<colgroup>` ([Parser-safe outlets](https://nextwebwg.org/declarative-components/components#parser-safe-outlets)). The parser moves a `<slot>` written there to before the table, so a component could not slot rows or cells into table parts. `<template $slot>` is the default slot's outlet and `<template $slot="row">` a named one; each works as the matching `<slot>` does, with slot props given statically or through `from:`, its content as fallback, scoped slots, `$each`, and the same server range marks and hydration. The live runtime, compiled Vanilla output, converted Vue, React and Svelte components, and Node rendering support it.
  - A browser test slots a consumer's `<tr>` rows through `<template $slot="row">` in `<tbody>` and header cells through `<template $slot>` in `<thead><tr>`, and shows each outlet's fallback, in the live runtime, compiled Vanilla output and converted Vue, React and Svelte components, in Chromium, Firefox and WebKit. Hydration fixtures render the same table in Node and hydrate it in the three engines, live and through compiled modules.
- A build reports `HT032` for a `<slot>` written directly in a table, table section, row or column group, which the HTML parser moves out of the table, and suggests `<template $slot>` with the slot's name.
- `$if` works on a slot outlet, `<slot>` or `<template $slot>`, as on any element: the outlet renders while the condition is true. Before, a `<slot>` took only `$each`.
- A page declares the old URLs that redirect to it with `<meta name="hk:redirect-from" content="/old/">` in its `<defs>`, once per URL ([Redirects](packages/htmlkit/docs/guide/routes.md#redirects)). Each path is relative to the page's page folder, as an `hk:alias` path is, and a page in an alias page folder redirects under that folder's prefix too. The redirects answer with 308 in development, `htmlkit start` and `application.fetch`, and a static build writes a redirect page at each old URL and lists it in the manifest's `redirects`. The development server reads them again after each edit. An `hk:redirect-from` path that is the page's own URL, another page's URL or alias, a key of the `redirects` option, or another page's `hk:redirect-from` path is an error naming the page.
  - Tests cover fetch, the development server after an edit, the build's redirect pages, manifest and sitemap, and each conflict.
  - A concrete URL a dynamic page's `entries()` lists that is also an `hk:redirect-from` path is an error naming the page that declares the redirect: "The page redirect hk:redirect-from /docs/x/ is the URL of …".
- An HTMLKit plugin's `generate` hook returns files that aren't pages, such as a search index or a feed, by application path under `base`, each a string, a `Uint8Array` or `{ contents, type }` ([Generated files](packages/htmlkit/docs/guide/configuration.md#generated-files)). It runs once every page has compiled, so a plugin builds the files from what its `pages.compile` read. The development server and `application.fetch` answer each file with its media type, from `type` or the path's extension, and `Cache-Control: no-cache`, and the development server runs `generate` again after each change. A build writes each file into the output, lists it in the manifest's new `files` field and leaves it out of `sitemap.xml`; `htmlkit preview` and `htmlkit start` send its type, and links to it pass the link check. A path that a page, a redirect, an endpoint, a public file, a page's asset, another plugin, `_htmlkit/`, `404.html` or the `robots` option's `robots.txt` also claims is an error naming the plugin.
  - Tests cover development serving and regeneration after an edit, the build's files, manifest entries and sitemap, preview and start, the base path, media types and each conflict.

### Fixed

- In compiled output, rows an `$each` adds after the first render, and content an `$if` renders later, create the components they invoke when the `$each` or `$if` is inside content projected into another component, such as `<ui-card><ul><li $each="item of $items"><ui-badge>{$item}</ui-badge></li></ul></ui-card>`. A component in projected content is created once a slot places the projected node holding it. A new row or block is built detached and inserted afterwards, so the check stopped at the row's own root, which no slot places, and the row kept an empty, inert `<ui-badge>`. Server-rendered rows and rows outside projected content were not affected. Each such component is now created when the render that built it has inserted it, or waits for its slot as before while that slot is hidden. The live runtime and the Vue, React and Svelte targets were already correct.
  - A browser test adds rows to an `$each` and opens an `$if` inside projected content, each invoking a component, beside the same `$each` outside it. It runs in the live runtime and compiled Vanilla output, each rendered in the browser and hydrated from Node output, and in converted Vue, React and Svelte components, in Chromium, Firefox and WebKit.

## 1.0.0-alpha.67

### Fixed

- HTMLKit shows the right page when back or forward reaches an entry before HTMLKit has started in a newly loaded document ([Client navigation](packages/htmlkit/docs/client-navigation.md#native-audit)). Chromium and WebKit treat the entries of a document that a load replaced as the new document's own, so after a page loaded as a document for a conflicting definition, a quick back then forward changed the URL to `/v/v1/…` and left the current version's page on screen. HTMLKit compares the current entry with `navigation.activation.entry` when it starts and renders the current entry's page, in place or as a document.
  - The conflicting-definition browser test goes back, then forward before the previous page's scripts run, and back then forward at once, in Chromium, Firefox and WebKit, built and in development.

## 1.0.0-alpha.66

### Fixed

- HTMLKit's client navigation to a page that defines a component differently from one the document already has, such as an archived docs version's own `<demo-counter>`, loads that page as a document without logging an error ([Client navigation](packages/htmlkit/docs/client-navigation.md)). Navigation fetched the page's HTML after the conflict, logged it twice, and reloaded. Any page that cannot render in place now loads as a document in place of the committed history entry, at its top or fragment; the reload kept the previous page's scroll position.
  - A browser test navigates between a current and an archived page set that each define `<demo-counter>`, in Chromium, Firefox and WebKit: each set stays in place within itself, the other set loads as a document at the top with no console error or warning, and back and forward cross between the two documents.

## 1.0.0-alpha.65

### Breaking

- Server output names each carrier's component: `<template carrier="x-list">` replaces the `<?carrier?>` instruction (and its comment form) before an unnamed `<template>`, as the [Rendered form](https://nextwebwg.org/declarative-components/rendered-form) chapter now defines. A root that several components share, outer to inner in its `data-component` value, gets one carrier for each of them with content no slot renders, and hydration gives each carrier's nodes to the component it names. Output from earlier versions no longer hydrates; render it again.
- `carrier` on a `<template>` inside a component definition is reserved, and reports HT027.

### Fixed

- A component whose root is the component it forwards a slot to, such as a relay whose root is a list it passes its scoped `row` slot on to, hydrates from Node output in place, through the live runtime and compiled modules. The single carrier held only the outer component's unrendered content, so the inner one lost the relay's `<template slot>` and hydration reported HR007.
  - A hydration fixture renders that relay in Node and hydrates it in Chromium, Firefox and WebKit, live and through compiled modules.
- A component that forwards its own slot through an element it projects into a closed slot, `<x-panel><div slot="details"><slot name="details"></slot></div></x-panel>`, serializes the consumer's node once, in its own carrier, as the [Rendered form](https://nextwebwg.org/declarative-components/rendered-form) chapter requires. The inner component's carrier holds the element with the forwarding outlet's marks around an empty range, and hydration puts the node there when the slot opens. Server output copied the node into both carriers, and the marks inside a carrier were written as comments, which Chromium does not read as marks, so hydration through compiled modules failed there.
  - Hydration fixtures forward through an element into a closed slot, an open one, and a closed one on a shared root, in Chromium, Firefox and WebKit, live and through compiled modules.

## 1.0.0-alpha.64

### Fixed

- A bound slot prop that is `null`, or that its declared type rejects, takes the prop's declared `default`, or `null` without one ([Giving slot props on an outlet](https://nextwebwg.org/declarative-components/components#slot-prop-outlets)). This is the rule a component prop follows when it clears to its `default`. A rejected value still warns `HR007`. The rule applies in the live runtime, compiled output, Vue, React and Svelte. Before, a rejected bound value was absent, and a `null` value with a declared default was given as `null`.
  - The slot-prop parity test adds a slot with a `string` prop and an `unknown` prop, each with a default. It renders a rejected value, a `null` value and a missing field in all five targets, in Chromium, Firefox and WebKit, with development and production bundles.
- A component that forwards its own slot to a child's slot of the same name through a `<template slot>`, `<x-panel><template slot="details"><slot name="details"></slot></template></x-panel>`, renders the forwarded content once, in the inner slot, in the consumer's scope. The live runtime and Node rendering read the template's outlet against the receiving component's projection, which held the template itself, and overflowed the stack. The outlet now reads its own component's projection, for named, default and scoped slots at any depth, and hydration adopts the server range that outlet rendered.
  - A browser test forwards a named slot under the child's `$if`, two levels deep, the default slot and a scoped slot in the live runtime, compiled Vanilla output and converted Vue, React and Svelte components. Node-rendered forwarding hydrates in place through the live runtime and compiled modules.
- In converted React components, a consumer's `<template slot>` renders its children in the slot rather than an inert `<template>` element, and `<template slot="">` fills the default slot.
- In converted Vue components, a component whose root is another component with a bound prop compiles: its binding inputs join the root's attributes in one `v-bind`, which Vue requires. A list or object prop default is the value itself, so `default="['a', 'b']"` renders two rows instead of none.

### Performance

- Toggling content for a named slot with fallback is faster in compiled output. A toggle now switches between the content and the fallback, as the slot's [rendered form](https://nextwebwg.org/declarative-components/rendered-form) requires.
  - The lifecycle observer reads each mutation's nodes by index instead of through a `NodeList` iterator. The live runtime's observer reads them the same way.
  - The fallback switch walks its regions and nodes directly.
  - `measure:slot-updates` takes ms per toggle, as medians of 9 fresh-page samples per side, in three fresh-process runs at load under 3. Against b1b0b39d, the last main the PR was rebased onto before measuring:
    - Compiled: named 0.283–0.295 → 0.188–0.223 (0.66–0.75×), default 0.12–0.13 → 0.095–0.10 (0.77–0.79×), the hand-written two-`$if` equivalent 0.265–0.273 → 0.18–0.223 (0.67–0.84×), and plain `$if` 0.07–0.08, unchanged within noise (0.97–1.10×).
    - Live runtime: named, default, pair and plain all 0.91–1.01×.
  - Against the release before named slots switched to fallback (ecf8ba7), compiled named is 1.47–1.50× (0.122–0.125 → 0.18–0.188). That release left the fallback in place, so a toggle did less DOM work. It now costs the same as the same DOM work written as two `$if`s, 0.185–0.205, so the remaining cost is inherent. Live named is 1.18–1.25× ecf8ba7 and costs less than its two-`$if` equivalent (0.35–0.37 against 0.59–0.61).
  - Size: every compiled fixture grows 7 to 23 B gzip, and the direct js-framework-benchmark entry grows 5 B.

## 1.0.0-alpha.63

### Added

- HTMLKit prepares private `.server` component readers with parent-owned request context and services, then serves subsequent browser reads through the built request server. Common selectors and policies remain shared; client readers can override browser work while adopting private SSR data. Private code stays out of public bundles, each request validates its typed inputs and recomputes its selector, and render cancellation or application shutdown aborts owned reads.
- HTMLKit's basic and documentation examples use component modules with named `connect` exports, including reconnecting a retained counter without losing its state. Guides describe common, client, private, and supplied data through the same typed props.
- HTMLKit resolves a component's sibling `.js` or `.ts` module and connects its exported prop providers through the binding library. Browser-only providers work on prerendered pages, supplied values bypass reads, and retained component instances keep their drafts and provider scopes across reconnection. Explicit module pointers and legacy controllers retain their existing behavior; ambiguous companions name the files that need an explicit choice.
- Node rendering accepts typed caller props before initializing component state. HTMLKit preserves those inputs through prerendering, hydration and client navigation while retaining the HTML attribute form for older payload consumers.
- Application adapters can prepare data against typed hosts inside Node render workers and use a transferred message port for private reads. Render cancellation removes queued jobs or stops the assigned worker; ordinary completion and failures close the render's port and await its cleanup.
- Applications can own a renderer and its ESM cache with `createRenderer()`. Closing or resizing one renderer leaves other applications running; the existing global render functions use the same pool implementation.
- HTMLKit prepares common component providers during prerendering and request-time rendering, then adopts their typed values and read identities without repeating the initial browser read. Prepared navigation payloads retain that baseline; behavior-only modules stay out of server preparation. Development reloads and server shutdown retire only their application's workers and temporary bundles.
- HTMLKit resolves browser-only `.client.js`/`.client.ts` companions. Client readers retain shared selectors and policy, may run without a common module, and reuse SSR data before later browser reads. Common and client hooks share activation ownership and clean up in reverse order; client imports stay out of the built server.

### Fixed

- In converted Vue components, the input check for a bound component prop on an element with `$each` or `$if` reads the loop's and branch's names: the element's `v-for` or `v-if` wraps the check, which `evaluateInput` evaluated outside it, so `<x-row $each="r of $rows" from:selected="$r.id = $selected">` read `r` before the loop defined it and failed vue-tsc.
- A bare boolean attribute on a Vue component, `<XFlag decorative />`, is true, as in HTML: Vue passes it as `""`, which the prop check read as false since 1.0.0-alpha.59.
- An optional object field that is null is a missing one in every target, as the [Types](https://nextwebwg.org/declarative-components/types#null-and-missing-values) chapter defines. Vue, React and Svelte props and the compiled guards rejected a whole prop such as `{ activeCell: { … }, hoveredCell: null }`, which the live runtime accepted. A prop a wrong-typed field rejects reports itself invalid (`aria-invalid`), as before.

A browser test renders a list whose rows bind a prop through `$each`, a bare boolean attribute and an object prop with a null optional field and with a wrong-typed one, in the live runtime, compiled Vanilla output and converted Vue (type-checked with vue-tsc), React and Svelte components.

- HTMLKit typechecks and prepares providers against workspace input-port sources before package build output exists.
- Live input producers validate output against the current state-selected prop type, matching compiled components and allowing private server preparation of those inputs.
- Retained HTMLKit layouts adopt compatible prepared provider results without repeating browser reads or resetting drafts. Existing browser attempts for the same input stay current, including live values and failures. A typed `id` prop no longer breaks HTMLKit's layer lookup or required-provider preparation.
- Components sharing a retained layout's native root adopt their own prepared results after forwarded inputs propagate through the existing reactive scheduler.
- HTMLKit lets configured providers supply required props before diagnosing missing inputs, including reads deferred to the browser, while preserving errors for unrelated unsupplied required inputs. Type-only local exports do not turn browser behavior into a server provider, and source execution recognizes module URLs with loader query strings.
- Omitted prop defaults remain eligible for providers. Explicit null inputs stay caller-owned, use declared defaults when present, and retain that ownership when a layout persists across navigation.
- Static prop serialization applies declared defaults to null inputs, including zero and false defaults.

## 1.0.0-alpha.61

### Added

- React conversion supports `<state from>` with copied drafts, early local-write ownership, inherited input status and first-frame SSR. Concurrent renders preview seeds without initializing the connected instance; accepted source data and child layout edits survive suspended renders and retries.

### Fixed

- React modules with prop-selected types emit each validity input once, retaining committed selector reads and valid generated TypeScript.
- React source publications notify value and status watchers without rerunning unchanged caller-ownership eligibility.
- State draft copying recognizes ordinary records from another realm while preserving class and platform object identities.
- React data drivers receive canonical input notifications while a render is suspended. Hiding connected DOM with Suspense preserves module activation and data bindings until the root actually disconnects.

## 1.0.0-alpha.60

### Added

- Svelte conversion supports `<state from>` through native runes. It initializes once from available inputs, copies record/list drafts, preserves earlier local writes and edits across refreshes and reconnections, and forwards waiting/error status through context and child props. SSR, hydration and generated-code type checks cover the same initialization scenarios as Vue. React conversion still rejects `<state from>` explicitly.

### Changed

- Explain route groups with ordinary and parenthesized folder paths side by side, showing exactly which folder name is left out of the URL and how the group appears in navigation.

## expressmark 0.0.1

- Establish the independently versioned Expressive Markdown package with ESM/types, installed-consumer verification, and a protected release workflow. This is a name reservation with no public API; parsing and writing are not implemented.

## 1.0.0-alpha.59

### Added

- Live, compiled native and Vue components accept `<state from>` for an editable value initialized from the first available input. Early accepted edits win, record/list seeds are copied, refreshes preserve drafts, and rendered-form adoption retains initialization ownership. React and Svelte state initialization is still in progress.
- `@nextwebwg/html-next/bindings` supplies selected-input data drivers over the renderer's typed input SDK. `BindingScope` owns reads, cancellation, refresh, subscriptions and scheduling without another accepted-value store. `bindModule` adapts static providers or a passive per-instance `create()` to named browser `connect`, with separate preparation for application hosts. Read snapshots match source, selected input and adopted input revision; handled failures transfer without an automatic duplicate request. See [the driver API](packages/html-next/docs/binding-drivers.md).
- Binding selectors read declared state, computed values and context aliases through their existing state namespace. The input SDK exposes read-only declaration values and availability alongside writable props, and status-only computed changes notify dependent providers in live, native, React, Vue and Svelte output. Behavior-only binding modules work without a props boundary, keeping passive factory state across reconnects.
- Live, compiled native, React, Vue and Svelte output renders asynchronous typed props and computed values with `$await`/`$error`/`$else`, including named status and error aliases. Computed values and conditional parent bindings follow the prerequisites each evaluation reads. Fixtures override sources, defaults stay available, and refreshes preserve success DOM. Data drivers can import the renderer-neutral SDK from `@nextwebwg/html-next/inputs`.
- Component definitions accept `module="./behavior.js"` and a named `connect(host, { signal })` export. The live loader, native output, React, Vue, Svelte, package assembly, Vite integration and HTMLKit resolve the module and run its browser activation on each connection, preserving instance state. Deactivation cancels its signal and releases cleanup, including late async cleanup and connection-owned subscriptions. Server rendering leaves browser behavior unloaded. Generated host declarations include `Connect`; existing `controller` callbacks retain their once-per-instance behavior, and declaring both forms is an error.

### Fixed

- Preserve selected prop coercion from an invocation's HTML bootstrap while carrying typed input availability, keep `default()` fallbacks available, and retain accepted React computed values after invalid expression results.

### Breaking

- `nullable` is no longer a declaration attribute, on a `<prop>`, a `<state>` or a nested field. A declared value keeps its type, as a reflected attribute such as `tabIndex` does ([Types](https://nextwebwg.org/declarative-components/types#null-and-missing-values)): a prop with a `default`, or a state with a `value`, always reads as its type, and null clears it back to that default or value; a prop or state with neither reads null until it is given one. A declaration with `nullable` is `HC013`, which says to remove it (the live parser warns and reads the declaration without it). To migrate, delete `nullable`; for a field written `required nullable`, delete both, since a missing field reads null.

### Added

- `host.reset(name)` returns one state to its declared `value`, a fresh copy of an object or list, or to null without one; `host.reset()` resets every state in one batch. A name that is not a declared `<state>`, such as a computed, context or prop, throws a `TypeError`. It notifies as any write does, only when the value changes. Typed hosts type `reset` with the component's state names. The live runtime, compiled Vanilla output and converted Vue, React and Svelte components have it.

### Changed

- A null or undefined prop clears it to its `default`, or to null without one, whether it comes from a bound expression, a framework prop or `componentRegistry.update`; it is no longer an explicit input. Vue, React and Svelte passed a null prop through even when it had a default.
- A null or undefined write to a state, from a controller, `<set>` or `bind:`, reverts a state with a `value` to that value, and a field below a state to its value in the state's declared `value`, or to null where that has none; a state without a `value` stores null. A null write is never wrong-typed, so it never warns `HR007`; a closed Looma Disclosure with no `headingLevel` no longer warns. A present value of the wrong type still warns.
- A bound control that the user empties reverts its state to its declared `value` without that value being written back into the control: the field stays empty while the state reads its value, until the state takes another value from elsewhere. The live runtime, compiled Vanilla output and converted Vue, React and Svelte components behave the same.
- Typed hosts: a state's setter takes `T | null | undefined`; a state with a `value` reads `T`, and one without reads `T | null` (it was `T | undefined`). A React state without a `value` starts as null, as in the other targets. An optional object field that is null reads as missing and is typed `T | null`.
- Generated Vanilla modules carry their states' declared values, and the direct js-framework-benchmark entry grows by 158 B gzip.

A browser test runs the live runtime, compiled Vanilla output and converted Vue, React and Svelte components through a null prop returning to its default, null and undefined writes to states with and without a `value` at the root and below, a `<set>` of null, `host.reset` with and without a name and with a name it refuses, an emptied number input bound to a state with `value="0"` that stays empty while the state reads 0 and shows a later write, and a wrong-typed write that still warns once.

### Fixed

- A bound slot prop is checked in full against its declared type, as an [accepted value](https://nextwebwg.org/declarative-components/javascript#accepted-values-and-prop-inputs) is, in the live runtime, compiled output, Vue, React and Svelte. An object type is closed unless it is `open` ([Types](https://nextwebwg.org/declarative-components/types)), so a row with an undeclared field, a missing `required` field or a field of the wrong type is rejected. The live runtime and compiled output checked only the top-level kind, and took such rows. A rejected value warns `HR007` once per component, slot and prop: ``Slot `row` prop `row` does not satisfy its declared type `object({ id: string, label: string })`.`` The consumer's template then reads the prop as absent. Before this fix, the live runtime and compiled output failed with `HB001` when the first value was rejected. The live runtime, compiled output and Svelte also kept the last accepted value, where Vue and React already read it as absent. A bound value that reads nothing and fails its type is an `HT008` error when the definition is read. The warnings are the same in development and production builds. A test renders an extra field, a missing field, a wrong field type and a row that stops conforming in all five targets, in Chromium, Firefox and WebKit, with development and production bundles. A parser test covers the `HT008` error.

## 1.0.0-alpha.58

- Expressive Markdown tooling has moved to the independent [`nextwebwg/expressmark`](https://github.com/nextwebwg/expressmark) repository and is no longer part of this workspace.

### Added

- `HY007` warns about a component style rule whose subject is a nested component's root, which the rule never matches because a component styles its own root: `x-item:state(on) { … }`, `.row x-item`, `:slotted(x-item)`, or a component's own tag in its styles. The warning suggests conditioning one of the component's own elements on the nested one, as in `x-item:state(on) + label`, or setting a custom property the nested component reads; for its own tag, `:host`. `check`, the Vite plugin and the converter report it with the graph's other warnings, and the live runtime logs it once when it compiles the styles. Rules whose selectors hold `&` are left out, since their subject depends on the parent rule.
- Component styles condition their own markup on another component's state with `:state()`, as the [Style Scoping](https://nextwebwg.org/declarative-components/styling#state) chapter defines: `x-toggle:state(on) + label`, `.row:has(x-item:state(selected))` and `:slotted(li:has(x-item:state(selected)))` style the component's own elements while the nested or projected component's state holds. `:state(name of x-tag)` names the component; without `of`, the test matches any component in the graph that declares the state. Each root carries the states other components' styles test on it in `data-<tag>-state`, so a component with no styles of its own still writes them. The live runtime resolves these tests against the definitions it registers, and a stylesheet registered later makes existing roots start writing the state it tests. The build, the Vite plugin, `assembleComponentPackage` and the converter resolve them against the linked graph; `generateComponent` takes it as `definitions`, and `generateVueComponent`, `generateReactComponent` and `generateSvelteConversion` as `componentGraph`. Server rendering's `styleOwnership` includes these names, so hydrated roots keep writing them. A state no component in the graph declares, or an `of` tag outside it, is `HY001`; such a test without a graph is `HY006`. Tests cover the compilers, the live runtime with a later stylesheet and with server rendering, generated output from every target, and converted React and Vue graphs against the live runtime in a browser.
- `componentRegistry`, one registry of components for each document, modeled on `customElements`. `define(carrier)` registers the definition a `<template component>` carries and lowers that tag's invocations already in the document; `get(tag)` returns the registered definition, `{ tag }`; `whenDefined(tag)` resolves with it once the tag is registered; `upgrade(root)` lowers the registered invocations inside `root` synchronously; `create(tag, { props, content })` returns a new instance's native root, not yet connected, with each content node in the slot its `slot` attribute names; and `update(element, props)` sets an instance's props, rendered in its next flush, with `undefined` returning a prop to its default. Inserting a created root connects it, and its controller runs, as for any instance. The members never read `this`, so `const { create, update, whenDefined } = componentRegistry` works. `define` throws a `TypeError` for anything but a `<template component>`, a `SyntaxError` naming the first diagnostic's code for an invalid definition, and a `NotSupportedError` for a registered custom element's tag or a second definition of a tag (`HR001`); `whenDefined` rejects with a `SyntaxError` for a name that is not a valid custom element name; `create` throws a `NotSupportedError` for a registered custom element's tag, a `NotFoundError` for an unregistered tag and a `TypeError` for an undeclared prop; `update` throws a `TypeError` for an element that is not a component instance's root or an undeclared prop. `@nextwebwg/html-next`, `/runtime`, `/live`, `/browser` and `/generated-runtime` export it, with the `ComponentRegistry` class and the `ComponentInit` type; importing it reads no document, so server code imports it safely.
- Every HTML Next bundle on a page shares the document's registry. The live runtime registers each definition it discovers, loads or is given, so `create` works with no bundler; a compiled Vanilla DOM module defines its component when it is evaluated; and code creates and updates any registered component, whichever bundle defined it. `define` reads a carrier with the live runtime's parser, and throws a `NotSupportedError` on a page without one.
- A generated Vanilla declaration adds its tag to the global `ComponentTagMap`, as `HTMLElementTagNameMap` does for `createElement`, so `componentRegistry.create("x-button", …)` types its props and its root as `XButtonElement`.
- `packages/html-next/docs/component-registry.md` is a support note that says, for the live runtime, compiled Vanilla output and the Vue, React and Svelte targets, which `componentRegistry` behaviors each supports, each linked to its section of the proposal, along with the `sideEffects` rule that decides whether a bundle keeps a compiled module's registration.
- Tests cover each `componentRegistry` algorithm and error in the live runtime and compiled output in jsdom, an import of the package with no document, and, in Chromium, Firefox and WebKit, the live delivery and a compiled module as separate bundles each creating and updating the other's components, with the created root's controller running when it is inserted.
- A slot declares the props it gives its consumer's template, as a component declares its props ([Declaring a slot's props](https://nextwebwg.org/declarative-components/components#slot-props)): a `<slot name="summary">` in `<defs>` holds `<prop>` elements with the component `<prop>` vocabulary, `name`, `type`, `values`, `default`, `required` and a description, and renders nothing; without `name` it declares the default slot. An outlet gives each prop as a static attribute, converted by its declared type as an invocation's attribute is (`count="3"` with `type="number"` gives `3`), or bound with `from:`, whose value is given only while it conforms to the declared type, in the live runtime, compiled output, Vue, React and Svelte. Declared defaults fill the props an outlet leaves out. `definition.contract.slots` lists each declared slot's props, and the generated docs list them under the slot. Types follow: Vue's `defineSlots`, React's slot render-prop parameter, Svelte's snippet parameter and a Vanilla `<Name>Slots` interface type each prop, and a consumer's `<template slot>` reads `$label` and `$count` with their declared types. A test gives a template static, bound and default props in the live runtime, compiled output, Vue, React and Svelte, in Chromium, Firefox and WebKit; parser tests check each diagnostic, and installed Vue and Svelte consumers are type-checked against the declared props.
- `assembleComponentPackage` takes `hostTypes: true` and writes each controller's typed host, `<tag>.host.d.ts`, beside the component source that declares it, as the build and convert paths do, so a package typechecks its controllers in its own build. A test assembles a package with and without it.

### Breaking

- An outlet that gives props needs its slot's declaration: a prop the slot does not declare, props on a slot with no declaration, the same prop given both as an attribute and with `from:`, a missing `required` prop, and a static value its declared type does not take are each an `HT008` error that names the outlet, and an undeclared prop's error names the `<slot>` and `<prop>` declaration to add. A plain attribute on an outlet is a static prop, where it was an `HT008` "unsupported attribute" error. To migrate, declare each scoped slot's props in `<defs>`, such as `<slot name="row"><prop name="item" type="object({ id: string, name: string })" required>The row.</prop></slot>`; `type="unknown"` takes any value.

- A slot's name is a literal identifier, written on both sides ([Slots](https://nextwebwg.org/declarative-components/components#slots)). `<slot from:name="…">` is an `HT008` error that says to use one named scoped slot passing the item as a prop, such as `<slot name="option" from:item="$row">`; the live runtime, compiled output and the Vue, React and Svelte targets no longer render computed slot names. An outlet's `name` and a component child's `slot` attribute are spelled as an expression name, letters, digits and `_` without `-`, and a child's `slot` cannot be bound with `from:slot`; each is an `HT008` error, which suggests the camel-case spelling, such as `labelAction` for `label-action`. `slot=""` still assigns the default slot, and `slot` on an element that is not a component's child keeps its native meaning.

To migrate, give each slot an identifier name, `labelAction` for `label-action`, in its outlet and in every consumer, and replace a slot whose name is computed per item with one declared scoped slot that passes the item: `<slot from:name="concat('option-', $row.id)">` becomes `<slot name="option" from:item="$row">` with `<slot name="option"><prop name="item" type="…" required>…</prop></slot>` in `<defs>`, and a consumer's per-item elements become one `<template slot="option">` that reads `$item`.

### Changed

- The HTMLKit routing and navigation guides explain route groups with ordinary-folder and parenthesized-folder examples showing the resulting URLs, and describe when to use them for shared layouts and navigation headings.
- `componentRegistry.update` replaces `updateComponentProps` and `updateGeneratedProps` as the one prop channel for code, for live, compiled and framework-attached instances alike, and refuses an undeclared prop with a `TypeError`.
- `ComponentGraphRegistry` is the graph registry `loadBrowserComponents` and `startBrowserComponents` return, the name `ComponentRegistry` had; `ComponentRegistry` is the document registry's class.
- The native Vite plugin keeps each component module whose definition registers on evaluation, except a component from an installed package that declares `sideEffects` as `false` or a list, which a build drops when nothing imports its factory.
- A component publishes a state to `<context>` readers only when a component in the same build reads it, in the native Vite build (which already left out providing for components nothing reads), the framework adapter, and the converter. The `publicState` option (`--public-state` for `html-next-convert`) publishes every state, for a library whose state components outside its build read. The quick-start counter's converted components now publish nothing.
- The Vite framework adapter converts the app's component files as one graph at startup: every `.html` under the Vite root that defines a component, outside `node_modules`, dot-directories and the build output. Each local `.html` import resolves to that file's components in the graph, and adding or removing a component file reloads it.
- Converted Svelte components publish their state to `<context>` readers with `publishState('x-counter', 'count', () => count)` and read an ancestor's with `injectContext(...)`, both from the shared `svelte/render.svelte.ts`. Their context key is `html-next:x-counter:count`, the key converted Vue components use.

### Fixed

- Under `@nextwebwg/html-next/browser`, `componentRegistry.define` takes a carrier whose `<style>` uses `@import`. The definition registers at once: `get` returns it, `whenDefined` resolves, and the tag's invocations in the document lower, as `define`'s steps require. Its styles apply once the imports load, through the loader's stylesheet resolution for discovered definitions, and the roots in the document then write the states those styles test. `define` threw `HY004` for such a carrier. A test in Chromium, Firefox and WebKit defines one whose import arrives late, and checks that an authored and a created instance take the imported, inline and state-tested rules.
- In converted Svelte components, a slot's `:slotted()` rules stop at a projected component, its root included, as the [Style Scoping](https://nextwebwg.org/declarative-components/styling#slotted) chapter defines and the live runtime, compiled output, Vue and React do. They reached a projected component's root and its own markup, so a switcher's `:slotted(*) { flex-basis: … }` sized a projected `<x-tile>` in Svelte alone. Each converted Svelte root carries `data-hn`, as each converted Vue root does, and a Svelte component that has slots or invokes components scopes its styles `to ([data-hn])`. Svelte output for the 43 conformance components grows by 513 B (315 B gzip, about 7 B a component), and their compiled application bundle by 30 B gzip, to 27,362 B.
- Converted React slots given several children render them without React's missing-key warning.
- A test projects a component and a plain element into a switcher whose `:slotted()` rules set a basis and a color, in the live runtime, compiled output, Vue, React and Svelte, in Chromium, Firefox and WebKit: the plain element takes them, and the component's root and markup keep their own.
- A `<template slot>` that code passes to `componentRegistry.create` for a compiled Vanilla component renders as an authored one does: only while its slot renders, first template wins, and for a scoped slot with the slot's props in scope. With the live runtime on the page, the live runtime renders it, bindings included, and re-renders it as the slot's props change. Compiled output alone renders a template that holds no HTML Next syntax as a copy of its content, and throws `HR007` for one with bindings, which need the live delivery's parser. It threw `HR007` for every such template.
- The live delivery, `@nextwebwg/html-next/browser`, parses a consumer's `<template slot>` in the document, so a scoped slot renders an authored `<template slot>` for a linked definition. It threw `HR007`, as `/live` did not. A test in Chromium, Firefox and WebKit renders a scoped and a plain `<template slot>` given to `create` for a live and a compiled component, and authored in the document, through a change to the slot's props, and a compiled-only page's template without bindings and its `HR007` for one with them.
- The live delivery runs the controller of an inline `<template component controller="…">`, one the document authors, the observer discovers later or `componentRegistry.define` registers, when each instance first connects, lowered or created. Its `controller` resolves against the document's base URL within the application's root, as a linked definition's resolves against its resource (`HL005` outside it). Only linked definitions ran theirs. A test in Chromium, Firefox and WebKit runs a discovered and a defined inline definition's controller for authored and created instances.
- A generated Vanilla element type, `XElement`, types its declared events in addition to its root element's own: `addEventListener` and `removeEventListener` take each declared event with its detail, then each event of the root's DOM event map (`HTMLElementEventMap`, or the media, video, body or frameset map for those roots), then any type with an `EventListenerOrEventListenerObject`. The element is assignable to `Node`, `HTMLElement` and its root's DOM type, and `createUiSeparator().addEventListener("click", …)` types `event` as a `MouseEvent`. Tests compile assignment to `Node`, `HTMLElement` and the root type, a native `click` listener, a declared event with a native event's name, and a declared event's detail.
- Converted Vue components pass a component invocation's named slot content as Vue named slots: the children with `slot="title"`, elements and `<template slot>` alike, fill `<template #title>`, and the rest the default slot. Converted and generated Vue output, from `convertComponents`, `generateComponent`, `assembleComponentPackage` and the build, put such elements in the default slot with a `slot` attribute, so a component that renders only named slots, such as a search result row, dropped them. Conditional and repeated slot content, several elements for one slot and a scoped `<template slot>` convert too; elements for a scoped slot stay in the default slot, where the receiving component reports the missing template.
- In Vue, React and Svelte, a slot's first `<template slot>` is its whole content, as in the live runtime, and the slot's elements beside it are left out. React and Svelte rendered both.
- Converted Svelte components compile when named slot content is conditional or repeated: a projected element spreads its `slot` attribute, which Svelte rejects as written inside `{#if}` and `{#each}`. A named slot of only `$if` elements shows its fallback while none renders.
- A converted React slot that mixes elements and repeated content renders without React's missing-key warning.
- A test renders a link form that passes its search result row a prefix icon, leading, label, title, conditional meta, repeated, replaced trailing and scoped action content, with default content, in the live runtime, compiled output, Vue, React and Svelte, in Chromium, Firefox and WebKit, and converter tests check the Vue output of `convertComponents` and of `generateComponent` with the graph's definitions.
- A controller's connection cleanup in a converted Vue component reads `host.root` and `host.element` as the root that disconnected, as the live runtime, compiled output, React and Svelte do. When the component's own render failed, for example in its slot content, Vue had already cleared the root ref, so both read `null` and cleanup that removed listeners from the root threw. React's host has `host.element`, as its typed host declares. A test removes a component with a controller in the live runtime, compiled output, Vue, React and Svelte, and fails a Vue component's slot render, and checks what its cleanup reads.
- In the live runtime and compiled output, `$if`, `$each`, `$with` and `$match` content a consumer writes for a named slot goes to that slot whenever it renders: the region's marks are projected with it, so content that appears after the first render lands in its slot, not the default slot. A slot whose only content is such regions shows its fallback while they render nothing, and switches to their content and back, as a native `<slot>` does and as Vue, React and Svelte do ([Named & fallback](https://nextwebwg.org/declarative-components/components#named-fallback)). Content they render later carries `data-slotted`, as `:slotted()` selects it, and a slot or `host.slots` lists what a region holds now, not what it held when the slot was first filled. Server output keeps an empty region's marks in its slot's range after the fallback, and hydration, live and compiled, takes them as that slot's content ([Conditional content in a slot](https://nextwebwg.org/declarative-components/rendered-form#conditional-content-in-a-slot)). The named-slot parity test now checks the live runtime and compiled output after the content appears and goes, and hydration tests render on the server with the fallback and with the content, then toggle, in Chromium, Firefox and WebKit.
- Each compiled component with a slot grows by about 85 B gzip, for filling a slot from what a consumer's regions hold now; the fallback switch ships only with a consumer that projects such regions. `pnpm measure:runtime`'s ceilings for `static-card`, `prop-button`, `controller-lifecycle` and `controller-request` are 7,400, 11,920, 7,400 and 9,110 B. `pnpm --filter @nextwebwg/html-next measure:slot-updates` measures slot updates against a base revision: toggling content and fallback in 200 named slots costs what the same DOM work written as two `$if`s costs (compiled 0.31 ms against 0.30 ms; live 0.40 ms against 0.61 ms), and default-slot and plain `$if` updates are unchanged.

## 1.0.0-alpha.57

### Added

- HTMLKit form actions. A server-rendered page's loader file exports `actions`, functions by name that answer a `<form method="post">` to the page: `default`, or the one a `?/name` in the form's `action` or a button's `formaction` names. An action receives the page loader's context, request, cookies and response included, and runs before every loader. Returning nothing answers 303 to the page's URL without the action's name (POST/redirect/GET); returning an object renders the page with it as props over the page loader's, such as `{ errors, values }`, with the status the action sets on `response.status`, such as 422; `redirect()` and `notFound()` work as in a loader. A page without `actions` answers a POST with 405 and an unknown name with 404. A build that finds `actions` on a prerendered page fails, naming the page and its loader file, and development reports the same error when one is posted to. The `PageAction` type describes an action, and `ServerModule.actions` the export.
- A POST to a page from another site gets 403 before any action runs: `Sec-Fetch-Site` must be `same-origin` or `none`, or, from browsers that don't send it, `Origin`'s host must be the request's, as Go's `CrossOriginProtection` decides. A request with neither header, such as one from `curl`, goes through.
- Client navigation submits a page's `POST` forms in place. It sends the form as the browser would, from the `navigate` event's destination and `formData`, after constraint validation, with the form's encoding. A redirect's page renders from the same response and replaces the submission's history entry; a page the action renders shows at the action's URL; focus moves to the first `autofocus` field, else the start of the page, as after a page load. Without JavaScript or the Navigation API, and for a form inside `data-hk-reload`, the form submits as a document, with the same result. Tests submit in place and as a document in Chromium, Firefox and WebKit, under the site's generated Content Security Policy.
- While a page renders in place, `<html>` has `data-hk-navigating`, and a form submitting in place has `data-hk-submitting` and `aria-busy="true"`, so pages show a pending indicator with CSS. Each goes when the navigation ends, fails, or is replaced. Tests check the attributes during a link navigation and a submission in Chromium, Firefox and WebKit.
- The HTMLKit guide has a Forms page, and Moving between pages has a section on showing that a page is loading.
- Each component that declares a controller gets a typed host, `<tag>.host.d.ts`, beside its definition. It exports `Host`, typed from the component's `<defs>`, and `Controller`, the controller module's default export, so a TypeScript controller writes `import type { Host } from "./checkout-form.host.js"` and a JavaScript one `/** @type {import("./checkout-form.host.js").Controller} */`. `Host` types `props` by accepted value; `state` as writable state, readonly computed values and context values typed from their provider; `data` with each resource's `.value` from its `type`; `refs` by element type, as a list inside `$each` and possibly `undefined` inside `$if`; the declared `slots` and `scripts`; `request` and `hasResponder` by declared request, with each detail and answer type; `dispatch` by declared event and detail type; and `on` for the component's own events and requests, those of the components its template uses, `connect`, `disconnect` and DOM events. The declaration is self-contained, and uses the type mapping of the Vanilla declarations and the framework targets. The Vite plugin writes it when a build or dev server starts, for the native and framework targets; `html-next-sync` writes it for the native target too; `html-next build` and `html-next-convert` write it; `buildComponents` and `convertComponents` take `hostTypes: true`; and `writeHostDeclarations(graph)` and `generateHostTypes(definition)` are exported. Installed and imported components are left alone, and a file of that name HTML Next didn't write stops the run with an error. Tests compile typed TypeScript and JSDoc controllers against it, and check the errors for a misspelled state name, a wrong request detail, an undeclared script and a wrong dispatch detail. The runtime is unchanged.

### Fixed

- Live hydration adopts the server's nodes in a fragment `<template>`: the body of a `<template $if>` or `<template $with>`, a `<template $when>` or `<template $else>` arm of a `$match`, and a plain `<template>`, at any depth and in any parent, such as `<p>`, `<span>`, `<a>`, `<button>` and `<label>`. It built new elements in their place, so a reference taken before hydration was disconnected. A row of a `<template $each>` adopts its nodes the same way. Compiled hydration already adopted them. Tests hold node identity through server rendering and hydration, live and compiled, in Chromium, Firefox and WebKit.

## 1.0.0-alpha.56

### Added

- HTMLKit generates the site's Content Security Policy from what its components declare, and every page carries it: `script-src` with `'self'` for HTMLKit's modules, controllers and same-origin declared scripts, the origin of each declared script any page, layout, component, the not-found page or the error page names, and a `sha256` hash of each inline head script (a plugin's `headScript` and `app/head.js`), plus `object-src 'none'` and `base-uri 'none'`. One policy keeps client navigation in place, since a document keeps the policy it loaded with. Built pages carry it as a `<meta http-equiv="Content-Security-Policy">` before any script, without the `frame-ancestors`, `report-uri` and `sandbox` directives a meta ignores. `htmlkit start`, `application.fetch` and `htmlkit dev` also send it as the `Content-Security-Policy` header, with every directive; the build writes it into the server entry, version 2, for `htmlkit start`. `RenderedHead.csp` is the site's `RenderedPolicy`, with its `header`, its `meta` and `reportOnly`.
- The `csp` option adds sources to any directive in CSP's own grammar, such as `{ "script-src": ["https://cdn.example/"], "connect-src": ["https://api.example"] }`. They join the generated sources and never replace them; a directive whose generated source is `'none'` takes the added sources in its place. `reportOnly: true` sends `Content-Security-Policy-Report-Only` instead, and built pages then carry no meta, since a meta can't report only. `csp: false` turns the policy off. A directive name that isn't lowercase CSP, a source list that isn't a list, or a source with a space, semicolon or comma is an error. The `ContentSecurityPolicyOptions` and `RenderedPolicy` types describe them.
- `htmlkit dev` reports each violation in the terminal and the browser console, with the page, the blocked URL, the directive and the `csp` line that would allow it. Where the policy restricts `connect-src` or `default-src`, development adds `ws:` for Vite's HMR socket, and where it restricts `style-src`, `'unsafe-inline'` for the styles Vite injects for CSS a module imports.
- The document client navigation renders a payload in has no `<base>`, which `base-uri 'none'` forbids; the next page's module URLs resolve against its URL.
- A `pages` entry with `alias: true` serves a page folder at a further prefix, such as the current docs at both `/` and `/v/current/`. Its pages are served and navigable there, left out of `sitemap.xml`, and each has a `<link rel="canonical">` to the same page under the folder's own prefix, unless the page sets one; an `hk:alias` of such a page names the same URL. `ApplicationRoute.aliasOf` is that page's own pattern. One folder at two prefixes without `alias: true` on one of them is an error that names both, and so is an alias entry without an entry for the folder itself.

### Breaking

- HTMLKit pages and layouts declare their head content as HTML Next head declarations in `<defs>`: `<title>`, `<meta>`, `<link>`, JSON-LD and declared scripts, bound to the component's props, state and data. HTMLKit's settings, `hk:layout`, `hk:label`, `hk:order`, `hk:navigation`, `hk:render` and `hk:alias`, are `<meta>` entries there too, and HTMLKit leaves them out of the head; `hk:page` stays at the top of the file. `renderComponents` renders the head with the page, so a title, a canonical link and each meta name or property come from the deepest component that declares them, a page's over its layout's, and any component on the page may declare head content. A component reached by a bare specifier, such as `@acme/ui/card.html` or `@/components/card.html`, is an imported component, whose page-wide head entries are left out with `HL011`. Server-rendered and prerendered pages, the not-found page and the error page carry the reconciled head with `data-component-head` on each managed element and a `<link rel="preload">` for each eager declared script, and hydration adopts it. Client navigation leaves the head declarations to HTML Next, which updates them once per page change, inside a view transition's update when there is one, and never runs a declared script twice; HTMLKit swaps only its stylesheets and an alias page's canonical link. Every document starts from `<meta charset="utf-8">` and a viewport meta, which a page's own viewport replaces.
- A `<title>`, `<meta>` or `<link>` placed directly in a `<template component>`, outside `<defs>`, is an `HS002` error in HTML Next and an HTMLKit error that names the component.
- A loader's `head` sets only `lang`; a `title` or `description` there is an error that names the loader. `RenderedHead` is `{ html, lang?, canonical?, scripts? }`, where `html` is the head's elements as HTML; its `title`, `description` and `elements`, and the `HeadElement` type, are removed. A page payload's `head` is `{ lang, canonical? }`.

To migrate a page or layout:

1. Move its `<title>`, `<meta>` and `<link>` elements, `hk:` settings included, into its `<defs>`. A component without `<defs>` gets one.
2. Write a bound title as text, `<title>{$title}</title>`; `$value` and other attributes are not head bindings. A `<meta>` binds `from:content` and a `<link>` `from:href`.
3. Replace a loader's `head: { title, description }` with props the component declares and binds, such as `props: { title }` and `<title>{$title}</title>`.
4. Replace a page's `<link rel="stylesheet">` with an `@import` in its `<style>`, such as `<style>@import "./page.css";</style>`.
5. A helper component that declared a title or description now sets it while it is on the page, as the deepest component; remove head content the page should own.
6. A page compiler (`pages.compile`) writes the page's head content and `hk:` settings into the component's `<defs>`.

### Changed

- Each JSON-LD declaration of each connected instance is its own block in `document.head`, in the live runtime, compiled output and converted Vue, React and Svelte components. Two instances with identical JSON-LD write two blocks; a bound value change updates its block's text in place, as the same node in the same position; `null` removes the block, and a later value inserts it again. Server rendering writes the blocks in tree order of their instances, then declared order, and hydration adopts each as its instance's and declaration's own. Tests hold this live and compiled, and through server rendering and hydration, in Chromium, Firefox and WebKit. The head manager grows by 113 B gzip: `pnpm measure:runtime`'s `head-static` fixture is 12,327 B, and its ceilings for `head-static`, `head-json` and `head-script` are 12,355, 12,505 and 14,505 B.

### Fixed

- Server rendering writes an eager declared script's preload `href` as a path, such as `/kit/widget.js`, when the script has the render URL's origin, and as its absolute URL only for another origin. A page rendered at one origin, such as HTMLKit's default `http://localhost`, and served from another preloads from the served origin, and the script entry the client inserts there owns that preload, under a `script-src 'self'` policy too. `renderComponents` and `writeCollectedHead` both write it. A test renders a compiled component at `http://localhost` and hydrates it at another origin under that policy, in Chromium, Firefox and WebKit.
- HTMLKit's test that a static build has no error page checks exact output paths, `error.html`, `500.html` and `error/index.html`, and that no built page renders `app/error.html`. A file whose name contains `error` or `500`, as a hashed asset's can, passes it.

## 1.0.0-alpha.55

### Added

- A declared script whose `src` is relative to its definition, such as `./vendor/sdk.js`, loads from the same file in a build as in the live runtime. The Vite plugin imports it as an asset, so a compiled component loads it from its served URL in development and its emitted URL in a build, and `generateComponent` takes `scriptURL` for the module specifier a bundler resolves. The converter resolves it at build time against the definition's `publicRootURL` URL, which such a script requires, as a component-relative `<data src>` does.
- A test holds head declarations through compiled hydration of `renderComponents` output in Chromium, Firefox and WebKit: marked elements adopted as the same nodes without duplicates, an eager script inserted once from its preload, `on:load` once, a deeper component taking the title and giving it back, a bound JSON-LD value replacing its block, a client navigation as one reconciliation, and the authored title restored as the same node. The converted frameworks' server rendering and hydration test checks the same after hydration.
- `RequestEvent.request(target, name, detail, { signal, progress })`, as the [proposal's section on requests outside a controller](https://nextwebwg.org/declarative-components/javascript#outside-a-controller) defines it: code without a `host`, such as a page script or a hand-written custom element, asks with the same protocol as `host.request`. It dispatches the same bubbling `RequestEvent` from `target`, waits for the controllers of components at and around `target`, and resolves to the answer, or `null` when nobody answers. Its signal aborts it and drops a late answer, and its `progress` callback hears the responder's progress. Responders can't tell it from `host.request`. Nothing declares it, so the detail and answer aren't checked; TypeScript callers type the answer with the generic, and an unanswered request isn't remembered for late responders.
- `host.hasResponder(name)`, as the [proposal's hasResponder section](https://nextwebwg.org/declarative-components/javascript#has-responder) defines it, on the host of a component that declares a request, in the live runtime, compiled output and converted Vue, React and Svelte components. It is `true` while a known responder for `name` is on the component's root, its ancestors, the document or the window, and an undeclared name throws a `TypeError`. A known responder is one added with `RequestEvent.respond`, a controller's `host.on(name, …)` while connected, or a framework function prop or event-form listener while set. A plain `addEventListener` answers but isn't known, so it reads `false`. The component's own controller listening on its own root doesn't count for it. The read is reactive: `host.effect` and `host.computed` run again when a responder is added or removed, with no new event. `RequestEvent.hasResponder(target, name)` is the same lookup, at the moment of the call, for code without a `host`.
- Every HTML Next bundle on a page records its known responders in the document's shared record, so any bundle's `hasResponder` sees any other's. A test holds `RequestEvent.request` against each kind of responder and `hasResponder` registered before mount, in a sibling subtree, arriving late and leaving, in Chromium, Firefox and WebKit, in the browser runtime, compiled Vanilla output and converted Vue, React and Svelte components.
- The usage guide has "Show a feature only when someone answers" and "Ask from a page script" sections.

### Changed

- `respond` is a static method of `RequestEvent`, beside `request` and `hasResponder`, so the proposal adds no global name. The three never read `this`, so they work destructured. Compiled output re-exports `RequestEvent` from `@nextwebwg/html-next/generated-runtime` as before.
- Every compiled controller host's `host.on` records its listener as a known responder: +70 to 80 B gzip on each compiled fixture and the benchmark entry. A compiled component that declares a request gains `host.hasResponder` and the `RequestEvent` static methods (+600 B gzip), and the live browser bundle grows by 480 B gzip.

### Removed

- The standalone `respond` export of `@nextwebwg/html-next`, `/runtime`, `/browser` and `/generated-runtime`. Migrate with `const { respond } = RequestEvent;`.

## 1.0.0-alpha.54

### Added

- HTMLKit renders `app/error.html` when a page's loader throws or its rendering fails. `application.fetch` answers 500 with the error page through its layout, with its `status` and `message` props set when it declares them: `500` and the reason phrase `Internal Server Error`. The error itself goes to `console.error`. A failed page's payload answers 500, so client navigation loads the error page's document. When the layout's own loader fails, or without `app/error.html`, a plain "Internal Server Error" page answers. `htmlkit dev` answers 500 with the error and its stack, and `htmlkit build` fails with the error. The error page is not a route; `Application.error` names it, and `app/error.server.ts` is an error, since the page takes its props from the failure.
- With `origin` set, `htmlkit build` writes `sitemap.xml` at the base, listing each page in the manifest's `routes` except `hk:alias` URLs and pages with `<meta name="robots" content="noindex">` or `none`. Pages with `hk:navigation="hidden"` are listed. A `sitemap.xml` in `public/` is kept as the site's own. An alias page has a `<link rel="canonical">` to its page's own URL, absolute with `origin` set, unless the page sets one.
- The `robots` option writes `robots.txt`: `true` allows every crawler, and a string is the file's text. With `origin` set, the file ends with a `Sitemap` line for `sitemap.xml`, unless the text has one. A `public/robots.txt` beside the option is an error.
- `htmlkit build` checks the links in the pages, redirect pages and `404.html` it wrote, after `buildEnd`. A link under `base` to a page or file missing from the output, or to a `#fragment` naming no `id` or `<a name>` in its page, fails the build with each source page and link. Fragment-only links check their own page. `linkCheck: "warn"` reports the same links as a warning and finishes the build.
- HTMLKit request server. `htmlkit build` writes `_htmlkit/server/entry.js` to the output, and `htmlkit start` serves the build on Node without loading Vite: prerendered pages, the not-found page and assets from the output's files, with `Cache-Control: public, max-age=31536000, immutable` on hashed bundles, plus server-rendered pages, endpoints and middleware. It listens on `--host` and `--port`, or `HOST` and `PORT`, defaulting to 127.0.0.1:3000, takes the base path from the build, and never serves `_htmlkit/server/`. The redirects option's paths and loaders' redirects of prerendered pages answer with the HTTP redirect. `startApplication({ outDir, host, port })` from the new `@nextwebwg/htmlkit/server` export, which never loads Vite, does the same from code, and the CLI's `--help` lists every command and option.
- The server entry's default export is the application, whose `fetch(request)` answers a standard `Request` with a `Response`, so Deno and Bun run the same entry: `deno serve dist/_htmlkit/server/entry.js`, `bun dist/_htmlkit/server/entry.js`, or `Deno.serve(application.fetch)`. CI builds an application on Node and runs its entry on Node, Deno and Bun from packed packages, and the package test runs `htmlkit start` with a resolve hook that fails if anything loads Vite. The `ServerApplication` and `StartOptions` types describe them.
- A page's `<meta name="hk:render" content="server">` renders it on each request instead of at build time; `prerender` is the default. A build leaves server-rendered pages out of its files and manifest and bundles their browser code per route, `entries()` lists only prerendered pages, and a server-rendered dynamic page renders any URL its pattern matches without `entries()`. `ApplicationRoute.render` is `"server"` for such a page. The not-found page is always prerendered.
- Request-aware loaders. A server-rendered page's loaders receive `phase: "request"`, `url` with the request's query, `request`, `cookies` (the Cookie header's values by name) and `response`, whose `status` and `headers` every loader of the page shares, so a loader sets a header or a cookie with `response.headers.append("set-cookie", …)`. `notFound()` answers with the not-found page and status 404, in prerendering too, where a build leaves that entry out, and a redirect or `notFound()` keeps the headers set before it. Reading `request`, `cookies` or `response` while prerendering is an error that names the loader and `hk:render`.
- Endpoints. Each `app/api/**/*.server.ts` (or `.js`) file answers the matching path without a trailing slash, such as `app/api/todos/[id].server.ts` at `/api/todos/42` and `feed.xml.server.ts` at `/api/feed.xml`, with `[name]` and catch-all parameters. It exports `GET`, `POST`, `PUT`, `PATCH` or `DELETE`, each `(request, { params })` returning a `Response`. `HEAD` answers with `GET`'s headers unless the file exports it, a method the file doesn't export answers 405 with `Allow`, and two files at one path are an error. `Application.endpoints` lists them, and the `EndpointHandler`, `EndpointContext`, `EndpointModule` and `EndpointRoute` types describe them.
- Middleware. `app/middleware.server.ts` (or `.js`) exports a default `(request, next)` that runs before every page, page payload and endpoint, and before missing paths. It returns a `Response`: its own, such as `Response.redirect(…)` or a 401, before any loader runs, or `next()`'s, whose headers and cookies it may set. `next(path or URL)` answers as that path would, a rewrite, and `next(request)` answers a changed request, such as one with a header for loaders to read. For a page's payload it sees the page's own URL. Files are served without it. `Application.middleware` names the file, and the `Middleware` type describes it.
- A failing endpoint or middleware answers with `app/error.html` as a failing page does, in `application.fetch` and under `htmlkit start`. When pages render on request, or there are endpoints or middleware, the build includes the error page in its server, which renders it through its layouts for a failed request; a static build has no error page. A link to a server-rendered page or an endpoint passes the build's link check.
- `setRenderWorkers(count)` and `closeRenderWorkers()` from `@nextwebwg/html-next/server` set the size of `renderComponents`' worker pool and end its workers. HTMLKit takes the size as `--render-workers` on every command and `renderWorkers` in `startApplication`, and `@nextwebwg/htmlkit/server` re-exports `setRenderWorkers` for Deno and Bun entries.
- `pnpm --filter @nextwebwg/htmlkit measure:server` builds a small site and reports `htmlkit start`'s throughput and latency for a prerendered page, a server-rendered page and an endpoint.
- The HTMLKit guide has "Endpoints and middleware" and "Deployment" pages: static hosts, prerendered and server pages, the Node server and its container recipe, Deno and Bun. "Loading data" documents the request API, and "Configuration" has a command-line reference.
- Head declarations, as the [proposal's head declarations section](https://nextwebwg.org/declarative-components/components#head-declarations) defines them: a definition declares `<title>`, `<meta name>` or `<meta property>`, `<link>` with a resource-hint, metadata or annotation `rel`, and `<script type="application/ld+json">` in `<defs>`, and the live runtime adds them to `document.head` while an instance is connected and removes them when it disconnects. A title takes inline text expressions, a `<meta>` binds `from:content`, a `<link>` binds `from:href`, and a JSON-LD block is literal JSON, copied unchanged, or binds its whole value with `from:value`, written as JSON with every `<` as `<` and left out for `null`. Every managed element carries `data-component-head`. A title, a canonical link and each meta name or property go to the deepest connected component, then the latest at one depth; a component's repeated metas are one list, and a sub-property such as `og:image:width` stays with its own component's `og:image`. Other links and JSON-LD blocks share one element per key while any contributor is connected. The document's own elements are set aside unchanged while a component replaces them, and put back as the same nodes. A mutation batch, such as a router replacing a page, reconciles the head once, so no intermediate title appears; inside a view transition it reconciles in the transition's update. The definition carries `head`, and its declared scripts are its `scripts` and its contract's `scripts`. A test holds the behavior in Chromium, Firefox and WebKit, with and without a `component-src` list.
- Page-wide head entries: canonical, `alternate`, `icon` and `manifest` links, the `robots`, `referrer`, `viewport`, `color-scheme`, `theme-color` and `component-src` metas, and `og:url`, apply only from an application component. A component reached through a bare specifier, from an unlisted source, or from another imported component is imported: its graph node has `imported: true`, and its definition leaves those entries out with an `HL011` warning. The document's first `<meta name="component-src">` lists, as a CSP source list with `'self'` always included, the other sources whose components are the application's own, and the live loader accepts a cross-origin component root it lists, with that source's URL prefix as its approved root. A second list warns `HL012`, and a component's own is ignored with `HC028`.
- A definition rejects `<meta http-equiv>`, `<meta charset>`, `<base>`, `<link rel="stylesheet">`, `<link rel="import">`, other `rel` keywords, inline executable scripts, import maps and other script types, `async` and `defer` on a declared script, the `blocking` and `nonce` attributes, event-handler attributes, and attributes HTML does not define for the element, with `HC025`. A JSON-LD block that is not valid JSON, or has both literal content and `from:value`, is `HC026`, and two titles, two canonical links or two links with one `rel` and `href` are `HC027`.
- Declared scripts, as the [proposal's declared scripts section](https://nextwebwg.org/declarative-components/components#declared-scripts) defines them: `<script name src loading>` in `<defs>` makes the live runtime insert one ordinary `<script>` into `document.head` for each resolved URL and type, marked `data-component-head` and never removed. `loading="eager"`, the default, inserts it when an instance connects, `lazy` when the instance's root comes within 1,250 px of the viewport, and `manual` when the controller calls `load()`. `type="module"`, `integrity`, `crossorigin`, `referrerpolicy` and `fetchpriority` are copied onto it, and the nonce of the `<link rel="component">` or inline `<template component>` that imported the definition goes on it. A URL-like `src` resolves against the definition and a bare one through the document's import map. An authored `<script>` with the same URL and type is used instead of inserting another. `$name.pending`, `.ok` and `.error` read the script's status, and `host.scripts.name` adds `ready`, which settles once with the script, and `load()`. `on:load` and `on:error` run their handler once per connection after the script settles, never while disconnected. A declaration that disagrees with the first on `integrity`, `crossorigin` or `referrerpolicy` fails for its instance with a `TypeError` and `HR011`, and an unmapped bare `src` with `HR012`.
- `renderComponents` takes the application document's own head as `head` and returns `head`: those elements with the rendered components' head declarations reconciled into them, each family of set-aside elements in a `<template data-component-head="set-aside">` after its marked elements, and a `<link rel="preload" as="script">`, or `modulepreload` for a module, for each eager declared script no authored script provides. It writes nothing for `lazy` and `manual` scripts and no executing `<script>`. Hydration adopts the marked elements, holds the set-aside ones to restore as the same nodes, keeps the preload links, and inserts each eager script once. A test holds the scripts and hydration in Chromium, Firefox and WebKit, counting each script's runs.
- Compiled Vanilla output and converted Vue, React and Svelte components carry head declarations and declared scripts, sharing the live runtime's head manager on the document: the same marker, keys, precedence, reconciliation and script sharing. A compiled component imports `manageHead`, and `manageScripts` for declared scripts, from `generated-runtime`, and a converted one imports its target's `head` helper (`vue/head.ts`, `react/head.ts`, `svelte/head.svelte.ts`) and calls `useHead` and `useScripts`; only components that declare head content import it. A named script's status is the component's own state, `$name` in its markup and `host.scripts.name` in its controller, and `on:load` and `on:error` call its handlers once per connection. A test holds the head, script and hydration scenarios in Chromium, Firefox and WebKit for every target.
- Server rendering of converted components writes the head. Each helper exports `createHeadCollector()` and `writeCollectedHead(document, collector)`: Vue collects through the render context, `renderToString(app, { [HEAD_CONTEXT]: collector })`, Svelte through `render(App, { context: new Map([[HEAD_CONTEXT, collector]]) })`, and React through `collectHead(collector, () => renderToString(<App />))`. `writeCollectedHead` reconciles what the render collected into a document holding the application's own head, as `renderComponents` does, with set-aside templates and preload links for eager scripts, and hydration adopts it. The server has no document tree, so it orders contributions by how many head-declaring components enclose each one, then render order.
- The Vite plugin treats the components of an installed source package as imported, so their page-wide head entries are left out, and its build manifest lists a component's `head` and `scripts` capabilities. `loadNodeComponents` takes `isApplicationURL` for the same choice.
- `pnpm measure:runtime` reports compiled head fixtures, each the one before plus a feature, with enforced ceilings: `head-none`, a page with no head declarations (10,141 B gzip); `head-static`, a title and two metas (+1,996 B); `head-json`, bound JSON-LD (+146 B); and `head-script`, a lazy declared script (+1,990 B). A compiled or converted component imports only what its declarations use: the head manager for titles, metadata, links and JSON-LD, JSON-LD serialization for a bound block, and the script entries for declared scripts. The `component-src` list is read only by the live loader.
- The usage guide has an "Add to the document head" section.

### Changed

- A component resource's top level holds component carriers, component links, and build metadata: a `<meta name content>` whose name has a colon, such as `app:page`. Any other `<title>`, `<meta>` or `<link>` there is `HT009`; a component's head content is its head declarations.

- `renderComponents` renders in a pool of long-lived workers, one per available CPU up to 8, each rendering one request at a time and the rest queued. Each render has its own JSDOM window and document, which the worker closes after it, its own component registry and instances, browser globals pointed at its window and restored afterwards, and its own structured-clone copies of the definitions and state; a worker keeps only its loaded modules and their static tables. A worker that fails or exits rejects the render it was doing and the next render starts a new one, and an idle worker doesn't keep the process alive. A render in a warm worker takes milliseconds; starting a worker and importing jsdom, 0.4 to 0.9 s, happens once per worker. The request-isolation test renders conflicting definitions of one tag and conflicting state concurrently and in sequence, on one worker and on three.
- HTMLKit renders each page in one `renderComponents` call: the layers, then each layer's head bindings as a component of its own with that layer's props. The page's markup is exactly as it renders alone. With the pool, a server-rendered page with a layout answers about 1,000 requests a second at a 14 ms median (6 a second at 2.5 s with a worker per call), on the same loaded machine, and building HTMLKit's examples and docs proof takes 3.2 s instead of 25.3 s, with the same pages and payloads.
- `application.fetch` and the development server pass the whole request: its method, headers, query and body. A page path without its trailing slash redirects with its query kept, as in `/items/one?x` to `/items/one/?x`, before any loader runs.
- Client navigation fetches a page's payload with the link's query, as `payload.json?page=2`, and treats a change of query as a change of page.
- `RenderedPage.status` is a `number`, since a server-rendered page's loaders set it.
- `htmlkit preview` never serves `_htmlkit/server/`.

### Fixed

- A symbolic link in an HTMLKit page folder that would be a page, such as `docs/page.md` linking to `../other/page.md`, or a page folder, is an error that names it, as a symbolic link in `public/` is. Links whose names start with `_` or `.`, and links to files that aren't pages, stay as they are. To serve pages kept elsewhere, add their folder to the `pages` option.
- The HTMLKit documentation proof links the guide's index page at `/guide/` and gives a heading with a trailing `{#name}` that id, as the guide's site does.
- An `hk:alias` of a dynamic page marks its page's own URL, with the alias's parameters, current in navigation.
- Templates keep whitespace-only text as authored, as the [proposal's whitespace section](https://nextwebwg.org/declarative-components/templating#whitespace-mixed-content) defines: `<strong>Package:</strong> <code>x</code>` and `<em>a</em>` on one line with `<em>b</em>` on the next render with their spaces in live loading, SSR and hydration, HTMLKit pages and compiled output. Before, the template parser dropped every whitespace-only text node outside `<pre>`, so they rendered as `Package:x` and `ab`. CSS collapses the kept text as it does in a hand-written page, and `white-space: pre` keeps it. Text that only a comment separates is one text node, as it renders. The parser drops whitespace-only text only where a browser never renders it: among the children of `<table>`, `<thead>`, `<tbody>`, `<tfoot>`, `<tr>` and `<colgroup>`, among SVG container children such as `<defs>` and `<g>`, between a `$match`'s arms, and beside a `$value`, `$html` or `.textContent` binding, which replaces the element's children. A slot whose fallback is only whitespace renders that whitespace when nothing is projected, and generated docs list it as optional. Compiled output grows with the whitespace it keeps; the keyed benchmark entry by 47 B gzip.
- Converted Vue, React and Svelte components keep a space wherever whitespace separates inline content, in the form each host keeps: `{{ ' ' }}` in Vue templates, `{" "}` in JSX where a line break would drop it, and a space in Svelte markup, or `{" "}` at the edge of an `{#if}` block. Whitespace at an element's edges, beside a block-level element and among a `<select>`'s options is left for the host to condense. Svelte markup breaks lines at those spaces.
- The Vue components `assembleComponentPackage` and `html-next build` write type an invocation's literal props by the invoked component's contract, as the converter does: `<x-child flag count="3">` is `<XChild :flag="true" :count="3" />`, which vue-tsc accepts, where it was `flag=""`. Assembly reads every package source before it generates, so a component in a file that sorts before the one it invokes is typed too, and a projected slot takes its props from the receiving component's slot contract.

## 1.0.0-alpha.53

### Added

- Requests, as the [proposal's requests section](https://nextwebwg.org/declarative-components/javascript#requests) defines them: behavior a component asks its consumer for. A definition declares `<request name type returns>` in `<defs>`, with `<prop>` children for the detail and a `<returns type>` child for the answer in expanded form, and the contract lists it under `requests`. Its detail and answer may be `unknown` or `event` at the top level, an omitted `type` is `null` and an omitted `returns` is `unknown`. A controller asks with `host.request(name, detail, { signal, progress })`, which resolves to the answer, or `null` when nobody answers. `host.request` is present on the host of a component that declares at least one request, in the live runtime, compiled output and converted components alike, so calling it elsewhere is a `TypeError`. The detail is checked against `type` and the answer against `returns`; `null` always answers, and a mismatch or an undeclared name rejects with a `TypeError` and warns `HR007`. The request is a `RequestEvent` that bubbles from the component's root, and the nearest listener answers with `respondWith(value or promise)`, reports progress with `progress(loaded, total)`, and receives a `signal` that aborts with the asker's signal or when the asking component disconnects, which also drops a late answer. A request from inside a component whose controller has not yet run its synchronous body waits for it. An unanswered request is remembered; a page script announces a late responder with a bubbling `responder` event, or with `respond(target, name, fn)` exported from `@nextwebwg/html-next`, `/runtime` and `/browser`, and one document listener relays it, as a non-bubbling `responder` event, to each component inside the announcing element whose request went unanswered. A later `host.on(name, …)` relays the same way without an announcement, and `host.on("responder", …)` hears only that relay. The live runtime, compiled Vanilla output and converted Vue, React and Svelte components share these requests through the document, so any of them answers any other's. The build manifest lists a component with requests under the `request` capability, generated docs list its requests, and compiled `.d.ts` files type each one's event as `RequestEvent<Detail, Answer>`.
- Converted Vue, React and Svelte components accept a function prop for each request, named in camelCase (`mentionQuery`), with `(detail, { signal, progress })`, and its event form: Vue's `@mention-query`, React's `onMentionQuery` and Svelte's `onmention-query`. The host listens before the controller runs and reads the prop when a request arrives, so a new function answers the next request, and a prop or listener set later relays to the unanswered requests. The generated types give each prop the request's detail and answer types. A component that declares requests imports the generated `requests.ts`, and the request's checks use the props helper's typed-value check.
- The usage guide shows how a component asks its consumer: a mention lookup that aborts the query before it, an upload that reports progress, and late responders. A test holds the behavior in Chromium, Firefox and WebKit, in the browser runtime, compiled Vanilla output and converted Vue, React and Svelte components.

### Changed

- A definition that names an `<event>` or a `<request>` `responder`, the host event for late responders, or declares an event and a request with the same name, fails a build (`HC010`, `HC020`); the live parser warns and ignores the declaration. A request whose camelCase name equals a declared prop's fails a build (`HC011`), because a framework component takes the request's function prop under that name.
- Only a compiled or converted component that declares a request bundles the request steps. A compiled one checks each request's detail and answer with code written for their declared types, which accepts exactly what the live runtime accepts: one request adds 1.2 KB gzip to a compiled controller component. Another compiled host carries only `host.on`'s relay of a late responder, a call that does nothing until a component on the page asks (6 to 18 B gzip). The live browser bundle grows by 1.9 KB gzip.

### Removed

- The HTMLKit `folder(dir, { watch })` plugin hook is removed, with its `FolderMetadata` and `FolderContext` types. A folder takes its label and order from its index page's `hk:label` and `hk:order`, and a route group takes its label from its parentheses and its order from its number-and-dot prefix. `page.watch(file)` and `Application.watchFiles` remain for page compilers.

## 1.0.0-alpha.52

### Added

- HTMLKit plugins label and order folders. A plugin's `folder(dir, { watch })` hook runs for each folder and route group folder in a page directory, with its absolute path, and returns `{ label, order }`, such as from a `_category.json` inside it. `label` labels the folder in `navigationTree()`, in place of its name or a group's parentheses, after its index page's `hk:label` and before that page's `<title>`. `order`, a whole number, takes the place of the folder's number-and-dot prefix in `navigation()`, `navigationTree()` and `pager()`, after `hk:order` on its index page. For each field, the earliest plugin that returns one wins. The package exports the `FolderMetadata` and `FolderContext` types.
- HTMLKit plugins declare the files a page or folder depends on. `page.watch(file)` in a page compiler, and `watch(file)` in `folder()`, add a file to what `htmlkit dev` watches, inside the project root or outside it, so editing it recompiles the pages and reloads open pages. `Application.watchFiles` lists them.
- `pnpm --filter @nextwebwg/htmlkit measure:navigation` builds an 81-page site with a `<hk-nav>` of its `navigationTree()` and reports one page's document, sidebar and JavaScript bytes.
- The usage guide shows how a component contains a wrapped component's events: its controller listens on its own root in the capture phase, calls `stopImmediatePropagation()`, and dispatches its own event. A test holds the pattern in Chromium, Firefox and WebKit, in the browser runtime and in converted Vue, React and Svelte components.

### Changed

- `<hk-nav>` renders the first three levels of its items inline and each deeper level as an `<hk-nav-items>`, so a page carries a tree up to three levels deep once in `<hk-nav>`'s props. On the 81-page measurement site, a page is 155 KB (5.6 KB gzip) instead of 472 KB (15.8 KB gzip), its sidebar 78 KB (2.7 KB gzip) instead of 377 KB (11.9 KB gzip), and its JavaScript 88 KB (26.4 KB gzip) instead of 76 KB (25.6 KB gzip). Client navigation updates `current` and `open` at every level.
- Server rendering writes each component's hydration record with plain data as JSON. An array or object holding only strings, numbers, booleans, null, and arrays and objects of the same, none of which occurs elsewhere in the record, is written as itself, and other values keep their tagged form. A record of an 81-page navigation tree, as a prop input and its accepted value, is 26 KB instead of 46 KB, encodes in about 110 µs instead of 245 µs, and decodes in about 45 µs instead of 340 µs.
- Component styles select state with `:state()`, as the [Style Scoping](https://nextwebwg.org/declarative-components/styling#state) chapter now defines: `:host(:state(open))` replaces `:host-state([open])`, and `:host(:state(tone=warm))` tests a value. A value follows attribute-selector rules: an identifier is written as is, and anything else, such as `"2"` or `"cool blue"`, is quoted. Tests combine by repetition, `:host([size=sm]:state(open):state(tone=warm))`, and a malformed argument is an `HY002` error. `:host-state()` is an `HY005` error that names its replacement. `:state()` outside `:host()`, or with `of` naming another component, is not supported yet and is an `HY006` error. The live runtime, the compiled Vanilla build, and converted Vue, React and Svelte components write the same `data-<tag>-state` tokens as before.
- A component root records each explicit prop as `data-<tag>-prop-<name>`, such as `data-x-figure-prop-placement="end"`, in place of `data-<name>`. The live runtime, server rendering, compiled Vanilla output and converted Vue, React and Svelte components write the same attribute, and hydration reads it. An authored `data-*` attribute on the root, from the template or passed through by a consumer, keeps its own value, and a page selector such as `[data-placement="end"] .caption` no longer matches inside a component whose `placement` prop is `end`. A template that binds `from:data-<name>="$name"` writes that attribute as its own binding.
- Converted Vue components scope their styles as the live runtime does, with the live runtime's selectors and specificity. The styles sit in a native scope rooted at the root's tag class and bounded by every converted component's root, which carries `data-hn`. In a component with slots, the component's own markup, sanitized `$html` markup included, carries `data-hn-<tag>`; each selector's subject tests it in `:where()`, which adds no specificity, and `:slotted()` selects the content that lacks it. A component without slots emits the live runtime's selectors as they are. A rule that holds nested rules applies its own declarations in place, at its own specificity. The styles stay `<style scoped>`, with each selector in `:global()`, so Vite still leaves an unused component's styles out of a build. A Vue component that is not converted carries no `data-hn`, so its markup inside projected content is projected content to `:slotted()`, as plain markup is in the live runtime. `pnpm measure:vue-scoping` measures the selectors' style-recalc cost and the attributes' mount cost in Chromium, Firefox and WebKit.

### Fixed

- `HC021` names the page or layout whose loader returned a prop that fails its declared type, as in `` HC021: Prop `crumbs` of <trail-shell> does not satisfy its declared type ``, when the component also has head metadata, such as a layout with a closed-object `crumbs` prop rendering breadcrumbs that carry a `group` field.
- In converted Vue and Svelte components, a component selected by its tag has the live runtime's specificity, a type selector's, alone or in `:host:is(…)`: the converter emits `x-card` as `:is(x-card, :where(.x-card))`, the counterpart of the live runtime's `:is(x-card, :where([data-component~="x-card"]))`.
- In converted Vue components, `:slotted()` stops at the root of a converted component inside projected content, as in the live runtime.
- In converted Vue components, `host.refs` holds the native root of a component that a `$ref` names, as the live runtime's does, for a single ref and for each item of an iterated one. It held the component's Vue instance, and reading an iterated component ref threw.
- In converted Vue components, a literal prop on a component invocation passes the value the live runtime parses from it: a bare boolean attribute such as `<x-toolbar floating>` passes `:floating="true"`, `docked="false"` passes `false` and `count="3"` passes `3`, so the generated prop types check. A string prop stays a plain attribute. React and Svelte output already passed these values.
- In converted Vue components, an omitted list prop with no default iterates as nothing, as in the live runtime: `<li $each="item of $items" $key="$item.id">` renders no rows, and the generated component type-checks.
- In converted Vue components, a component whose root is another component runs its controller: `host.root`, `host.dispatch`, connection, `on:connect` and root focus use the root element. The controller failed to connect.

## 1.0.0-alpha.51

### Added

- HTMLKit route groups. A folder named in parentheses, such as `app/pages/docs/01.(Getting started)/`, groups its pages, and their URLs skip the folder: `01.intro.html` inside it serves `/docs/intro/`. The text inside the parentheses is the group's label, and a number-and-dot prefix orders the group among its neighbours in navigation. A group's `_layout.html` and `_layout.server.ts` wrap its pages like any folder's. Each navigation item in a group carries the innermost group's label as `group`, `<hk-nav>` shows each label as a `<li data-group>` before the group's first link, and each `ApplicationRoute` lists its `groups` (label, order and depth), outermost first. `<hk-nav>`, `<hk-breadcrumbs>` and `<hk-pager>` accept items with the optional `group` field.
- HTMLKit catch-all routes. `[...name]` matches one or more URL segments and `[[...name]]` any number, including none, and the parameter is the list of segments, as in `{ path: ['a', 'b'] }`; a catch-all is the last segment of its route. `entries()` lists catch-all pages as lists of segments for static builds. Where several routes match a URL, the first differing segment decides: a literal precedes `[name]`, which precedes `[...name]`, which precedes `[[...name]]`. The `RouteParam` type describes a parameter value.
- HTMLKit redirects. The `redirects` option maps old application paths to an application path or an `http(s)` URL, such as `{ '/start/': '/guide/' }`, and a loader's `redirect(location, status)` ends loading with a redirect, 303 unless it passes 301, 302, 307 or 308. The development server and `application.fetch` answer with the status and a `Location` header (308 for the option, with or without the trailing slash), and `render()` returns the status and `location`. A static build writes a redirect page at each old URL, with a meta refresh, a canonical link and a plain link to the new URL. The manifest's `redirects` lists each one's `from`, `to` and `status`, typed as `ManifestRedirect`, and a redirect from a page's own URL is an error that names the page.
- HTMLKit exports `loadConfig(root)`, which loads `htmlkit.config.ts` or `.js` as the CLI does and returns its options, or `{}` without a file, so a command that wraps HTMLKit can add its own plugins to a site's config.
- A page's `<meta name="hk:order" content="3">` sets its place in navigation as a number-and-dot file prefix does, in place of the file's own prefix. It orders a page among its folder's pages, and on a folder's index page it orders the folder, with all its pages, among its neighbours, in place of the folder's own prefix. On the site's home page it is an error.
- The `layouts` option names layouts beside `app/layouts/`, such as `{ home: { component, server: { load } } }`, for `hk:layout`, `layout`, `layoutDefaults` and a `pages` entry's `layout`. Each entry keeps its own loader, a `default` entry wraps every page, and a plugin's `config()` can return `layouts` too. A name resolves to the site's own `layouts` entry, then its `app/layouts/<name>.html`, then plugins' entries, earliest plugin first, so a site replaces a plugin's layout with a file of the same name.
- A loader's context has `propNames`, the props its page or layout component declares, so a loader with more data returns exactly the props its component accepts.
- HTMLKit navigation trees. `navigationTree(query)`, on the loader context and the application, returns `navigation()`'s pages in the same order, nested by folder and route group. Each `NavigationNode` has `label`, `current`, `open` (the node or a node inside it is the current page), `depth`, `order` and `children`, plus `href` and `pageName` for a page; a folder with an index page is that page's node, labelled by its `hk:label`, then its static `<title>`, then the folder name, and a group's label is its parentheses. `<hk-nav>` renders a tree as nested lists with each folder and group in a `<details>` element, open when it holds the current page, and renders `navigation()`'s flat list as before. `ApplicationRoute.title` carries the page's static `<title>`.

### Changed

- A layout name with neither an `app/layouts/<name>.html` file nor a `layouts` entry is an error that names the page and the expected file.
- `<hk-nav>`, `<hk-breadcrumbs>` and `<hk-pager>` declare their items with an open object type, which ends in `...`, and the navigation guide shows layouts the same declaration, so items keep passing through as they gain fields.
- `HC021` names the prop, the component and the type of the value it received, as in `` HC021: Prop `count` of <x-counter> does not satisfy its declared type `number`: it received a string. `` `serializePropTarget(prop, value, name, component)` takes the prop's name and the component's tag for the message, and HTMLKit passes both for the props a page or layout loader returns.

### Fixed

- In compiled components, a `$match` arm inside a `$each` row reads the row's item, so each row renders, hydrates and updates with the arm its own item selects, as in the live runtime and server rendering. `<li $each="item of $items"><template $match><a $when="$item.href">…</a><span $else>…</span></template></li>` keeps the server's `<a>` and `<span>` rows through hydration. `$if`, `$with` and nested `$each` in a row read the row's item in the same way.
- A `404` page at the top of a `pages` folder served at a prefix other than `/`, such as `/v/one/`, is no route: the site's not-found page answers that prefix's missing paths, and the folder's copy at `/` is the not-found page, through that folder's layout.
- Server rendering renders a component in a list row with list or object props, such as one that renders itself for nested items. Rendering repeats its update and lowering passes until a pass lowers no further component, so the row's component takes its props and renders its content.
- A compiled Vanilla component that invokes itself compiles to one module that calls its own factory.
- In converted Vue components, every `:host` rule has the live runtime's specificity: `:host`, `:host(…)`, and either one under an ancestor selector or with a pseudo-element. The converter emits the root as `:scope:where(:scope)`, which Vue's scoped styles turn into `:scope:where([data-v-…]:scope)`, the counterpart of the live runtime's `:scope:where([data-component~="…"])`, and puts the rule's other tests and ancestor context in an `:is()` after it, so `.wide :host(.on)` is `:scope:where(:scope):is(.wide .on)`. A consumer rule more specific than a component's `:host` rule applies to the root in converted Vue components as it does in the live runtime.

## 1.0.0-alpha.50

### Added

- A component's native root takes `on:connect` and `on:disconnect`. Each names a handler that runs every time the component connects to, or disconnects from, a document, again after a reconnect, as a controller's `host.on("connect")` and `host.on("disconnect")` do; a handler that reads `$$event` gets an `Event` of that type. The live runtime, compiled Vanilla output and converted Vue, React and Svelte components run them, and server rendering never does. On any other element, on a delegated or `$match` root, or with modifiers, the bindings are an `HT010` error.

### Changed

- The converter README says what converted Vue components emit: each declared event as the same `CustomEvent<T>` dispatched on the root, plus `update:<prop>` for `v-model:<prop>`.

### Fixed

- In converted Vue components, a `:host` or `:host(…)` rule under an ancestor selector, such as `.wide :host` or `.wide :host::after`, matches the component root and its pseudo-elements, as in the live runtime and the compiled Vanilla build. The converter emits the ancestor test on the root, `:scope:not(:not(:is(.wide *)))`, with the same specificity, so Vue's scoped styles put the scope attribute on the root rather than on the ancestor.

## 1.0.0-alpha.49

### Added

- HTMLKit nests layouts from the page tree. A folder's `_layout.html` wraps every page in that folder and below it, inside its parent folders' layouts, with an optional `_layout.server.ts` loader; loaders run from the outside in and pass `data` on as `parent`. The layout a page selects (`hk:layout`, a `pages` entry's `layout`, `layoutDefaults`, the `layout` option, or `app/layouts/default.html`) stays outermost, with the folder layouts inside it, and `none` or `false` renders the page with no layouts. Client navigation between pages that share folder layouts keeps them, with their state and controllers.
- HTMLKit plugins can run build steps. `buildStart({ command, root, base })` runs before HTMLKit reads any page, once per `htmlkit build` and once when `htmlkit dev` starts, so a generator's pages and data are part of the site. `buildEnd({ root, base, outDir, routes, pages, writeFile })` runs after the build writes every page, asset and the manifest to its staging directory, before the output replaces `outDir`. `writeFile(path, contents)` adds a file such as a sitemap or search index and refuses a path outside the output, in `_htmlkit/`, or at an existing file. A hook that throws fails the build with an error naming the plugin and hook, and the previous output stays in place.
- `_htmlkit/manifest.json` is a documented, versioned format (`version: 1`, `base`, `routes`, and each page's `pathname`, `pageName`, `browserModule` and `chunks`), described in the configuration guide. `readManifest(outDir)` reads it, refusing an unknown version, and the package exports its `BuildManifest` and `ManifestPage` types, with `BuildStartContext` and `BuildEndContext`.

## 1.0.0-alpha.48

### Added

- HTMLKit renders `app/pages/404.html` for every URL that matches no page, through its layouts and with status 404, in development, `preview`, and `application.fetch`, and `htmlkit build` writes it to `404.html`. It is not a route: `/404/` is not served, listed in navigation, or included in the manifest. `Application.notFound` exposes it. Without the file, the built-in "Page not found" page is unchanged.

### Changed

- The HTMLKit guide corrects four points. The `/about` → `/about/` redirect happens in development, `preview`, and `application.fetch`, but not on a static host. `preview` takes its base path from the build. A page's head tag replaces the layout's tag with the same identity, rather than every `<meta>`. Under HTMLKit, a component using `transitions` fails to build (`HT024`), because HTMLKit doesn't enable extensions yet. It also states the default port and flag precedence.

## 1.0.0-alpha.47

### Changed

- HTMLKit pages ship their components compiled to direct DOM code instead of the live runtime and serialized definitions. Each page's module imports only its compiled components and the `generated-runtime` helpers they use, and pages share the modules of the components they have in common. The first page's components adopt the server-rendered DOM in place, so what a reader typed before startup, focus and selection survive, then controllers connect and reads start. Client navigation renders each payload's layers with the components' factories, with the same markup as a document load, keeps shared layouts with their state and controllers, and adopts the HTML fallback in place. On HTMLKit's examples, each page ships 19.0 to 26.7 KB of gzip JavaScript instead of 49.7 to 53.8 KB (`pnpm --filter @nextwebwg/htmlkit measure:delivery`).

### Added

- `@nextwebwg/html-next/generated-runtime` exports `replaceProjectedNode`, `adoptRenderedProps` and `generatedHost` for compiled roots, as the live runtime's `replaceProjectedNode`, `adoptRenderedProps` and `getComponentHost` serve live ones. `adoptRenderedProps` takes the new rendering's root from a factory or from server HTML.

### Fixed

- A compiled component renders what changed between its construction and its first connection, such as a list of objects its parent binds to it, which reaches it after construction. It rendered nothing for those changes until the next one.

## 1.0.0-alpha.46

### Changed

- `@nextwebwg/html-next` depends on jsdom 30.1.2 (was 30.0.1) for server rendering and @dprint/formatter 0.6 (was 0.5) for formatting generated components.

### Fixed

- A DOM node in state, such as an event's `target`, an element from `$ref`, or a node held in data, is stored and read as it is in the live runtime and compiled components, as native events already are. It was wrapped in a reactive proxy, and reading a native property through it (`$$event.target.textContent`) threw in browsers, which reject a proxy as a native getter's receiver.

## 1.0.0-alpha.45

### Fixed

- A handler `<set>` whose value is a number that is not finite is an invalid result in the live runtime and compiled components, as in Vue, React and Svelte conversion: the state keeps its value and nothing warns. `<set name="count" expr:value="$$event.target.valueAsNumber">` on an emptied `<input type=number>` previously warned `` HR007: State `count` does not satisfy its declared type. ``, which remains the warning for a value of the wrong type.

## 1.0.0-alpha.44

### Changed

- Converted Svelte components carry their styles in their own `<style>`, scoped by classes rather than `data-component`, as converted Vue components are: a styled component's root carries its tag as a class, the `@scope` root, and each component its template invokes carries its own, the scope's limit. Each selector is `:global()`, so Svelte keeps rules for markup it cannot see, such as sanitized HTML. In a component with slots, Svelte's hash class tells the component's own markup from content a consumer projects: ordinary selectors require it, and `:slotted()` selectors require its absence. Imported stylesheets join each component's `<style>`, so the converter no longer writes a `.css` file beside each Svelte component or a shared `svelte/shared-components.css`. A controller's `host.slots` finds its projected nodes without `data-component`.
- The quick-start guide is shorter. `counter.html` is followed directly by the component each framework generates, with one line and a setup link per framework, so switching frameworks changes the code right under the switch. The paragraphs between the source and the output and the separate "Use what you built" section are removed.

## 1.0.0-alpha.43

### Changed

- Vue, React and Svelte conversion write a handler's `<set>` as one plain statement whenever the converter proves its value satisfies the state's declared type, with no runtime check: a literal, a negation into a `boolean` state, a copy of a same-typed state, a `number` state stepped by a number literal, an `integer` state stepped by a safe integer, and any write to an untyped state. The quick-start counter's `$count + 1` is `count.value = decimalAdd(count.value, 1)`, `setCount((count) => decimalAdd(count, 1))` and `count = decimalAdd(count, 1)`; an `integer` counter is `count.value++`, `setCount((count) => count + 1)` and `count++`. A stepped state must never be absent, so no controller and no unproven write may write it. Any other write is one call to the shared `write` helper, `write(total, label.value, isNumber, 'writes.html', 'wrong', 'total')`, which replaces `acceptsWrite` and its temporary variable. The converted conformance corpus has 2 checked writes per framework instead of 9 or 10, and is 0.9 to 2.0% smaller gzipped.

### Fixed

- A converted handler write of the wrong type warns as the live runtime does, `` writes.html: HR007: State `total` does not satisfy its declared type. ``, once per authored write: per file, handler and state path. Converted components previously shared one warning across files that used the same handler and state names.
- A converted handler write of a number that is not finite is an invalid result, as in the live runtime: the state keeps its value and nothing warns.
- React conversion accepts any value written to an untyped state, as the live runtime and the other frameworks do. It previously refused a value of another kind than the state's initial value.

## 1.0.0-alpha.42

### Breaking

- Number arithmetic in expressions is decimal to the operands' precision, as the proposal now specifies. `+`, `-` and `%` give the exact decimal result at the larger operand's decimal places, and `*` at the sum of both, so `1.1 + 0.1` is `1.2`, `0.1 + 0.2` is `0.3`, `0.1 * 0.2` is `0.02` and `0.3 % 0.1` is `0`, where JavaScript gives `1.2000000000000002`, `0.30000000000000004`, `0.020000000000000004` and `0.09999999999999998`. A state stepped by `$level + 0.1` reaches exactly `9.9`. `/` keeps full double precision, whole numbers calculate as before, dimensions follow the same rule (`1.1px + 0.1px` is `1.2px`), and a result that would need more than 15 significant digits stays the double result. The live runtime, server rendering, compiled components, and Vue, React and Svelte conversion all calculate this way.

### Added

- `@nextwebwg/html-next` exports `add`, `subtract`, `multiply` and `divide`, the operations expressions use, so controller code can calculate what an expression would. They never throw: `divide(1, 0)` is `Infinity`, which a `number` declaration rejects. Compiled components import the ones their expressions use from `@nextwebwg/html-next/generated-runtime`, and none for arithmetic on whole numbers (integer literals and `integer` values). Converted components import them from their shared host module as `decimalAdd`, `decimalSubtract`, `decimalMultiply`, `decimalDivide` and `decimalRemainder`, so authored names such as an `add` handler keep their names. A compiled component that uses one operation grows by about 230 B gzip, and one that uses all of them by about 290 B; the live runtime grows by 0.3 KB gzip, and an application of every converted conformance component by about 300 B in each framework. Fractional arithmetic takes about 20 to 35 ns longer per operation; whole numbers take no longer.

### Changed

- CI selects changed packages and their transitive consumers, keeps pure shared-version changes from widening functional tests, separates Node and packed-consumer checks, and splits browser regressions into measured parallel batches. Routine checks target five minutes; the automatic verification and publication path has a fifteen-minute execution budget. Broad converter corpora, OS/Node compatibility matrices and rendering benchmarks run manually. npm publication waits for CI to pass on the exact main commit and skips already-published releases.

## 1.0.0-alpha.41

### Breaking

- HTMLKit metadata uses the `hk:` prefix: `hk:page`, `hk:layout`, `hk:label`, `hk:navigation`, and `hk:alias`. The old `htmlkit:` spelling is an error that names its replacement. Rendered layers have `hk-layer-N` ids, and the browser event is `hk:ready`.
- The navigation component is `<hk-nav>`, after the `<nav>` it renders, in `components/nav.html`. It and HTMLKit's other built-in components need no component link, and the `hk-` prefix is reserved for them.
- `@/` is the project root in component links, controllers, stylesheet imports, and loader imports. HTML Next's Node loader accepts an application `importMap`, as its browser loader does, and HTMLKit passes `@/` through it and to Vite.
- Ordering prefixes are a number and a dot, and always apply: `01.guide/02.install.html` routes to `/guide/install/` and orders navigation. The `routeOrdering` option is removed. A dash no longer marks an ordering prefix, so rename `01-guide` to `01.guide`; a name such as `2024-recap` keeps its URL.
- `$if`, `$with` and `$match` rebuild their content only when the decision changes, in the live runtime and compiled output alike. The decision is the `$if` result, the chosen `$match` arm, or the text of a dynamic slot name in the content. Any other change updates the content in place. Previously, any change to what the decision read rebuilt it. Under `<div $if="$count > 0"><input></div>`, changing `count` from 1 to 2 no longer replaces the `<input>`, so typed text, focus and selection survive. Nested components are no longer re-created. `$with` and `$match` aliases update in place. Compiled output also rebuilds a `$match` arm when a slot name inside it changes, as live does. React conversion keys nested `$match` arms, so switching between arms of the same shape renders the new arm afresh rather than reusing the old arm's elements.
- Attribute, class, style and text bindings, `$value` and `$html` write only a result that differs from what they last wrote, in the live runtime and compiled output alike. Previously the live runtime rewrote the same value whenever something the binding read changed, and compiled output did so for `$html` and for class toggles on an element that also binds `class`. An unchanged `$html` no longer replaces its content, so focus and selection inside it survive. Property bindings and bound control values still write each new result.
- A `<data>` read requests again only when one of its `from` parameters resolves to a different value. Previously any change to what a `from` parameter read restarted the request, even when the URL stayed the same. Reconnecting still requests.

### Added

- The optional `transitions` extension animates what `$if`, `$each`, and `$match` add, remove, and move. `$transition` takes a keyframes name (a built-in `fade`, `fly`, `scale`, or `blur`, or any `@keyframes`) with an optional duration, easing, and delay; leaving plays it in reverse. `$transition-name` gives an element an identity, so one element can morph into another. The Vite plugin builds it with `extensions: ["transitions"]`, and `html-next-check` with `--extension transitions`. Without the option the directives fail `HT024`; an unknown extension name fails `HN013`, and a malformed value `HT025`. The live runtime and Vue, React, and Svelte conversion warn and build without animation. Components that do not use the directives compile exactly as before; the shared support every compiled component bundles grows by 4 B gzip. See the new Transitions guide.
- Compiled components can hydrate server output. With `generateComponent(definition, { hydrate: true })`, a component's factory takes a server-rendered root as its third argument, `create<Name>(options, html, root)`, and binds that DOM in place instead of creating its own. Hydration restores the instance's props and state from `data-html-next-instance`, adopts conditions, list rows, slot ranges, fallbacks, scoped renderings and nested components where the server rendered them, and keeps control values, focus and selection edited before startup. Each root connects, and its controller runs, once the outermost hydration has finished, in document order. A block whose server markup does not match its template is created afresh in its place. Modules generated without the option are unchanged.
- The quick-start guide shows the Vue, React and Svelte component each adapter generates from its `counter.html`. `pnpm generate:quick-start` writes them, and `pnpm check:generated` fails when the guide shows output the converters no longer generate.

### Changed

- HTMLKit inlines an optional `app/head.js` as a classic script after each page's charset declaration and before its stylesheets, so it runs before first paint, for example to apply a saved color theme without a flash of the default one. Text that would end or nest the script (`<!--`, `<script`, `</script`) is rejected.
- HTMLKit applications serve pages through `application.fetch(request)`, which takes a native `Request` and returns a `Response` on Node, Deno 2.8+, and Bun. The development server uses it for every page, and CI runs it on Deno and Bun.
- The HTMLKit development server's component stylesheet links load again. Vite requests them with a `?direct` query that HTMLKit's virtual sources did not recognize, so they returned 404 and each dev page first painted without component CSS until its module injected the styles, fading any transitioned colors in.
- HTMLKit plugins add page formats. A plugin's `pages` compiler claims file extensions such as `.md` and turns each file into an HTML Next page resource; HTMLKit then routes, orders, watches, renders, and builds those pages like `.html` pages. While compiling, a page can resolve another page's URL with `page.href` and serve a referenced file with `page.asset`. A plugin's `config()` contributes options, including a layout whose loader is a module object and a `headScript` inlined before `app/head.js`.
- `pages` lists the page directories and the URL prefix each serves, defaulting to `app/pages` at `/`. One directory may serve several prefixes.
- Pages can set their navigation label (`hk:label`), stay out of navigation (`hk:navigation` with `content="hidden"`), and add alias routes (`hk:alias`). An alias never appears in navigation and marks its page's own entry current.
- HTMLKit's `css` option adds page-wide stylesheets to every page, such as `['@/styles/page.css']`, for rules like `html` and `body`. They load before the page is shown, in builds and in development.
- HTMLKit plugins compose with the site: page folders, stylesheets, and routes a plugin adds join the site's own instead of replacing them, and `app/pages` stays. A page folder can name its own `layout`, which its pages use unless they name one, so a plugin's layout no longer wraps the whole site. `optional: true` skips a folder that doesn't exist.
- HTMLKit has built-in `<hk-breadcrumbs>` and `<hk-pager>`, unstyled and accessible like `<hk-nav>` and needing no component link. Loaders get `breadcrumbs()`, the existing pages from the home page (or `from`) down to the current one, and `pager()`, the pages before and after it in navigation order.
- HTMLKit navigates between pages in place, as Nuxt does. After the first page hydrates, a link to another page under the base loads that page's browser module and its data payload, renders the page in the browser with the server's own steps, keeps every layout the two pages share with its DOM, state, and controller, and swaps the rest. A kept layout takes its loader's new props, so `<hk-nav>` marks the new page current. The title and head metadata follow the new page, and screen readers hear its title. It uses the Navigation API (Chrome 135, Firefox 147, Safari 26.2), so back and forward, scrolling, and focus behave as for document loads; older browsers and readers without JavaScript keep loading whole pages.
- Builds write each page's payload to `_htmlkit/pages/<route>/payload.json`, and `application.fetch` (so `htmlkit dev`) serves it from the same render: the head, and each layer's component, prop attributes, and loader state. Loader `data` stays private. A payload is about 0.5 KB gzip where the docs proof's HTML is 1.4 to 4.6 KB. A page whose payload is missing or fails, or that cannot render from it, loads from its static HTML, and one that cannot render in place at all (missing, failed, or redefining a component already on the page) loads as a document. `RenderedPage` gains `layers`, and the build manifest lists each page's shared `chunks`.
- The `prefetch` option chooses what links load before a click: `interaction` (the default) loads a page's payload and module when its link is hovered or focused for 80 ms or touched, and only shared chunks for links on screen; `visible` also loads payloads and modules for links on screen; `none` loads nothing. `data-hk-prefetch` on a link or an ancestor overrides it. Prefetching never runs a page's code. Other sites, other base paths, files, downloads, new tabs, modified clicks, same-page fragments, posted forms, and links inside `data-hk-reload` load normally. An author's `@view-transition { navigation: auto; }` animates client navigation too. The client and the runtime functions it uses add 4.4 KB gzip (10%) to the first page; `docs/client-navigation.md` records the design and measurements.
- HTML Next's `adoptRenderedProps(element, rendered)` applies the props a fresh server rendering recorded on a component root to a live instance a framework keeps, through the `updateComponentProps` channel, without resetting its state or DOM.
- HTML Next's `replaceProjectedNode(current, next)` replaces a node a live component projects into a slot, in the document and in the component's projection: the new node is marked for slotted styles, appears in `host.slots` and the rendered form, and is what the slot renders if it renders again. Replacing projected content with `replaceWith` left the component projecting the old node.
- HTMLKit names a page's shared-import stylesheet for its whole component graph. Pages under one layout shared a name, so a build linked every such page to the last page's styles, and development served whichever page rendered last.
- `buildApplication()`'s `browserInputs` lists only source files. It also listed HTMLKit's virtual component stylesheets, which a tool reading each input could not open.
- A parent that passes a child component the value it already has no longer re-runs the child's prop validity, or rewrites its `data-*` reflection, in the live runtime and compiled output alike. The `data-valid`, `data-invalid`, `data-user-invalid` and `aria-invalid` markers, and `data-*` prop reflections, are written only when they change. In the live runtime, a `$each` row keeps its `loop` record through list updates, and only the fields that change are written, so `$loop.index` readers no longer re-run when only the count changes.
- Vue, React and Svelte conversion follow the same rules for unchanged values. A `<data>` read requests again only when a `from` parameter changes; React previously also requested when only an `expr` parameter changed, and Vue and Svelte whenever a `from` parameter's inputs changed. In React, a computed value that recomputes to the same result no longer reruns the effects that read it. In Vue and Svelte, an effect that reads one prop no longer reruns when another prop changes. Writing a value read from `host.state` back to it is no change. Svelte attribute and style bindings write only a changed result.
- React conversion tracks what a controller reads from `host.state` path by path: `items.push(…)` or `items[1].name = …` no longer reruns an effect that read only `items[0].name`, while assigning a new list still does. A controller's `host.computed` notifies only when its value changes. Converted React inputs and textareas skip renders that change none of their props, so React no longer rewrites their `name`, `type` or default on every update, and bound controls take their authored defaults while mounting. In every converter, bound controls, select options and the `aria-invalid` mirror write their defaults only when they differ, and in Svelte a `NaN` that stays `NaN` counts as unchanged.
- A `<data>` read requests again when a whole list sent as a `from` parameter changes in place: after `tags.push("b")` or `tags[0] = "z"` under `<param name="tags" from:value="$filter.tags">`, in the live runtime and compiled output alike. Compiled output previously requested again only when a new list was assigned, and the live runtime tracked the list's items only as a side effect of building the request. A list passed whole to a child prop already followed its items in both.
- Compiled output no longer throws `TypeError` when a `$match` of two or more arms with no `$else` has chosen no arm and another value it does not read changes.
- A new guide page, Versions and stability, says that alpha releases follow the proposal's live draft and may break components, sets out what 1.0 will promise within a major version, and shows how a library declares the tools versions it supports (`peerDependencies` today; the planned `htmlNext.snapshot` and `htmlNext.extensions` fields) and how extensions will be enabled. The READMEs, the library publishing guide, and the release mechanics link to it.
- Converted Vue components read like hand-written Vue. The quick-start counter converts to `const count = ref(0)`, `count.value = 0`, a two-line checked `count.value + 1`, and `Count: {{ count }}`. Rendering and binding helpers (`nativeAttrs`, `checkHydratedRoot`, `acceptsWrite`, `isNumber`, `text`, `KeyedBoundary` and the rest) come from the shared `vue/host.ts` rather than being repeated in each component. A string, number, integer or boolean state with a conforming literal initial value is no longer checked on each read, since every write to it is checked in full; structured states keep their read checks, because a handler write checks only their own kind. Across the conformance corpus the generated Vue is 55 KB (previously 135 KB), and an application of all its components ships 16.8 KB gzip (previously 20.6 KB); a single small component bundled alone is about 100 bytes larger.
- Converted Vue components mark their style scope with classes rather than `data-component`: a styled component's root carries its tag as a class, the `@scope` root, and each component its template invokes carries its own tag, the scope's limit. A selector naming a component by tag selects that class. The proposal treats both as target styling markers.
- Converted Vue templates write text as authored, such as `Count: {{ count }}`, and follow Vue's whitespace handling: each authored run of ASCII whitespace renders as one space, and indentation at the start and end of an element's text goes, so `textContent` differs from the live runtime's where the source indents or repeats spaces. A space between an element and the text after it stays, and non-breaking spaces and `<pre>` and `<textarea>` text are kept exactly.
- Converted React components import their rendering and binding helpers (`text`, `RetainedValue`, `KeyedBoundary`, `cycleCheckedComputed`, `renderPlainSlot`, `warnUnless` and the rest) from a shared `react/render.tsx` instead of defining them in each component, where the expression helpers were re-created on every render. The output is formatted, and mixed template text is one template literal (``{`Count: ${text(count)}`}``), which renders as the single Text node the live runtime creates. As in converted Vue, each authored run of ASCII whitespace in template text renders as one space and indentation at the start and end of an element's text goes; non-breaking spaces and `<pre>` and `<textarea>` text are kept exactly. Across the conformance corpus the generated React is 43.8 KB gzip (previously 62.0 KB), and an application of all its components ships 21.4 KB gzip (previously 25.9 KB).
- Converted React components use the names their source declares. A `count` state is `const [count, setCount, getCount] = useLiveState(0)`, an `increment` handler is `function increment()`, and an element that only listens takes its ref from `useNativeEvents([...])`. A handler write is `const next = getCount() + 1` and one `acceptsWrite(...)` line, and a literal the state accepts is a plain `setCount(0)`. A root with nothing to attach takes `ref={rootRef}`, and state contexts render as React 19 `<Context value>` elements.
- Converted React and Svelte components skip the read check on a string, number, integer or boolean state with a conforming literal initial value, as Vue components and the compiled build do.
- Converted Svelte components read like hand-written Svelte. The quick-start counter converts to `let count = $state<number>(0)`, `count = 0`, a two-line checked `count + 1`, and `Count: {count}`, with `{#each rows as { item: n, index: i }}` loops and authored `$with` and `$match` aliases. Rendering and binding helpers (`rootAttributes`, `acceptsWrite`, `isNumber`, `text`, `retainedValue`, `writePath`, `setProperty` and the rest) come from a shared `svelte/render.svelte.ts` rather than being defined in each component, and the root's attributes, `data-component` token and `constructor`/`__proto__` attachment are one `{...rootAttrs()}` spread. Scripts are formatted; markup breaks lines inside tags, since Svelte renders whitespace between elements as a space. Text follows Svelte's whitespace handling, as in Vue; `<pre>`, `<textarea>` and `<option>` text is kept exactly. Across the conformance corpus the generated Svelte is 36.0 KB gzip (previously 61.9 KB), and an application of all its components ships 24.5 KB gzip (previously 31.9 KB); the counter bundled alone is 68 bytes larger.

### Fixed

- Hydration by the live runtime adopts a `<template $each>` row's server nodes instead of rendering the row again beside them, which showed each row twice.
- A compiled component evaluates an empty object or list literal (`format($names, 'list', {}, $locale)`, `format([], 'list')`) and a call with no arguments as the live runtime does. They compiled to a missing argument, so the call rendered nothing.
- The `html-next` and `html-next-convert` commands run when started through their installed `node_modules/.bin` link, as `npx`, package scripts and direct calls do on macOS and Linux. Earlier releases exited there without output or files.
- Whitespace-only text inside `<pre>`, `<listing>`, `<textarea>`, `<xmp>`, and `<plaintext>` is kept in live loading, SSR, HTMLKit pages, compiled output, and Vue, React and Svelte. Before, the template parser dropped it, so a Shiki code block's `\n` between its `.line` spans disappeared and every line rendered as one. Vue output also no longer adds a newline between adjacent elements inside them, which split a highlighted line at each token. Elsewhere, whitespace-only text between elements is still dropped.
- Converted React `$html`, `textContent` and form-control bindings keep their last value when an expression produces an invalid result, as text bindings already did. Before, they kept it only when the expression read a declared value that could fail its type check.

- The shared `vue/host.ts` typechecks under `exactOptionalPropertyTypes`.
## 1.0.0-alpha.40

- Component CSS prevents Firefox 155's scoped SVG class rules from leaking across scope limits. Live loading, graph CSS, Vite, SSR, React and Svelte keep owned, projected and nested component styling distinct through DOM moves. The compiler uses a Firefox-specific private CSS marker; shared boundary rules are delivered once per graph or live document. Author inheritance remains intact; no DOM observers or ownership attributes are added. Mozilla bug 2080046 tracks the underlying browser defect.

## 1.0.0-alpha.39

- Shared and inline component styles preserve stylesheet-local `@namespace` declarations in live loading, Vite builds, SSR, and framework conversion. Imported default namespaces become explicit selector constraints; conflicting named prefixes remain isolated. Firefox 155's native SVG scope-limit defect is documented with a standalone reproduction and Mozilla bug 2080046.

## 1.0.0-alpha.38

- Component styles support shared CSS with ordinary `@import`. Live loading, Node graphs, SSR, HTMLKit, native Vite builds, and framework conversion resolve nested imports before scoping, retain source-relative assets and import conditions, and reuse source fetches. Compatible uses share one delivered body; distinct layers, conditions, cascade positions, global overrides, and target scope boundaries retain separate occurrences when needed. Styles follow graph order and stay in place when instances move or remount. Synchronous compilation diagnoses unresolved imports instead of emitting global imports. Imported `@namespace` is currently HY004 because flattening it would change selector matching.
- Component style compilation preserves conditional and layered name-defining rules, including keyframes, in source order. Zero-specificity owner and pseudo-element guards prevent Firefox scope-boundary leaks and stale root styles. Defaults remain explicit CSS; no automatic box-model reset is installed.

## 1.0.0-alpha.37

- Vue component styles preserve native selector boundaries: ordinary selectors match owned descendants, while root elements and their pseudo-elements require explicit `:host` selectors. Nested component roots remain outside the parent’s style scope, and Vue slot scoping is preserved.
- Compiled components update rows inside a nested `$each` when an outer row moves, or when its item or an outer state value changes, as the live runtime does. Before, `<li $each="row, i of $rows"><b $each="n of $row.tags">{$i}</b></li>` kept each row's old `$i` after a reorder (and showed `undefined` at first), an inner row's `{$row.label}` missed writes to that row's `label`, and rows two loops deep missed state changes. Rows keep their position only when something in or below them reads it. A reorder re-runs only the moved rows' position bindings, and a count change only rows that read `loop.count` or `loop.last`.
- Compiled lists whose rows read their position visit only the rows a reconcile moved: an append or a pop leaves every existing row alone. This adds 15 B gzip to keyed list output.

## 1.0.0-alpha.36

- `bind:` writes through a `$each`, `$with`, or `$match` alias of a state path, as the proposal specifies. `<div $with="$draft.owner as owner"><input bind:value="owner.name">` writes `draft.owner.name`, and `<li $each="row of $rows"><input bind:value="row.label">` writes that row's `label`, in the live runtime, compiled output, and Vue, React and Svelte. An item of a `$where`, `$sort`, or `$limit` list, and an outer loop's item written from an inner loop when the outer loop names no index, are `HT005` with the reason; name the outer loop's index (`row, i of $rows`) to write through it. Replacing a whole loop item (`bind:value="tag"` over a list of strings) is also `HT005` for now; bind one of its fields. Compiled output writes a row's field through the row's item, so no row has to keep its position for it. A `$with` alias that shares a state's name no longer writes that state.
- Components parsed in the browser log `HT022` to the console when a bare keyword spells a name in scope, so a missing `$` shows up without running `html-next-check`. The message quotes the expression.
- Rebuild brand symbols and lettering with clean vector geometry, removing jagged raster-trace edges while preserving the approved N spacing.

- HTML Next has approved vector and PNG brand assets, separate symbol-only avatars and full name lockups, and a branded repository introduction.

- HTMLKit has a guide at [nextwebwg.org/htmlkit](https://nextwebwg.org/htmlkit/), authored in `packages/htmlkit/docs/guide`: routes and layouts, loaders and browser delivery, ordered routes and navigation, and configuration. The package README now links to it and states the supported Node range, `>=22.22.2 <23 || >=24.15 <25`.

## 1.0.0-alpha.35

### Breaking

- A `$sort` key is a path from the loop item, so a field can no longer be confused with the item: under `$each="p of $products"`, write `$sort="p.price,-p.name"`, and `$sort="p"` to sort by the item itself. A bare field such as `$sort="price"` is a parse error (`HT023`) that suggests `p.price`. Like `bind:` and `<set name>`, a key accepts a leading `$` even though it is not required (`$sort="$p.price"`).

### Changed

- The performance guide publishes js-framework-benchmark results again, measured on 1.0.0-alpha.34's default Vite build: 0.936× Solid, 0.920× Svelte, 0.861× Vue and 0.711× React Hooks, from 8,862 gzip bytes, with the raw results in the benchmark ledger.
- CI runs the browser suites in Playwright's container image for the locked Playwright version, which already holds the browsers and their system libraries. A slow Ubuntu package mirror no longer holds a browser check past its 15-minute limit.

## 1.0.0-alpha.34

### Breaking

- Expressions read a declared value only as `$name`, as the proposal specifies. A bare word inside an expression is now a keyword literal: `from:title="count"` sets the text `count`, and `{ label: name }` holds the keyword `name`. Add `$` to every reference in `from:`, `class:`, `style:`, `.prop`, `expr:value`, `<computed from>`, `$if`, `$when`, `$where`, `$limit`, `$key`, `$value`, `$html`, the `$each` list, the `$with`/`$match` subject, and `{…}` text. Loop items, `as` aliases, declaration and handler names stay bare.
- `bind:` and `<set name>` are path fields, not expression fields, and are written without `$` (`bind:value="search.query"`). A bracketed segment inside a path is an expression: `rows[$selected].name`. `$sort` keys are unchanged.

### Changed

- Every HTML Next package now requires Node `>=22.22.2 <23 || >=24.15 <25` (previously `>=22.13 <23 || >=24 <25`), the Node 22 and 24 releases that jsdom 30 supports. 1.0.0-alpha.33 already uses jsdom 30 for server rendering.
- A component slotted into a slot that is closed at first render lowers when the slot opens, and a slot that closes and renders again re-inserts the lowered component rather than its raw invocation. Hidden slotted content creates no instance or bindings until a slot renders it.
- A consumer's `<template slot>` renders lazily for every slot, including one that exposes no props. Previously such a slot inserted the inert `<template>` and its content never rendered. The children render in the consumer's scope only while the slot renders, afresh each time, and nothing inside is created, fetched or bound while the slot is hidden. `host.slots` lists the elements the template renders while its slot renders, and none otherwise; for a slot with props it previously listed the `<template>` itself. Plain projection stays eager.
- The quick start, counter example, and `@nextwebwg/html-next` README reference state with `$` (`{$count}`, `expr:value="$count + 1"`).
- Builds compile every component to direct DOM code with the live runtime's semantics: controllers, state, computeds, `$if`, `$match`, keyed and unkeyed `$each`, `$html`, props, slots, component invocations, declared data and contexts. The `experimentalDirectExtend` option and the general-runtime fallback are removed, and the build manifest no longer has a `directExtend` field. Compiled roots are visible to `getComponentHost`, `inspectInstance` and `serializeRenderedForm`, and hydrate live.
- Components that the smaller static, primitive-state and scalar-prop emitters compiled now render exactly as live does. Slot ranges are marked, prop validity uses live's messages and validity API, and inspection and hydration see them. Such a component alone bundles about 6.9 KB gzip of shared support, or 11.3 KB with props, paid once per application.
- A controller's write through `host.state` into a computed or context value, nested writes included, is refused with a read-only warning, as in the live runtime.
- Compiled components follow the live runtime's slot rules. A consumer's `<template slot>` renders only while its outlet renders, `host.slots` lists what it renders, and a component projected into a slot is created only once a slot places it.
- A compiled component bundles only the type checks its declared props and events use, not the type-expression parser, literal parser, unused formats or color keywords. Live type checks are built from the same combinators and are about 10% faster.
- A document has one MutationObserver for connection tracking, shared by the live runtime, compiled components and the React, Svelte and Vue targets. Bound `<select>` elements in the Svelte and Vue targets share one observer per document for their option lists.

### Added

- A structured attribute value accepts bare keywords as keyword literals, checked against the declared type: `<state value="{ mode: compact, tags: [red, blue] }">`.
- `html-next-check` reports warnings as well as errors. `HT022` warns when a bare keyword spells a name in scope (did you mean `$count`?). Warnings carry `severity: "warning"` and leave the exit status at `0`. `checkConversion` passes them to an optional `onWarning` callback.

## 1.0.0-alpha.33

- Simplify the public performance documentation and package READMEs.
- Server rendering uses jsdom 30.0.1 (previously 27.4.0). jsdom 30 declares Node `^22.22.2 || ^24.15.0`, narrower than HTML Next's `>=22.13 <23 || >=24 <25`.
- `@nextwebwg/html-next-unplugin` depends on vue-tsc 3.3.12 (previously 3.3.11).
- Generated React components typecheck in TypeScript 6+ projects that do not declare `*.css`, and the unplugin's generated declarations no longer import stylesheets.
- `html-next-check`, installed with `@nextwebwg/html-next-unplugin`, checks native, Vue, React, and Svelte component graphs without writing build output. One run reports independent declaration, binding, resource, and backend errors as source links or JSON, for CI and editor adapters to run beside TypeScript.

## 1.0.0-alpha.32

### Changed

- Validation leaves application stylesheets untouched: it no longer reads connected or adopted stylesheets, observes stylesheet changes, copies rules, or patches CSSOM methods. `installValidityStyles` is removed. Component styles still transform validity selectors when compiled; call `rewriteValiditySelectors` on any shared application CSS that uses them.
- Templates and keyed lists read reactive state as plain objects, and a row gets a proxy only when controller JavaScript touches it. Controllers still receive one canonical proxy per object. Writing an object's proxy over the object itself (`rows[0] = rows[0]`) is now no change. A getter defined directly on a plain object runs with the plain object as `this` when a template reads it, and its reads are not tracked; class instances still read through their proxy.

### Added

- `renderComponents()` returns `styleOwnership`, the component tags and tested state names for its CSS. Hydration reuses explicitly owned server-delivered component CSS, including one bundle shared by several components, instead of compiling and injecting it again.
- Experimental `experimentalDirectExtend` build option compiles components with controllers, state, `$if`, and keyed `$each` lists to direct DOM code. It is off by default. If any component in a graph is not yet supported, the whole graph builds exactly as it does without the option.

### Improved

- Selecting a keyed row updates only the previously and newly selected rows when a class binding compares the loop key for equality, in the live runtime and compiled output.
- Live list rendering keeps less bookkeeping per row and per list: proxies share one trap handler, keyed blocks keep their own positions, and removed nodes are checked against connected component roots without walking each removed subtree.

### Documentation

- The package READMEs introduce HTML Next more directly and summarize its js-framework-benchmark results, with the full receipts in the guide.

## 1.0.0-alpha.31

- Browser adoption retains parent refs, reactive bindings, declared child props, and events on nested components rendered as native roots, whether the nested component is adopted before or after its parent. Bindings and refs follow child root replacement without replacing projected content.
- Reactive list rendering does less work per row: ordinary native rows clone a cached structure, adjacent removed rows are removed together, and stopped render effects release their ownership, so repeated create and clear cycles no longer retain DOM nodes.

## 1.0.0-alpha.30

- Build styles preserve `@import` and other statement at-rule semicolons when hoisted.

- HTMLKit can strip numeric file-route ordering prefixes without changing physical loader and import paths.
- HTMLKit exposes ordered concrete route navigation to applications and loaders, with an exported native navigation component.
- Installed and browser consumers exercise TypeScript controllers referenced with emitted `.js` module names.

## 1.0.0-alpha.29

### Added

- Svelte conversion for application and library output, including source-folder Vite imports, hydration, slots, and controller lifecycle behavior.
- Handler `$$event` references and the `event` payload type preserve native events, including when passed through another event's detail.
- `<dispatch target="ref">` sends native events to component-local refs. Collection refs receive one event per rendered element, with a shared payload evaluated once.

### Changed

- Controllers initialize once per component instance and use `host.on("connect", ...)` for setup and cleanup on each connection.
- Resource data lives under `host.data`; mutable and computed state live under `host.state`. Invalid and readonly writes warn and retain the accepted value.
- Prop styling uses `:host([prop])`; `:host-state()` selects mutable or computed state.
- Removed the unsupported `<method>` API and its generated element-method and checker bridges. Use reactive props and native events with controller listeners.

## 1.0.0-alpha.28

### Changed

- HTMLKit page and layout metadata now belongs inside its owning component carrier. File-level `htmlkit:page` selects the entry when a file declares multiple components. Helper metadata never contributes to a selected page or layout.
- HTML Next accepts and ignores safe direct carrier metadata, preserving one rendered root and excluding metadata from bindings, output, and component dependencies.

## 1.0.0-alpha.27

### Added

- Public `@nextwebwg/htmlkit` application platform with file and registered routes, static generation, Node loaders, development and preview commands, and HTML Next browser adoption.
- Default and named layouts in `app/layouts`, page layout overrides, and directory layout defaults using ordinary named slots.
- Page entry selection with `htmlkit:page` metadata and application-wide unique page names, independent of route URLs and browser bundle locations.
- Declarative title, meta, and link metadata with loader-prop bindings and page overrides. Regular HTML Next resource loaders accept and ignore inert metadata without changing the host document.
- A documentation consumer that exercises routing, Markdown content, generated component reference data, search, themes, and interactive examples; a concrete design for future request-time rendering.

### Fixed

- Components sharing a source file retain each component's stylesheet in HTMLKit browser builds.

## 1.0.0-alpha.26

### Fixed

- Inline row paths and `$value` now generate identical direct Vue text bindings, without an extra component per row. Loop aliases use inferred types for lowering rather than adding declared-reference guards.
- Mixed inline Vue text uses direct string concatenation instead of allocating a temporary array, preserving authored whitespace and empty values.
- Row `$value` expressions that return an invalid result retain the last valid text across keyed moves, matching inline expressions and the live runtime.

## 1.0.0-alpha.25

### Fixed

- Generated Vue components type nonempty scalar `concat()` calls as text, allowing strict consumer checks for ARIA attributes, IDs, slots, and child-component props. Invalid calls retain their sentinel type and runtime behavior.

## 1.0.0-alpha.24

### Added

- Reactive inline text expressions with single braces, including `{$user.name}`, across native, Vue, React, and server rendering.
- Intl formatting expressions with explicit formatters or declared-type inference, native options, and an optional locale; Node 22 server rendering includes duration formatting.
- Reproducible reactive benchmarks, pinned development-only comparison libraries, and a required performance regression check against main.

### Improved

- Repeated Intl formatting reuses bounded native formatter instances across updates and generated component instances.
- Identifier names exclude dollars, dashes, and escapes; references stay case-sensitive, and public prop names cannot differ only by ASCII casing.

## 1.0.0-alpha.23

### Added

- Publish HTML source folders directly, including nested components, and consume the same package with native, Vue, or React Vite plugins without a library build script.

- Source-only Vue and React library imports through the Vite adapter, with on-demand conversion, generated consumer declarations, and standalone type-sync support.
- Multiple component definitions in one HTML resource, each exposed as a distinct named export while unused components remain tree-shakeable.
- React 19.3 conversion for application and recursively discovered library component graphs. Generated TSX, plain CSS, controllers, and feature-specific helpers run without the HTML Next runtime.
- Distributable library output with typed React exports and dependency metadata, alongside native HTML Next and Vue entries.

### Improved

- Native Vite builds emit the generator’s scoped CSS, and Vue/React adapters leave Vite’s application HTML entry intact.

- React parity for props, state, computed values, events, context, slots, declared data, native form controls, safe HTML, structural templates, controllers, SSR, and hydration.
- Shared Vue and React generated sanitizer and data-URL logic, while keeping framework-specific rendering and control behavior separate.
- Three-browser behavior and pixel checks for the shared conformance corpus and feature-specific converter fixtures, including an installed nested-library consumer.

React applications continue to use React's native `onRecoverableError` handling for incompatible hydration roots; the converter does not replace that flow with an `HR005` wrapper.
