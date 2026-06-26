/**
 * Title-based identifiers.
 * The product rule: a node's *title* is its identity — users never write technical ids.
 * We derive a stable slug from the title and guarantee uniqueness per flow.
 */

export function slugify(title: string): string {
  const base = title
    .trim()
    .replace(/\u200c/g, "-") // ZWNJ
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "") // keep letters (any script), numbers, dashes
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return base || "node";
}

/** Returns a unique id, registering it in `seen`. */
export function uniqueSlug(title: string, seen: Set<string>): string {
  const base = slugify(title);
  if (!seen.has(base)) {
    seen.add(base);
    return base;
  }
  let i = 2;
  while (seen.has(`${base}-${i}`)) i++;
  const id = `${base}-${i}`;
  seen.add(id);
  return id;
}
