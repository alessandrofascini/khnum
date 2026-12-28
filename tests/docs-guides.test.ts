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
