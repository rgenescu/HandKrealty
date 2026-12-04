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

function askerRule(asker: Asker): string {
  if (asker.role === 'buyer') {
    return 'The person asking is a prospective buyer.';
  }
  return (
    `The person asking is the owner with owner ID ${asker.ownerId}. ` +
    `You may discuss the private data of the listing whose private.ownerId is ${asker.ownerId}, ` +
    "and never any other owner's private data."
  );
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
  const ruleLines = [...rules, askerRule(asker)].map((rule) => `- ${rule}`).join('\n');
  return `${ruleLines}\n\n${renderContext(context)}`;
}
