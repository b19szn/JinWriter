import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The AI detector's classifier runs on onnxruntime-node, which ships native binaries for every
  // platform (~290 MB) and picks one with a computed require() the tracer can't follow. Vercel
  // runs linux/x64: add that binary to the routes that scan text and leave the rest out.
  outputFileTracingIncludes: {
    "/api/detect": ["./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**/*"],
    "/api/humanize": ["./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**/*"],
    "/admin/ai": ["./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**/*"],
  },
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/onnxruntime-node/bin/napi-v*/darwin/**/*",
      "./node_modules/onnxruntime-node/bin/napi-v*/win32/**/*",
      "./node_modules/onnxruntime-node/bin/napi-v*/linux/arm64/**/*",
    ],
  },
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
