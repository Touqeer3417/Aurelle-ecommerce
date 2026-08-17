/**
 * Seed script — development/demo data only.
 * Run with: npm run prisma:seed
 *
 * Demo credentials (development only, see README):
 *   Admin:    admin@aurelle.test / Admin123!
 *   Customer: customer@aurelle.test / Customer123!
 */
import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeTotals } from "../lib/pricing";

const prisma = new PrismaClient();

const img = (seed: string, n: number) =>
  `https://picsum.photos/seed/aurelle-${seed}-${n}/900/1200`;

type VariantSpec = { size?: string; color?: string; stock: number; priceOffset?: number };
type ProductSpec = {
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  category: string;
  featured?: boolean;
  stock?: number; // only for products without variants
  variants?: VariantSpec[];
};

const APPAREL_SIZES = ["XS", "S", "M", "L", "XL"];
const SHOE_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];

function apparelVariants(colors: string[], baseStock: number, lowStockSize?: string): VariantSpec[] {
  const out: VariantSpec[] = [];
  for (const color of colors) {
    for (const size of APPAREL_SIZES) {
      out.push({
        size,
        color,
        stock: size === lowStockSize ? 3 : baseStock + ((size.charCodeAt(0) + color.length) % 6),
      });
    }
  }
  return out;
}

function shoeVariants(colors: string[], baseStock: number): VariantSpec[] {
  const out: VariantSpec[] = [];
  for (const color of colors) {
    for (const size of SHOE_SIZES) {
      out.push({ size, color, stock: baseStock + ((Number(size) + color.length) % 5) });
    }
  }
  return out;
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const PRODUCTS: ProductSpec[] = [
  {
    name: "Ribbed Merino Crewneck Sweater",
    description: "A refined crewneck knitted from extra-fine merino wool. Naturally breathable, temperature-regulating and soft against the skin. Ribbed cuffs and hem hold their shape wear after wear.",
    price: 89, compareAtPrice: 120, category: "women", featured: true,
    variants: apparelVariants(["Oat", "Charcoal", "Forest"], 8, "XS"),
  },
  {
    name: "High-Rise Straight-Leg Jeans",
    description: "Cut from rigid organic cotton denim with a flattering high rise and a clean straight leg. Garment-washed for a broken-in feel from day one.",
    price: 78, category: "women", featured: true,
    variants: apparelVariants(["Indigo", "Washed Black"], 10),
  },
  {
    name: "Silk Slip Midi Dress",
    description: "Bias-cut from 100% mulberry silk, this midi dress drapes beautifully and moves with you. Adjustable straps and a delicate cowl neckline.",
    price: 148, compareAtPrice: 189, category: "women", featured: true,
    variants: apparelVariants(["Champagne", "Black"], 6),
  },
  {
    name: "Oversized Wool-Blend Coat",
    description: "A generously cut overcoat in a warm wool blend with a soft brushed finish. Dropped shoulders, deep patch pockets and a single-breasted closure.",
    price: 220, compareAtPrice: 280, category: "women",
    variants: apparelVariants(["Camel", "Grey"], 5),
  },
  {
    name: "Linen Button-Down Shirt",
    description: "Airy European flax linen with a relaxed collar and corozo buttons. Pre-washed for softness — the kind of shirt you reach for all summer.",
    price: 64, category: "women",
    variants: apparelVariants(["White", "Sage", "Sand"], 9),
  },
  {
    name: "Heavyweight Organic Cotton Tee",
    description: "Our signature 220gsm tee cut from GOTS-certified organic cotton. Dense, structured and pre-shrunk with a reinforced collar that will not sag.",
    price: 32, compareAtPrice: 42, category: "men", featured: true,
    variants: apparelVariants(["White", "Black", "Navy", "Olive"], 12),
  },
  {
    name: "Slim-Fit Chino Trousers",
    description: "A modern slim chino in stretch-cotton twill. Clean enough for the office, comfortable enough for the weekend.",
    price: 58, category: "men",
    variants: apparelVariants(["Khaki", "Navy", "Stone"], 9),
  },
  {
    name: "Quilted Recycled Puffer Jacket",
    description: "Lightweight warmth without the bulk. Filled with recycled insulation and finished with a matte water-repellent shell and two-way zip.",
    price: 135, compareAtPrice: 165, category: "men", featured: true,
    variants: apparelVariants(["Black", "Moss"], 7),
  },
  {
    name: "Cashmere-Blend Hoodie",
    description: "An elevated hoodie in a cotton-cashmere blend. Brushed inside, tailored through the body, with tonal drawcords and a kangaroo pocket.",
    price: 98, category: "men",
    variants: apparelVariants(["Heather Grey", "Navy"], 8),
  },
  {
    name: "Selvedge Denim Jacket",
    description: "A timeless trucker jacket in 13oz Japanese selvedge denim. Copper hardware, chain-stitched hems, and a fit that only gets better with age.",
    price: 118, category: "men",
    variants: apparelVariants(["Raw Indigo"], 6),
  },
  {
    name: "Leather Low-Top Sneakers",
    description: "Minimal low-tops in full-grain Italian leather with a cushioned footbed and a durable Margom-style rubber sole. Goes with absolutely everything.",
    price: 125, compareAtPrice: 150, category: "footwear", featured: true,
    variants: shoeVariants(["White", "Black"], 7),
  },
  {
    name: "Suede Chelsea Boots",
    description: "A sleek Chelsea boot in water-resistant suede with elastic side panels and a leather-lined interior. Goodyear-welted for longevity.",
    price: 165, category: "footwear", featured: true,
    variants: shoeVariants(["Tan", "Chocolate"], 5),
  },
  {
    name: "Trail Running Shoes",
    description: "Grippy, cushioned and breathable. An engineered mesh upper with a rock plate and aggressive lugs for confident miles on any terrain.",
    price: 110, category: "footwear",
    variants: shoeVariants(["Slate", "Ember"], 8),
  },
  {
    name: "Canvas Espadrilles",
    description: "Hand-finished espadrilles with a breathable canvas upper and a traditional jute-wrapped sole. The unofficial shoe of summer.",
    price: 48, compareAtPrice: 62, category: "footwear",
    variants: shoeVariants(["Natural", "Navy"], 9),
  },
  {
    name: "Full-Grain Leather Tote",
    description: "A structured everyday tote in vegetable-tanned leather that develops a rich patina. Fits a 14-inch laptop, with an interior zip pocket and magnetic closure.",
    price: 185, category: "accessories", featured: true,
    stock: 14,
  },
  {
    name: "Merino Wool Scarf",
    description: "An extra-long scarf in soft, non-itch merino wool. Finished with hand-twisted fringe. One size, endless ways to wear it.",
    price: 45, category: "accessories", stock: 26,
  },
  {
    name: "Minimalist Leather Cardholder",
    description: "Six cards, folded bills, nothing else. Cut from a single panel of full-grain leather with hand-painted edges.",
    price: 39, compareAtPrice: 49, category: "accessories", stock: 3,
  },
  {
    name: "Polarized Acetate Sunglasses",
    description: "Hand-polished bio-acetate frames with polarized CR-39 lenses and five-barrel hinges. Full UV400 protection.",
    price: 95, category: "accessories", stock: 18,
  },
  {
    name: "Canvas Weekender Bag",
    description: "Waxed 18oz canvas with leather trim, a cotton twill lining and a detachable shoulder strap. Sized precisely for airline carry-on.",
    price: 140, category: "accessories", stock: 7,
  },
  {
    name: "Seamless Sports Bra",
    description: "Medium-support seamless knit with removable padding and a wide underband. Wicks fast, dries faster, never digs in.",
    price: 38, category: "activewear",
    variants: apparelVariants(["Black", "Dusty Rose"], 10),
  },
  {
    name: "High-Waist Training Leggings",
    description: "Squat-proof, buttery-soft compression knit with a high stay-put waistband and a hidden phone pocket. Made from recycled nylon.",
    price: 54, compareAtPrice: 68, category: "activewear", featured: true,
    variants: apparelVariants(["Black", "Deep Teal"], 11, "XL"),
  },
  {
    name: "Lightweight Running Shorts",
    description: "Featherlight 2-in-1 running shorts with a supportive liner, zip pocket and reflective details for low-light miles.",
    price: 42, category: "activewear",
    variants: apparelVariants(["Black", "Navy"], 9),
  },
  {
    name: "French Terry Joggers",
    description: "Loopback French terry joggers with a tapered leg, ribbed cuffs and a flat drawcord waist. Equally at home on the sofa or the street.",
    price: 52, category: "activewear",
    variants: apparelVariants(["Grey Marl", "Black"], 8),
  },
  {
    name: "Cropped Cable-Knit Cardigan",
    description: "A chunky cable-knit cardigan cropped to sit at the waist. Corozo buttons and a relaxed, slightly boxy fit.",
    price: 76, compareAtPrice: 95, category: "women",
    variants: apparelVariants(["Cream", "Burgundy"], 7),
  },
];

async function main() {
  console.log("Seeding database...");

  // Clean slate (development only)
  await prisma.orderStatusEvent.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("Admin123!", 12);
  const customerPassword = await bcrypt.hash("Customer123!", 12);

  const admin = await prisma.user.create({
    data: { name: "Aurelle Admin", email: "admin@aurelle.test", password: adminPassword, role: "ADMIN" },
  });
  const customer = await prisma.user.create({
    data: { name: "Demo Customer", email: "customer@aurelle.test", password: customerPassword, role: "CUSTOMER" },
  });

  const categories = await Promise.all(
    [
      { name: "Women", slug: "women", description: "Considered essentials and statement pieces for her." },
      { name: "Men", slug: "men", description: "Wardrobe staples built to last." },
      { name: "Footwear", slug: "footwear", description: "Sneakers, boots and everything in between." },
      { name: "Accessories", slug: "accessories", description: "Leather goods, eyewear and finishing touches." },
      { name: "Activewear", slug: "activewear", description: "Performance pieces that move with you." },
    ].map((c) => prisma.category.create({ data: c }))
  );
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const products = [];
  for (const spec of PRODUCTS) {
    const slug = slugify(spec.name);
    const skuBase = "AU-" + slug.split("-").map((p) => p[0]).join("").toUpperCase().slice(0, 6);
    const product = await prisma.product.create({
      data: {
        name: spec.name,
        slug,
        description: spec.description,
        sku: skuBase,
        price: new Prisma.Decimal(spec.price),
        compareAtPrice: spec.compareAtPrice ? new Prisma.Decimal(spec.compareAtPrice) : null,
        stock: spec.variants ? 0 : spec.stock ?? 0,
        images: [img(slug, 1), img(slug, 2), img(slug, 3)],
        featured: spec.featured ?? false,
        categoryId: catBySlug.get(spec.category)!.id,
        variants: spec.variants
          ? {
              create: spec.variants.map((v) => ({
                size: v.size ?? null,
                color: v.color ?? null,
                sku: `${skuBase}-${(v.size ?? "OS").replace(/\s/g, "")}-${(v.color ?? "STD").slice(0, 3).toUpperCase()}`,
                stock: v.stock,
                price: v.priceOffset ? new Prisma.Decimal(spec.price + v.priceOffset) : null,
              })),
            }
          : undefined,
      },
      include: { variants: true },
    });
    products.push(product);
  }
  console.log(`Created ${products.length} products in ${categories.length} categories.`);

  // ---- Sample orders for the demo customer (drives admin analytics) ----
  const statuses = ["DELIVERED", "DELIVERED", "SHIPPED", "CONFIRMED", "DELIVERED", "PENDING", "DELIVERED", "CANCELLED"] as const;
  let orderSeq = 10230;

  for (let i = 0; i < statuses.length; i++) {
    const status = statuses[i];
    const daysAgo = 5 + i * 6;
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

    // pick 1-3 random-ish products
    const picks = [products[(i * 3) % products.length], products[(i * 3 + 7) % products.length]];
    if (i % 3 === 0) picks.push(products[(i * 5 + 2) % products.length]);

    const lines = picks.map((p, j) => {
      const variant = p.variants.length > 0 ? p.variants[(i + j) % p.variants.length] : null;
      const price = variant?.price ? Number(variant.price) : Number(p.price);
      return {
        productId: p.id,
        variantId: variant?.id ?? null,
        productName: p.name,
        variantLabel: variant ? [variant.size, variant.color].filter(Boolean).join(" / ") : null,
        image: p.images[0],
        quantity: (i + j) % 2 === 0 ? 1 : 2,
        price,
      };
    });

    const totals = computeTotals(lines.map((l) => ({ price: l.price, quantity: l.quantity })));
    const paymentMethod = i % 2 === 0 ? "STRIPE" : "COD";
    const paymentStatus = status === "CANCELLED" ? "FAILED" : status === "PENDING" || status === "CONFIRMED" ? (paymentMethod === "COD" ? "PENDING" : "PAID") : "PAID";
    const orderNumber = `ORD-${orderSeq++}`;

    const history: { status: (typeof statuses)[number]; at: Date }[] = [{ status: "PENDING", at: createdAt }];
    const flow = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"] as const;
    if (status === "CANCELLED") {
      history.push({ status: "CANCELLED", at: new Date(createdAt.getTime() + 86400000) });
    } else {
      const idx = flow.indexOf(status as never);
      for (let k = 1; k <= idx; k++) {
        history.push({ status: flow[k], at: new Date(createdAt.getTime() + k * 86400000) });
      }
    }

    await prisma.order.create({
      data: {
        orderNumber,
        status,
        paymentMethod,
        paymentStatus,
        subtotal: new Prisma.Decimal(totals.subtotal),
        shippingAmount: new Prisma.Decimal(totals.shipping),
        totalAmount: new Prisma.Decimal(totals.total),
        shippingName: "Demo Customer",
        shippingPhone: "+1 555 010 2030",
        shippingAddress: "128 Mercer Street, Apt 4B",
        shippingCity: "New York",
        shippingPostalCode: "10012",
        userId: customer.id,
        createdAt,
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            productName: l.productName,
            variantLabel: l.variantLabel,
            image: l.image,
            quantity: l.quantity,
            price: new Prisma.Decimal(l.price),
          })),
        },
        statusHistory: {
          create: history.map((h) => ({ status: h.status, createdAt: h.at })),
        },
      },
    });
  }
  console.log(`Created ${statuses.length} sample orders.`);

  await prisma.newsletterSubscriber.create({ data: { email: "customer@aurelle.test" } });

  console.log("Seed complete.");
  console.log(`Admin login:    admin@aurelle.test / Admin123! (id: ${admin.id})`);
  console.log(`Customer login: customer@aurelle.test / Customer123!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
