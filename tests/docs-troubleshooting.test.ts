import {describe, expect, it, vi} from "vitest";
import {Clay} from "../src/clay";
import {Ennead} from "../src/ennead";
import {Shape} from "../src/shape";

// These tests check the pitfalls that docs/troubleshooting.md describes.

describe("troubleshooting: names", () => {
  it("a property named title no longer sets the native title attribute", () => {
    class Tip extends Shape<{title: string | null}>("ts-tip-title", ["title"]) {}
    Tip.fire();
    const tip = new Tip();
    tip.title = "Hello";
    expect(tip.hasAttribute("title")).toBe(false);
  });

  it("markup title still sets the attribute, and the property reads it", () => {
    class Tip extends Shape<{title: string | null}>("ts-tip-markup", ["title"]) {}
    Tip.fire();
    const tip = new Tip();
    tip.setAttribute("title", "Hello");
    expect(tip.title).toBe("Hello");
  });
});

describe("troubleshooting: timing", () => {
  it("render<PropName>() does not run before the element is connected", () => {
    const spy = vi.fn();
    class Badge extends Shape<{label: string | null}>("ts-badge-early", ["label"]) {
      render(): void {}
      renderLabel(): void {
        spy();
      }
    }
    Badge.fire();
    const badge = new Badge();
    badge.label = "New";
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("troubleshooting: listeners", () => {
  it("a listener added to a child from outside is dropped when the child moves", () => {
    const onClick = vi.fn();
    const parent = document.createElement("div");
    document.body.append(parent);
    class Item extends Clay {
      render(): void {}
    }
    customElements.define("ts-item", Item);
    const item = new Item();
    parent.append(item);
    document.body.append(item);
    item.addEventListener("click", onClick);
    item.dispatchEvent(new Event("click"));
    expect(onClick).toHaveBeenCalledTimes(1);
    document.body.append(item);
    item.dispatchEvent(new Event("click"));
    expect(onClick).toHaveBeenCalledTimes(1);
    parent.remove();
    item.remove();
  });

  it("a handler shared by two components is removed for both when one removes it", () => {
    const handler = vi.fn();
    class A extends Clay {
      render(): void {
        this.addEventListener("ts-shared", handler, undefined, document);
      }
    }
    customElements.define("ts-shared-a", A);
    class B extends Clay {
      render(): void {
        this.addEventListener("ts-shared", handler, undefined, document);
      }
    }
    customElements.define("ts-shared-b", B);
    const a = new A();
    const b = new B();
    document.body.append(a, b);
    a.remove();
    document.dispatchEvent(new Event("ts-shared"));
    expect(handler).not.toHaveBeenCalled();
    b.remove();
  });
});

describe("troubleshooting: rendering", () => {
  it("replaceChildren(null) writes the text 'null'", () => {
    const el = document.createElement("div");
    el.replaceChildren(null as unknown as string);
    expect(el.textContent).toBe("null");
  });

  it("a container creates new children on each render, so child state does not survive", () => {
    class Child extends Shape<{label: string | null}>("ts-child", ["label"]) {
      render(): void {}
    }
    const Box = new Ennead("ts-box").use(Child).build();
    Box.fire();
    const box = new Box();
    document.body.append(box);
    const first = box.querySelector("ts-child");
    box.remove();
    document.body.append(box);
    const second = box.querySelector("ts-child");
    expect(first).not.toBe(second);
    box.remove();
  });

  it("two children that declare the same attribute both receive it", () => {
    class One extends Shape<{label: string | null}>("ts-one", ["label"]) {
      render(): void {}
    }
    class Two extends Shape<{label: string | null}>("ts-two", ["label"]) {
      render(): void {}
    }
    const Pair = new Ennead("ts-pair").use(One, Two).build();
    Pair.fire();
    const pair = new Pair();
    document.body.append(pair);
    pair.label = "shared";
    expect(pair.querySelector("ts-one")?.getAttribute("label")).toBe("shared");
    expect(pair.querySelector("ts-two")?.getAttribute("label")).toBe("shared");
    pair.remove();
  });
});
