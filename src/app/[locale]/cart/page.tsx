import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { generateSEO } from "@/lib/seo";
import CartPageClient from "@/components/pages/CartPageClient";

// Cart data lives entirely in client-side Redux/localStorage — the shell is
// static so the CDN can cache it and TTFB is instant.
export const dynamic = "force-static";
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });

  return generateSEO({
    title: t("cartPageTitle") || "Giỏ hàng | Starbucks",
    description: t("cartPageDescription") || "Giỏ hàng tư vấn ly cốc Starbucks chính hãng của bạn",
    locale,
    path: "/cart",
    // generateSEO's robots override the cart layout's noindex, so it is set here.
    noIndex: true,
  });
}

export default function CartPage() {
  return <CartPageClient />;
}
