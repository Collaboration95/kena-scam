// Shared contract between main.ts (glue), phone.ts (caller view) and console.ts (agency backend view).

export type Speaker = 'agent' | 'user';

export interface Scenario {
  id: string;
  label: string;        // console button label, e.g. "Bank OTP"
  emoji: string;        // console icon
  blurb: string;        // one line for the console card
  callerName: string;   // shown on the phone's incoming-call screen
  callerNumber: string; // shown under the name
  voiceId: string;      // ElevenLabs voice
  firstMessage: string;
  prompt: string;       // scenario-specific part of the system prompt
}

export interface ReportFlag { label: string; good: boolean; quote?: string }

export interface Report {
  scenarioId: string;
  awarenessScore: number;      // 0-100, computed in server code from flags
  confidence: number;          // 0-100
  verdict: 'Scam resisted' | 'Partially exposed' | 'Fell for the scam';
  summary: string;             // 1-2 sentences, plain English for a senior
  flags: ReportFlag[];         // what they did well (good) / risky (bad)
  tips: string[];              // 2-3 short tips
  durationSec: number;
  callStartedAt: string;       // ISO
  turns: number;
}

/** Controller returned by mountPhone. main.ts drives it. */
export interface PhoneController {
  ring(s: Scenario): void;                 // show incoming call, play ringtone
  connected(): void;                       // in-call screen, start timer
  setSpeaking(who: Speaker | null): void;  // subtle waveform / "speaking" indicator
  ended(): void;                           // "Call ended" for ~1.5s then home screen
  deliverSms(r: Report, s: Scenario): void;// new SMS notification banner + Messages badge; opening Messages shows the gov debrief
  reset(): void;                           // back to lock/home screen, clear SMS
}
export interface PhoneEvents {
  onAccept(): void;
  onDecline(): void;
  onHangup(): void;
}

/** Controller returned by mountConsole. */
export interface ConsoleController {
  setStatus(s: 'idle' | 'ringing' | 'live' | 'analysing' | 'done' | 'error', note?: string): void;
  addLine(who: Speaker, text: string): void;   // live transcript
  setAgentMode(mode: 'speaking' | 'listening' | null): void;
  setLatency(ms: number): void;                // user stopped speaking -> agent audio, ms
  showReport(r: Report): void;
  reset(): void;
}
export interface ConsoleEvents {
  onStartCall(scenarioId: string): void; // "Place drill call" button
  onEndCall(): void;                      // "End call" button
}
