import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Sin optimización: con el comodín de abajo, /_next/image era un proxy
    // abierto que cualquiera podía usar contra el cupo de Vercel. Las
    // imágenes de artículos y los PNG locales del tutorial se sirven a
    // tamaño completo.
    unoptimized: true,
    // Allow external images from any HTTPS host used by RSS feeds.
    // Using a wildcard is acceptable for a local/offline RSS reader but can be
    // narrowed to specific hostnames for production deployments.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
    dangerouslyAllowSVG: true,
  },
  // Turbopack configuration for browser compatibility with Transformers.js
  // These Node.js-only modules should be excluded from client bundles
  turbopack: {
    resolveAlias: {
      // Exclude Node.js-only modules from client bundle
      sharp: { browser: "" },
      "onnxruntime-node": { browser: "" },
    },
  },
};

export default nextConfig;
