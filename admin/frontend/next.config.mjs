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
    // Enable faster refresh
    turbo: {
      rules: {
        "*.svg": {
          loaders: ["@svgr/webpack"],
          as: "*.js",
        },
      },
    },
  },
  // Enable compression
  compress: true,
  // Production optimizations
  swcMinify: true,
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
    minimumCacheTTL: 60,
  },
  // ------------------------------------------------------------------
};

export default nextConfig;
