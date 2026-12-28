import {describe, expect, it} from "vitest";
import {Shape} from "../src/shape";

describe("Shape - fire() registration", () => {
  it("does not throw when fire() is called twice for the same class", () => {
    class Widget extends Shape("reg-same-class") {
      render(): void {}
    }
    Widget.fire();
    expect(() => Widget.fire()).not.toThrow();
    expect(customElements.get("reg-same-class")).toBe(Widget);
  });

  it("silently keeps the first class when a second class uses the same tag", () => {
    class First extends Shape("reg-same-tag") {
      render(): void {}
    }
    class Second extends Shape("reg-same-tag") {
      render(): void {}
    }
    First.fire();
    expect(() => Second.fire()).not.toThrow();
    expect(customElements.get("reg-same-tag")).toBe(First);
  });

  it("makes a raw customElements.define throw when the tag is already registered", () => {
    class A extends HTMLElement {}
    class B extends HTMLElement {}
    customElements.define("reg-raw-define", A);
    expect(() => customElements.define("reg-raw-define", B)).toThrow(DOMException);
  });
});
