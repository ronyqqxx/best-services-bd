export function serializeListing(listing: {
  id: string;
  slug: string;
  title: string;
  description: string;
  priceFrom: number | null;
  priceUnit: string | null;
  phone: string | null;
  district: string;
  division: string;
  featured: boolean;
  status: string;
  imagesJson: string;
  tagsJson: string;
  views: number;
  createdAt: Date;
  category: { slug: string; name: string; nameBn: string; icon: string };
  owner: { id: string; name: string | null; businessName: string | null; phone: string };
}) {
  return {
    ...listing,
    images: JSON.parse(listing.imagesJson) as string[],
    tags: JSON.parse(listing.tagsJson) as string[],
  };
}
