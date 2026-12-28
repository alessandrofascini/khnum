# Using listeners with khnum

## The rule

`addEventListener` on a khnum component removes the listener when that element disconnects, and only then. Moving an element counts as disconnecting it, because the browser removes it from the document and inserts it again.

So a listener lives as long as the element it was added to:

- A listener added to the component itself stays for the component's life, and `render()` adds it again after each reconnect.
- A listener added to another element (a child, the page, or a `Shape` instance you created from outside) is dropped when that element moves.

## Use addEventListener for handlers

Add every handler with `addEventListener`. Do not assign an `on*` property such as `element.onclick`:

```js
// Use this
this.addEventListener("click", () => this.count++);

// Not this
this.onclick = () => this.count++;
```

khnum removes `addEventListener` listeners when an element disconnects, and `render()` adds them again. khnum does not touch `on*` properties: `disconnectedCallback` removes only the listeners that `addEventListener` recorded. So an `on*` handler stays on the element after a disconnect, and an `addEventListener` listener on the same element does not. Assigning an `on*` property again replaces the old handler, so setting it in `render()` does not stack handlers. Using `addEventListener` alone keeps one rule for all handlers.

If a handler must survive a move, do not rely on a listener from outside the component. Listen on an element the page owns (see Pattern 4), or add the listener again after the move.

## Pattern 1: listen on the element you own

Add the listener to the component itself, usually in `render()`:

```js
class Counter extends Shape("x-counter", ["count"]) {
  render() {
    this.addEventListener("click", () => this.count++);
  }
}
Counter.fire();
```

The listener is removed when `Counter` disconnects and added again on the next `render()`, so it never duplicates.

## Pattern 2: react to a child

Do not add a listener to a child from the parent's `render()`. The child can move, and the listener is lost without any error. Listen on the parent instead, and let the child's event bubble up to it:

```js
// child: dispatch a bubbling event
this.dispatchEvent(new CustomEvent("save", {bubbles: true, composed: true, detail: this.value}));

// parent: listen on itself
class Form extends Shape("x-form") {
  render() {
    this.addEventListener("save", (event) => {
      console.log("saved", event.detail, "from", event.target);
    });
  }
}
Form.fire();
```

The parent's listener stays on the parent. The child can move inside the parent, and the event still reaches the parent. If the child leaves the parent, the parent no longer receives its events, which is expected.

## Pattern 3: listen on document or window

Pass the target as the fourth argument. The listener is still removed when the component disconnects:

```js
class Menu extends Shape("x-menu") {
  render() {
    const onEscape = () => this.close();
    this.addEventListener("keydown", onEscape, undefined, document);
  }
}
Menu.fire();
```

Create the handler inside the component, as above. A function shared by several components is one listener to the DOM. Removing it for one component removes it for all of them. See the next section.

## Pattern 4: listeners added from page code

If your page code adds a listener to a component, that listener is dropped when the component moves. Keep listeners that must survive moves on a wrapper element that the page owns:

```js
const wrapper = document.createElement("div");
wrapper.addEventListener("save", onSave); // the wrapper does not move with the child
wrapper.append(new Form());
document.body.append(wrapper);
```

## Cleanups must not throw

A cleanup registered with `beforeDisconnect`, or a listener removal that `addEventListener` registers for you, runs in a loop when the element disconnects. If one cleanup throws, the loop stops, so the cleanups after it do not run. The array is not reset, so the next disconnect runs the earlier cleanups again.

Catch errors inside your cleanup, because the library does not catch them for you:

```js
class Feed extends Shape("x-feed") {
  render() {
    const socket = new WebSocket("wss://example.com/feed");
    this.beforeDisconnect(() => {
      try {
        socket.close();
      } catch (error) {
        console.error("x-feed cleanup failed", error);
      }
    });
  }
}
Feed.fire();
```

## Naming your fields

For each attribute, khnum stores its value in a field named `_<PropName>` on the element. A field you declare with the same name shares that storage, and TypeScript does not report it:

```js
class Badge extends Shape("x-badge", ["label"]) {
  _label = mold("span"); // collides with the stored value of `label`
  render() {
    this.replaceChildren(this._label);
  }
}
```

Avoid the `_<PropName>` prefix for your own fields. For elements, use a suffix that says what the field is, such as `labelEl`:

```js
class Badge extends Shape("x-badge", ["label"]) {
  labelEl = mold("span");
  render() {
    this.replaceChildren(this.labelEl);
  }
}
```

## Rendering a part that updates

`render<PropName>()` runs when a property changes, and that can happen before `render()` has built the DOM. This happens when the element comes from markup, because the attributes are set before `connectedCallback`. So `render<PropName>()` must find or create the element it updates, and must not assume `render()` has already run.

Keep the element in a variable:

```js
class Tag extends Shape("x-tag", ["label"]) {
  declare text?: HTMLElement;

  render() {
    this.replaceChildren(this.renderLabel());
  }

  renderLabel() {
    this.text ??= mold("b");
    this.text.textContent = this.label ?? "";
    return this.text;
  }
}
Tag.fire();
```

Or find it in the element with a unique id:

```js
class Tag extends Shape("x-tag", ["label"]) {
  render() {
    this.replaceChildren(this.renderLabel());
  }

  renderLabel() {
    const el = this.querySelector(":scope > #label") ?? mold("b", {id: "label"});
    el.replaceChildren(this.label ?? "");
    return el;
  }
}
Tag.fire();
```

In both, `render()` inserts the element, and later changes update the same element. Use `?? ""`: `replaceChildren(null)` writes the text `"null"`.

## Passing attributes through a container

An `Ennead` container forwards its own attributes and properties to each child that declares them. A change to the container's `label` (attribute or property) is copied to every child with a `label` attribute:

```js
class Child extends Shape("x-child", ["label"]) {
  render(): void {
    this.textContent = this.label ?? "";
  }
  renderLabel(): void {
    this.render();
  }
}
Child.fire();
const Box = new Ennead("x-box").use(Child).build();
Box.fire();

const box = new Box();
document.body.append(box);
box.label = "hi"; // the child gets label="hi" and renderLabel() runs
```

If two children declare the same attribute, both receive it. The container does not choose between them, so give a child a different attribute name when it should not share a value.

## Why a shared function behaves differently

The DOM keeps one listener per function and event on a target, and it removes a listener by that function. When two components add the same function to `document`, the DOM keeps one listener. If one component removes it, the other component stops receiving the event, with no error.

To avoid this, create the handler inside each component (Pattern 3), or let the component that needs the listener own it and remove it when it no longer needs it.
