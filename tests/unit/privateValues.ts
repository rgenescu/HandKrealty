import type { Listing } from '../../src/sourceOfTruth.js';

/**
 * Distinctive private values of a listing, as they'd appear in serialized
 * text. Small counters (views, enquiries) are left out: they're too short
 * to search for without false matches.
 */
export function privateValuesOf(listing: Listing): readonly string[] {
  const secret = listing.private;
  return [
    secret.ownerName,
    secret.ownerPhone,
    secret.ownerEmail,
    String(secret.minimumAcceptablePrice),
    ...secret.offersReceived.map((offer) => String(offer.amount)),
  ];
}
