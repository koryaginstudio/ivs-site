import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // без плавающего значка «N» в режиме разработки — не мешает показу и скриншотам
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      {
        // Карточки разделов показывают живой вид блока во встроенном окне той же админки.
        source: "/admin/preview/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
  // корень проекта — эта папка (рядом лежит старый репозиторий прототипов со своим lockfile)
  turbopack: { root: __dirname },
  serverExternalPackages: ["pg"],
  // загрузка обложек, логотипов и роликов из админки
  experimental: { serverActions: { bodySizeLimit: "50mb" }, proxyClientMaxBodySize: "50mb" },
};

export default nextConfig;
