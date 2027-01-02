import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const routes = JSON.parse(readFileSync(join(root, "scripts/seo-114-routes.json"), "utf8"));
const bundle = join(root, ".seo-ssr-test/entry.js");
if (!existsSync(bundle)) throw new Error("Missing SSR bundle");
const { renderRoute } = await import(pathToFileURL(bundle).href);
if (typeof renderRoute !== "function") throw new Error("SSR bundle missing renderRoute");

const languagePairs = [
  ["/el-paso-employment-lawyers", "/es/abogados-de-derecho-laboral-el-paso"],
  ["/el-paso-family-lawyers", "/es/abogados-de-derecho-familiar-el-paso"],
  ["/el-paso-criminal-defense-lawyers", "/es/abogados-de-defensa-penal-el-paso"],
  ["/el-paso-immigration-lawyers", "/es/abogados-de-inmigracion-el-paso"],
  ["/el-paso-car-accident-lawyers", "/es/abogados-de-accidentes-de-auto-el-paso"],
];
for (const path of ["/", ...routes]) {
  const file = join(root, "dist", path.slice(1), "index.html");
  if (!existsSync(file)) throw new Error(`Missing generated HTML for ${path}`);
  const source = readFileSync(file, "utf8");
  const rootRx = /<div id="root"><\/div>/g;
  if ([...source.matchAll(rootRx)].length !== 1) throw new Error(`${path}: expected one empty root`);
  const rendered = await renderRoute(path);
  const hydrationMarker = path === "/"
    ? "homepage"
    : path === "/el-paso-personal-injury-lawyers"
      ? "personal-injury"
      : "";

  const rootAttribute = hydrationMarker
    ? ' data-ssr="' + hydrationMarker + '"'
    : "";

  let output = source.replace(
    rootRx,
    () => '<div id="root"' + rootAttribute + '>' + rendered + '</div>'
  );
  if ((output.match(/<h1\b/gi) ?? []).length !== 1) throw new Error(`${path}: invalid final H1`);

  const pair = languagePairs.find(([en, es]) => path === en || path === es);
  if (pair) {
    const [en, es] = pair;
    const base = "https://www.elpasosbestlawyers.com";
    const alternates = `<link rel="alternate" hreflang="en-US" href="${base}${en}/" />\n` +
      `<link rel="alternate" hreflang="es-US" href="${base}${es}/" />\n`;
    if ((output.match(/<\/head>/gi) ?? []).length !== 1) throw Error(`${path}: missing unique head`);
    if (/hreflang="(?:en-US|es-US)"/.test(output)) throw Error(`${path}: preexisting hreflang requires review`);
    output = output.replace("</head>", `${alternates}</head>`);
  }
  writeFileSync(file, output);
  console.log(`SSR: ${path}`);
}
