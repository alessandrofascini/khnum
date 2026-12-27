import {existsSync} from "node:fs";
import {dirname, relative, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";
import dts from "vite-plugin-dts";

const srcDir = fileURLToPath(new URL("./src", import.meta.url));

// Declarations must not keep "@/..." or extensionless paths: node16 and nodenext refuse them.
// Rewrite each relative or "@/" import to a relative path with ".js" ("./events" becomes
// "./events/index.js"). The source keeps its "@/" imports.
const fixImports = (filePath: string, content: string): string =>
  content.replace(
    /(from ["'])((?:\.{1,2}\/|@\/)[^"']+?)(["'])/g,
    (_match, open: string, spec: string, close: string) => {
      let target: string;
      if (spec.startsWith("@/")) {
        const fromDir = relative(dirname(filePath), srcDir);
        target = spec.replace(/^@\//, fromDir === "" ? "./" : `${fromDir}/`);
      } else {
        target = spec;
      }
      if (/\.(js|json|mjs|cjs)$/.test(target)) return `${open}${target}${close}`;
      const srcFolder = resolve(srcDir, relative(resolve("dist"), dirname(filePath)));
      const isFile = existsSync(`${resolve(srcFolder, target)}.ts`);
      return `${open}${target}${isFile ? "" : "/index"}.js${close}`;
    },
  );

export default defineConfig({
  resolve: {alias: {"@": srcDir}},
  plugins: [
    dts({
      include: ["src"],
      beforeWriteFile: (filePath, content) => ({
        filePath,
        content: fixImports(filePath, content),
      }),
    }),
  ],
  build: {
    lib: {
      entry: "src/index.ts",
      name: "Khnum",
      fileName: "khnum",
    },
  },
});
