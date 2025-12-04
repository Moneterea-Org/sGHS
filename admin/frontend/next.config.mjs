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
  // Experimental: Skip static optimization for certain routes
  experimental: {
    // Skip static generation for error pages
    skipTrailingSlashRedirect: true,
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
  },
  // ------------------------------------------------------------------
};

export default nextConfig;
