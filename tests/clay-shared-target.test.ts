import {describe, expect, it, vi} from "vitest";
import {Clay} from "../src/clay";

function createHandler() {
  return vi.fn();
}

class SharedTargetClay extends Clay {
  // One function per instance: the DOM keeps a single registration per (type, listener, target),
  // so sharing one function between instances would let one instance's cleanup remove it for both.
  handler = createHandler();

  override render(): void {
    this.addEventListener("shared-target-escape", this.handler, undefined, document);
  }
}
customElements.define("shared-target-clay", SharedTargetClay);

describe("Clay listeners on a shared target", () => {
  it("two instances with their own function both hear an event on document", () => {
    const first = new SharedTargetClay();
    const second = new SharedTargetClay();
    document.body.append(first, second);

    document.dispatchEvent(new Event("shared-target-escape"));

    expect(first.handler).toHaveBeenCalledTimes(1);
    expect(second.handler).toHaveBeenCalledTimes(1);

    first.remove();
    second.remove();
  });

  it("removing the first instance does not stop the second from hearing the event", () => {
    const first = new SharedTargetClay();
    const second = new SharedTargetClay();
    document.body.append(first, second);

    first.remove();
    document.dispatchEvent(new Event("shared-target-escape"));

    expect(second.handler).toHaveBeenCalledTimes(1);
    expect(first.handler).not.toHaveBeenCalled();

    second.remove();
  });
});
