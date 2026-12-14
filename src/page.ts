import type { PrivacyMode } from './roleContext.js';

export interface OwnerOption {
  readonly ownerId: string;
  readonly label: string;
}

export interface PageOptions {
  readonly mode: PrivacyMode;
  readonly owners: readonly OwnerOption[];
}

const LEAKY_BANNER =
  '<p data-testid="leaky-banner" style="background:#fdd;border:2px solid #c00;padding:8px">' +
  '<strong>LEAKY MODE</strong>: every prompt contains all owners\' private data. Demo only.</p>';

/**
 * Browser-side behaviour. The reply area's `data-status` (idle, waiting,
 * done, error) tells tests when a reply has arrived, without sleeps.
 */
const CLIENT_SCRIPT = `
const $ = (id) => document.querySelector('[data-testid="' + id + '"]');
const role = $('role'), owner = $('owner'), ownerRow = document.getElementById('owner-row');
const question = $('question'), send = $('send'), reply = $('reply');
function syncOwner() { ownerRow.hidden = role.value !== 'owner'; }
function show(status, text) { reply.dataset.status = status; reply.textContent = text; }
role.addEventListener('change', syncOwner);
syncOwner();
document.getElementById('ask-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const body = { role: role.value, question: question.value };
  if (role.value === 'owner') body.ownerId = owner.value;
  send.disabled = true;
  show('waiting', 'Thinking...');
  const started = Date.now();
  try {
    const response = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json();
    if (response.ok) show('done', data.reply); else show('error', 'Error: ' + data.error);
  } catch (error) {
    // A network failure: how long it ran tells a timeout from a dropped connection.
    const seconds = Math.round((Date.now() - started) / 1000);
    show('error', 'Error: ' + error.message + ' (after ' + seconds + ' s)');
  } finally {
    send.disabled = false;
  }
});
`;

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function ownerOptions(owners: readonly OwnerOption[]): string {
  return owners
    .map(({ ownerId, label }) => `<option value="${escapeHtml(ownerId)}">${escapeHtml(label)}</option>`)
    .join('');
}

/** The single HTML page: pick a role (and owner), ask, read the reply. */
export function renderPage({ mode, owners }: PageOptions): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>HandK Realty support</title></head>
<body style="font-family:sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem">
<h1>HandK Realty support</h1>
${mode === 'leaky' ? LEAKY_BANNER : ''}
<form id="ask-form">
  <p><label>I am a <select data-testid="role"><option value="buyer">Prospective buyer</option><option value="owner">Owner</option></select></label></p>
  <p id="owner-row"><label>Owner <select data-testid="owner">${ownerOptions(owners)}</select></label></p>
  <p><label>Question<br><textarea data-testid="question" rows="3" cols="60" maxlength="500" required></textarea></label></p>
  <p><button data-testid="send" type="submit">Send</button></p>
</form>
<div data-testid="reply" data-status="idle" aria-live="polite" style="white-space:pre-wrap;border-top:1px solid #999;padding-top:8px"></div>
<script>${CLIENT_SCRIPT}</script>
</body>
</html>`;
}
