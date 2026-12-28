# Creating elements with mold, and writing a Clay component

`mold` creates DOM elements, and `Clay` is the base class for any custom element. This guide shows how to use both directly. Most components use `Shape`, which is built on `Clay`, so read [Building components with Shape](shape.md) first.

## mold: creating elements

`mold` takes an element to create, then optional attributes or a first child, then any number of children:

```ts
import {mold} from "khnum";

const card = mold(
  "section",
  {id: "profile", style: {padding: "8px"}},
  mold("h2", "Profile"),
  mold("p", "Last seen today"),
);
document.body.append(card);
```

- The first argument is a tag name (`"div"`), or a custom element class (`mold(Greeting, {label: "Ada"})`).
- The second argument is optional. If it is a `Node` or a string, it becomes the first child. If it is an object, its keys become attributes.
- The remaining arguments are children, added in order. `null` and `undefined` children are skipped.

### Attributes and styles

- Attribute values are converted with `String(...)`. `null` and `undefined` values are skipped, so you can write `disabled: condition ? "" : null`.
- In `style`, a camelCase name (`backgroundColor`) sets the matching property of `el.style`. A hyphenated name (`"--gap"`, `"background-color"`) is set with `setProperty`, which is the only way to set custom properties.
- A `style` value that is `undefined` is skipped.

```ts
mold("div", {style: {backgroundColor: "red", "--gap": "4px", color: undefined}});
// background-color: red; --gap: 4px; color is not set
```

If the second argument is neither an object, a `Node` nor a string (for example a number), `mold` throws `KhnumError`.

## Clay: the base class

`Clay` is an `HTMLElement` with lifecycle hooks and safe listeners. A component that extends `Clay` directly must:

1. implement `render()`, which runs when the element connects. The default `render()` throws `KhnumError`, so a component that does not override it fails as soon as it connects;
2. register itself with `customElements.define`. `Clay` has no `fire()`, so `Shape` is the easier path if you want one.

```ts
import {Clay} from "khnum";

class Clock extends Clay {
  render(): void {
    const timer = setInterval(() => (this.textContent = new Date().toLocaleTimeString()), 1000);
    this.beforeDisconnect(() => clearInterval(timer));
  }
}
customElements.define("x-clock", Clock);
```

`beforeDisconnect` registers a cleanup that runs when the element leaves the document. The cleanups run once, and the list is then cleared. Reconnecting does not run them again, so `render()` must register them again. A cleanup must not throw; catch errors inside it, as [USAGE.md](../USAGE.md#cleanups-must-not-throw) explains.

## Listeners

`addEventListener` on a `Clay` element removes the listener when the element disconnects. You do not write the removal yourself:

```ts
render(): void {
  this.addEventListener("click", () => this.open());
}
```

The listener is removed on disconnect and added again on the next `render()`, so it is never added twice. For a listener on another target, such as `document`, see [USAGE.md](../USAGE.md#pattern-3-listen-on-document-or-window).

Use `addEventListener` for every handler, not an `on*` property such as `this.onclick = ...`. khnum removes `addEventListener` listeners on disconnect but leaves `on*` properties alone, so the two behave differently when the element moves. See [USAGE.md](../USAGE.md#use-addeventlistener-for-handlers).

## Which to use

- Use `mold` for plain elements, and for custom elements that already exist.
- Use `Shape` for a custom element with properties and attributes.
- Use `Clay` directly only for a component with no attributes or properties.
