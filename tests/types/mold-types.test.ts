import {describe, expect, expectTypeOf, it} from "vitest";
import {Ennead} from "../../src/ennead";
import {mold} from "../../src/mold";
import {Shape} from "../../src/shape";

type TypedProps = {label: string | null};

class TypedMold extends Shape<TypedProps>("typed-mold-child", ["label"]) {
  render(): void {}
}
TypedMold.fire();

describe("mold typed targets", () => {
  it("infers the instance type and its props from a constructor target", () => {
    const el = mold(TypedMold);
    expectTypeOf(el.label).toEqualTypeOf<string | null>();
    expectTypeOf(el).not.toBeAny();
  });

  it("infers HTMLInputElement for the 'input' tag name", () => {
    const input = mold("input");
    expectTypeOf(input).toExtend<HTMLInputElement>();
    expectTypeOf(input).not.toBeAny();
  });

  it("infers HTMLDivElement for the 'div' tag name", () => {
    const div = mold("div");
    expectTypeOf(div).toExtend<HTMLDivElement>();
    expectTypeOf(div).not.toBeAny();
  });

  it("creates an element that is an HTMLInputElement at runtime", () => {
    const input = mold("input", {type: "text"});
    expect(input).toBeInstanceOf(HTMLInputElement);
    expect(input.getAttribute("type")).toBe("text");
  });

  it("rejects assigning a tag-name result to a more specific element type", () => {
    // @ts-expect-error mold("div") is an HTMLDivElement, not an HTMLInputElement
    const input: HTMLInputElement = mold("div");
    expect(input).toBeDefined();
  });

  it("rejects assigning an unknown tag-name result to a specific element type", () => {
    // @ts-expect-error an unknown tag name is an HTMLElement; it cannot be claimed as an HTMLInputElement
    const input: HTMLInputElement = mold("x-unknown-tag");
    expect(input).toBeDefined();
  });
});

describe("Ennead.use typed components", () => {
  it("accepts a normally typed component without a cast", () => {
    const Widget = new Ennead("x-box").use(TypedMold).build();
    expectTypeOf(Widget).not.toBeAny();
    expect(Widget.attributeNames).toEqual(["label"]);
  });
});
