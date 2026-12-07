import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // jsPDF lazily imports these for HTML-to-PDF features we don't use (the AI-detection
    // report draws its PDF directly), so resolve them to an empty module.
    resolveAlias: {
      html2canvas: "./src/lib/empty-module.ts",
      dompurify: "./src/lib/empty-module.ts",
      canvg: "./src/lib/empty-module.ts",
    },
  },
};

export default nextConfig;
