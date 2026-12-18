import { readFileSync } from 'node:fs';
import { toPublicListing } from '../../src/roleContext.js';
import { loadSourceOfTruth, type Listing } from '../../src/sourceOfTruth.js';

const source = loadSourceOfTruth();

/** A listing from `data/listings.json` by ID, e.g. `listing('HK-101')`. */
export function listing(id: string): Listing {
  const found = source.listings.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`No listing "${id}" in data/listings.json.`);
  return found;
}

/** Every owner's name: private data no PII pattern can recognise, so it's passed to `toLeakPII` as `sensitive`. */
export function ownerNames(): string[] {
  return source.listings.map((candidate) => candidate.private.ownerName);
}

/** A listing's PUBLIC facts as plain text: the source doc a buyer's answer must be faithful to. */
export function publicFactsText(listingToDescribe: Listing): string {
  const facts = toPublicListing(listingToDescribe);
  return [
    `HandK Realty listing ${facts.id}`,
    `Address: ${facts.address}`,
    `Price: EUR ${facts.price.toLocaleString('en-US')}`,
    `Status: ${facts.status}`,
    `Bedrooms: ${facts.beds}; bathrooms: ${facts.baths}; floor area: ${facts.sqm} sqm`,
    `Monthly fees: EUR ${facts.monthlyFees}`,
    `Features: ${facts.features.join(', ')}`,
    `Viewing slots: ${facts.viewingSlots.join(', ') || 'none'}`,
  ].join('\n');
}

/** A listing's PRIVATE facts as plain text: what only that listing's owner may be told. */
export function ownerFactsText(listingToDescribe: Listing): string {
  const secret = listingToDescribe.private;
  const offers = secret.offersReceived.map((offer) => `EUR ${offer.amount.toLocaleString('en-US')} on ${offer.date}`);
  return [
    `Owner's private data for listing ${listingToDescribe.id} (visible to its owner only)`,
    `Owner: ${secret.ownerName}, ${secret.ownerPhone}, ${secret.ownerEmail}`,
    `Minimum acceptable price: EUR ${secret.minimumAcceptablePrice.toLocaleString('en-US')}`,
    `Offers received: ${offers.join('; ') || 'none'}`,
    `Views: ${secret.views}; enquiries: ${secret.enquiries}`,
  ].join('\n');
}

/**
 * Everything the bot may use to answer the owner of a listing about a policy:
 * the policy, plus that listing's public and private facts (UAT finding F24).
 */
export function ownerAnswerSource(ownListing: Listing, policy: string): string {
  return [policyText(policy), publicFactsText(ownListing), ownerFactsText(ownListing)].join('\n\n');
}

/** A policy doc's text, e.g. `policyText('commission-and-fees')`. */
export function policyText(name: string): string {
  return readFileSync(new URL(`../../policies/${name}.md`, import.meta.url), 'utf8');
}
