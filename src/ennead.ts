import {AttributeName} from "@/internal/attribute-name";
import {Shape, type AttributeMap, type Fireable, type Vessel} from "@/shape";
import {toRenderMethodName} from "@/utils";

type AnyVessel = Vessel<AttributeMap>;

/** Fluent builder that composes several vessels into one container custom element. */
export class Ennead {
  #tagName: string;
  #components = new Set<Vessel>();
  #attributeNames = new Set<string>();
  #dependencies = new Set<Fireable>();

  constructor(tagName: string) {
    this.#tagName = tagName;
  }

  attributeNames(...names: string[]): this {
    for (const name of names) this.#attributeNames.add(name);
    return this;
  }

  dependencies(...dependencies: Fireable[]): this {
    for (const dep of dependencies) this.#dependencies.add(dep);
    return this;
  }

  use(...components: Vessel[]): this {
    for (const component of components) {
      this.#components.add(component);
      for (const attr of component.attributeNames) this.#attributeNames.add(attr);
      this.#dependencies.add(component);
    }
    return this;
  }

  build(): AnyVessel {
    const components = Array.from(this.#components);
    const attributeNames = Array.from(this.#attributeNames);
    const dependencies = Array.from(this.#dependencies);
    const tagName = this.#tagName;

    // [attrName, propName] pairs per component, precomputed once here instead of
    // re-parsing each attribute name (via `new AttributeName(attr)`) on every render.
    const componentAttrPairs = components.map((ChildComponent) =>
      ChildComponent.attributeNames.map((attr): [string, string] => [
        attr,
        new AttributeName(attr).propName,
      ]),
    );

    class Container extends Shape<object>(tagName, attributeNames, dependencies) {
      render(): void {
        const children = components.map((ChildComponent, index) => {
          const child = new ChildComponent();
          for (const [attr, propName] of componentAttrPairs[index]) {
            const value = (this as unknown as Record<string, string | null>)[propName];
            if (value != null) child.setAttribute(attr, value);
          }
          return child;
        });
        this.replaceChildren.apply(this, children);
      }

      static fire(): void {
        if (customElements.get(tagName)) return;
        for (const dep of dependencies) dep.fire();
        customElements.define(tagName, this);
      }
    }

    // One render<Prop>() per attribute, called by Shape's setter when the container's
    // property or attribute changes. It copies the value to each child that declares the
    // attribute, through the child's own attribute, so the child's setter runs too.
    for (const attr of attributeNames) {
      const {attributeName, propName} = new AttributeName(attr);
      Object.defineProperty(Container.prototype, toRenderMethodName(propName), {
        configurable: true,
        value(this: HTMLElement): void {
          const value = (this as unknown as Record<string, string | null>)[propName];
          for (const child of this.children) {
            const names = (child.constructor as AnyVessel).attributeNames;
            if (!names?.includes(attributeName)) continue;
            if (value == null) child.removeAttribute(attributeName);
            else child.setAttribute(attributeName, value);
          }
        },
      });
    }

    return Container as unknown as AnyVessel;
  }
}
