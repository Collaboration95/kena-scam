import { Conversation } from '@elevenlabs/client';
import { mountPhone } from './phone';
import { mountConsole } from './console';
import { SCENARIOS, BASE_PROMPT } from './scenarios';
import type { Scenario, Speaker } from './types';

type Line = { who: Speaker; text: string };

let convo: Awaited<ReturnType<typeof Conversation.startSession>> | null = null;
let scenario: Scenario = SCENARIOS[0];
let transcript: Line[] = [];
let startedAt = 0;
let callStartedIso = '';
let userEnded = false;
let lastUserAt = 0;
let state: 'idle' | 'ringing' | 'live' | 'ending' = 'idle';

const phone = mountPhone(document.getElementById('phone')!, {
  onAccept: () => void accept(),
  onDecline: () => { userEnded = true; finish(); },
  onHangup: () => { userEnded = true; void hangup(); },
});

const cons = mountConsole(document.getElementById('console')!, {
  onStartCall: (id) => {
    if (state !== 'idle') return;
    scenario = SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
    transcript = []; userEnded = false;
    cons.reset(); phone.reset();
    state = 'ringing';
    cons.setStatus('ringing', `Calling recipient as "${scenario.callerName}"`);
    callStartedIso = new Date().toISOString();
    phone.ring(scenario);
    // warm up mic permission early so accept is instant
    navigator.mediaDevices?.getUserMedia({ audio: true }).then((s) => s.getTracks().forEach((t) => t.stop())).catch(() => {});
  },
  onEndCall: () => { if (state === 'ringing') { finish(); } else void hangup(); },
});

async function accept() {
  if (state !== 'ringing') return;
  state = 'live';
  phone.connected();
  cons.setStatus('live', 'Connecting to ElevenLabs Agent…');
  try {
    const tok = await fetch('/api/token').then((r) => r.json());
    const auth = tok.token ? { conversationToken: tok.token, connectionType: 'webrtc' as const } : { signedUrl: tok.signedUrl, connectionType: 'websocket' as const };
    startedAt = Date.now();
    convo = await Conversation.startSession({
      ...auth,
      stripAudioTags: true,
      overrides: {
        agent: { prompt: { prompt: BASE_PROMPT + scenario.prompt }, firstMessage: scenario.firstMessage, language: 'en' },
        tts: { voiceId: scenario.voiceId },
      },
      onConnect: () => cons.setStatus("live", scenario.label),
      onMessage: ({ message, source }: { message: string; source: 'user' | 'ai' }) => {
        const who: Speaker = source === 'ai' ? 'agent' : 'user';
        if (!message?.trim()) return;
        if (who === 'user') lastUserAt = performance.now();
        transcript.push({ who, text: message });
        cons.addLine(who, message);
      },
      onModeChange: ({ mode }: { mode: string }) => {
        const m = mode === 'speaking' ? 'speaking' : 'listening';
        cons.setAgentMode(m);
        phone.setSpeaking(m === 'speaking' ? 'agent' : null);
        if (m === "speaking" && lastUserAt && performance.now() - lastUserAt > 80) { cons.setLatency(Math.round(performance.now() - lastUserAt)); lastUserAt = 0; }
      },
      onDisconnect: () => { if (state === 'live') { convo = null; void finish(); } },
      onError: (msg: string) => { console.error(msg); cons.setStatus('error', String(msg)); },
    } as any);
  } catch (e) {
    console.error(e);
    cons.setStatus('error', 'Could not start call: ' + (e as Error).message);
    state = 'idle';
    phone.ended();
  }
}

async function hangup() {
  const c = convo; convo = null;
  if (c) { try { await c.endSession(); } catch {} }
  void finish();
}

async function finish() {
  if (state === 'idle' || state === 'ending') return;
  const wasLive = state === 'live';
  state = 'ending';
  if (convo) { const c = convo; convo = null; try { await c.endSession(); } catch {} }
  phone.setSpeaking(null);
  cons.setAgentMode(null);
  phone.ended();
  cons.setStatus('analysing', 'Scoring the call with GPT · flags → score in code');
  const durationSec = wasLive && startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
  try {
    const report = await fetch('/api/report', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario: { id: scenario.id, label: scenario.label, blurb: scenario.blurb }, transcript, durationSec, callStartedAt: callStartedIso, userEnded }),
    }).then((r) => r.json());
    cons.showReport(report);
    cons.setStatus('done', 'Report ready · SMS debrief sent');
    setTimeout(() => phone.deliverSms(report, scenario), 2200);
  } catch (e) {
    cons.setStatus('error', 'Report failed: ' + (e as Error).message);
  }
  state = 'idle';
}
(window as any).__kena = { phone, cons, SCENARIOS, get convo() { return convo; } };
