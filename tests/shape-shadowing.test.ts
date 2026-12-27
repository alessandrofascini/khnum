import {describe, expect, it} from "vitest";
import {Shape} from "../src/shape";

describe("Shape - attribute names that shadow built-in members", () => {
  it("makes a 'title' attribute a component property that replaces the native title", () => {
    class Titled extends Shape<{title: string | null}>("shape-shadow-title", ["title"]) {
      render(): void {}
    }
    Titled.fire();
    const el = new Titled();
    document.body.append(el);
    el.title = "x";
    expect(el.title).toBe("x");
    expect(el.hasAttribute("title")).toBe(false);
    el.remove();
  });

  it("lets an 'is-connected' attribute replace the connection check used by render<Prop>()", () => {
    const calls: string[] = [];
    // Untyped on purpose: a typed "isConnected: string | null" conflicts with HTMLElement's boolean.
    class Connected extends Shape<object>("shape-shadow-connected", ["is-connected"]) {
      render(): void {}
      renderIsConnected(): void {
        calls.push("isConnected");
      }
    }
    Connected.fire();
    const el = new Connected();
    document.body.append(el);
    const props = el as unknown as Record<string, string | null>;
    props.isConnected = null;
    expect(calls).toEqual([]);
    props.isConnected = "x";
    expect(calls).toEqual(["isConnected"]);
    el.remove();
  });

  it("calls render<Prop>() for a non-clashing name such as 'heading' (control)", () => {
    const calls: string[] = [];
    class Headed extends Shape<{heading: string | null}>("shape-shadow-heading", ["heading"]) {
      render(): void {}
      renderHeading(): void {
        calls.push("heading");
      }
    }
    Headed.fire();
    const el = new Headed();
    document.body.append(el);
    el.heading = "x";
    expect(calls).toEqual(["heading"]);
    expect(el.heading).toBe("x");
    el.remove();
  });
});
