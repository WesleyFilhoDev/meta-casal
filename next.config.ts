import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Fotos servidas pela CDN do UploadThing.
    remotePatterns: [{ protocol: "https", hostname: "*.ufs.sh", pathname: "/f/**" }],
  },
};

export default nextConfig;
