import { build } from "esbuild";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
const result = await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  format: "iife",
  target: "es2020",
  write: false,
  loader: { ".glb": "binary" },
  minify: true,
  legalComments: "inline",
});
const style = read("src/style.css").replaceAll(
  /FILE\((.*?)\)/g,
  (m, n) =>
    "url(data:font/woff;base64," +
    readFileSync("assets/" + n + ".woff").toString("base64") +
    ")",
);
const licenses = readdirSync("licenses")
  .map((f) => f + "\n" + read("licenses/" + f))
  .join("\n")
  .replaceAll("*/", "* /");
const script = (
  "/*\n" +
  licenses +
  "\n*/\n" +
  result.outputFiles[0].text
).replaceAll(/<\/script/gi, "<\\/script");
const html = read("src/template.html")
  .replace("/*STYLE*/", () => style)
  .replace("/*SCRIPT*/", () => script);
writeFileSync("NovaPop.html", html);
console.log(
  "Đã tạo NovaPop.html · " +
    Math.round(Buffer.byteLength(html) / 1024) +
    " KiB",
);
