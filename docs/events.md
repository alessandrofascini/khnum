# Dispatching and listening to events

khnum has three factories for custom events with typed payloads: `EventDecorator`, `ChangedEvent` and `DtoEvent`. This guide shows how to use them. The API reference is in the [README](../README.md#events-eventdecorator-changedevent-dtoevent).

## Define once, use everywhere

Create each event class at module level, next to the component that dispatches it:

```ts
import {ChangedEvent, DtoEvent} from "khnum";

export const ValueChanged = ChangedEvent<number>("value-changed", {bubbles: true});
export const ItemAdded = DtoEvent<{id: string}>("item-added", {bubbles: true});
```

Other modules import the class, so the event name is written once.

## Dispatch from a component

```ts
import {Shape} from "khnum";
import {ValueChanged} from "./events";

export class Stepper extends Shape("x-stepper") {
  value = 0;

  step(delta: number): void {
    const oldVal = this.value;
    this.value += delta;
    this.dispatchEvent(new ValueChanged(this.value, oldVal));
  }
}
```

The constructor is `new ValueChanged(newVal, oldVal, init?)`. Here `init` is omitted, so the defaults apply: `{bubbles: true}`.

## Listen on the parent

Listen on the component that owns the events, or on an ancestor, and read the payload:

```ts
import type {ChangedEventInstance} from "khnum";

const onChange = (event: Event): void => {
  const {newVal, oldVal} = event as ChangedEventInstance<number>;
  console.log(oldVal, "->", newVal);
};

stepper.addEventListener("value-changed", onChange);
```

Read `event.target` to find which element sent it. [USAGE.md](../USAGE.md#pattern-2-react-to-a-child) explains why listening on the parent is the reliable pattern when a child can move.

## Bubbling

A plain `Event` does not bubble. `EventDecorator`, `ChangedEvent` and `DtoEvent` also create non-bubbling events unless you pass `bubbles: true`. If the parent does not receive the event, check this first.

Passing an `init` object replaces the defaults; it does not merge with them. So this event does not bubble, even though the default has `bubbles: true`:

```ts
const ValueChanged = ChangedEvent<number>("value-changed", {bubbles: true});
new ValueChanged(1, 0, {composed: true}); // bubbles: false, composed: true
```

Pass both fields when you need both:

```ts
new ValueChanged(1, 0, {bubbles: true, composed: true});
```

## Event with no payload

Use `EventDecorator` when the event carries no data:

```ts
import {EventDecorator} from "khnum";

export const Opened = EventDecorator("opened", {bubbles: true});
this.dispatchEvent(new Opened());
```

## Types

- `ChangedEventInstance<T>` has `newVal` and `oldVal`.
- `DtoEventInstance<T>` has `value`.
- `NamedEventCtor` is the type of the class that the factories return. It has the `eventName` static.

Import these types when you annotate a listener.
