import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "src");
const WRAPPER = join("components", "link.tsx");
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));

describe("links", () => {
  it("all go through the non-prefetching Link (a cold endpoint refuses a prefetch burst with 429s)", () => {
    const direct = files(SRC)
      .filter((f) => relative(SRC, f) !== WRAPPER)
      .filter((f) => /from ["']next\/link["']/.test(readFileSync(f, "utf8")))
      .map((f) => relative(SRC, f));
    expect(direct).toEqual([]);
  });

  it("never prefetch, and a caller can't turn it back on", () => {
    const source = readFileSync(join(SRC, WRAPPER), "utf8");
    expect(source).toMatch(/prefetch=\{false\}/);
    expect(source).toMatch(/Omit<.*"prefetch"/s);
  });
});
