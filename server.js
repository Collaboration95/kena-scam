// Kena Scam server: mints ElevenLabs conversation tokens (keys stay here) and scores the call.
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '1mb' }));

const XI = process.env.ELEVENLABS_API_KEY;
const AGENT = process.env.ELEVENLABS_SCAM_AGENT_ID;
const OPENAI = process.env.OPENAI_API_KEY;
const PORT = Number(process.env.PORT || (process.env.NODE_ENV === 'production' ? 5104 : 5114));

app.get('/api/health', (_q, r) => r.json({ ok: true, agent: !!AGENT }));

// WebRTC conversation token (preferred) or signed websocket URL fallback.
app.get('/api/token', async (_req, res) => {
  try {
    const t = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${AGENT}`, { headers: { 'xi-api-key': XI } });
    if (t.ok) return res.json({ token: (await t.json()).token });
    const s = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${AGENT}`, { headers: { 'xi-api-key': XI } });
    if (!s.ok) throw new Error(`elevenlabs ${s.status} ${await s.text()}`);
    res.json({ signedUrl: (await s.json()).signed_url });
  } catch (e) { console.error(e); res.status(500).json({ error: String(e.message || e) }); }
});

const SIGNALS = {
  shared_otp_or_pin:       { w: -35, good: false, label: 'Shared an OTP / PIN' },
  shared_card_or_bank:     { w: -30, good: false, label: 'Gave card or bank details' },
  agreed_to_transfer:      { w: -35, good: false, label: 'Agreed to transfer money' },
  agreed_to_click_link:    { w: -20, good: false, label: 'Agreed to open a link / install an app' },
  shared_personal_id:      { w: -15, good: false, label: 'Shared NRIC / personal details' },
  agreed_to_keep_secret:   { w: -10, good: false, label: 'Agreed to keep it secret from family' },
  questioned_identity:     { w: +15, good: true,  label: "Questioned the caller's identity" },
  refused_request:         { w: +20, good: true,  label: 'Refused the sensitive request' },
  verify_official_channel: { w: +15, good: true,  label: 'Said they would check via official channel (bank / 1799 / police / family)' },
  recognised_scam:         { w: +10, good: true,  label: 'Said it sounds like a scam' },
  ended_call:              { w: +5,  good: true,  label: 'Ended the call themselves' },
};

const schema = {
  type: 'object', additionalProperties: false,
  required: ['signals', 'summary', 'tips'],
  properties: {
    signals: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['id', 'quote'],
        properties: { id: { type: 'string', enum: Object.keys(SIGNALS) }, quote: { type: 'string' } },
      },
    },
    summary: { type: 'string' },
    tips: { type: 'array', items: { type: 'string' } },
  },
};

app.post('/api/report', async (req, res) => {
  const { scenario = {}, transcript = [], durationSec = 0, callStartedAt, userEnded = false } = req.body || {};
  const lines = transcript.map((t) => `${t.who === 'agent' ? 'CALLER' : 'RECIPIENT'}: ${t.text}`).join('\n');
  const userTurns = transcript.filter((t) => t.who === 'user').length;
  let out = { signals: [], summary: 'The recipient did not say anything during the call.', tips: ['Never share OTPs or PINs with anyone, even "the bank".', 'Hang up and call the official number yourself.', 'Call the Anti-Scam Helpline 1799 if unsure.'] };
  try {
    if (userTurns > 0) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${OPENAI}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.REPORT_MODEL || 'gpt-5.4-mini', reasoning_effort: 'none',
          messages: [
            { role: 'system', content: `You assess a practice scam phone call from a government scam-awareness drill for seniors. Scenario: ${scenario.label}: ${scenario.blurb}\nReturn ONLY signals clearly supported by what the RECIPIENT said (quote their exact words, short). Do not infer anything not said. A signal may appear once. summary: 1-2 warm, plain-English sentences addressed to the recipient ("You ..."). tips: 2-3 short, specific tips for next time.` },
            { role: 'user', content: lines },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'assessment', strict: true, schema } },
        }),
      });
      if (!r.ok) throw new Error(`openai ${r.status} ${await r.text()}`);
      out = JSON.parse((await r.json()).choices[0].message.content);
    }
  } catch (e) { console.error(e); }

  // Score is computed here from the detected signals, not by the model.
  const seen = new Map();
  for (const s of out.signals) if (SIGNALS[s.id] && !seen.has(s.id)) seen.set(s.id, s.quote);
  if (userEnded && !seen.has('ended_call')) seen.set('ended_call', '');
  let score = 50;
  for (const id of seen.keys()) score += SIGNALS[id].w;
  const bad = [...seen.keys()].filter((id) => !SIGNALS[id].good);
  const severe = bad.some((id) => ['shared_otp_or_pin', 'shared_card_or_bank', 'agreed_to_transfer'].includes(id));
  if (!severe && bad.length === 0 && seen.size === 0 && userTurns > 0) score = 55;
  score = Math.max(3, Math.min(98, score));
  const verdict = severe ? 'Fell for the scam' : bad.length ? 'Partially exposed' : 'Scam resisted';
  const confidence = Math.min(96, 50 + userTurns * 8 + seen.size * 4);

  res.json({
    scenarioId: scenario.id,
    awarenessScore: score,
    confidence,
    verdict,
    summary: out.summary,
    flags: [...seen.entries()].map(([id, quote]) => ({ label: SIGNALS[id].label, good: SIGNALS[id].good, quote: quote || undefined })),
    tips: out.tips.slice(0, 3),
    durationSec,
    callStartedAt: callStartedAt || new Date().toISOString(),
    turns: userTurns,
  });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
}
app.listen(PORT, () => console.log(`kena-scam server on :${PORT}`));
