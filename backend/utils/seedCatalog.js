const mongoose = require("mongoose");
require("dotenv").config();

const Category = require("../models/Category");
const Product = require("../models/Product");

const CATEGORIES_DATA = [
  {
    name: "Tiles",
    slug: "tiles",
    description: "Italian-inspired porcelain floor tiles, glossy wall tiles, and anti-slip bathroom tiles.",
    sortOrder: 1,
    children: [
      { name: "Floor Tiles", slug: "floor-tiles", description: "24x24 & 32x32 polished porcelain floor tiles", sortOrder: 1 },
      { name: "Wall Tiles", slug: "wall-tiles", description: "Designer ceramic and marble-finish wall tiles", sortOrder: 2 },
      { name: "Bathroom Tiles", slug: "bathroom-tiles", description: "Anti-skid matte tiles for wet areas", sortOrder: 3 },
      { name: "Kitchen Tiles", slug: "kitchen-tiles", description: "Stain-resistant backsplash and kitchen floor tiles", sortOrder: 4 },
    ],
  },
  {
    name: "Sanitaryware",
    slug: "sanitaryware",
    description: "One-piece commodes, architectural wash basins, and modern cabinet basins.",
    sortOrder: 2,
    children: [
      { name: "Commode", slug: "commode", description: "Rimless siphonic one-piece & wall-hung commodes", sortOrder: 1 },
      { name: "Wash Basin", slug: "wash-basin", description: "Countertop & wall-mounted ceramic basins", sortOrder: 2 },
      { name: "Cabinet Basin", slug: "cabinet-basin", description: "Waterproof PVC & sintered stone vanity cabinets", sortOrder: 3 },
    ],
  },
  {
    name: "Bathroom Fittings",
    slug: "bathroom-fittings",
    description: "Solid brass luxury faucets, thermostatic rain showers, and brushed-gold accessories.",
    sortOrder: 3,
    children: [
      { name: "Luxury Faucets", slug: "luxury-faucets", description: "Single-lever basin & bath mixers", sortOrder: 1 },
      { name: "Shower Systems", slug: "shower-systems", description: "Concealed rain showers and hand shower sets", sortOrder: 2 },
      { name: "Bathroom Accessories", slug: "bathroom-accessories", description: "Towel rails, soap dispensers, angle valves & wastes", sortOrder: 3 },
    ],
  },
  {
    name: "Kitchen & Bath",
    slug: "kitchen-bath",
    description: "Nano-coated stainless kitchen sinks, freestanding bathtubs, and flush valves.",
    sortOrder: 4,
    children: [
      { name: "Kitchen Sink", slug: "kitchen-sink", description: "304 stainless steel waterfall & double-bowl sinks", sortOrder: 1 },
      { name: "Bathtubs", slug: "bathtubs", description: "Acrylic freestanding soaking & jacuzzi bathtubs", sortOrder: 2 },
      { name: "Flush Valves", slug: "flush-valves", description: "Concealed cisterns and heavy-duty flush valves", sortOrder: 3 },
    ],
  },
];

const PRODUCTS_DATA = [
  {
    name: "Calacatta Gold Marble Floor Tile (24x24)",
    slug: "calacatta-gold-marble-floor-tile-24x24",
    sku: "RT-TL-101",
    subcategorySlug: "floor-tiles",
    brand: "RAK Ceramics",
    unit: "Box",
    originalPrice: 2850,
    discountPercentage: 12,
    stock: 120,
    dimensions: "24 x 24 inch (600x600 mm)",
    material: "Glazed Porcelain",
    color: "Carrara White / Gold Vein",
    warranty: "10 Years Surface Gloss Warranty",
    isFeatured: true,
    soldCount: 84,
    description: "Mirror-polished porcelain floor tile with subtle golden veining, ideal for luxury living rooms and lobbies.",
    images: ["https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80"],
    tileSpecs: { isTile: true, length: 24, width: 24, dimensionUnit: "inch", piecesPerBox: 4, coveragePerBox: 16 },
  },
  {
    name: "Travertine Matte Anti-Slip Bathroom Tile",
    slug: "travertine-matte-bathroom-tile",
    sku: "RT-TL-102",
    subcategorySlug: "bathroom-tiles",
    brand: "Stella",
    unit: "Box",
    originalPrice: 2200,
    discountPercentage: 10,
    stock: 95,
    dimensions: "12 x 24 inch",
    material: "Matte Ceramic",
    color: "Warm Sand",
    warranty: "5 Years",
    isFeatured: false,
    soldCount: 52,
    description: "R10 anti-slip textured bathroom tile engineered for wet shower zones and contemporary spa bathrooms.",
    images: ["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80"],
    tileSpecs: { isTile: true, length: 12, width: 24, dimensionUnit: "inch", piecesPerBox: 6, coveragePerBox: 12 },
  },
  {
    name: "Fluted Charcoal Ceramic Wall Tile",
    slug: "fluted-charcoal-wall-tile",
    sku: "RT-TL-103",
    subcategorySlug: "wall-tiles",
    brand: "Rabbi Signature",
    unit: "Box",
    originalPrice: 2600,
    discountPercentage: 15,
    stock: 64,
    dimensions: "12 x 36 inch",
    material: "3D Ceramic",
    color: "Matte Charcoal",
    warranty: "5 Years",
    isFeatured: true,
    soldCount: 41,
    description: "Architectural 3D fluted wall tile for feature bathroom walls, vanities, and reception backdrops.",
    images: ["https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=900&q=80"],
    tileSpecs: { isTile: true, length: 12, width: 36, dimensionUnit: "inch", piecesPerBox: 4, coveragePerBox: 12 },
  },
  {
    name: "TOTO Rimless One-Piece Luxury Commode",
    slug: "toto-rimless-one-piece-commode",
    sku: "RT-SN-201",
    subcategorySlug: "commode",
    brand: "TOTO",
    unit: "Piece",
    originalPrice: 34500,
    discountPercentage: 10,
    stock: 18,
    dimensions: "710 x 400 x 650 mm",
    material: "Vitreous China Ceramic",
    color: "Pure Gloss White",
    warranty: "10 Years Ceramic & 3 Years Fittings",
    isFeatured: true,
    soldCount: 63,
    description: "Tornado rimless siphonic flush with soft-close UF seat cover and nano-glazed anti-stain coating.",
    images: ["https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Cotto Wall-Hung Concealed Commode",
    slug: "cotto-wall-hung-commode",
    sku: "RT-SN-202",
    subcategorySlug: "commode",
    brand: "Cotto",
    unit: "Piece",
    originalPrice: 28000,
    discountPercentage: 8,
    stock: 14,
    dimensions: "540 x 365 x 355 mm",
    material: "High-Fired Ceramic",
    color: "Alpine White",
    warranty: "10 Years",
    isFeatured: false,
    soldCount: 29,
    description: "Space-saving wall-hung European commode for minimalist modern bathrooms.",
    images: ["https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Sculpted Oval Countertop Wash Basin",
    slug: "sculpted-oval-countertop-basin",
    sku: "RT-SN-203",
    subcategorySlug: "wash-basin",
    brand: "Kohler",
    unit: "Piece",
    originalPrice: 11800,
    discountPercentage: 15,
    stock: 25,
    dimensions: "600 x 400 x 145 mm",
    material: "Thin-Edge Ceramic",
    color: "Matte Ivory",
    warranty: "7 Years",
    isFeatured: true,
    soldCount: 47,
    description: "Ultra-thin rim countertop vessel basin crafted for marble and sintered stone vanity tops.",
    images: ["https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Sintered Stone Vanity Cabinet Basin (32 inch)",
    slug: "sintered-stone-cabinet-basin-32",
    sku: "RT-SN-204",
    subcategorySlug: "cabinet-basin",
    brand: "Rabbi Signature",
    unit: "Set",
    originalPrice: 42000,
    discountPercentage: 12,
    stock: 9,
    dimensions: "800 x 480 x 520 mm",
    material: "Waterproof PVC + Sintered Stone",
    color: "Walnut & Matte White",
    warranty: "5 Years Waterproof Guarantee",
    isFeatured: true,
    soldCount: 31,
    description: "Complete floating bathroom vanity set with LED anti-fog mirror, soft-close drawers, and integrated basin.",
    images: ["https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Nazma Metal Brushed Gold Tall Basin Mixer",
    slug: "nazma-metal-brushed-gold-basin-mixer",
    sku: "RT-FT-301",
    subcategorySlug: "luxury-faucets",
    brand: "Nazma Metal",
    unit: "Piece",
    originalPrice: 6800,
    discountPercentage: 10,
    stock: 40,
    dimensions: "Height 290 mm",
    material: "Solid Brass (PVD Gold)",
    color: "Brushed Champagne Gold",
    warranty: "5 Years Cartridge Warranty",
    isFeatured: true,
    soldCount: 72,
    description: "High-arc solid brass vessel faucet with ceramic disc cartridge and aerated water-saving flow.",
    images: ["https://images.unsplash.com/photo-1585412727339-54e4bae3bbf9?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Sharif Metal Matte Black Rain Shower System",
    slug: "sharif-metal-matte-black-rain-shower",
    sku: "RT-FT-302",
    subcategorySlug: "shower-systems",
    brand: "Sharif Metal",
    unit: "Set",
    originalPrice: 14500,
    discountPercentage: 10,
    stock: 22,
    dimensions: "10 inch Overhead + Hand Shower",
    material: "304 Stainless & Brass",
    color: "Matte Black",
    warranty: "5 Years",
    isFeatured: false,
    soldCount: 55,
    description: "Thermostatic digital temperature display shower column with piano-key diverter controls.",
    images: ["https://images.unsplash.com/photo-1604709177225-055f99402ea3?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "304 Stainless Waterfall Kitchen Sink (30x18)",
    slug: "stainless-waterfall-kitchen-sink-30x18",
    sku: "RT-KT-401",
    subcategorySlug: "kitchen-sink",
    brand: "Haibali",
    unit: "Set",
    originalPrice: 24500,
    discountPercentage: 14,
    stock: 15,
    dimensions: "750 x 450 x 220 mm",
    material: "3mm Nano-Coated 304 Stainless Steel",
    color: "Gunmetal Grey",
    warranty: "7 Years Anti-Rust",
    isFeatured: false,
    soldCount: 38,
    description: "Smart workstation kitchen sink with pull-out waterfall tap, cup washer, chopping board, and drain basket.",
    images: ["https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Freestanding Acrylic Spa Bathtub (67 inch)",
    slug: "freestanding-acrylic-spa-bathtub",
    sku: "RT-BT-402",
    subcategorySlug: "bathtubs",
    brand: "Ucomfort",
    unit: "Piece",
    originalPrice: 78000,
    discountPercentage: 8,
    stock: 4,
    dimensions: "1700 x 800 x 580 mm",
    material: "Double-Layer Lucite Acrylic",
    color: "Gloss White",
    warranty: "5 Years",
    isFeatured: false,
    soldCount: 11,
    description: "Ergonomic deep-soaking freestanding bathtub with chrome pop-up drainer and thermal retention.",
    images: ["https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=900&q=80"],
  },
  {
    name: "Heavy-Duty Brass Angle Valve & Pop-Up Waste Kit",
    slug: "brass-angle-valve-popup-waste-kit",
    sku: "RT-AC-501",
    subcategorySlug: "bathroom-accessories",
    brand: "Sharif Metal",
    unit: "Set",
    originalPrice: 1650,
    discountPercentage: 10,
    stock: 85,
    dimensions: "Standard 1/2 inch BSP",
    material: "Chrome-Plated Brass",
    color: "Mirror Chrome",
    warranty: "3 Years",
    isFeatured: false,
    soldCount: 110,
    description: "Essential installation kit with 2 heavy-duty quarter-turn angle valves and 1 brass pop-up basin waste.",
    images: ["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80"],
  },
  {
    name: "6-Piece Brushed Gold Bathroom Accessory Set",
    slug: "6-piece-brushed-gold-accessory-set",
    sku: "RT-AC-502",
    subcategorySlug: "bathroom-accessories",
    brand: "Nazma Metal",
    unit: "Set",
    originalPrice: 5400,
    discountPercentage: 12,
    stock: 34,
    dimensions: "Towel Bar 600mm",
    material: "304 Stainless Steel",
    color: "Brushed Gold",
    warranty: "5 Years",
    isFeatured: false,
    soldCount: 64,
    description: "Includes towel rail, towel ring, robe hook, toilet paper holder, and soap dish.",
    images: ["https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=600&q=80"],
  },
  {
    name: "CPVC Era Heavy-Duty Concealed Flush Valve",
    slug: "cpvc-era-concealed-flush-valve",
    sku: "RT-FV-503",
    subcategorySlug: "flush-valves",
    brand: "CPVC Era",
    unit: "Piece",
    originalPrice: 4200,
    discountPercentage: 5,
    stock: 42,
    dimensions: "Standard 32mm Inlet",
    material: "Forged Brass",
    color: "Chrome",
    warranty: "5 Years",
    isFeatured: false,
    soldCount: 49,
    description: "High-pressure commercial & residential concealed flushometer valve.",
    images: ["https://images.unsplash.com/photo-1585412727339-54e4bae3bbf9?auto=format&fit=crop&w=600&q=80"],
  },
];

async function runSeed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB for seeding...");

  const slugToId = {};

  for (const cat of CATEGORIES_DATA) {
    let mainCat = await Category.findOne({ slug: cat.slug });
    if (!mainCat) {
      mainCat = await Category.create({
        name: cat.name,
        slug: cat.slug,
        parent: null,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      });
    }
    slugToId[cat.slug] = mainCat._id;

    for (const sub of cat.children) {
      let subCat = await Category.findOne({ slug: sub.slug });
      if (!subCat) {
        subCat = await Category.create({
          name: sub.name,
          slug: sub.slug,
          parent: mainCat._id,
          description: sub.description,
          sortOrder: sub.sortOrder,
          isActive: true,
        });
      }
      slugToId[sub.slug] = subCat._id;
    }
  }

  let createdCount = 0;
  let updatedCount = 0;

  for (const item of PRODUCTS_DATA) {
    const subcategoryId = slugToId[item.subcategorySlug];
    if (!subcategoryId) continue;

    const discountPrice = Math.round(
      item.originalPrice - (item.originalPrice * (item.discountPercentage || 0)) / 100
    );
    const defaultCostPrice = Math.round(discountPrice * 0.75);

    const existing = await Product.findOne({ slug: item.slug });
    if (existing) {
      await Product.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: item.name,
            sku: item.sku,
            subcategory: subcategoryId,
            brand: item.brand,
            unit: item.unit,
            costPrice: existing.costPrice || defaultCostPrice,
            originalPrice: item.originalPrice,
            discountPercentage: item.discountPercentage,
            discountPrice,
            stock: item.stock,
            dimensions: item.dimensions,
            material: item.material,
            color: item.color,
            warranty: item.warranty,
            isFeatured: item.isFeatured,
            soldCount: item.soldCount,
            description: item.description,
            images: item.images,
            tileSpecs: item.tileSpecs || { isTile: false },
            isActive: true,
          },
        }
      );
      updatedCount++;
    } else {
      await Product.create({
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        subcategory: subcategoryId,
        brand: item.brand,
        unit: item.unit,
        costPrice: defaultCostPrice,
        originalPrice: item.originalPrice,
        discountPercentage: item.discountPercentage,
        discountPrice,
        isDiscountPriceOverridden: false,
        stock: item.stock,
        dimensions: item.dimensions,
        material: item.material,
        color: item.color,
        warranty: item.warranty,
        isFeatured: item.isFeatured,
        soldCount: item.soldCount,
        description: item.description,
        images: item.images,
        tileSpecs: item.tileSpecs || { isTile: false },
        isActive: true,
      });
      createdCount++;
    }
  }

  console.log(`Seed complete: ${createdCount} products created, ${updatedCount} updated.`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
