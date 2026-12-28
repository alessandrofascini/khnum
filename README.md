<p align="center">
  <img src="https://raw.githubusercontent.com/alessandrofascini/khnum/main/assets/logo.svg" alt="khnum" width="200">
</p>

A lightweight library for creating web components easily.

## Status

Version 1.1.0, available on npm as `khnum`.

## Install

```sh
npm install khnum
```

## Quick start

```ts
import {Shape, mold} from "khnum";

type Props = {label: string | null};

class HelloWorld extends Shape<Props>("hello-world", ["label"]) {
  render(): void {
    const children = mold("span", `Hello, ${this.label ?? "world"}!`);
    this.replaceChildren(children);
  }
}

HelloWorld.fire(); // registers <hello-world> with customElements, once

document.body.append(mold(HelloWorld, {label: "Khnum"}));
```

## Core concepts

### `Clay`

The base custom element class every component ultimately extends. Plain `HTMLElement`, plus:

- `render()` — called from `connectedCallback()`. Throws by default; override it.
- `beforeDisconnect(cleanup)` — registers a `() => void` to run once, the next time the element disconnects (and only then — reconnecting afterwards does not re-run it). A cleanup must not throw: an exception stops the loop, the array is not reset, and the next disconnect runs every cleanup again from the start, including ones that already ran, so catch errors inside the cleanup.
- `addEventListener(type, listener, options?, target?)` — overridden to auto-register its own removal via `beforeDisconnect`, so listeners never leak. Pass `target` to attach the listener to some other `EventTarget` (e.g. `window`) while still cleaning it up when _this_ element disconnects. Use a separate function per instance for listeners on a shared target.
- `removeEventListener(type, listener, options?, target?)` — same signature, for removing a listener manually ahead of disconnect.

For which element should own a listener, and how to react to child components, see [USAGE.md](USAGE.md). For a `render<PropName>()` that updates a part of the element, see [Rendering a part that updates](USAGE.md#rendering-a-part-that-updates).

### `Shape(tagName, attributeNames?, dependencies?)`

Shapes `Clay` into a `Vessel`: a custom element class with attribute-backed reactive properties.

```ts
import {Shape, mold} from "khnum";

type Props = {isActive: string | null; label: string | null};

class Widget extends Shape<Props>("my-widget", ["is-active", "label"]) {
  labelEl = mold("span");

  render(): void {
    this.replaceChildren(this.labelEl);
    this.renderLabel();
    this.renderIsActive();
  }

  renderLabel(): void {
    this.labelEl.textContent = this.label ?? "";
  }

  renderIsActive(): void {
    this.classList.toggle("active", this.isActive !== null);
  }
}

Widget.fire();
```

Use it in markup: `<my-widget is-active label="Ready"></my-widget>`. `render()` builds the element once, when it connects. Each later change to `label` or `is-active` calls only its own `render<PropName>()`.

**Alternative: find the element instead of storing it.** A getter can look up the element in the DOM, so you don't need a field. `:scope > span` matches only the element's own children, not a span nested deeper:

```ts
class Widget extends Shape<Props>("my-widget", ["is-active", "label"]) {
  get labelEl(): HTMLElement {
    return this.querySelector(":scope > span") ?? mold("span");
  }

  render(): void {
    this.replaceChildren(this.labelEl); // inserts the span, so later lookups find it
    this.renderLabel();
    this.renderIsActive();
  }

  renderLabel(): void {
    this.labelEl.textContent = this.label ?? "";
  }

  renderIsActive(): void {
    this.classList.toggle("active", this.isActive !== null);
  }
}
```

The getter creates a new element when none is in the element yet. So `render()` must insert it before any other method uses the getter, as above. Otherwise each access creates a new span, and the text is lost.

- Each name in `attributeNames` (kebab-case or camelCase, e.g. `"is-active"` or `"isActive"`) becomes a reactive `string | null` property. Setting the property, or its backing attribute, calls `render<PropName>()` (if defined) whenever the element is connected. khnum stores each value in a field named `_<PropName>`, so do not declare fields with that prefix (see [USAGE.md](USAGE.md#naming-your-fields)). A hyphen before a digit is dropped: `"item-2"` becomes the property and attribute `item2`. Write the name without the hyphen (`"item2"`), or use a word (`"item-two"`).
- `Widget.tagName` / `Widget.observedAttributes` / `Widget.attributeNames` are exposed as statics.
- `Widget.fire()` fires every dependency in `dependencies` (anything `Fireable`) and then calls `customElements.define(tagName, Widget)`. Safe to call more than once — later calls are no-ops.
- Each instance has a stable `componentId`, prefixed with `tagName`.
- An invalid attribute name throws `KhnumError` immediately, at `Shape()` call time.
- An attribute name becomes a property and replaces any element member with the same name, such as `title`, `id`, `hidden`, `style`, `aria-label` (as `ariaLabel`) or `is-connected`. This is deliberate, so you must handle the result: `is-connected` makes the connection check read the property (`render<Prop>()` then runs only for a truthy value), and setting `title` as a property no longer sets the native attribute, so it shows no tooltip (markup `title="..."` still does). Prefer a name that does not clash, such as `heading`.

### `mold(target, propsOrChild?, ...children)`

Hyperscript-style element factory.

```ts
mold("div", {id: "x", style: {color: "red"}}, "hello", childNode);
mold(MyCustomElement, {label: "hi"});
```

- `target` — a tag name, or a custom element constructor.
- `propsOrChild` — omitted entirely, a `Node`/`string` (appended as the first child), or a plain attributes object (`style` accepts camelCase names (assigned to `el.style`) and hyphenated names (`setProperty`, including custom properties such as `--gap`); `undefined` style values are skipped; everything else via `setAttribute`, stringified; `null` and `undefined` attribute values are skipped). Anything else throws `KhnumError`.
- `...children` — appended in order, `null`/`undefined` entries skipped.

### `Ennead`

Fluent builder that composes several `Vessel`s into one container custom element.

```ts
const Widget = new Ennead("my-container")
  .use(ChildA, ChildB) // merges their attributeNames, registers them as dependencies
  .attributeNames("extra-attr")
  .dependencies(someOtherFireable)
  .build();

Widget.fire();
```

- `.use(...components)` — adds each `Vessel` as a child to render, merging in its `attributeNames` and registering it as a dependency of the container.
- `.attributeNames(...names)` / `.dependencies(...deps)` — add more of each; both dedupe.
- `.build()` — snapshots the current configuration into a `Container` `Vessel` and returns it. Later calls on the same `Ennead` do not affect an already-built `Container`.

The built container's `render()` creates one fresh child instance per used component per render, forwarding each of the container's own matching properties down as an attribute (skipping `null` ones). Every later change of a property or its attribute is forwarded to each current child that declares it, as an attribute of that child (removed when the value is `null`).

### Events: `EventDecorator`, `ChangedEvent`, `DtoEvent`

Factories for dispatching structured custom events with a fixed name.

```ts
const ValueChanged = ChangedEvent<number>("value-changed");
el.dispatchEvent(new ValueChanged(newVal, oldVal, {bubbles: true}));

const ItemAdded = DtoEvent<Item>("item-added");
el.dispatchEvent(new ItemAdded(item));
```

- `EventDecorator(eventName, defaultInit?)` — a plain `Event` subclass fixed to `eventName`; exposes `.eventName` as a static and takes an optional `EventInit` (falling back to `defaultInit`).
- `ChangedEvent<TValue>(eventName, defaultInit?)` — adds `readonly newVal`/`oldVal: TValue`; constructor is `new Changed(newVal, oldVal, init?)`.
- `DtoEvent<TValue>(eventName, defaultInit?)` — adds `readonly value: TValue`; constructor is `new Dto(value, init?)`.

### `KhnumError`

The error type thrown for invalid input (e.g. a bad attribute name, an invalid `mold()` props argument). Carries the throwing function's name and formats as `Khnum.<functionName>: <message>` via `toString()`.

### Supporting types

- `Fireable` — `{ fire(): void }`, anything that must be registered with `customElements` before use (a `Vessel`, or an `Ennead`-built container).
- `Vessel<TProps>` — what `Shape()` returns: a `Fireable` custom element constructor with `tagName`/`observedAttributes`/`attributeNames` statics, plus `componentId` and one reactive property per key of `TProps` on each instance.
- `AttributeMap` — `Record<string, string | null>`, the widened prop shape `Ennead.use()` needs since it can't know each component's exact `TProps`.
- `MoldAttributes` / `MoldChild` / `MoldStyle` — the prop/child/style shapes `mold()` accepts.

## Guides

- [Building components with Shape](docs/shape.md): attributes, `render<PropName>()`, cleanup, registration and types.
- [Composing components with Ennead](docs/ennead.md): containers, how values are passed to children, and registration order.
- [Dispatching and listening to events](docs/events.md): defining events, bubbling, and reading payloads.
- [Creating elements with mold, and writing a Clay component](docs/mold-and-clay.md): `mold` options, `Clay` lifecycle and listeners.
- [Troubleshooting](docs/troubleshooting.md): common symptoms, their causes and fixes.
- [Suggested project structure](docs/project-structure.md): how to organize an application that uses khnum.

## License

MIT
