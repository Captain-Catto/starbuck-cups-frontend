"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/routing";
import { ShoppingCart } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { useSeasonTheme } from "@/hooks/useSeasonTheme";
import { BlossomBranch, BlossomBurst } from "@/components/effects/tet/Blossom";
import { addToCart } from "@/store/slices/cartSlice";
import { setCurrentProduct } from "@/store/slices/productsSlice";
import { toast } from "sonner";
import { PropertyGallery } from "@/components/ui/PropertyGallery";
import { TikTokIcon } from "@/components/ui/TikTokIcon";
import { SantaHat } from "@/components/ui/SantaHat";
import { SnowBurst } from "@/components/effects/SnowBurst";
import { trackProductView, trackAddToCart } from "@/lib/analytics";
import { trackProductClick, trackAddToCartClick, trackVideoPlay } from "@/lib/productAnalytics";
import { useTranslations } from "next-intl";
import RelatedProducts from "@/components/RelatedProducts";
import { Product } from "@/types";

interface ProductColor {
  color: { id: string; name: string; slug: string; hexCode: string };
}

interface ProductCategory {
  category: { id: string; name: string; slug: string };
}

interface Props {
  product: Product;
  relatedTitle: string;
  /** Server-picked "you may like" products (neighbours in the product's category). */
  relatedProducts: Product[];
  /** TikTok video id resolved server-side from product.productUrl, if any. */
  tiktokVideoId?: string | null;
}

const VIDEO_BUTTON_CLASS =
  "group relative mt-3 block w-full rounded-lg p-[1.5px] bg-gradient-to-r from-[#25F4EE] via-white/40 to-[#FE2C55] shadow-[0_0_18px_-4px_rgba(37,244,238,0.55),0_0_18px_-4px_rgba(254,44,85,0.55)] hover:shadow-[0_0_26px_-2px_rgba(37,244,238,0.7),0_0_26px_-2px_rgba(254,44,85,0.7)] active:scale-[0.97] transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

/** TikTok-styled button: cyan-to-pink gradient border, soft glow, and a light sweep on hover. */
function VideoButton({
  label,
  href,
  tiktok,
  onPlay,
}: {
  label: string;
  href: string;
  tiktok: boolean;
  onPlay?: () => void;
}) {
  const inner = (
    <span className="relative flex items-center justify-center gap-2.5 overflow-hidden rounded-[7px] bg-black py-2.5 px-4 font-semibold text-xs md:text-sm text-white">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent translate-x-0 group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
      />
      {tiktok ? (
        <TikTokIcon className="size-5 shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
      ) : (
        <span aria-hidden="true">🎥</span>
      )}
      <span className="relative">{label}</span>
      <span aria-hidden="true" className="relative text-[#FE2C55] transition-transform duration-300 group-hover:translate-x-1">▶</span>
    </span>
  );
  return onPlay ? (
    <button type="button" onClick={onPlay} className={VIDEO_BUTTON_CLASS}>
      {inner}
    </button>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={VIDEO_BUTTON_CLASS}>
      {inner}
    </a>
  );
}

export default function ProductClient({
  product,
  relatedTitle,
  relatedProducts,
  tiktokVideoId,
}: Props) {
  // Bumped by the video button; the gallery switches to the video slide on each change.
  const [videoRequest, setVideoRequest] = useState(0);
  const isTikTok = /(^|\.)tiktok\.com\//i.test((product.productUrl ?? "").replace(/^https?:\/\//, ""));
  const router = useRouter();
  const dispatch = useAppDispatch();
  const t = useTranslations("productDetail");
  const theme = useSeasonTheme();
  // Bumped on each add to cart; a seasonal theme replays a burst of snowflakes or blossoms.
  const [cartBurst, setCartBurst] = useState(0);

  // Sync product to Redux (state.products.currentProduct)
  useEffect(() => {
    dispatch(setCurrentProduct(product));

    // Analytics
    trackProductView({
      id: product.id,
      name: product.name,
      category: product.productCategories?.[0]?.category?.name,
    });
    trackProductClick({
      id: product.id,
      name: product.name,
      category: product.productCategories?.[0]?.category?.name,
    });
  }, [product, dispatch]);

  const handleAddToCart = () => {
    if (product.stockQuantity > 0) {
      dispatch(addToCart({ product }));
      setCartBurst((n) => n + 1);
      trackAddToCart({ id: product.id, name: product.name, category: product.productCategories?.[0]?.category?.name });
      trackAddToCartClick({ id: product.id, name: product.name, category: product.productCategories?.[0]?.category?.name });
    } else {
      toast.error(t("outOfStockError"), { duration: 3000 });
    }
  };

  const sortedImages = product.productImages?.slice().sort((a, b) => a.order - b.order).map((img) => img.url) || [];

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_450px] gap-6 lg:gap-8">
        {/* Gallery */}
        {/* No overflow-hidden here, so the Santa hat can stick out over the frame's corner; the gallery
            clips its own content. */}
        <div className="relative lg:sticky lg:top-20 lg:self-start min-w-0">
          {theme === "tet" && (
            <BlossomBranch className="pointer-events-none absolute -top-5 -left-3 z-20 w-28 md:w-36 -scale-x-100 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
          )}
          {theme === "christmas" && (
            <SantaHat className="pointer-events-none absolute -top-7 -right-3 z-20 w-20 md:w-24 rotate-[18deg] drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
          )}
          <PropertyGallery
            images={sortedImages}
            title={product.name}
            isVip={product.isVip}
            tiktokVideoId={tiktokVideoId}
            videoRequest={videoRequest}
            onVideoShown={() => trackVideoPlay({ id: product.id, name: product.name })}
          />
        </div>

        {/* Info */}
        <div className="space-y-6">
          <div className="pb-3 border-b border-zinc-800">
            <h1 className="text-lg md:text-xl lg:text-2xl font-bold text-white">{product.name}</h1>
            {product.productUrl && (
              <VideoButton
                label={t("viewClip")}
                href={product.productUrl}
                tiktok={isTikTok}
                // With a resolved TikTok video the button plays it in the gallery; otherwise
                // it opens the link.
                onPlay={tiktokVideoId ? () => setVideoRequest((n) => n + 1) : undefined}
              />
            )}
          </div>

          <div className="space-y-4">
            {/* Colors */}
            {product.productColors && product.productColors.length > 0 && (
              <div>
                <label className="block text-[10px] md:text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  {t("color")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.productColors.map((pc: ProductColor) => (
                    <button type="button"
                      key={pc.color.id}
                      onClick={() => router.push(`/products?color=${pc.color.slug}`)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-800/50 border border-zinc-700 hover:bg-zinc-700 hover:border-zinc-500 rounded-lg transition-all cursor-pointer"
                    >
                      <div
                        className="size-3.5 md:size-4 rounded-full border border-zinc-500 flex-shrink-0"
                        style={{ backgroundColor: pc.color.hexCode || "#000000" }}
                      />
                      <span className="text-xs md:text-sm text-white">{pc.color.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Capacity */}
            {product.capacity && (
              <div>
                <label className="block text-[10px] md:text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  {t("capacity")}
                </label>
                <button type="button"
                  onClick={() => router.push(`/products?minCapacity=${product.capacity!.volumeMl}&maxCapacity=${product.capacity!.volumeMl}`)}
                  className="inline-flex items-center px-2.5 py-1.5 bg-zinc-800/50 border border-zinc-700 rounded-lg hover:bg-zinc-700 hover:border-zinc-500 transition-all cursor-pointer"
                >
                  <span className="text-xs md:text-sm text-white">{product.capacity.name}</span>
                </button>
              </div>
            )}

            {/* Categories */}
            {product.productCategories && product.productCategories.length > 0 && (
              <div>
                <label className="block text-[10px] md:text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  {t("category")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.productCategories.map((pc: ProductCategory) => (
                    <a
                      key={pc.category.id}
                      href={`/category/${pc.category.slug}`}
                      className="inline-flex items-center px-2.5 py-1.5 bg-zinc-800/50 border border-zinc-700 rounded-lg hover:bg-zinc-700 hover:border-zinc-500 transition-all cursor-pointer"
                    >
                      <span className="text-xs md:text-sm text-white">{pc.category.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-2">
            {product.stockQuantity === 0 ? (
              <button
                type="button"
                disabled
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm md:text-base bg-zinc-700 text-zinc-400 cursor-not-allowed"
              >
                <ShoppingCart className="size-4 md:size-5" />
                {t("outOfStock")}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                className="relative w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm md:text-base border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 active:scale-[0.97] cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                {theme === "christmas" && cartBurst > 0 && <SnowBurst key={cartBurst} />}
                {theme === "tet" && cartBurst > 0 && <BlossomBurst key={cartBurst} />}
                <ShoppingCart className="size-4 md:size-5" />
                {t("addToCart")}
              </button>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <div className="pt-4 border-t border-zinc-800">
              <h3 className="text-xs md:text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                {t("descriptionHeading")}
              </h3>
              <div className="prose prose-sm prose-invert max-w-none">
                <div
                  className="text-xs md:text-sm text-zinc-300 leading-relaxed"
                  // react-doctor-disable-next-line react-doctor/no-danger -- sanitized server-side in products/[slug]/page.tsx getProduct()
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <h3 className="text-xl font-bold text-white mb-6">{relatedTitle}</h3>
          <RelatedProducts products={relatedProducts} />
        </div>
      )}
    </>
  );
}
