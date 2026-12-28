# Building components with Shape

`Shape` turns a class into a custom element with attribute-backed properties. This guide shows how to build one. The API reference is in the [README](../README.md#shapetagname-attributenames-dependencies).

## A minimal component

```ts
import {Shape, mold} from "khnum";

type Props = {label: string | null};

export class Greeting extends Shape<Props>("x-greeting", ["label"]) {
  render(): void {
    this.replaceChildren(mold("span", `Hello, ${this.label ?? "world"}!`));
  }
}

Greeting.fire();
```

Use it in markup or in code:

```html
<x-greeting label="Ada"></x-greeting>
```

```ts
document.body.append(mold(Greeting, {label: "Ada"}));
```

## Attributes and properties

Every name in the second argument becomes a property and an attribute. Setting the attribute updates the property. Setting the property updates khnum's stored value and calls `render<PropName>()`, but it does not write the attribute back. So `el.label = "Ada"` leaves `label` missing from the markup.

Write names in kebab-case, and the property uses camelCase:

```ts
class Card extends Shape<{isOpen: string | null}>("x-card", ["is-open"]) {}
// markup: <x-card is-open></x-card>
// code:   card.isOpen = "";
```

Values are always `string | null`. For a boolean, use the presence of the attribute, or compare the string:

```ts
const open = this.isOpen !== null;
```

## render() and render<PropName>()

- `render()` builds the whole element. It runs when the element connects.
- `render<PropName>()` updates one part. It runs when that property changes while the element is connected.

Declare `renderLabel()` for the `label` attribute:

```ts
export class Greeting extends Shape<Props>("x-greeting", ["label"]) {
  labelEl = mold("span");

  render(): void {
    this.replaceChildren(this.labelEl);
    this.renderLabel();
  }

  renderLabel(): void {
    this.labelEl.textContent = `Hello, ${this.label ?? "world"}!`;
  }
}
```

Keep the element in a field, as in this example. Changes can arrive before `render()` has built the DOM, when attributes come from markup, so `renderLabel()` must not assume `render()` ran first. [USAGE.md](../USAGE.md#rendering-a-part-that-updates) shows both patterns.

## Naming fields

khnum stores each attribute's value in a field named `_<PropName>`. Do not declare fields with that prefix. Use a suffix that says what the field is, such as `labelEl`. [USAGE.md](../USAGE.md#naming-your-fields) explains this with an example.

Names that clash with existing element members are a common trap. An attribute named `title`, `id` or `hidden` replaces the native property, and `title` set as a property no longer sets the native attribute. Pick a name such as `heading`.

## Cleaning up

Register cleanup for anything that must stop when the element leaves the page:

```ts
render(): void {
  const timer = setInterval(() => this.tick(), 1000);
  this.beforeDisconnect(() => clearInterval(timer));
}
```

Listeners added with `this.addEventListener(...)` are removed on disconnect automatically. Cleanup functions must not throw. See [USAGE.md](../USAGE.md#cleanups-must-not-throw).

## Registering components

Call `fire()` once for each root component, and pass child components as `dependencies`. `fire()` registers the children first and does nothing on later calls:

```ts
export class Panel extends Shape("x-panel", [], [Greeting]) {
  render(): void {
    this.replaceChildren(mold(Greeting, {label: "Panel"}));
  }
}

Panel.fire(); // also registers x-greeting
```

Two different classes with the same tag name are not an error. The second `fire()` returns silently, and the first class stays registered. Give each tag one class. The project layout guide has more on this: [Registering child components](project-structure.md#registering-child-components).

## Types

Pass the props type to `Shape` for typed properties:

```ts
type Props = {label: string | null; count: string | null};
class Counter extends Shape<Props>("x-counter", ["label", "count"]) {}
```

If you pass attribute names as a literal array with `const`, TypeScript derives the property names from them, so the type parameter is optional.
