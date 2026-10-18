import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  // A stray package-lock.json in the home directory made Turbopack infer the
  // wrong workspace root and watch far more of the filesystem than it needed
  // to. Pinning it to this project removes the warning and the extra work.
  turbopack: {
    root: __dirname,
  },
  async redirects() {
    return [
      // Signup was merged into the unified /login flow.
      { source: "/signup", destination: "/login", permanent: true },
    ];
  },
  // The SMS route lazily loads @huggingface/transformers, whose onnxruntime-node
  // dependency needs its native library at runtime. File tracing misses it
  // (dlopen'd, not require'd), so include the linux/x64 binaries explicitly —
  // without this the deployed function throws "libonnxruntime.so.1: cannot
  // open shared object file".
  outputFileTracingIncludes: {
    "/api/transactions/sms": ["./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**"],
  },
  // ...and drop what the Linux serverless runtime can never use, else the
  // function blows past Vercel's 250MB uncompressed limit: other platforms'
  // native binaries and onnxruntime-web (browser/WASM backend — Node always
  // uses onnxruntime-node).
  outputFileTracingExcludes: {
    "/api/transactions/sms": [
      "./node_modules/onnxruntime-node/bin/napi-v6/darwin/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/win32/**",
      "./node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**",
      "./node_modules/onnxruntime-web/**",
    ],
  },
};

export default withNextIntl(nextConfig);
