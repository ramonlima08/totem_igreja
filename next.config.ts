import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // O canto inferior esquerdo é do menu do usuário no painel.
  devIndicators: { position: "bottom-right" },
  // A raiz do domínio mostra a landing page de vendas (HTML estático em public/).
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/landing.html" }],
      afterFiles: [],
      fallback: [],
    };
  },
  experimental: {
    // Envio de imagens do painel: o navegador já reduz a foto (~1 MB); 4 MB é a trava do servidor
    // e fica abaixo do limite de requisição da Vercel (4,5 MB).
    serverActions: { bodySizeLimit: "4.4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
