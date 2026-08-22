import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashOtp } from "../src/lib/otp";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

const categories = [
  { slug: "home-repair", name: "Home Repair", nameBn: "হোম রিপেয়ার", icon: "🛠️", description: "AC, plumbing, electrical, and appliance repair" },
  { slug: "cleaning", name: "Cleaning", nameBn: "ক্লিনিং", icon: "✨", description: "Home, office, and sofa deep cleaning" },
  { slug: "tutoring", name: "Tutoring", nameBn: "টিউশন", icon: "📚", description: "School, university, and skill tutors" },
  { slug: "it-digital", name: "IT & Digital", nameBn: "আইটি ও ডিজিটাল", icon: "💻", description: "Web, apps, SEO, and computer repair" },
  { slug: "health", name: "Health & Care", nameBn: "স্বাস্থ্য", icon: "🩺", description: "Home nursing, physiotherapy, and wellness" },
  { slug: "events", name: "Events", nameBn: "ইভেন্ট", icon: "🎉", description: "Photography, catering, and decoration" },
  { slug: "transport", name: "Transport", nameBn: "পরিবহন", icon: "🚚", description: "Shifting, pickup, and rental cars" },
  { slug: "legal", name: "Legal & Docs", nameBn: "আইন ও ডকুমেন্ট", icon: "⚖️", description: "Notary, visa, and company paperwork" },
];

const plans = [
  {
    slug: "free",
    name: "Starter Free",
    priceBdt: 0,
    listingLimit: 3,
    featuredLimit: 0,
    bulkLimit: 0,
    ocrPageLimit: 1,
    canBulkPublish: false,
    canOcr: true,
    highlight: false,
    sortOrder: 0,
    featuresJson: JSON.stringify(["3 live listings", "1 OCR page / month", "Public profile"]),
  },
  {
    slug: "basic",
    name: "Basic",
    priceBdt: 499,
    listingLimit: 15,
    featuredLimit: 1,
    bulkLimit: 50,
    ocrPageLimit: 10,
    canBulkPublish: true,
    canOcr: true,
    highlight: false,
    sortOrder: 1,
    featuresJson: JSON.stringify(["15 listings", "1 featured slot", "CSV bulk publish", "10 OCR pages"]),
  },
  {
    slug: "growth",
    name: "Growth",
    priceBdt: 1499,
    listingLimit: 50,
    featuredLimit: 5,
    bulkLimit: 200,
    ocrPageLimit: 50,
    canBulkPublish: true,
    canOcr: true,
    highlight: true,
    sortOrder: 2,
    featuresJson: JSON.stringify(["50 listings", "5 featured slots", "Bulk publish 200 rows", "50 OCR pages", "Priority support"]),
  },
  {
    slug: "business",
    name: "Business",
    priceBdt: 3999,
    listingLimit: -1,
    featuredLimit: 20,
    bulkLimit: -1,
    ocrPageLimit: -1,
    canBulkPublish: true,
    canOcr: true,
    highlight: false,
    sortOrder: 3,
    featuresJson: JSON.stringify(["Unlimited listings", "20 featured slots", "Unlimited bulk + OCR", "Admin onboarding help"]),
  },
];

async function main() {
  for (const plan of plans) {
    await prisma.plan.upsert({ where: { slug: plan.slug }, update: plan, create: plan });
  }
  for (const cat of categories) {
    await prisma.category.upsert({ where: { slug: cat.slug }, update: cat, create: cat });
  }

  const free = await prisma.plan.findUniqueOrThrow({ where: { slug: "free" } });
  const growth = await prisma.plan.findUniqueOrThrow({ where: { slug: "growth" } });
  const cats = await prisma.category.findMany();
  const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c]));

  const adminPhone = "01700000000";
  await prisma.user.upsert({
    where: { phone: adminPhone },
    update: { role: "ADMIN", name: "Platform Admin", businessName: "Best Services BD" },
    create: {
      phone: "01700000000",
      name: "Platform Admin",
      email: "admin@bestservices.bd",
      role: "ADMIN",
      businessName: "Best Services BD",
      division: "Dhaka",
      district: "Dhaka",
      planId: growth.id,
      planExpiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    },
  });

  const rafi = await prisma.user.upsert({
    where: { phone: "01800000000" },
    update: {},
    create: {
      phone: "01800000000",
      name: "Rafi Ahmed",
      email: "rafi@example.com",
      role: "PROVIDER",
      businessName: "Rafi Home Care",
      division: "Dhaka",
      district: "Dhaka",
      bio: "Licensed technicians for AC, electrical, and plumbing across Dhaka.",
      planId: growth.id,
      planExpiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
    },
  });

  const nabila = await prisma.user.upsert({
    where: { phone: "01900000000" },
    update: {},
    create: {
      phone: "01900000000",
      name: "Nabila Khan",
      email: "nabila@example.com",
      role: "PROVIDER",
      businessName: "Nabila Tutors",
      division: "Chattogram",
      district: "Chattogram",
      bio: "English, ICT, and admission coaching.",
      planId: free.id,
    },
  });

  const demoCode = process.env.DEMO_OTP ?? "123456";
  for (const phone of ["01700000000", "01800000000", "01900000000"]) {
    await prisma.otpCode.create({
      data: {
        phone,
        codeHash: hashOtp(phone, demoCode),
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      },
    });
  }

  const samples = [
    {
      ownerId: rafi.id,
      categoryId: bySlug["home-repair"].id,
      title: "Same-day AC servicing in Dhaka",
      description: "Gas refill, leak test, and deep coil wash for split and window AC units. 90-day workmanship warranty.",
      priceFrom: 800,
      priceUnit: "visit",
      district: "Dhaka",
      division: "Dhaka",
      featured: true,
      status: "PUBLISHED",
      tagsJson: JSON.stringify(["ac", "cooling", "same-day"]),
      phone: "01800000000",
    },
    {
      ownerId: rafi.id,
      categoryId: bySlug["cleaning"].id,
      title: "Apartment deep cleaning",
      description: "Kitchen, bath, and floor package for 2–3 bed flats. Eco detergents and trained crew.",
      priceFrom: 2500,
      priceUnit: "flat",
      district: "Gazipur",
      division: "Dhaka",
      featured: true,
      status: "PUBLISHED",
      tagsJson: JSON.stringify(["cleaning", "flat"]),
      phone: "01800000000",
    },
    {
      ownerId: rafi.id,
      categoryId: bySlug["transport"].id,
      title: "House shifting — Dhaka metro",
      description: "Packing, loading, and local transport with optional unpacking. Covered vans.",
      priceFrom: 4500,
      priceUnit: "trip",
      district: "Narayanganj",
      division: "Dhaka",
      featured: false,
      status: "PUBLISHED",
      tagsJson: JSON.stringify(["shifting", "truck"]),
      phone: "01800000000",
    },
    {
      ownerId: nabila.id,
      categoryId: bySlug["tutoring"].id,
      title: "HSC English & ICT home tutor",
      description: "Board-focused lessons, weekly tests, and parent updates. Evening slots.",
      priceFrom: 4000,
      priceUnit: "month",
      district: "Chattogram",
      division: "Chattogram",
      featured: true,
      status: "PUBLISHED",
      tagsJson: JSON.stringify(["hsc", "english", "ict"]),
      phone: "01900000000",
    },
    {
      ownerId: nabila.id,
      categoryId: bySlug["it-digital"].id,
      title: "Small business Facebook ads",
      description: "Creative, targeting, and weekly reporting for local shops and clinics.",
      priceFrom: 6000,
      priceUnit: "month",
      district: "Chattogram",
      division: "Chattogram",
      featured: false,
      status: "PENDING",
      tagsJson: JSON.stringify(["ads", "facebook"]),
      phone: "01900000000",
    },
    {
      ownerId: rafi.id,
      categoryId: bySlug["events"].id,
      title: "Wedding photography — half day",
      description: "Two shooters, edited album, and same-week highlight reel.",
      priceFrom: 18000,
      priceUnit: "event",
      district: "Dhaka",
      division: "Dhaka",
      featured: false,
      status: "DRAFT",
      tagsJson: JSON.stringify(["wedding", "photo"]),
      phone: "01800000000",
    },
  ];

  for (const listing of samples) {
    const slug = listing.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    await prisma.listing.upsert({
      where: { slug },
      update: listing,
      create: { ...listing, slug },
    });
  }

  console.log("Seeded Best Services BD");
  console.log("Demo OTP:", demoCode);
  console.log("Admin 01700000000 | Provider 01800000000 | Tutor 01900000000");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
