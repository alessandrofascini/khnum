import {KhnumError} from "@/errors";

export type MoldStyle = Partial<
  Record<keyof CSSStyleDeclaration | `${string}-${string}`, string | undefined>
>;
export type MoldAttributes = Record<string, unknown> & {style?: MoldStyle};
export type MoldChild = Node | string | null | undefined;

type MoldTarget<T extends HTMLElement> = string | (new () => T);

function applyAttributes(el: HTMLElement, props: MoldAttributes): void {
  const styleStr = "style";
  for (const name in props) {
    if (name === styleStr || props[name] == null) continue;
    el.setAttribute(name, String(props[name]));
  }
  const style = props.style;
  if (style) {
    for (const prop in style) {
      const value = (style as Record<string, string | undefined>)[prop];
      if (value === undefined) continue;
      if (prop.includes("-")) {
        // CSS names and custom properties: "background-color", "--gap"
        el.style.setProperty(prop, value);
      } else {
        // camelCase names: "backgroundColor", "color", "cssFloat"
        (el.style as unknown as Record<string, string>)[prop] = value;
      }
    }
  }
}

/** Hyperscript-style element factory. `props` may be an attributes object, or omitted in favor of a first child. */
export function mold<T extends HTMLElement>(
  target: new () => T,
  propsOrChild?: MoldAttributes | MoldChild,
  ...children: MoldChild[]
): T;
export function mold<K extends keyof HTMLElementTagNameMap>(
  target: K,
  propsOrChild?: MoldAttributes | MoldChild,
  ...children: MoldChild[]
): HTMLElementTagNameMap[K];
export function mold(
  target: string | (new () => HTMLElement),
  propsOrChild?: MoldAttributes | MoldChild,
  ...children: MoldChild[]
): HTMLElement;
export function mold<T extends HTMLElement>(
  target: MoldTarget<T>,
  propsOrChild?: MoldAttributes | MoldChild,
  ...children: MoldChild[]
): T {
  const el = (typeof target === "string" ? document.createElement(target) : new target()) as T;

  if (propsOrChild != null) {
    if (propsOrChild instanceof Node || typeof propsOrChild === "string") {
      el.append(propsOrChild);
    } else if (typeof propsOrChild === "object") {
      applyAttributes(el, propsOrChild as MoldAttributes);
    } else {
      throw new KhnumError(
        "mold",
        `Invalid type of props: "${typeof propsOrChild}". Type can only be Node | Object | string.`,
      );
    }
  }

  for (const child of children) {
    if (child != null) el.append(child);
  }

  return el;
}
