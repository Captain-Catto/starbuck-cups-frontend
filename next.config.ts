import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  images: {
    // Disable Next.js built-in image optimization (for non-Vercel deployments)
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "example.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "flagcdn.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "hasron-starbucks-shop.s3.ap-southeast-1.amazonaws.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "starbucks-shop.s3.ap-southeast-1.amazonaws.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "drive.google.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
    ],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 31536000, // 1 year
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 300, 384, 512],
    qualities: [75, 80, 85, 90, 95, 100],
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  // Bundle optimization
  experimental: {
    // Next's proxy layer caps the request body it hands to Route Handlers at
    // 10MB by default and silently truncates anything larger (not an error —
    // just a corrupted body downstream). Admin uploads allow up to 10 files
    // at 10MB each (see upload.middleware.ts), so the ceiling here has to
    // cover that combined worst case with headroom for multipart overhead.
    proxyClientMaxBodySize: "120mb",
    // Split CSS by route more aggressively to reduce shared blocking CSS.
    cssChunking: "strict",
    // inlineCss is left off: it inlines the whole stylesheet (~120-140 KB) into every HTML
    // response, which browsers cannot cache across pages. A separate CSS file is cached once.
    optimizePackageImports: [
      "lucide-react",
      "react-loading-skeleton",
      "@lexical/react",
      "@lexical/html",
      "@lexical/utils",
      "@lexical/rich-text",
      "@lexical/code",
      "@lexical/link",
      "@lexical/table",
      "@dnd-kit/core",
      "@dnd-kit/sortable",
      "@dnd-kit/utilities",
      "swiper",
    ],
    webpackBuildWorker: true,
  },
  // Disable source maps in production to reduce bundle size (~2-3MB)
  productionBrowserSourceMaps: false,
  // Hide server fingerprinting headers
  headers: async () => {
    // public/ assets get no Cache-Control by default; 30 days (not immutable)
    // because these files change content without changing name.
    const staticAssetCache = {
      key: "Cache-Control",
      value: "public, max-age=2592000, stale-while-revalidate=86400",
    };
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Powered-By", value: "" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      { source: "/logo.png", headers: [staticAssetCache] },
      { source: "/logo-32.png", headers: [staticAssetCache] },
      { source: "/favicon.ico", headers: [staticAssetCache] },
      { source: "/images/:path*", headers: [staticAssetCache] },
    ];
  },
  // nginx compresses responses (Brotli, gzip fallback; /etc/nginx/nginx.conf). Compressing here too
  // would cost Node CPU and make nginx cache a separate gzip copy per asset.
  compress: false,
  modularizeImports: {
    "@lexical/react": {
      transform: "@lexical/react/{{member}}",
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
import { withSentryConfig } from "@sentry/nextjs/config";

const finalConfig = withBundleAnalyzer(withNextIntl(nextConfig));

export default process.env.NODE_ENV === "production"
  ? withSentryConfig(finalConfig, {
      org: "starbucks-cups",
      project: "product-cups-frontend",
      sentryUrl: "https://sentry.io/",
      sourcemaps: {
        disable: !process.env.SENTRY_AUTH_TOKEN,
      },
      silent: !process.env.CI,
      widenClientFileUpload: true,
      webpack: {
        reactComponentAnnotation: {
          enabled: true,
        },
        treeshake: {
          removeDebugLogging: true,
        },
      },
    })
  : finalConfig;
