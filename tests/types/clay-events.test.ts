import {describe, expect, expectTypeOf, it, vi} from "vitest";
import {Clay} from "../../src/clay";

class TypedClay extends Clay {
  override render(): void {}
}
customElements.define("typed-events-clay", TypedClay);

class RuntimeClay extends Clay {
  override render(): void {}
}
customElements.define("runtime-events-clay", RuntimeClay);

describe("Clay typed events", () => {
  it("infers MouseEvent for 'click' and KeyboardEvent for 'keydown' listeners", () => {
    const el = new TypedClay();
    el.addEventListener("click", (event) => {
      expectTypeOf(event).toExtend<MouseEvent>();
      expectTypeOf(event).not.toBeAny();
      expectTypeOf(event).not.toEqualTypeOf<Event>();
    });
    el.addEventListener("keydown", (event) => {
      expectTypeOf(event).toExtend<KeyboardEvent>();
      expectTypeOf(event).not.toBeAny();
      expectTypeOf(event).not.toEqualTypeOf<Event>();
    });
  });

  it("accepts a named MouseEvent listener for 'click'", () => {
    const el = new TypedClay();
    const onClick = (_event: MouseEvent) => {};
    el.addEventListener("click", onClick);
  });

  it("rejects a KeyboardEvent listener for 'click'", () => {
    const el = new TypedClay();
    // @ts-expect-error a KeyboardEvent listener is not assignable to a 'click' (MouseEvent) listener
    el.addEventListener("click", (_event: KeyboardEvent) => {});
  });
});

describe("Clay typed events at runtime", () => {
  it("fires a MouseEvent listener and removes it when the element disconnects", () => {
    const el = new RuntimeClay();
    document.body.append(el);
    const listener = vi.fn((event: MouseEvent) => event.type);
    el.addEventListener("click", listener);

    el.dispatchEvent(new MouseEvent("click"));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toBeInstanceOf(MouseEvent);

    el.remove();
    el.dispatchEvent(new MouseEvent("click"));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
