# Changelog

## 1.1.1

No library code changed. The package is the same as 1.1.0, with more documentation.

### Docs

- `docs/`: guides for Shape, Ennead, events, mold and Clay, the project structure, and troubleshooting.
- USAGE.md: use `addEventListener` for every handler, not an `on*` property, and what disconnect does to each.
- README: a getter variant of the Shape example, and the status line for 1.1.0.
- A logo mark in `assets/logo-mark.svg`, and the README logo is centered.

## 1.1.0

### Added

- `Shape("tag", ["is-active", "label"])` types the properties from the attribute names, so `isActive` and `label` need no `Props` type. The explicit `Shape<Props>()` form still works. `render<Prop>()` methods are not typed, so a misspelled name is not reported.
- `Ennead` children get the container's attribute changes through each child's own attribute, so a child's setter and `render<Prop>()` run.
- `mold()` and `Ennead.use()` keep the element type of the component.
- `addEventListener` and `removeEventListener` are typed for DOM events.

### Changed

- Attribute names are converted to property names the same way as the DOM `dataset`. Every capital letter becomes a hyphen and a lowercase letter, so `XMLParser` becomes `x-m-l-parser`, and `grid-x-y` maps to `gridXY`. A name with a digit after a hyphen, such as `item-2`, becomes `item2`.
- A container forwards an attribute only to the children that declare it. Before, every child node received the change.

### Fixed

- A container forwards its own attribute and property changes to its children. Before, an attribute never reached the container's property, and a property set on a connected container reached no child (#1).
- Declarations resolve under `node16` and `nodenext` (#2).
- `mold()` skips `null` and `undefined` attribute values, instead of writing `"null"` (#7).
- `mold()` accepts camelCase and hyphenated style names (#6).

### Docs

- USAGE.md: listeners, cleanups that must not throw, field naming, rendering a part that updates, and passing attributes through a container.
- README: cleanup and listener notes, the `_<PropName>` convention, and attribute forwarding.
