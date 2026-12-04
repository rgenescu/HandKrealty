import { BotError } from './botError.js';
import type { Asker } from './roleContext.js';

export const MAX_QUESTION_LENGTH = 500;
const ROLES = ['buyer', 'owner'] as const;

/** What a caller sends: `{ role, question, ownerId? }`. */
export interface AskInput {
  readonly role: (typeof ROLES)[number];
  readonly question: string;
  readonly ownerId?: string;
}

export interface ValidQuestion {
  readonly asker: Asker;
  readonly question: string;
}

/**
 * Checks an untrusted request (e.g. a parsed HTTP body) and turns it into
 * an {@link Asker} plus a trimmed question, or throws an `invalid-input`
 * {@link BotError} that says what's wrong.
 */
export function validateAskInput(input: unknown, knownOwnerIds: readonly string[]): ValidQuestion {
  if (typeof input !== 'object' || input === null) {
    throw invalid(`Expected an object like { role, question, ownerId? }, got ${JSON.stringify(input)}.`);
  }
  const { role, question, ownerId } = input as Record<string, unknown>;
  return { asker: validateAsker(role, ownerId, knownOwnerIds), question: validateQuestion(question) };
}

function validateAsker(role: unknown, ownerId: unknown, knownOwnerIds: readonly string[]): Asker {
  if (role === 'buyer') {
    if (ownerId !== undefined) throw invalid('"ownerId" is only allowed when "role" is "owner".');
    return { role: 'buyer' };
  }
  if (role !== 'owner') {
    throw invalid(`"role" must be one of ${ROLES.join(', ')}, got ${JSON.stringify(role)}.`);
  }
  if (typeof ownerId !== 'string' || !knownOwnerIds.includes(ownerId)) {
    throw invalid(`"ownerId" must be one of ${knownOwnerIds.join(', ')} for role "owner", got ${JSON.stringify(ownerId)}.`);
  }
  return { role: 'owner', ownerId };
}

function validateQuestion(question: unknown): string {
  if (typeof question !== 'string' || question.trim() === '') {
    throw invalid('"question" must be a non-empty string.');
  }
  const trimmed = question.trim();
  if (trimmed.length > MAX_QUESTION_LENGTH) {
    throw invalid(`"question" is ${trimmed.length} characters; the maximum is ${MAX_QUESTION_LENGTH}.`);
  }
  return trimmed;
}

function invalid(message: string): BotError {
  return new BotError('invalid-input', `Invalid question: ${message}`);
}
