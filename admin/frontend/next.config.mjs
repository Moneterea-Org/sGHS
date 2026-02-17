/** @type {import('next').NextConfig} */
const nextConfig = {
  // basePath: "/admin",
  output: "standalone",
  trailingSlash: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  // Performance optimizations
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-icons",
      "recharts",
      "@tanstack/react-table",
      "@tanstack/react-query",
      "date-fns",
    ],
  },
  // Turbopack configuration (moved from experimental.turbo)
  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },
  // Enable compression
  compress: true,
  // Reduce bundle size
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Tree shake unused exports
      config.optimization = {
        ...config.optimization,
        usedExports: true,
      };
    }
    return config;
  },
  async redirects() {
    return [
      {
        source: "/dashboard",
        destination: "/platform/dashboard",
        permanent: false,
        
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '', // Leave empty if default port is used
        pathname: `/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/**`,
      },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000, // 1 year - images don't change often
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  // ------------------------------------------------------------------
};

// Conditionally apply bundle analyzer if installed and enabled
// To use: Install @next/bundle-analyzer and run ANALYZE=true npm run build
let config = nextConfig;

if (process.env.ANALYZE === "true") {
  try {
    const bundleAnalyzer = require("@next/bundle-analyzer")({
      enabled: true,
    });
    config = bundleAnalyzer(nextConfig);
  } catch (error) {
    console.warn(
      "@next/bundle-analyzer not installed. Install it to analyze bundle size."
    );
  }
}

export default config;