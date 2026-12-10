import { inspectPolicy, resolvePolicy, UnsupportedPolicyError } from "./policy.ts";
import { discoverCancellation } from "./cancellation-discovery.ts";
import { publicUrl, type PublicPageReader } from "./public-web.ts";

export async function inspectWebsite(input: string, options: { signal?: AbortSignal; reader?: PublicPageReader; policyFetcher?: typeof fetch } = {}) {
  try {
    resolvePolicy(input);
    return await inspectPolicy(input, options.policyFetcher);
  } catch (error) {
    if (!(error instanceof UnsupportedPolicyError)) throw error;
  }
  // Validate before any network operation. Unknown names need a website URL.
  publicUrl(input);
  return discoverCancellation(input, options.reader, options.signal);
}
