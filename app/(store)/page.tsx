import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Truck, ShieldCheck, RefreshCcw, Headset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/product-card";
import { getFeaturedProducts, getBestSellerProducts } from "@/actions/product.actions";
import { getCategories } from "@/actions/category.actions";
import { NewsletterForm } from "@/components/store/newsletter-form";

export const dynamic = "force-dynamic";

const TESTIMONIALS = [
  {
    quote: "The merino crewneck is the best sweater I've owned — three winters in and it still looks brand new.",
    name: "Sarah M.",
    detail: "Verified buyer",
  },
  {
    quote: "Ordered on Monday, delivered on Wednesday. The quality-to-price ratio is honestly unmatched.",
    name: "Daniel K.",
    detail: "Verified buyer",
  },
  {
    quote: "Their leather tote has survived two years of daily commutes and only looks better. Customer for life.",
    name: "Priya R.",
    detail: "Verified buyer",
  },
];

const VALUE_PROPS = [
  { icon: Truck, title: "Fast, free shipping", text: "Free on orders over $100, delivered in 2–4 business days." },
  { icon: RefreshCcw, title: "30-day returns", text: "Changed your mind? Easy returns, no questions asked." },
  { icon: ShieldCheck, title: "Secure checkout", text: "Payments processed securely by Stripe." },
  { icon: Headset, title: "Real support", text: "Talk to a human — we answer within one business day." },
];

export default async function HomePage() {
  const [featured, bestSellers, categories] = await Promise.all([
    getFeaturedProducts(8),
    getBestSellerProducts(4),
    getCategories(),
  ]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-zinc-950 text-white">
        <Image
          src="https://picsum.photos/seed/aurelle-hero/1920/1080"
          alt="Aurelle seasonal collection"
          fill
          priority
          className="object-cover opacity-40"
        />
        <div className="container relative flex min-h-[70vh] flex-col items-start justify-center gap-6 py-20">
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-zinc-300">
            New season · Fall/Winter
          </p>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Wardrobe staples, made to be kept.
          </h1>
          <p className="max-w-xl text-lg text-zinc-300">
            Honest materials, fair prices and timeless design. Discover clothing, footwear and
            accessories built to outlast trends.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link href="/products">
                Shop the collection <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white">
              <Link href="/products?sort=popular">Best sellers</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured categories */}
      <section className="container py-16">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Shop by category</h2>
          <Link href="/products" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/products?category=${category.slug}`}
              className="group relative flex aspect-[4/5] items-end overflow-hidden rounded-lg bg-muted"
            >
              <Image
                src={`https://picsum.photos/seed/aurelle-cat-${category.slug}/600/750`}
                alt={category.name}
                fill
                sizes="(max-width: 768px) 50vw, 20vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="relative p-4">
                <h3 className="font-semibold text-white">{category.name}</h3>
                <p className="text-xs text-zinc-300">{category.productCount} products</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="container pb-16">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Featured</h2>
          <Link href="/products" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            View all →
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">New products are on the way.</p>
        )}
      </section>

      {/* Promotional banner */}
      <section className="bg-primary text-primary-foreground">
        <div className="container flex flex-col items-center gap-4 py-14 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.3em] opacity-80">Limited time</p>
          <h2 className="max-w-xl text-3xl font-bold tracking-tight">
            Up to 30% off selected knitwear
          </h2>
          <Button asChild variant="secondary" size="lg">
            <Link href="/products?category=women">Shop the sale</Link>
          </Button>
        </div>
      </section>

      {/* Best sellers */}
      {bestSellers.length > 0 && (
        <section className="container py-16">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Best sellers</h2>
            <Link href="/products?sort=popular" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Why choose us */}
      <section className="border-y bg-muted/30">
        <div className="container grid gap-8 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((prop) => (
            <div key={prop.title} className="flex flex-col gap-2">
              <prop.icon className="h-6 w-6" />
              <h3 className="font-semibold">{prop.title}</h3>
              <p className="text-sm text-muted-foreground">{prop.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="container py-16">
        <h2 className="mb-8 text-center text-2xl font-bold tracking-tight">What our customers say</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="rounded-xl border p-6">
              <blockquote className="text-sm leading-relaxed text-muted-foreground">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-4 text-sm">
                <span className="font-semibold">{t.name}</span>{" "}
                <span className="text-muted-foreground">· {t.detail}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="border-t">
        <div className="container flex flex-col items-center gap-4 py-14 text-center">
          <h2 className="text-2xl font-bold tracking-tight">Join the list</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            New arrivals, restocks and subscriber-only offers. Once a week, never spam.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
