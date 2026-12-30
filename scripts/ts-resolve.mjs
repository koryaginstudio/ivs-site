import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

function candidates(specifier) {
  if (/\.tsx?$/i.test(specifier)) return [specifier, specifier.replace(/\.ts$/i, ".tsx"), specifier.replace(/\.tsx$/i, ".ts")];
  if (/\.[a-z0-9]+$/i.test(specifier)) return [specifier];
  return [specifier, specifier + ".ts", specifier + ".tsx", specifier + ".js", specifier + ".json"];
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    return { url: new URL("../node_modules/next/dist/compiled/server-only/empty.js", import.meta.url).href, shortCircuit: true };
  }
  if (!specifier.startsWith(".")) return nextResolve(specifier, context);
  const parent = context.parentURL ? fileURLToPath(new URL(".", context.parentURL)) : process.cwd();
  for (const candidate of candidates(specifier)) {
    const file = new URL(candidate, context.parentURL ?? pathToFile(parent));
    if (existsSync(fileURLToPath(file))) return nextResolve(candidate, context);
  }
  return nextResolve(specifier, context);
}

function pathToFile(directory) {
  return directory.endsWith("/") || directory.endsWith("\\") ? directory : directory + "/";
}
