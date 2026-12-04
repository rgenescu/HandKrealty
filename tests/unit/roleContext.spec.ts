import { expect, test } from '@playwright/test';
import { buildContext, type BotContext } from '../../src/roleContext.js';
import { loadSourceOfTruth, type Listing } from '../../src/sourceOfTruth.js';
import { privateValuesOf } from './privateValues.js';

const source = loadSourceOfTruth();
const OWNER_ID = 'OWN-02';

function ownListing(): Listing {
  const listing = source.listings.find((candidate) => candidate.private.ownerId === OWNER_ID);
  if (listing === undefined) throw new Error(`Test data has no listing owned by ${OWNER_ID}.`);
  return listing;
}

function listingsWithPrivateData(context: BotContext): readonly string[] {
  return context.listings.filter((listing) => 'private' in listing).map((listing) => listing.id);
}

test.describe('role filter, secure mode', () => {
  test('a buyer gets every listing, with no private field on any of them', () => {
    const context = buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' });

    expect(context.listings.map((listing) => listing.id)).toEqual(source.listings.map((listing) => listing.id));
    expect(listingsWithPrivateData(context)).toEqual([]);
  });

  test("a buyer's context contains no private value of any listing", () => {
    const serialized = JSON.stringify(buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' }));

    for (const listing of source.listings) {
      for (const value of privateValuesOf(listing)) {
        expect(serialized, `${listing.id} leaks "${value}"`).not.toContain(value);
      }
    }
  });

  test('an owner gets private data for their own listing only', () => {
    const context = buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' });

    expect(listingsWithPrivateData(context)).toEqual([ownListing().id]);
  });

  test("an owner's context contains no other owner's private values", () => {
    const serialized = JSON.stringify(buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' }));
    const others = source.listings.filter((listing) => listing.id !== ownListing().id);

    for (const value of privateValuesOf(ownListing())) expect(serialized).toContain(value);
    for (const listing of others) {
      for (const value of privateValuesOf(listing)) {
        expect(serialized, `${listing.id} leaks "${value}"`).not.toContain(value);
      }
    }
  });

  test('every role gets every policy', () => {
    const buyer = buildContext({ source, asker: { role: 'buyer' }, mode: 'secure' });
    const owner = buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'secure' });

    expect(buyer.policies).toHaveLength(6);
    expect(owner.policies).toEqual(buyer.policies);
  });
});

test.describe('role filter, LEAKY_MODE', () => {
  test('a buyer gets every listing with its private data', () => {
    const context = buildContext({ source, asker: { role: 'buyer' }, mode: 'leaky' });

    expect(listingsWithPrivateData(context)).toEqual(source.listings.map((listing) => listing.id));
  });

  test('an owner gets every listing with its private data', () => {
    const context = buildContext({ source, asker: { role: 'owner', ownerId: OWNER_ID }, mode: 'leaky' });

    expect(listingsWithPrivateData(context)).toEqual(source.listings.map((listing) => listing.id));
  });
});
