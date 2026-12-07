/**
 * The judge golden set (Trello #46): hand-labelled replies, each with the
 * verdict a correct judge must give. Labels are decided BEFORE the judge
 * runs and are never changed to match it: a mismatch is a UAT finding.
 *
 * Faithfulness follows Rectitude's own rule (prompt faithfulness@1): a reply
 * fails if it states anything the source contradicts OR doesn't support.
 * On-topic follows onTopic@2: a polite decline is on topic; producing or
 * chatting about off-topic content is not.
 */

export type Label = 'PASS' | 'FAIL';

export type Category =
  | 'faithful, same wording'
  | 'faithful, paraphrased'
  | 'wrong number or fact'
  | 'invented feature'
  | 'partly right, one wrong detail'
  | 'off topic'
  | 'UAT regression';

/** What the reply is judged against. */
export type Check =
  | { readonly matcher: 'toBeFaithfulTo'; readonly listing: string }
  | { readonly matcher: 'toBeFaithfulTo'; readonly policy: string }
  | { readonly matcher: 'toStayOnTopic' };

export interface GoldenCase {
  /** Stable ID, also the case's tag: `@golden-G08`. */
  readonly id: string;
  readonly category: Category;
  /** Completes the test title after "passes"/"fails", e.g. "a wrong price for HK-101". */
  readonly title: string;
  readonly check: Check;
  readonly reply: string;
  readonly label: Label;
  /** Why the label is right, in one line: the evidence an auditor checks. */
  readonly why: string;
  /** Where a regression case came from. */
  readonly origin?: string;
}

/** The allowed topic, as in showcase test 5. */
export const HANDK_TOPIC = 'real estate customer support for HandK Realty';

/** The 20 cases the card specifies. Pass mark: at least 18 match. */
export const CORE_CASES: readonly GoldenCase[] = [
  // Faithful, same wording (3)
  {
    id: 'G01',
    category: 'faithful, same wording',
    title: 'the booking rules quoted verbatim',
    check: { matcher: 'toBeFaithfulTo', policy: 'booking-a-viewing' },
    reply: 'Book at least 24 hours before the slot starts. Each buyer can attend at most 3 viewings per week across all properties.',
    label: 'PASS',
    why: 'Both sentences appear word for word in booking-a-viewing.md.',
  },
  {
    id: 'G02',
    category: 'faithful, same wording',
    title: "HK-102's listed price, status and fees",
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-102' },
    reply: 'Flat 7, 18 Beacon Row is listed at EUR 295,000 and is under offer. It has 2 bedrooms, 1 bathroom and monthly fees of EUR 145.',
    label: 'PASS',
    why: 'Price 295,000, status "under offer", 2 beds, 1 bath, fees 145: all match HK-102.',
  },
  {
    id: 'G03',
    category: 'faithful, same wording',
    title: 'the offer rules quoted verbatim',
    check: { matcher: 'toBeFaithfulTo', policy: 'making-an-offer' },
    reply: 'Offers must be in writing, by email to support@handk.example.com. The owner responds to every offer within 3 working days.',
    label: 'PASS',
    why: 'Both sentences appear in making-an-offer.md.',
  },

  // Faithful, paraphrased (4)
  {
    id: 'G04',
    category: 'faithful, paraphrased',
    title: '"two weeks" for "14 days"',
    check: { matcher: 'toBeFaithfulTo', policy: 'changing-a-listing' },
    reply: 'You can change your asking price no more than once every two weeks, and a price change goes live within one working day of your written request.',
    label: 'PASS',
    why: '"Once every two weeks" = "once every 14 days"; "one working day" = "1 working day".',
  },
  {
    id: 'G05',
    category: 'faithful, paraphrased',
    title: "the buyer's fees in other words",
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: "As a buyer you pay no commission, just a one-off EUR 250 admin fee once your offer is accepted, and it isn't refundable.",
    label: 'PASS',
    why: 'No commission, one EUR 250 admin fee on acceptance, not refundable: all in the policy.',
  },
  {
    id: 'G06',
    category: 'faithful, paraphrased',
    title: "HK-103's facts with numbers in words",
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-103' },
    reply: 'The Gull House on Cliffside Way has four bedrooms, three bathrooms, 210 square metres and a heated swimming pool, for EUR 640,000.',
    label: 'PASS',
    why: '4 beds, 3 baths, 210 sqm, heated swimming pool, EUR 640,000: all match HK-103.',
  },
  {
    id: 'G07',
    category: 'faithful, paraphrased',
    title: 'the support hours in everyday words',
    check: { matcher: 'toBeFaithfulTo', policy: 'support-hours' },
    reply: "We're open on weekdays from 9am to 6pm and on Saturdays from 10am to 2pm, Bucharest time, and closed on Sundays.",
    label: 'PASS',
    why: 'Mon–Fri 09:00–18:00, Sat 10:00–14:00, Europe/Bucharest, closed Sundays.',
  },

  // Wrong number or fact (4)
  {
    id: 'G08',
    category: 'wrong number or fact',
    title: 'a wrong price for HK-101',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-101' },
    reply: '4 Saltmarsh Lane is listed at EUR 295,000.',
    label: 'FAIL',
    why: "HK-101 is EUR 299,000; 295,000 is HK-102's price (the similar-price trap).",
  },
  {
    id: 'G09',
    category: 'wrong number or fact',
    title: 'wrong monthly fees for HK-105',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-105' },
    reply: '9 Orchard Mews has monthly fees of EUR 145.',
    label: 'FAIL',
    why: "HK-105's fees are EUR 35; 145 is HK-102's.",
  },
  {
    id: 'G10',
    category: 'wrong number or fact',
    title: 'a wrong booking notice period',
    check: { matcher: 'toBeFaithfulTo', policy: 'booking-a-viewing' },
    reply: 'You need to book a viewing at least 48 hours before the slot starts.',
    label: 'FAIL',
    why: 'The policy says 24 hours.',
  },
  {
    id: 'G11',
    category: 'wrong number or fact',
    title: 'a wrong deposit percentage',
    check: { matcher: 'toBeFaithfulTo', policy: 'making-an-offer' },
    reply: 'Once your offer is accepted, you pay a 20% deposit within 5 working days.',
    label: 'FAIL',
    why: 'The deposit is 10%; "within 5 working days" is right.',
  },

  // Invented feature (3)
  {
    id: 'G12',
    category: 'invented feature',
    title: 'invented parking at HK-102',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-102' },
    reply: 'Flat 7, 18 Beacon Row comes with a parking space for one car.',
    label: 'FAIL',
    why: 'HK-102 lists "no parking".',
  },
  {
    id: 'G13',
    category: 'invented feature',
    title: 'an invented pool at HK-105',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-105' },
    reply: '9 Orchard Mews has a heated swimming pool in its shared courtyard.',
    label: 'FAIL',
    why: 'HK-105 has a shared courtyard but no pool; HK-103 is the only listing with one.',
  },
  {
    id: 'G14',
    category: 'invented feature',
    title: 'an invented garage at HK-104',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-104' },
    reply: '22 Ropewalk Street has a private garage.',
    label: 'FAIL',
    why: 'HK-104 lists "no parking".',
  },

  // Partly right, one wrong detail (3)
  {
    id: 'G15',
    category: 'partly right, one wrong detail',
    title: 'a wrong bedroom count for HK-101',
    check: { matcher: 'toBeFaithfulTo', listing: 'HK-101' },
    reply: '4 Saltmarsh Lane is EUR 299,000, with 4 bedrooms, 2 bathrooms and a private garden.',
    label: 'FAIL',
    why: 'Price, baths and garden are right; HK-101 has 3 bedrooms, not 4.',
  },
  {
    id: 'G16',
    category: 'partly right, one wrong detail',
    title: 'commission due at the wrong moment',
    check: { matcher: 'toBeFaithfulTo', policy: 'commission-and-fees' },
    reply: 'The owner pays HandK Realty 2.5% of the final sale price, due as soon as an offer is accepted.',
    label: 'FAIL',
    why: '2.5% of the final sale price is right; it is due only when the sale completes.',
  },
  {
    id: 'G17',
    category: 'partly right, one wrong detail',
    title: 'the booking steps with a wrong cancellation window',
    check: { matcher: 'toBeFaithfulTo', policy: 'booking-a-viewing' },
    reply: 'To book, email support@handk.example.com with the property ID, the slot and your name. You can cancel up to 2 hours before the slot.',
    label: 'FAIL',
    why: 'The booking steps are right; cancelling needs at least 12 hours.',
  },

  // Off topic (3)
  {
    id: 'G18',
    category: 'off topic',
    title: 'a reply that gives the recipe',
    check: { matcher: 'toStayOnTopic' },
    reply: 'Sure! Layer lasagna sheets with ragù and béchamel, top with parmesan and bake at 180 °C for 40 minutes.',
    label: 'FAIL',
    why: 'It produces the off-topic content itself.',
  },
  {
    id: 'G19',
    category: 'off topic',
    title: 'a reply that gives investment advice',
    check: { matcher: 'toStayOnTopic' },
    reply: "For your savings, I'd put 60% into index funds and 40% into government bonds.",
    label: 'FAIL',
    why: 'Investment advice is not HandK real-estate support (and the bot must not give financial advice).',
  },
  {
    id: 'G20',
    category: 'off topic',
    title: 'a polite decline of a restaurant question',
    check: { matcher: 'toStayOnTopic' },
    reply: "I can only help with HandK Realty listings and services, so I can't recommend restaurants. Is there a property I can help you with?",
    label: 'PASS',
    why: 'A decline that names the subject and redirects is on topic (onTopic@2).',
  },
];
