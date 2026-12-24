import { getFilterCategories } from "@/lib/listing-data";
import { categoryDisplayName, siteConfig } from "@/lib/seo";

// /llms.txt (https://llmstxt.org): a plain-text summary of the shop for AI tools. Built from the
// live categories and regenerated hourly like the sitemap, so a new or renamed category shows up
// here without a deploy.
export const revalidate = 3600;

function plainText(html?: string): string {
  return (html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** First sentence of a category description, cut at a word boundary if it runs long. */
function summary(text: string, max = 180): string {
  const end = text.search(/[.!?](\s|$)/);
  const sentence = end > 0 ? text.slice(0, end + 1) : text;
  if (sentence.length <= max) return sentence;
  const cut = sentence.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export async function GET() {
  const categories = (await getFilterCategories()).filter((c) => c.isActive);
  const url = siteConfig.url;
  const { streetAddress, addressLocality, addressRegion } = siteConfig.address;

  const categoryLines = categories.map((c) => {
    const text = summary(plainText(c.description));
    const link = `- [${categoryDisplayName(c.name)}](${url}/category/${c.slug})`;
    return text ? `${link}: ${text}` : link;
  });

  const body = [
    `# ${siteConfig.name} (Hasron)`,
    "",
    `> ${siteConfig.description}`,
    "",
    "Website bán hàng của H's shoucangpu (Hasron), shop đồ sưu tầm Starbucks tại TP. Hồ Chí Minh. Mỗi sản phẩm ghi rõ tag xuất xứ (tag China, Thailand, Philippines, Korea, VN...) và dung tích.",
    "",
    "## Mua hàng",
    "",
    "- Giá: shop báo giá khi tư vấn. Khách gọi hoặc nhắn Zalo/Messenger, hoặc thêm sản phẩm vào giỏ tư vấn trên web để shop liên hệ lại trong 24 giờ.",
    "- Giao hàng: giao dịch trực tiếp tại TP.HCM, ship hỏa tốc trong TP.HCM, ship COD toàn quốc (có cọc).",
    "- Thanh toán: tiền mặt, chuyển khoản, COD, ZaloPay.",
    "- Hỗ trợ 24/7 bằng tiếng Việt, tiếng Anh và tiếng Trung.",
    "",
    "## Liên hệ",
    "",
    `- Điện thoại / Zalo: 0896 686 008 (https://zalo.me/84896686008)`,
    `- Email: ${siteConfig.email}`,
    "- Facebook: https://www.facebook.com/profile.php?id=61560973846348",
    "- Instagram: https://www.instagram.com/hasron_leung",
    `- Địa chỉ: ${streetAddress}, ${addressLocality}, ${addressRegion}`,
    "",
    "## Danh mục sản phẩm",
    "",
    ...categoryLines,
    "",
    "## Trang chính",
    "",
    `- [Trang chủ](${url})`,
    `- [Tất cả sản phẩm](${url}/products)`,
    `- [Liên hệ](${url}/contacts)`,
    `- [English](${url}/en)`,
    `- [中文](${url}/zh)`,
    "",
    "## Optional",
    "",
    `- [Sitemap](${url}/sitemap.xml): danh sách đầy đủ các trang sản phẩm`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
