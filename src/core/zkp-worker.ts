// Optimized client-side ZKP Web Worker stub
// This allows offloading ZKP generation from the main thread
import { Identity } from "@semaphore-protocol/identity";
import { Group } from "@semaphore-protocol/group";
import { generateProof } from "@semaphore-protocol/proof";

export interface ZKPWorkerRequest {
  identitySeed: string;
  members: string[]; // commitments
  externalNullifier: string;
  signal: string;
}

export interface ZKPWorkerResponse {
  proof: any;
  error?: string;
}

/**
 * Membership-fingerprint -> built Group cache. Keyed by the joined member
 * commitments: identical membership reuses the tree, ANY change rebuilds.
 */
const groupCache: Map<string, { group: Group; builds: number }> = new Map();
let groupBuildCount = 0;
let groupCacheHits = 0;

export async function generateProofOptimized(request: ZKPWorkerRequest): Promise<ZKPWorkerResponse> {
  try {
    const identity = new Identity(request.identitySeed);
    // MEMBERSHIP-CACHED GROUP (Phase 10 optimization): the previous version
    // rebuilt the whole Merkle tree from scratch on EVERY proof — O(n) per
    // call even when membership hadn't changed (for 10k members that dwarfs
    // the proof itself). We fingerprint the membership list and reuse the
    // built Group until it actually changes.
    const fingerprint = request.members.join(',');
    let entry = groupCache.get(fingerprint);
    if (!entry) {
      const group = new Group();
      // Coerce to BigInt: the wire format is string (JSON-safe) but Semaphore's
      // tree math is bigint — a garbage member throws here and surfaces as a
      // clean error response instead of a corrupted tree.
      request.members.forEach(m => group.addMember(typeof m === 'bigint' ? m : BigInt(m)));
      entry = { group, builds: ++groupBuildCount };
      groupCache.set(fingerprint, entry);
      // Bounded cache: membership sets are few in practice; evict oldest on overflow.
      if (groupCache.size > 8) {
        const oldest = groupCache.keys().next().value;
        if (oldest !== undefined) groupCache.delete(oldest);
      }
    } else {
      groupCacheHits++;
    }

    // In a real browser environment, this would run inside a Web Worker.
    // For Node.js (backend), we simulate the abstraction.
    console.log(`[ZKP Worker] Proof generation (group ${groupCacheHits > 0 ? 'CACHED' : 'built'} — membership fingerprint ${fingerprint.slice(0, 12)}…)`);

    const startTime = Date.now();
    const proof = await generateProof(identity, entry.group, request.externalNullifier, request.signal);
    const endTime = Date.now();

    console.log(`[ZKP Worker] Proof generated in ${endTime - startTime}ms`);

    return { proof };
  } catch (error: any) {
    return { proof: null, error: error.message || 'Unknown error' };
  }
}

/**
 * Cache observability: tests assert cache-hit behavior through these; the
 * logs use them to make the optimization visible in production output.
 */
export function groupCacheStats(): { size: number; builds: number; hits: number } {
  return { size: groupCache.size, builds: groupBuildCount, hits: groupCacheHits };
}
