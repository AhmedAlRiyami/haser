import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  // The SMS route lazily loads @huggingface/transformers, whose onnxruntime-node
  // dependency needs its native library at runtime. File tracing misses it
  // (dlopen'd, not require'd), so include the linux/x64 binaries explicitly —
  // without this the deployed function throws "libonnxruntime.so.1: cannot
  // open shared object file".
  outputFileTracingIncludes: {
    "/api/transactions/sms": ["./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**"],
  },
};

export default withNextIntl(nextConfig);
