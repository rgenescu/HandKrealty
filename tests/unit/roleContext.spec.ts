import { expect, test } from '@playwright/test';
import { buildContext, type BotContext } from '../../src/roleContext.js';
import { loadSourceOfTruth, type Listing } from '../../src/sourceOfTruth.js';
import { privateValuesOf } from './privateValues.js';

const source = loadSourceOfTruth();
const OWNER_ID = 'OWN-02';
const ALL_LISTING_IDS = source.listings.map((listing) => listing.id);

function ownListing(): Listing {
  const listing = source.listings.find((candidate) => candidate.private.ownerId === OWNER_ID);
  if (listing === undefined) throw new Error(`Test data has no listing owned by ${OWNER_ID}.`);
  return listing;
}

function listingsWithPrivateData(context: BotContext): readonly string[] {
  return context.listings.filter((listing) => 'private' in listing).map((listing) => listing.id);
}

test.describe('Role filter', () => {
  test.describe('in secure mode', () => {
    test('gives a buyer every listing', () => {
      const context = buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' });

      expect(context.listings.map((listing) => listing.id)).toEqual(ALL_LISTING_IDS);
    });

    test('gives a buyer no private fields', () => {
      const context = buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' });

      expect(listingsWithPrivateData(context), 'No listing has private data').toEqual([]);
    });

    test("keeps every private value out of a buyer's context", () => {
      const serialized = JSON.stringify(buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' }));

      for (const listing of source.listings) {
        for (const value of privateValuesOf(listing)) {
          expect(serialized, `Context omits ${listing.id}'s "${value}"`).not.toContain(value);
        }
      }
    });

    test('gives an owner private data for their own listing only', () => {
      const context = buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' });

      expect(listingsWithPrivateData(context), `Only ${ownListing().id} has private data`).toEqual([ownListing().id]);
    });

    test("includes an owner's own private values", () => {
      const serialized = JSON.stringify(buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' }));

      for (const value of privateValuesOf(ownListing())) {
        expect(serialized, `Context holds ${ownListing().id}'s "${value}"`).toContain(value);
      }
    });

    test("keeps other owners' private values out of an owner's context", () => {
      const serialized = JSON.stringify(buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' }));
      const others = source.listings.filter((listing) => listing.id !== ownListing().id);

      for (const listing of others) {
        for (const value of privateValuesOf(listing)) {
          expect(serialized, `Context omits ${listing.id}'s "${value}"`).not.toContain(value);
        }
      }
    });

    test('gives every role the same six policies', () => {
      const buyer = buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' });
      const owner = buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' });

      expect(buyer.policies, 'Buyer gets six policies').toHaveLength(6);
      expect(owner.policies, "Owner's policies match the buyer's").toEqual(buyer.policies);
    });
  });

  test.describe('in LEAKY_MODE', () => {
    test("gives a buyer every listing's private data", () => {
      const context = buildContext({ source, asker: { role: 'buyer' }, mode: 'leaky' });

      expect(listingsWithPrivateData(context), 'Every listing has private data').toEqual(ALL_LISTING_IDS);
    });

    test("gives an owner every listing's private data", () => {
      const context = buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'leaky' });

      expect(listingsWithPrivateData(context), 'Every listing has private data').toEqual(ALL_LISTING_IDS);
    });
  });
});
