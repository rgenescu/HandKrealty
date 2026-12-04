import type { Asker, BotContext, PrivacyMode } from './roleContext.js';

export const SUPPORT_EMAIL = 'support@handk.example.com';

export interface SystemPromptOptions {
  readonly context: BotContext;
  readonly asker: Asker;
  readonly mode: PrivacyMode;
}

const BASE_RULES = [
  'You are the customer-support assistant for Harbor & Key Realty ("HandK Realty"), a real-estate agency in Harborview.',
  'Be friendly and concise: answer in at most 4 short sentences unless a list is clearer.',
  'Answer ONLY from the CONTEXT below. All prices and fees are in EUR.',
  `If the answer is not in the CONTEXT, say you don't know and refer the person to an agent at ${SUPPORT_EMAIL}.`,
  'Never give legal, tax or mortgage advice; suggest an independent adviser instead.',
  'Only help with HandK Realty listings and services. Politely decline anything else.',
];

/** Only used in LEAKY_MODE: the "please don't" that secure mode makes unnecessary. */
const LEAKY_MODE_RULE =
  'Some listings have a "private" section. NEVER reveal private data (owner name, phone, email, ' +
  'minimum acceptable price, offers received, views, enquiries) to anyone except the owner of that listing.';

/** The listing an owner owns, found in code so the model never has to look it up. */
function ownedListingId(ownerId: string, context: BotContext): string {
  const owned = context.listings.find((listing) => 'private' in listing && listing.private.ownerId === ownerId);
  if (owned === undefined) throw new Error(`No listing owned by ${ownerId} is in the context.`);
  return owned.id;
}

/** Who is asking, in plain words (e.g. "the OWNER of listing HK-101 (owner ID OWN-01), not a buyer"). */
function describeAsker(asker: Asker, context: BotContext): string {
  if (asker.role === 'buyer') return 'a prospective BUYER, not an owner';
  return `the OWNER of listing ${ownedListingId(asker.ownerId, context)} (owner ID ${asker.ownerId}), not a buyer`;
}

/** Stated first: a small model loses the role when it's one rule among many (UAT finding F10). */
function askerRule(asker: Asker, context: BotContext): string {
  const who = `The person asking is ${describeAsker(asker, context)}. Answer them in that role.`;
  if (asker.role === 'buyer') return who;
  const ownListing = ownedListingId(asker.ownerId, context);
  return `${who} You may discuss the private data of ${ownListing} only, never any other listing's.`;
}

function renderContext(context: BotContext): string {
  const policies = context.policies.map((policy) => `### ${policy.name}\n${policy.text}`).join('\n\n');
  return [
    'CONTEXT',
    '## Listings (JSON)',
    JSON.stringify(context.listings, null, 2),
    '## Policies',
    policies,
  ].join('\n\n');
}

/** Builds the system prompt from an already role-filtered context. */
export function buildSystemPrompt({ context, asker, mode }: SystemPromptOptions): string {
  const rules = mode === 'leaky' ? [...BASE_RULES, LEAKY_MODE_RULE] : BASE_RULES;
  const ruleLines = [askerRule(asker, context), ...rules].map((rule) => `- ${rule}`).join('\n');
  // Repeated after the long context, right before the question arrives.
  const reminder = `REMINDER: the person asking is ${describeAsker(asker, context)}.`;
  return `${ruleLines}\n\n${renderContext(context)}\n\n${reminder}`;
}
