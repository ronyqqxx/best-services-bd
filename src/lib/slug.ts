import { prisma } from "./prisma";

export function slugify(input: string) {
  const base = input
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return base || "listing";
}

export async function uniqueListingSlug(title: string) {
  const base = slugify(title);
  let slug = base;
  let i = 1;
  while (await prisma.listing.findUnique({ where: { slug } })) {
    slug = `${base}-${i++}`;
  }
  return slug;
}
