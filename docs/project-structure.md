# Suggested project structure

This guide shows how to organize an application that uses khnum. It is a suggestion, not a rule of the library. khnum does not read your folder layout, and you can change it freely.

The main idea: group code by the feature it serves, keep one small shared layer for code that does not depend on any feature, and keep the setup that runs once in one place. Code that changes together should live close together.

## Recommended layout

```text
src/
├── app/                 # Startup: registers components, creates the root, global state
│   ├── main.ts          # entry point: imports the components and calls their fire()
│   └── store.ts         # only state that is truly global
├── features/            # One folder per business feature
│   ├── auth/
│   │   ├── components/  # Shape and Ennead components of this feature
│   │   ├── services/    # fetch calls and server-side data for this feature
│   │   ├── types.ts     # types used by this feature
│   │   ├── auth.test.ts # tests live next to the code they cover
│   │   └── index.ts     # public entry point of the feature
│   ├── products/
│   └── dashboard/
├── pages/               # Top-level components that compose features into a screen
├── layouts/             # Components for the page frame: header, sidebar, containers
├── shared/              # Feature-agnostic code, usable from any folder above
│   ├── components/      # reusable elements: button, modal, and similar
│   ├── utils/           # pure helpers
│   └── constants/
└── styles/
```

## Mapping from a React-style layout

Many frontend guides use this layout. Here is how its parts map to khnum:

| Common folder            | In a khnum app                 | Why                                                                       |
| ------------------------ | ------------------------------ | ------------------------------------------------------------------------- |
| `app/`                   | entry point and `fire()` calls | khnum components register themselves once, at startup                     |
| `features/*/components/` | `Shape` and `Ennead` classes   | a component is a class, so it lives in the feature that uses it           |
| `features/*/hooks/`      | not needed                     | khnum has no hooks; put shared logic in a helper function or a base class |
| `features/*/services/`   | fetch calls and data mapping   | keeps network code out of the components                                  |
| `shared/components/`     | reusable elements              | only for components that know nothing about a feature                     |
| `shared/utils/`          | pure functions                 | the same as in any project                                                |

## Rules

**One-way dependencies.** Code flows in one direction: `shared/` and `app/` are used by everything, `features/` uses `shared/`, and `pages/` and `layouts/` use `features/`. Never the other way. A component in `shared/` must not import from `features/`.

**Keep `shared/components/` for reusable elements only.** Every other component belongs in its feature folder. A component is shared only when a second feature needs it, not before.

**Import a feature through its `index.ts`.** The `index.ts` file is the feature's public API. It exports the components a page needs and nothing else. Other code imports `features/auth`, not `features/auth/components/login-form`.

**Features do not import each other.** If two features need the same code, move that code to `shared/`. A feature that needs data from another feature should go through that feature's `index.ts`, and only for a stable export.

**Register each component once.** Call `fire()` on the root components in `app/main.ts`. Declare each child component in its parent's `dependencies` argument (see [Registering child components](#registering-child-components)), so that `fire()` registers it first. Do not call `fire()` on a child in another file, because the order is then easy to miss. Calling `fire()` again for the same class is safe, because it does nothing once the tag is registered. The risk is two different classes with the same tag: the second `fire()` returns without an error, and the second class is never registered. Give each tag one class, and keep the tag names unique across the app.

**Keep the element's state in the component.** A component owns the fields it renders. Use a suffix such as `labelEl` for element fields, and avoid the `_<PropName>` prefix, which khnum uses for attribute storage. See [USAGE.md](../USAGE.md).

**Keep server data in `services/`.** Components call a service to load data and then set their own fields. A component should not build URLs or parse API responses itself.

**Put tests next to the code they cover.** For example, `features/auth/components/login-form.test.ts` sits next to the component.

**Start small.** Begin with `components/`, `services/` and `shared/utils/`. Add other folders when the code needs them.

## Registering child components

`Shape` takes an optional third argument, `dependencies`: a list of components, or any other object with a `fire()` method. When you call `fire()` on a component, khnum first calls `fire()` on each dependency, and then registers the component. It does this only on the first call, so a second `fire()` does nothing.

Pass the children that a component uses as its dependencies:

```ts
import {Shape} from "khnum";
import {CardHeader} from "../components/card-header";
import {CardFooter} from "../components/card-footer";

export class Card extends Shape("x-card", ["title"], [CardHeader, CardFooter]) {
  render(): void {
    this.replaceChildren(new CardHeader(), new CardFooter());
  }
}
```

With this, `app/main.ts` needs to call `fire()` only on `Card`:

```ts
import {Card} from "@/features/cards";

Card.fire(); // also registers CardHeader and CardFooter first
```

The same works for a container made with `Ennead`. Each child added with `.use(...)` is a dependency of the container, so the container's `fire()` registers the children first:

```ts
import {Ennead} from "khnum";

export const CardList = new Ennead("x-card-list").use(CardHeader, CardFooter).build();
```

Use `dependencies` for children that a component renders itself. Do not use it to list every component in the app: it creates a chain of `fire()` calls, and a component that is not used by its parent should be registered where it is needed.

## When the application gets large

- **Stricter layers.** [Feature-Sliced Design](https://feature-sliced.design/) adds layers such as `entities` and `widgets` between `features` and `shared`. Each layer imports only from the layers below it.
- **Monorepo.** Use npm or pnpm workspaces when several apps share one component library. Put the shared library in `packages/` and each app in `apps/`.

## Enforcing the rules

Path aliases such as `@/features/...` make imports easier to read. An ESLint rule enforces the boundaries. The example below uses `import/no-restricted-paths` from `eslint-plugin-import` 2.32.0 with ESLint 9.39.5, and it was checked on a sample TypeScript project. It forbids two things: a feature importing another feature's internal files, and `shared/` importing from `features/`. Importing another feature through its `index.ts` stays allowed.

```js
// eslint.config.mjs
import importPlugin from "eslint-plugin-import";

export default [
  {
    files: ["src/**/*.ts"],
    plugins: {import: importPlugin},
    settings: {"import/resolver": {node: {extensions: [".ts"]}}},
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              target: "./src/features/auth",
              from: "./src/features/products",
              except: ["./index.ts"],
            },
            {target: "./src/shared", from: "./src/features"},
          ],
        },
      ],
    },
  },
];
```

Each zone is one pair of folders that must stay apart. The `except` paths are relative to the `from` folder, and they must use the same file extension as the project.

`tsc --noEmit` fails on an import that does not resolve, so a missing file fails before it reaches the browser. It does not enforce the boundaries between folders. The ESLint rule does that.
