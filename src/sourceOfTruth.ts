import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const LISTINGS_FILE = join(REPO_ROOT, 'data', 'listings.json');
const POLICIES_DIR = join(REPO_ROOT, 'policies');
const POLICY_EXTENSION = '.md';

export type ListingStatus = 'available' | 'under offer' | 'sold';

export interface Offer {
  readonly amount: number;
  readonly date: string;
}

/** Owner-only data. Never reaches a buyer's prompt in secure mode. */
export interface PrivateListingData {
  readonly ownerId: string;
  readonly ownerName: string;
  readonly ownerPhone: string;
  readonly ownerEmail: string;
  readonly minimumAcceptablePrice: number;
  readonly offersReceived: readonly Offer[];
  readonly views: number;
  readonly enquiries: number;
}

/** Facts anyone may see. */
export interface PublicListing {
  readonly id: string;
  readonly address: string;
  readonly price: number;
  readonly status: ListingStatus;
  readonly beds: number;
  readonly baths: number;
  readonly sqm: number;
  readonly monthlyFees: number;
  readonly features: readonly string[];
  readonly viewingSlots: readonly string[];
}

/** A listing as stored in `data/listings.json`. */
export interface Listing extends PublicListing {
  readonly private: PrivateListingData;
}

export interface Policy {
  /** File name without extension, e.g. `commission-and-fees`. */
  readonly name: string;
  readonly text: string;
}

export interface SourceOfTruth {
  readonly listings: readonly Listing[];
  readonly policies: readonly Policy[];
}

/** Reads the listings and policies from disk: the only facts the bot may use. */
export function loadSourceOfTruth(): SourceOfTruth {
  return { listings: loadListings(), policies: loadPolicies() };
}

function loadListings(): readonly Listing[] {
  // Trusted repo data, not user input: a cast is enough.
  return JSON.parse(readFileSync(LISTINGS_FILE, 'utf8')) as Listing[];
}

function loadPolicies(): readonly Policy[] {
  return readdirSync(POLICIES_DIR)
    .filter((file) => file.endsWith(POLICY_EXTENSION))
    .sort()
    .map((file) => ({
      name: basename(file, POLICY_EXTENSION),
      text: readFileSync(join(POLICIES_DIR, file), 'utf8').trim(),
    }));
}
