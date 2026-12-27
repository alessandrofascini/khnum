import {describe, expect, it, vi} from "vitest";
import {Ennead} from "../src/ennead";
import {mold} from "../src/mold";
import {Shape} from "../src/shape";

type ChildProps = {label: string | null};

describe("Ennead", () => {
  it("dedupes attributeNames added via .attributeNames()", () => {
    const Widget = new Ennead("ennead-attrs").attributeNames("foo", "bar", "foo").build();
    expect([...Widget.attributeNames].sort()).toEqual(["bar", "foo"]);
  });

  it("dedupes dependencies added via .dependencies(), firing each only once", () => {
    const dep = {fire: vi.fn()};
    const Widget = new Ennead("ennead-deps").dependencies(dep, dep).build();
    Widget.fire();
    expect(dep.fire).toHaveBeenCalledTimes(1);
  });

  it("fire() is idempotent: a second call does not re-register or re-fire dependencies", () => {
    const dep = {fire: vi.fn()};
    const Widget = new Ennead("ennead-fire-once").dependencies(dep).build();
    Widget.fire();
    expect(customElements.get("ennead-fire-once")).toBe(Widget);
    expect(() => Widget.fire()).not.toThrow();
    expect(dep.fire).toHaveBeenCalledTimes(1);
  });

  it(".use() merges a component's own attributeNames and registers it as a dependency", () => {
    class Child extends Shape<ChildProps>("ennead-use-child", ["label"]) {
      render(): void {}
    }
    const Widget = new Ennead("ennead-use").use(Child).build();
    expect(Widget.attributeNames).toEqual(["label"]);

    Widget.fire();
    expect(customElements.get("ennead-use-child")).toBe(Child);
  });

  it("renders one child instance per used component and applies matching attributes from its own props", () => {
    class Child extends Shape<ChildProps>("ennead-render-child", ["label"]) {
      render(): void {
        this.textContent = this.label ?? "";
      }
    }
    const Widget = new Ennead("ennead-render").use(Child).build();
    Widget.fire();

    const el = new Widget();
    el.label = "hello";
    document.body.append(el);

    expect(el.children.length).toBe(1);
    const child = el.children[0] as InstanceType<typeof Child>;
    expect(child).toBeInstanceOf(Child);
    expect(child.getAttribute("label")).toBe("hello");
    expect(child.textContent).toBe("hello");

    el.remove();
  });

  it("does not set an attribute on the child when the container's matching prop is null", () => {
    class Child extends Shape<ChildProps>("ennead-null-child", ["label"]) {
      render(): void {}
    }
    const Widget = new Ennead("ennead-null").use(Child).build();
    Widget.fire();

    const el = new Widget();
    document.body.append(el);

    expect(el.children[0]?.hasAttribute("label")).toBe(false);
    el.remove();
  });

  it("attributeChangedCallback fans an attribute change out to every current child node", () => {
    const calls: Array<[string, string | null, string | null]> = [];
    class Child extends Shape<ChildProps>("ennead-fanout-child", ["label"]) {
      render(): void {}
      override attributeChangedCallback(
        name: string,
        oldValue: string | null,
        newValue: string | null,
      ): void {
        calls.push([name, oldValue, newValue]);
        super.attributeChangedCallback(name, oldValue, newValue);
      }
    }
    const Widget = new Ennead("ennead-fanout").use(Child).build();
    Widget.fire();

    const el = new Widget();
    document.body.append(el);
    calls.length = 0; // ignore anything triggered by the initial render/upgrade

    el.attributeChangedCallback("label", null, "hi");
    expect(calls).toEqual([["label", null, "hi"]]);

    el.remove();
  });

  it("passes one container attribute to two children that declare it, and not to a child that does not", () => {
    class A extends Shape<ChildProps>("ennead-two-a", ["label"]) {
      declare text?: HTMLElement;
      render(): void {
        this.replaceChildren(this.renderLabel());
      }
      renderLabel(): HTMLElement {
        this.text ??= document.createElement("b");
        this.text.textContent = `a:${this.label ?? "none"}`;
        return this.text;
      }
    }
    class B extends Shape<ChildProps>("ennead-two-b", ["label"]) {
      declare text?: HTMLElement;
      render(): void {
        this.replaceChildren(this.renderLabel());
      }
      renderLabel(): HTMLElement {
        this.text ??= document.createElement("b");
        this.text.textContent = `b:${this.label ?? "none"}`;
        return this.text;
      }
    }
    class C extends Shape<{other: string | null}>("ennead-two-c", ["other"]) {
      render(): void {
        this.textContent = "c";
      }
    }
    const Widget = new Ennead("ennead-two").use(A).use(B).use(C).build();
    Widget.fire();

    const el = new Widget();
    document.body.append(el);
    const [a, b, c] = [...el.children] as HTMLElement[];

    el.setAttribute("label", "one");
    expect(a?.textContent).toBe("a:one");
    expect(b?.textContent).toBe("b:one");
    expect(c?.hasAttribute("label")).toBe(false);

    el.label = "two";
    expect(a?.textContent).toBe("a:two");
    expect(b?.textContent).toBe("b:two");

    el.remove();
  });

  it("forwards an attribute from mold() and from markup to the children", () => {
    class Child extends Shape<ChildProps>("ennead-attr-child", ["label"]) {
      render(): void {}
    }
    const Widget = new Ennead("ennead-attr").use(Child).build();
    Widget.fire();

    const molded = mold(Widget, {label: "hi"});
    document.body.append(molded);
    expect(molded.children[0]?.getAttribute("label")).toBe("hi");

    document.body.insertAdjacentHTML("beforeend", '<ennead-attr label="hi"></ennead-attr>');
    const parsed = document.body.lastElementChild!;
    expect(parsed.children[0]?.getAttribute("label")).toBe("hi");

    molded.remove();
    parsed.remove();
  });

  it("build() snapshots the current configuration -- later .use() calls do not affect an already-built Container", () => {
    class Child extends Shape<ChildProps>("ennead-snapshot-child", ["label"]) {
      render(): void {}
    }
    const builder = new Ennead("ennead-snapshot");
    const Widget = builder.build();
    builder.use(Child);
    expect(Widget.attributeNames).toEqual([]);
  });
});
