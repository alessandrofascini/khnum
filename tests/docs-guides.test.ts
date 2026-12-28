import {describe, expect, it, vi} from "vitest";
import {ChangedEvent, DtoEvent, EventDecorator} from "../src/events";
import {Ennead} from "../src/ennead";
import {Shape} from "../src/shape";

// These tests check the behavior that docs/*.md describes. If one fails, fix the guide or the code.

describe("docs: events", () => {
  it("creates non-bubbling events by default", () => {
    const Opened = EventDecorator("docs-opened");
    expect(new Opened().bubbles).toBe(false);
  });

  it("uses defaultInit when no init is passed, and replaces it when one is", () => {
    const ValueChanged = ChangedEvent<number>("docs-value-changed", {bubbles: true});
    expect(new ValueChanged(1, 0).bubbles).toBe(true);
    const replaced = new ValueChanged(1, 0, {composed: true});
    expect(replaced.bubbles).toBe(false);
    expect(replaced.composed).toBe(true);
  });

  it("carries newVal and oldVal, and value for DtoEvent", () => {
    const ValueChanged = ChangedEvent<number>("docs-changed-payload");
    const changed = new ValueChanged(2, 1);
    expect([changed.newVal, changed.oldVal]).toEqual([2, 1]);
    const Added = DtoEvent<string>("docs-dto-payload");
    expect(new Added("x").value).toBe("x");
  });
});

describe("docs: Shape", () => {
  it("does not write the attribute when the property is set", () => {
    class Card extends Shape<{label: string | null}>("docs-card-prop", ["label"]) {}
    Card.fire();
    const card = new Card();
    card.label = "Ada";
    expect(card.hasAttribute("label")).toBe(false);
    expect(card.label).toBe("Ada");
  });

  it("updates the property when the attribute is set", () => {
    class Card extends Shape<{label: string | null}>("docs-card-attr", ["label"]) {}
    Card.fire();
    const card = new Card();
    card.setAttribute("label", "Ada");
    expect(card.label).toBe("Ada");
  });

  it("calls render<PropName>() on a property change only while connected", () => {
    const spy = vi.fn();
    class Greeting extends Shape<{label: string | null}>("docs-greeting", ["label"]) {
      render(): void {}
      renderLabel(): void {
        spy();
      }
    }
    Greeting.fire();
    const el = new Greeting();
    el.label = "a";
    expect(spy).not.toHaveBeenCalled();
    document.body.append(el);
    el.label = "b";
    expect(spy).toHaveBeenCalledTimes(1);
    el.remove();
  });
});

describe("docs: Ennead", () => {
  it("registers children before the container", () => {
    const order: string[] = [];
    class Title extends Shape<{label: string | null}>("docs-title", ["label"]) {
      static fire(): void {
        order.push("title");
        super.fire();
      }
      render(): void {
        this.textContent = this.label ?? "";
      }
    }
    class Subtitle extends Shape<{label: string | null}>("docs-subtitle", ["label"]) {
      render(): void {
        this.textContent = this.label ?? "";
      }
    }
    const Header = new Ennead("docs-header").use(Title, Subtitle).build();
    Header.fire();
    expect(order).toEqual(["title"]);
    expect(customElements.get("docs-subtitle")).toBeDefined();
    expect(customElements.get("docs-header")).toBe(Header);
  });

  it("forwards a changed value to each child that declares the attribute, and removes it on null", () => {
    class Title extends Shape<{label: string | null}>("docs-fwd-title", ["label"]) {
      render(): void {
        this.textContent = this.label ?? "";
      }
    }
    class Subtitle extends Shape<{label: string | null}>("docs-fwd-subtitle", ["label"]) {
      render(): void {
        this.textContent = this.label ?? "";
      }
    }
    const Header = new Ennead("docs-fwd-header").use(Title, Subtitle).build();
    Header.fire();
    const header = new Header();
    document.body.append(header);
    header.label = "Settings";
    expect(header.querySelector("docs-fwd-title")?.getAttribute("label")).toBe("Settings");
    expect(header.querySelector("docs-fwd-subtitle")?.getAttribute("label")).toBe("Settings");
    header.label = null;
    expect(header.querySelector("docs-fwd-title")?.hasAttribute("label")).toBe(false);
    header.remove();
  });
});

describe("docs: mold", () => {
  it("appends a string or Node passed in place of props, then the rest of the children", async () => {
    const {mold} = await import("../src/mold");
    const inner = mold("i", "x");
    const el = mold("div", inner, "after", null, undefined);
    expect(el.innerHTML).toBe("<i>x</i>after");
  });

  it("sets camelCase style names on el.style, and hyphenated names with setProperty", async () => {
    const {mold} = await import("../src/mold");
    const el = mold("div", {style: {backgroundColor: "red", "--gap": "4px", color: undefined}});
    expect(el.style.backgroundColor).toBe("red");
    expect(el.style.getPropertyValue("--gap")).toBe("4px");
    expect(el.style.color).toBe("");
  });

  it("skips null and undefined attribute values", async () => {
    const {mold} = await import("../src/mold");
    const el = mold("button", {type: "submit", disabled: null, title: undefined});
    expect(el.getAttribute("type")).toBe("submit");
    expect(el.hasAttribute("disabled")).toBe(false);
    expect(el.hasAttribute("title")).toBe(false);
  });

  it("creates an instance of a custom element constructor", async () => {
    const {mold} = await import("../src/mold");
    class Box extends Shape("docs-mold-box") {
      render(): void {}
    }
    Box.fire();
    const box = mold(Box, {id: "b1"});
    expect(box).toBeInstanceOf(Box);
    expect(box.id).toBe("b1");
  });

  it("throws KhnumError for a props argument that is neither object, Node nor string", async () => {
    const {mold} = await import("../src/mold");
    const {KhnumError} = await import("../src/errors");
    expect(() => mold("div", 42 as never)).toThrow(KhnumError);
  });
});

describe("docs: Clay", () => {
  it("runs render() on connect and cleanups on disconnect", async () => {
    const {Clay} = await import("../src/clay");
    const cleanup = vi.fn();
    const render = vi.fn();
    class Plain extends Clay {
      render(): void {
        render();
        this.beforeDisconnect(cleanup);
      }
    }
    customElements.define("docs-clay-plain", Plain);
    const el = new Plain();
    document.body.append(el);
    expect(render).toHaveBeenCalledTimes(1);
    el.remove();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("removes a listener added with addEventListener when the element disconnects", async () => {
    const {Clay} = await import("../src/clay");
    const onClick = vi.fn();
    class Button extends Clay {
      render(): void {
        this.addEventListener("click", onClick);
      }
    }
    customElements.define("docs-clay-button", Button);
    const el = new Button();
    document.body.append(el);
    el.dispatchEvent(new Event("click"));
    expect(onClick).toHaveBeenCalledTimes(1);
    el.remove();
    el.dispatchEvent(new Event("click"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("keeps an on* handler across a move, but drops an addEventListener listener added from outside", async () => {
    const {Clay} = await import("../src/clay");
    class Mover extends Clay {
      render(): void {}
    }
    customElements.define("docs-clay-mover", Mover);
    const el = new Mover();
    const onProperty = vi.fn();
    const onListener = vi.fn();
    el.onclick = onProperty;
    el.addEventListener("click", onListener);
    document.body.append(el);
    el.dispatchEvent(new Event("click"));
    expect(onProperty).toHaveBeenCalledTimes(1);
    expect(onListener).toHaveBeenCalledTimes(1);
    el.remove();
    document.body.append(el);
    el.dispatchEvent(new Event("click"));
    expect(onProperty).toHaveBeenCalledTimes(2);
    expect(onListener).toHaveBeenCalledTimes(1);
  });

  it("throws KhnumError from the default render()", async () => {
    const {Clay} = await import("../src/clay");
    const {KhnumError} = await import("../src/errors");
    class Bare extends Clay {}
    customElements.define("docs-clay-bare", Bare);
    expect(() => new Bare().render()).toThrow(KhnumError);
  });
});

describe("docs: README Widget example", () => {
  it("renders the label and toggles the active class from the attributes", async () => {
    const {mold} = await import("../src/mold");
    type Props = {isActive: string | null; label: string | null};

    class Widget extends Shape<Props>("readme-widget", ["is-active", "label"]) {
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

    document.body.innerHTML = '<readme-widget is-active label="Ready"></readme-widget>';
    const el = document.querySelector("readme-widget") as Widget;
    expect(el.textContent).toBe("Ready");
    expect(el.classList.contains("active")).toBe(true);

    el.removeAttribute("is-active");
    expect(el.classList.contains("active")).toBe(false);

    el.label = "Done";
    expect(el.textContent).toBe("Done");
    document.body.innerHTML = "";
  });
});

describe("docs: README Widget getter variant", () => {
  it("finds the label element with a getter and does not create a second one", async () => {
    const {mold} = await import("../src/mold");
    type Props = {isActive: string | null; label: string | null};

    class Badge extends Shape<Props>("readme-badge", ["is-active", "label"]) {
      get labelEl(): HTMLElement {
        return this.querySelector(":scope > span") ?? mold("span");
      }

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
    Badge.fire();

    document.body.innerHTML = '<readme-badge is-active label="Ready"></readme-badge>';
    const el = document.querySelector("readme-badge") as Badge;
    expect(el.textContent).toBe("Ready");
    expect(el.querySelectorAll("span").length).toBe(1);

    el.label = "Done";
    expect(el.textContent).toBe("Done");
    expect(el.querySelectorAll("span").length).toBe(1);
    document.body.innerHTML = "";
  });
});
