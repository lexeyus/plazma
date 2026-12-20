import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appDir = fileURLToPath(new URL("../../app/", import.meta.url));
const allowedStyleFiles = new Set([
  "components/orders/SourcingStatusSvg.vue",
  "components/orders/ShippedStatusSvg.vue",
]);

function collectVueFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? collectVueFiles(path) : entry.name.endsWith(".vue") ? [path] : [];
  });
}

const vueFiles = collectVueFiles(appDir).map((path) => ({
  path,
  relativePath: relative(appDir, path).split(sep).join("/"),
  source: readFileSync(path, "utf8"),
}));

function violationsFor(pattern: RegExp): string[] {
  return vueFiles.flatMap(({ path, source }) =>
    Array.from(source.matchAll(pattern)).map((match) => `${relative(appDir, path)}: ${match[0]}`),
  );
}

describe("UI theme guard", () => {
  it("keeps scoped styles only for the two bespoke SVG animations", () => {
    const styledFiles = vueFiles
      .filter(({ source }) => source.includes("<style"))
      .map(({ relativePath }) => relativePath)
      .sort();

    expect(styledFiles).toEqual([...allowedStyleFiles].sort());
  });

  it("does not use raw colour literals in Vue templates or styles", () => {
    expect(violationsFor(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g)).toEqual([]);
  });

  it("does not bring back legacy helper classes or design-token aliases", () => {
    const legacyVariables = /var\(--(?:app-bg|surface|text-|line|brand|success|warning|danger|shadow|radius)/g;
    expect(violationsFor(legacyVariables)).toEqual([]);

    const legacyClasses = /(?<![\w-])(?:surface-card|eyebrow|money|mono|rise-in)(?![\w-])/g;
    const classViolations = vueFiles.flatMap(({ path, source }) => {
      const classAttributes = Array.from(source.matchAll(/\b(?::class|class)="[^"]*"/g), (match) => match[0]);
      return classAttributes.flatMap((attribute) =>
        Array.from(attribute.matchAll(legacyClasses), (match) => `${relative(appDir, path)}: ${match[0]}`),
      );
    });
    expect(classViolations).toEqual([]);
  });

  it("does not use the non-existent composeVariants API", () => {
    const config = readFileSync(join(appDir, "app.config.ts"), "utf8");
    expect(config).not.toContain("composeVariants");
  });
});