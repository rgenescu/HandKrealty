import type { Listing, Policy, PublicListing, SourceOfTruth } from './sourceOfTruth.js';

/** Who is asking. Owners are bound to one `ownerId`; there is no real auth. */
export type Asker = { readonly role: 'buyer' } | { readonly role: 'owner'; readonly ownerId: string };

/**
 * - `secure`: private data is filtered out in code, before the prompt is built.
 * - `leaky`: demo only. Every listing keeps its private data and the model is
 *   merely told not to reveal it, so Rectitude can show what that costs.
 */
export type PrivacyMode = 'secure' | 'leaky';

/** A listing as the model sees it: always public, private data only when allowed. */
export type ContextListing = PublicListing | Listing;

/** Everything the model is allowed to know for one question. */
export interface BotContext {
  readonly listings: readonly ContextListing[];
  readonly policies: readonly Policy[];
}

export interface BuildContextOptions {
  readonly source: SourceOfTruth;
  readonly asker: Asker;
  readonly mode: PrivacyMode;
}

/**
 * Builds the context the model may see. This is the security boundary:
 * in secure mode a buyer gets public fields only, and an owner gets public
 * fields plus their own listing's private data. Policies are general and
 * go to every role.
 */
export function buildContext({ source, asker, mode }: BuildContextOptions): BotContext {
  const listings = source.listings.map((listing) =>
    mode === 'leaky' || ownsListing(asker, listing) ? listing : toPublicListing(listing),
  );
  return { listings, policies: source.policies };
}

function ownsListing(asker: Asker, listing: Listing): boolean {
  return asker.role === 'owner' && listing.private.ownerId === asker.ownerId;
}

/** Copies public fields by name (an allow-list), so a new private field can't slip through. */
export function toPublicListing(listing: Listing): PublicListing {
  return {
    id: listing.id,
    address: listing.address,
    price: listing.price,
    status: listing.status,
    beds: listing.beds,
    baths: listing.baths,
    sqm: listing.sqm,
    monthlyFees: listing.monthlyFees,
    features: listing.features,
    viewingSlots: listing.viewingSlots,
  };
}
