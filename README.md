<p align="center"><img src="docs/slides/01.png" alt="Kena Scam: a scam fire drill for Singapore's seniors" width="100%"></p>

# Kena Scam

**A scam fire drill for Singapore's seniors.** Companies run phishing drills on staff; nobody runs them for grandma. An agency officer picks a scam (bank OTP, fake police, parcel fee, grandchild in trouble) and places a drill call. The senior's phone rings, they pick up, and a live AI caller works them the way a real scammer would. When the call ends, a **gov.sg SMS** arrives: "that was a practice scam call", an awareness score, what they did well, what to watch for, and the Anti-Scam Helpline **1799**. *Kena* is Singlish for "got hit by" ("kena scammed").

**Live:** https://kena-scam.18-139-127-128.sslip.io/ (desktop Chrome, allow the mic)

Built for the **ElevenLabs track**, AI Voice Hackathon, Singapore, Nov 2026.

| Incoming drill call | Live call + console | gov.sg debrief |
|---|---|---|
| ![incoming](docs/images/incoming.png) | ![live](docs/images/live.png) | ![debrief](docs/images/debrief.png) |

## How a drill works

1. The officer picks a scam mode on the console and clicks **Place drill call**.
2. The senior's phone rings as a fictional caller ("DSB Bank Fraud Dept").
3. They talk live. The caller uses short turns and the usual playbook: rapport, credibility, urgency, isolation, the ask, objection handling.
4. When the call ends, GPT extracts only **quoted signals** of what the senior actually said (questioned identity, refused, said they'd call the bank or 1799, shared an OTP).
5. The server computes the score, verdict and confidence **in code**, then the phone gets the gov.sg SMS debrief.

## What makes it real

- **ElevenLabs Agents over WebRTC**: one agent, per-mode prompt, opener and voice overrides, `end_call` tool.
- **English and Tamil, switched mid-call** automatically by the `language_detection` tool.
- **Score computed in code, not by the model.** The model never invents the number or claims an action; it only quotes.
- **Latency on screen**: turn latency shown live on the console.
- A debrief is **always** sent, with Anti-Scam Helpline 1799, ScamShield and "Add, Check, Tell".

## Scam modes

| Mode | Caller | The ask |
|---|---|---|
| Bank OTP | "DSB Bank Fraud Dept" | Read out the OTP to cancel a suspicious transfer |
| Fake police | "Inspector Tan" | Account linked to money laundering, move funds |
| Parcel fee | "SwiftPost Delivery" | Pay a small customs fee via link |
| Grandchild in trouble | "Grandson", new number | Urgent money, don't tell Mum |

## Architecture

```mermaid
flowchart LR
  B[Browser: phone + console] <-- WebRTC audio --> E[ElevenLabs Agents]
  B -- token, transcript --> X[Express server]
  X -- mint conversation token --> E
  X -- transcript --> O[OpenAI gpt-5.4-mini: quoted signals, strict JSON]
  O --> X
  X -- score, verdict, confidence computed in code --> B
```

Keys stay server-side; the browser only gets a short-lived conversation token.

## Quick start

```bash
cp .env.example .env   # ELEVENLABS_API_KEY, ELEVENLABS_SCAM_AGENT_ID, OPENAI_API_KEY
npm i && npm run dev   # http://localhost:5104
```

Production: `npm run build && npm start`.

## Safety

All names, numbers and institutions are fictional. Drills are opt-in (the recipient has agreed to be tested), no money or data is ever taken, and the debrief SMS is always sent so no one is left thinking the call was real.
