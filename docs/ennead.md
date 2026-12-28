# Composing components with Ennead

`Ennead` builds a container element that renders several child components and passes its attributes down to them. This guide shows how to use it. The API reference is in the [README](../README.md#ennead).

## A container of two children

Write each child as a class, the same way as any other `Shape` component:

```ts
import {Ennead, Shape} from "khnum";

export class Title extends Shape<{label: string | null}>("x-title", ["label"]) {
  render(): void {
    this.textContent = this.label ?? "";
  }
}

export class Subtitle extends Shape<{label: string | null}>("x-subtitle", ["label"]) {
  render(): void {
    this.textContent = this.label ?? "";
  }
}

export const Header = new Ennead("x-header").use(Title, Subtitle).build();

Header.fire(); // registers x-title and x-subtitle first
```

Then use the container:

```ts
const header = new Header();
header.label = "Settings"; // both children get label="Settings"
document.body.append(header);
```

## How values are passed

- `.use(...)` adds each child, merges its attribute names into the container, and registers it as a dependency.
- On each `render()`, the container creates one new child per `.use()` argument, and copies each of its own attributes and properties to the children that declare them.
- When a value changes, the container sends it to the current children again, as an attribute, so each child's own setter runs.
- A `null` value removes the attribute from the children.

Because children are new instances on every render, do not keep state in a child that must survive a re-render. Keep that state in the container, and pass it down.

## Two children with the same attribute

If two children declare the same attribute, both receive it. The container does not choose one. To send a different value to each child, give them different attribute names:

```ts
class Label extends Shape("x-label", ["text"]) {}
class Hint extends Shape("x-hint", ["hint-text"]) {}
// "text" and "hint-text" are separate attributes, so the container sends them separately
```

[USAGE.md](../USAGE.md#passing-attributes-through-a-container) has the same rule with an example.

## Adding attributes and dependencies that are not children

Use `.attributeNames(...)` to add an attribute the container itself reads, without any child using it. Use `.dependencies(...)` for a component that the container does not render but still needs registered:

```ts
export const Card = new Ennead("x-card")
  .use(Title)
  .attributeNames("elevated")
  .dependencies(Icon)
  .build();
```

Both methods remove duplicates. Calling `.build()` takes a snapshot, so changes made to the `Ennead` after `.build()` do not affect the container you built.

## Registration

Call `fire()` on the container only. Its children are dependencies, so they are registered first, and a second call does nothing. See [Registering child components](project-structure.md#registering-child-components).
