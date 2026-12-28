# Troubleshooting

Each entry describes a symptom, its cause and a fix. The behavior is checked in `tests/docs-troubleshooting.test.ts` and `tests/docs-guides.test.ts`.

## An attribute named `title` does not show a tooltip

**Symptom:** `el.title = "Hello"` sets the property, but no tooltip appears and the `title` attribute is missing.

**Cause:** an attribute name becomes a property, and it replaces the element's own property with the same name. Setting the property updates khnum's stored value and does not write the attribute back.

**Fix:** use a name that does not clash, such as `heading`. Markup `title="..."` still works, and the property reads it. See [Building components with Shape](shape.md#naming-fields).

## A property is set, but `render<PropName>()` does not run

**Symptom:** `el.label = "New"` before the element is in the document. Nothing renders.

**Cause:** `render<PropName>()` runs only when the element is connected. Before that, khnum stores the value and does nothing else. `render()` runs on connect and reads the stored value.

**Fix:** let `render()` draw the initial state, and use `render<PropName>()` for later changes. See [Building components with Shape](shape.md#render-and-renderpropname).

## A listener on a child stops working after the child moves

**Symptom:** a parent adds `addEventListener` to a child element from outside, and the listener stops firing after `appendChild` moves the child.

**Cause:** moving an element disconnects it. The listener is removed on disconnect, and the page code that added it does not re-add it.

**Fix:** listen on the parent instead, and let the child's event bubble up. See [USAGE.md](../USAGE.md#pattern-2-react-to-a-child).

## A handler shared by two components stops for both

**Symptom:** two components add the same function to `document`. When one is removed, the other stops getting the event too.

**Cause:** the DOM keeps one listener per function and event on a target. Removing it for one component removes it for all of them.

**Fix:** create the handler inside each component, as in [USAGE.md](../USAGE.md#pattern-3-listen-on-document-or-window).

## The text "null" appears in an element

**Symptom:** `el.replaceChildren(value)` shows `null` when the value is missing.

**Cause:** a `null` argument is converted to the text `"null"`.

**Fix:** pass `?? ""`, as in `el.replaceChildren(this.label ?? "")`. See [USAGE.md](../USAGE.md#rendering-a-part-that-updates).

## Child state disappears after the container re-renders

**Symptom:** a child inside an `Ennead` container loses its internal state after the container is moved or reconnected.

**Cause:** the container creates new child elements on each `render()`. Anything stored only in a child is lost.

**Fix:** keep the state in the container, and pass it down as an attribute. See [Composing components with Ennead](ennead.md#how-values-are-passed).

## Two children both change when one attribute changes

**Symptom:** you set `label` on a container, and two children with a `label` attribute both update.

**Cause:** the container sends a value to every child that declares the attribute. It does not choose between them.

**Fix:** give each child a different attribute name. See [Composing components with Ennead](ennead.md#two-children-with-the-same-attribute).

## Two different classes use one tag name

**Symptom:** the second class's `fire()` returns without an error, and the element is still the first class.

**Cause:** `fire()` does nothing when the tag is already registered, so the second class is never registered.

**Fix:** give each tag one class. See [Registering child components](project-structure.md#registering-child-components).

## An event does not reach the parent

**Symptom:** a component dispatches an event, and the parent's listener is not called.

**Cause:** events do not bubble unless the event is created with `bubbles: true`. Passing an `init` object also replaces the defaults, so `bubbles` must be set again.

**Fix:** pass `bubbles: true` in the `init` object. See [Dispatching and listening to events](events.md#bubbling).

## A component throws "render is not implemented" on connect

**Symptom:** a class that extends `Clay` throws `KhnumError` as soon as it is added to the page.

**Cause:** the default `render()` throws, so a component that does not override it fails on connect.

**Fix:** implement `render()`. See [Creating elements with mold, and writing a Clay component](mold-and-clay.md#clay-the-base-class).

## `mold()` throws on the second argument

**Symptom:** `mold("div", 42)` throws `KhnumError`.

**Cause:** the second argument must be an attributes object, a `Node` or a string.

**Fix:** pass one of those, or put the value in a child position. See [Creating elements with mold, and writing a Clay component](mold-and-clay.md#mold-creating-elements).
