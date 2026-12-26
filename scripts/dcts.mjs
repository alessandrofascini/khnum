// Writes a .d.cts file beside every .d.ts file, so that `require` gets CommonJS types.
import {readFileSync, readdirSync, writeFileSync} from "node:fs";
import {join} from "node:path";

for (const name of readdirSync("dist", {recursive: true})) {
  if (!name.endsWith(".d.ts")) continue;
  const text = readFileSync(join("dist", name), "utf8");
  writeFileSync(
    join("dist", name.replace(/\.ts$/, ".cts")),
    text.replace(/(from ['"]\.[^'"]*)\.js(['"])/g, "$1.cjs$2"),
  );
}
