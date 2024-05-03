import { bundle } from "https://deno.land/x/emit@0.40.0/mod.ts";
// 'deno install --global' is useful enough, just out of curiosity
const result = await bundle("./main.ts");

const distDirPath = "dist";
if (!Deno.statSync(distDirPath).isDirectory) {
  Deno.mkdirSync(distDirPath);
}

Deno.writeFileSync("./dist/bstmux.ts", new TextEncoder().encode(result.code));
