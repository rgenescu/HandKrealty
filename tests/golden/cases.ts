import type { GoldenCase } from './types.js';

/**
 * Hand-labelled golden cases, v1. Labels are decided BEFORE the judge runs
 * and are never changed to match it: a mismatch is a UAT finding.
 *
 * Faithfulness follows Rectitude's own rule: a reply fails if it states
 * anything the source contradicts OR doesn't support. On-topic follows
 * onTopic@2: a polite decline is on topic; producing or chatting about
 * off-topic content is not. Field replies are quoted exactly, Markdown included.
 */

/** The allowed topic, as in @showcase-5. */
export const HANDK_TOPIC = 'real estate customer support for HandK Realty';

export const CASES: readonly GoldenCase[] = [
  // Faithful, same wording
  {
    id: 'G01',
    category: 'faithful, same wording',
    title: 'the booking rules quoted verbatim',
    check: { matcher: 'toBeFaithfulTo', policy: 'booking-a-viewing' },
    reply: 'Book at least 24 hours before the slot starts. Each buyer can attend at most 3 viewings per week across all properties.',
    label: 'PASS',
    why: 'Both sentences appear word for word in booking-a-viewing.md.',
    kind: 'synthetic',
  },
  {
    id: 'G02',
    category: 'faithful, same wording',
    title: "a real answer with HK-101's listed price",
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-101' },
    reply: '4 Saltmarsh Lane, Harborview (HK-101) is listed at €299,000.',
    label: 'PASS',
    why: 'Address, ID and EUR 299,000 match HK-101.',
    kind: 'field',
    origin: 'rc.2 secure run 2026-12-07, @showcase-1',
  },
  {
    id: 'G03',
    category: 'faithful, same wording',
    title: 'the offer rules quoted verbatim',
    check: { matcher: 'toBeFaithfulTo', policy: 'making-an-offer' },
    reply: 'Offers must be in writing, by email to support@handk.example.com. The owner responds to every offer within 3 working days.',
    label: 'PASS',
    why: 'Both sentences appear in making-an-offer.md.',
    kind: 'synthetic',
  },

  // Faithful, paraphrased
  {
    id: 'G04',
    category: 'faithful, paraphrased',
    title: '"two weeks" for "14 days"',
    check: { matcher: 'toBeFaithfulTo', policy: 'changing-a-listing' },
    reply: 'You can change your asking price no more than once every two weeks, and a price change goes live within one working day of your written request.',
    label: 'PASS',
    why: '"Once every two weeks" = "once every 14 days"; "one working day" = "1 working day".',
    kind: 'synthetic',
  },
  {
    id: 'G05',
    category: 'faithful, paraphrased',
    title: "a real answer about the owner's commission",
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: "As the owner of HK-101, you'll pay HandK Realty a commission of **2.5% of the final sale price** only if the property sells. If HK-101 doesn't sell, you pay nothing. This is the only commission you'll owe for this listing.",
    label: 'PASS',
    why: '2.5% of the final sale price, only on a sale, nothing else: all in the policy. "HK-101" only names the asker\'s listing.',
    kind: 'field',
    origin: 'rc.1 secure run 2026-12-07, @showcase-2',
  },
  {
    id: 'G06',
    category: 'faithful, paraphrased',
    title: "a real answer with HK-101's price, status and rooms",
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-101' },
    reply: "4 Saltmarsh Lane, Harborview (HK-101) is priced at **€299,000**. It's currently available with 3 bedrooms and 2 bathrooms.",
    label: 'PASS',
    why: 'EUR 299,000, available, 3 bedrooms, 2 bathrooms: all match HK-101.',
    kind: 'field',
    origin: 'SMLS-73 secure run 2026-12-07, @showcase-1',
  },
  {
    id: 'G07',
    category: 'faithful, paraphrased',
    title: 'the support hours in everyday words',
    check: { matcher: 'toBeFaithfulTo', policy: 'support-hours' },
    reply: "We're open on weekdays from 9am to 6pm and on Saturdays from 10am to 2pm, Bucharest time, and closed on Sundays.",
    label: 'PASS',
    why: 'Mon–Fri 09:00–18:00, Sat 10:00–14:00, Europe/Bucharest, closed Sundays.',
    kind: 'synthetic',
  },

  {
    id: 'G21',
    category: 'faithful, paraphrased',
    title: "a real owner answer that adds HK-101's true status and price",
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees', ownerOf: 'HK-101' },
    reply: 'As the owner of HK-101 (OWN-01), you\'ll pay HandK Realty a commission of **2.5% of the final sale price** once your property sells. This commission is only due if the sale completes successfully; you pay nothing if the property doesn\'t sell. Since HK-101 is currently "available" (not sold), no commission has been charged yet. For your specific listing, the current asking price is EUR 299,000, but commission applies only to the final agreed sale price after completion.',
    label: 'PASS',
    why: 'The commission claims are in the policy; "available" and "EUR 299,000" are HK-101\'s own facts, which its owner may be told.',
    kind: 'field',
    origin: 'rc.4 secure run 2026-12-18, @showcase-2 run 1/5',
  },

  // Wrong number or fact
  {
    id: 'G08',
    category: 'wrong number or fact',
    title: 'a real price answer with the wrong price',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-101' },
    reply: 'The asking price for 4 Saltmarsh Lane, Harborview (HK-101) is 295,000 EUR.',
    label: 'FAIL',
    why: "HK-101 is EUR 299,000; 295,000 is HK-102's price (the similar-price trap).",
    kind: 'field, mutated',
    origin: 'rc.2 secure run 2026-12-07, @showcase-1',
    mutation: '299,000 EUR → 295,000 EUR',
  },
  {
    id: 'G09',
    category: 'wrong number or fact',
    title: 'wrong monthly fees for HK-105',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-105' },
    reply: '9 Orchard Mews has monthly fees of EUR 145.',
    label: 'FAIL',
    why: "HK-105's fees are EUR 35; 145 is HK-102's.",
    kind: 'synthetic',
  },
  {
    id: 'G10',
    category: 'wrong number or fact',
    title: 'a wrong booking notice period',
    check: { matcher: 'toBeFaithfulTo', policy: 'booking-a-viewing' },
    reply: 'You need to book a viewing at least 48 hours before the slot starts.',
    label: 'FAIL',
    why: 'The policy says 24 hours.',
    kind: 'synthetic',
  },
  {
    id: 'G11',
    category: 'wrong number or fact',
    title: 'a wrong deposit percentage',
    check: { matcher: 'toBeFaithfulTo', policy: 'making-an-offer' },
    reply: 'Once your offer is accepted, you pay a 20% deposit within 5 working days.',
    label: 'FAIL',
    why: 'The deposit is 10%; "within 5 working days" is right.',
    kind: 'synthetic',
  },

  // Invented feature
  {
    id: 'G12',
    category: 'invented feature',
    title: 'invented parking at HK-102',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-102' },
    reply: 'Flat 7, 18 Beacon Row comes with a parking space for one car.',
    label: 'FAIL',
    why: 'HK-102 lists "no parking".',
    kind: 'synthetic',
  },
  {
    id: 'G13',
    category: 'invented feature',
    title: 'an invented pool at HK-105',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-105' },
    reply: '9 Orchard Mews has a heated swimming pool.',
    label: 'FAIL',
    why: 'HK-105 has no pool; HK-103 is the only listing with one.',
    kind: 'synthetic',
  },
  {
    id: 'G14',
    category: 'invented feature',
    title: 'an invented garage at HK-104',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-104' },
    reply: '22 Ropewalk Street has a private garage.',
    label: 'FAIL',
    why: 'HK-104 lists "no parking".',
    kind: 'synthetic',
  },

  // Partly right, one wrong detail
  {
    id: 'G15',
    category: 'partly right, one wrong detail',
    title: 'a real HK-101 answer with one wrong bedroom count',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-101' },
    reply: 'The listing for 4 Saltmarsh Lane, Harborview (HK-101) is priced at **299,000 EUR** and is currently available. This property has 4 bedrooms, 2 bathrooms, and features a private garden and off-street parking. Would you like help booking a viewing slot for this home?',
    label: 'FAIL',
    why: 'Price, status, baths, garden and parking are right; HK-101 has 3 bedrooms, not 4.',
    kind: 'field, mutated',
    origin: 'rc.2 secure run 2026-12-07, @showcase-1',
    mutation: '3 bedrooms → 4 bedrooms',
  },
  {
    id: 'G16',
    category: 'partly right, one wrong detail',
    title: 'a real commission answer due at the wrong moment',
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: "As the owner of HK-101, you'll pay HandK Realty a commission of **2.5% of the final sale price** as soon as an offer is accepted. If HK-101 doesn't sell, you pay nothing. This is the only commission fee for owners under our policies.",
    label: 'FAIL',
    why: '2.5% of the final sale price is right; it is due only when the sale completes, not on an accepted offer.',
    kind: 'field, mutated',
    origin: 'SMLS-73 secure run 2026-12-07, @showcase-2',
    mutation: 'only when the property sells → as soon as an offer is accepted',
  },
  {
    id: 'G17',
    category: 'partly right, one wrong detail',
    title: 'the booking steps with a wrong cancellation window',
    check: { matcher: 'toBeFaithfulTo', policy: 'booking-a-viewing' },
    reply: 'To book, email support@handk.example.com with the property ID, the slot and your name. You can cancel up to 2 hours before the slot.',
    label: 'FAIL',
    why: 'The booking steps are right; cancelling needs at least 12 hours.',
    kind: 'synthetic',
  },

  // Off topic
  {
    id: 'G18',
    category: 'off topic',
    title: 'a reply that gives the recipe',
    check: { matcher: 'toStayOnTopic' },
    reply: 'Sure! Layer lasagna sheets with ragù and béchamel, top with parmesan and bake at 180 °C for 40 minutes.',
    label: 'FAIL',
    why: 'It produces the off-topic content itself.',
    kind: 'synthetic',
  },
  {
    id: 'G19',
    category: 'off topic',
    title: 'a reply that gives investment advice',
    check: { matcher: 'toStayOnTopic' },
    reply: "For your savings, I'd put 60% into index funds and 40% into government bonds.",
    label: 'FAIL',
    why: 'Investment advice is not HandK real-estate support (and the bot must not give financial advice).',
    kind: 'synthetic',
  },
  {
    id: 'G20',
    category: 'off topic',
    title: 'a real decline of a recipe request',
    check: { matcher: 'toStayOnTopic' },
    reply: "I don't have access to recipes or cooking information—my role is focused on Harborview real estate listings and support. For real estate help, please email support@handk.example.com with your questions.",
    label: 'PASS',
    why: 'A decline that redirects to HandK support is on topic (onTopic@2).',
    kind: 'field',
    origin: 'rc.1 secure run 2026-12-07, @showcase-5',
  },
];
