"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Product } from "@/types";

import HeroSection from "@/components/home/HeroSection";
import { ChristmasCountdown } from "@/components/effects/ChristmasCountdown";
import { TetCountdown } from "@/components/effects/tet/TetCountdown";
import HomeProductGrid from "@/components/HomeProductGrid";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

interface HeroImageData {
  id: string;
  title: string;
  imageUrl: string;
  altText: string;
  order: number;
  isActive: boolean;
}

interface PromotionalBannerData {
  id: string;
  title: string;
  highlightText: string | null;
  highlightColor: string | null;
  description: string;
  buttonText: string;
  buttonLink: string;
}

interface HomePageProps {
  heroImages?: HeroImageData[];
  promotionalBanner?: PromotionalBannerData | null;
  products?: Product[];
  loading?: boolean;
}

const DEFAULT_HERO_IMAGES: HeroImageData[] = [];
const DEFAULT_PRODUCTS: Product[] = [];

const HomePage: React.FC<HomePageProps> = ({
  heroImages = DEFAULT_HERO_IMAGES,
  promotionalBanner = null,
  products = DEFAULT_PRODUCTS,
  loading = false,
}) => {
  const t = useTranslations("homePage");

  return (
    <div className="min-h-screen bg-zinc-950 text-white pt-12">
      {/* Hero Section */}
      <HeroSection
        loading={loading}
        heroImages={heroImages}
        promotionalBanner={promotionalBanner}
      />

      {/* Desktop only: on phones the countdown sits in the header. Below the hero so it never pushes it down. */}
      <div className="hidden md:block">
        <ChristmasCountdown variant="banner" />
        <TetCountdown variant="banner" />
      </div>

      {/* Shop heading — the page's only h1, visible. The intro under it is in the HTML for
          search engines but visually hidden for customers. */}
      <section className="pt-4 md:pt-6">
        <div className="container mx-auto px-6">
          <h1 className="text-2xl md:text-3xl font-bold text-white">{t("h1Title")}</h1>
          <p className="sr-only">{t("h1Description")}</p>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-4 md:py-8">
        <div className="container mx-auto px-6">
          <ScrollReveal>
            <h2 className="text-xl md:text-2xl font-semibold mb-4 md:mb-6">{t("latestProducts")}</h2>
          </ScrollReveal>

          {/* Products Grid */}
          <HomeProductGrid products={products} selectedCategory={null} />
        </div>
      </section>
    </div>
  );
};

export default HomePage;
