"use client";

import React from "react";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { ArrowRight } from "lucide-react";
import { GiftIcon } from "@/components/ui/GiftIcon";

// Dynamic import toàn bộ Swiper bundle
const SwiperCarousel = dynamic(() => import("./SwiperCarousel"), {
  loading: () => (
    <div className="h-full bg-zinc-800 rounded-2xl md:rounded-3xl animate-pulse" />
  ),
});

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

const EMPTY_HERO_IMAGES: HeroImageData[] = [];

const DEFAULT_HERO_IMAGES: HeroImageData[] = [
  {
    id: "default-1",
    title: "Starbucks Collection Card 2",
    imageUrl:
      "https://starbucks-shop.s3.ap-southeast-1.amazonaws.com/uploads/HASRON-+CARD-2.webp",
    altText: "Starbucks Collection Card 2",
    order: 0,
    isActive: true,
  },
  {
    id: "default-2",
    title: "Starbucks Collection Card 1",
    imageUrl:
      "https://starbucks-shop.s3.ap-southeast-1.amazonaws.com/uploads/HASRON-+CARD-1.webp",
    altText: "Starbucks Collection Card 1",
    order: 1,
    isActive: true,
  },
];

interface HeroSectionProps {
  loading?: boolean;
  heroImages?: HeroImageData[];
  promotionalBanner?: PromotionalBannerData | null;
}

const HeroSectionSkeleton = () => (
  <section className="py-4 md:py-8">
    <div className="container mx-auto px-4 md:px-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-8">
        {/* Left text card skeleton */}
        <div className="bg-zinc-900 rounded-2xl md:rounded-3xl p-6 md:p-8 lg:p-12 flex flex-col justify-center order-2 lg:order-1 animate-pulse">
          <div className="mb-4 md:mb-6 space-y-2">
            <div className="h-8 md:h-10 w-4/5 bg-zinc-800 rounded" />
            <div className="h-8 md:h-10 w-3/5 bg-zinc-800 rounded" />
          </div>
          <div className="mb-6 md:mb-8 space-y-2">
            <div className="h-4 md:h-5 w-full bg-zinc-800 rounded" />
            <div className="h-4 md:h-5 w-full bg-zinc-800 rounded" />
            <div className="h-4 md:h-5 w-2/3 bg-zinc-800 rounded" />
          </div>
          <div className="h-10 md:h-12 w-44 md:w-48 bg-zinc-800 rounded-full" />
        </div>

        {/* Right image carousel skeleton */}
        <div className="lg:col-span-2 order-1 lg:order-2">
          <div className="h-48 md:h-64 lg:h-full rounded-2xl md:rounded-3xl overflow-hidden bg-zinc-900 animate-pulse" />
        </div>
      </div>
    </div>
  </section>
);

const HeroSection: React.FC<HeroSectionProps> = ({
  loading = false,
  heroImages = EMPTY_HERO_IMAGES,
  promotionalBanner = null,
}) => {
  const t = useTranslations("homePage");
  if (loading) {
    return <HeroSectionSkeleton />;
  }

  const imagesToShow = heroImages.length > 0 ? heroImages : DEFAULT_HERO_IMAGES;
  const activeImages = imagesToShow
    .filter((img) => img.isActive)
    .sort((a, b) => a.order - b.order);

  // Default banner data
  const defaultBanner = {
    title: t("defaultBannerTitle"),
    highlightText: t("defaultBannerHighlight"),
    highlightColor: "#10b981",
    description: t("defaultBannerDescription"),
    buttonText: t("defaultBannerButton"),
    buttonLink: "/products",
  };

  const bannerData = promotionalBanner || defaultBanner;

  return (
    <section className="py-4 md:py-8">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-8">
          {/* Left text card - Dynamic from promotional banner */}
          <div className="bg-zinc-900 rounded-2xl md:rounded-3xl p-6 md:p-8 lg:p-12 flex flex-col justify-center order-2 lg:order-1">
            <div className="mb-4 md:mb-6">
              {/* h2, not h1: this is the admin-editable promo text (Vietnamese on every locale);
                  the page's h1 is the shop heading in HomePage. */}
              <h2 className="text-2xl md:text-4xl lg:text-5xl font-bold text-white leading-tight">
                {bannerData.title}
                {bannerData.highlightText && (
                  <>
                    <br />
                    <span
                      className="font-bold"
                      style={{ color: bannerData.highlightColor || "#10b981" }}
                    >
                      {bannerData.highlightText}
                    </span>
                  </>
                )}
              </h2>
            </div>
            <div
              className="text-gray-300 text-sm md:text-base lg:text-lg mb-6 md:mb-8 leading-relaxed"
              // react-doctor-disable-next-line react-doctor/no-danger -- API banner sanitized server-side in [locale]/page.tsx; default banner uses trusted translation strings
              dangerouslySetInnerHTML={{ __html: bannerData.description }}
            />
            <Link
              href={bannerData.buttonLink}
              className="inline-flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full font-medium hover:bg-zinc-100 hover:shadow-[0_0_24px_rgba(255,255,255,0.25)] active:scale-[0.97] transition-all duration-300 w-fit text-sm md:text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900"
            >
              <GiftIcon className="size-5 md:size-6 -my-1 shrink-0" />
              {bannerData.buttonText}
              <ArrowRight className="size-4 md:size-5" />
            </Link>
          </div>

          {/* Hero carousel - lazy loaded sau LCP */}
          <div className="lg:col-span-2 order-1 lg:order-2">
            <div className="h-64 md:h-96 lg:h-full rounded-2xl md:rounded-3xl overflow-hidden bg-zinc-900">
              <SwiperCarousel images={activeImages} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
