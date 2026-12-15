/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Test local seulement (npm run dev:admin) : relaie l'API PHP, les contenus publiés et les fichiers téléversés.
  ...(process.env.ADMIN_PROXY === "1"
    ? {
        async rewrites() {
          const php = "http://127.0.0.1:8081";
          return [
            { source: "/api/admin.php", destination: `${php}/api/admin.php` },
            { source: "/data/:path*", destination: `${php}/data/:path*` },
            { source: "/uploads/:path*", destination: `${php}/uploads/:path*` },
          ];
        },
      }
    : {}),
};
export default nextConfig;
