import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Truck,
  ShieldCheck,
  RefreshCcw,
  Headset,
  Star,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import {
  getFeaturedProducts,
  getBestSellerProducts,
} from "@/actions/product.actions";
import { getCategories } from "@/actions/category.actions";
import { NewsletterForm } from "@/components/store/newsletter-form";

export const dynamic = "force-dynamic";

const TESTIMONIALS = [
  {
    quote:
      "The merino crewneck is the best sweater I've owned — three winters in and it still looks brand new.",
    name: "Sarah M.",
    detail: "Verified buyer",
  },
  {
    quote:
      "Ordered on Monday, delivered on Wednesday. The quality-to-price ratio is honestly unmatched.",
    name: "Daniel K.",
    detail: "Verified buyer",
  },
  {
    quote:
      "Their leather tote has survived two years of daily commutes and only looks better. Customer for life.",
    name: "Priya R.",
    detail: "Verified buyer",
  },
];

const VALUE_PROPS = [
  {
    icon: Truck,
    title: "Complimentary delivery",
    text: "Free shipping on orders over $100.",
  },
  {
    icon: RefreshCcw,
    title: "30-day returns",
    text: "Simple returns with no unnecessary friction.",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    text: "Your payment and personal data stay protected.",
  },
  {
    icon: Headset,
    title: "Personal support",
    text: "Real people, thoughtful answers within one day.",
  },
];

export default async function HomePage() {
  const [featured, bestSellers, categories] = await Promise.all([
    getFeaturedProducts(8),
    getBestSellerProducts(4),
    getCategories(),
  ]);

  return (
    <div className="overflow-hidden">

      {/* HERO */}
      <section className="relative min-h-[calc(100vh-76px)] overflow-hidden bg-[#17130f] text-white">
        <Image
          src="https://picsum.photos/seed/aurelle-editorial-hero/2200/1400"
          alt="Aurelle editorial collection"
          fill
          priority
          className="object-cover opacity-75"
          sizes="100vw"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />

        <div className="luxury-container relative flex min-h-[calc(100vh-76px)] items-end pb-16 pt-28 sm:pb-20 lg:pb-24">
          <div className="max-w-3xl">

            <div className="mb-6 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.35em] text-white/75">
              <span className="h-px w-10 bg-white/50" />
              The new collection
            </div>

            <h1 className="text-balance text-5xl font-medium leading-[0.94] tracking-[-0.055em] sm:text-6xl lg:text-8xl">
              Designed for
              <span className="block italic font-light">
                the everyday extraordinary.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              Refined essentials, considered materials and timeless silhouettes
              designed to live with you — not simply follow the season.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-none bg-white px-7 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground hover:bg-white/90"
              >
                <Link href="/products">
                  Explore collection
                  <ArrowRight className="ml-3 h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-none border-white/40 bg-white/5 px-7 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm hover:bg-white hover:text-foreground"
              >
                <Link href="/products?sort=popular">
                  Best sellers
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="absolute bottom-8 right-8 hidden items-center gap-3 text-[9px] uppercase tracking-[0.28em] text-white/60 lg:flex">
          <span>Scroll to discover</span>
          <div className="h-px w-12 bg-white/40" />
        </div>
      </section>

      {/* INTRO */}
      <section className="luxury-container py-20 sm:py-28 lg:py-36">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="section-eyebrow">Aurelle / 01</p>
            <h2 className="section-title max-w-xl">
              Less noise.
              <span className="block italic font-light">
                More character.
              </span>
            </h2>
          </div>

          <div className="max-w-xl lg:justify-self-end">
            <p className="text-sm leading-7 text-muted-foreground sm:text-base">
              Aurelle is built around a simple idea: the pieces you wear most
              should also be the pieces you love most. We focus on quality,
              comfort and understated design that works beyond a single season.
            </p>

            <Link
              href="/products"
              className="luxury-link mt-7"
            >
              Discover Aurelle
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="bg-[#e9e3d9] py-20 sm:py-24">
        <div className="luxury-container">
          <div className="mb-10 flex items-end justify-between gap-5">
            <div>
              <p className="section-eyebrow">Shop by category</p>
              <h2 className="section-title">
                Find your
                <span className="italic font-light"> signature.</span>
              </h2>
            </div>

            <Link
              href="/products"
              className="luxury-link hidden sm:inline-flex"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className={`group relative overflow-hidden bg-muted ${
                  index === 0
                    ? "col-span-2 row-span-2 aspect-[4/5] md:col-span-2 md:aspect-auto"
                    : "aspect-[4/5]"
                }`}
              >
                <Image
                  src={`https://picsum.photos/seed/aurelle-${category.slug}/900/1100`}
                  alt={category.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="image-zoom object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-medium tracking-tight">
                        {category.name}
                      </h3>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-white/65">
                        {category.productCount} pieces
                      </p>
                    </div>

                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 opacity-0 transition-all duration-300 group-hover:opacity-100">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section className="luxury-container py-20 sm:py-28">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="section-eyebrow">Curated for you</p>
            <h2 className="section-title">
              The <span className="italic font-light">edit.</span>
            </h2>
          </div>

          <Link
            href="/products"
            className="luxury-link hidden sm:inline-flex"
          >
            Shop all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featured.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            New pieces are arriving soon.
          </p>
        )}
      </section>

      {/* PROMO */}
      <section className="relative overflow-hidden bg-foreground text-background">
        <div className="luxury-container relative py-24 text-center sm:py-32">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.35em] text-background/55">
            The seasonal edit
          </p>

          <h2 className="mx-auto max-w-3xl text-4xl font-medium leading-tight tracking-[-0.04em] sm:text-5xl lg:text-6xl">
            Up to 30% off selected
            <span className="block italic font-light">
              knitwear.
            </span>
          </h2>

          <Button
            asChild
            size="lg"
            className="mt-9 h-12 rounded-none bg-background px-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground hover:bg-background/90"
          >
            <Link href="/products?category=women">
              Shop the edit
              <ArrowRight className="ml-3 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* BEST SELLERS */}
      {bestSellers.length > 0 && (
        <section className="luxury-container py-20 sm:py-28">
          <div className="mb-10">
            <p className="section-eyebrow">Loved by our customers</p>
            <h2 className="section-title">
              Best <span className="italic font-light">sellers.</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 lg:gap-x-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* VALUE PROPS */}
      <section className="border-y bg-[#e9e3d9]">
        <div className="luxury-container grid gap-px py-px sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((prop) => (
            <div
              key={prop.title}
              className="bg-[#e9e3d9] px-2 py-10 lg:px-6"
            >
              <prop.icon className="h-5 w-5 stroke-[1.4]" />

              <h3 className="mt-5 text-sm font-semibold">
                {prop.title}
              </h3>

              <p className="mt-2 max-w-xs text-xs leading-6 text-muted-foreground">
                {prop.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="luxury-container py-20 sm:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <p className="section-eyebrow">The Aurelle experience</p>

          <h2 className="section-title">
            Words from
            <span className="block italic font-light">
              our community.
            </span>
          </h2>
        </div>

        <div className="mt-12 grid gap-px bg-border md:grid-cols-3">
          {TESTIMONIALS.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="bg-background p-7 sm:p-9"
            >
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="h-3.5 w-3.5 fill-current"
                  />
                ))}
              </div>

              <blockquote className="mt-7 text-sm leading-7 text-muted-foreground">
                “{testimonial.quote}”
              </blockquote>

              <figcaption className="mt-7 border-t pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em]">
                  {testimonial.name}
                </p>

                <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                  {testimonial.detail}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="bg-[#e9e3d9]">
        <div className="luxury-container py-20 text-center sm:py-28">
          <p className="section-eyebrow">Stay in the know</p>

          <h2 className="mx-auto max-w-2xl text-4xl font-medium tracking-[-0.04em] sm:text-5xl">
            Enter your email.
            <span className="block italic font-light">
              Leave the rest to us.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-muted-foreground">
            New arrivals, considered edits and private offers.
            One thoughtful email a week.
          </p>

          <div className="mx-auto mt-8 max-w-md">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}