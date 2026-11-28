# Kena Scam (ElevenLabs)

- **One-liner:** a government-run scam fire drill for seniors: a realistic practice "scam" call, then an SMS debrief from gov.sg with an awareness score and where to get help.
- **Moment:** the officer clicks "Place drill call", the phone rings as "DSB Bank Fraud Dept", you talk to it live; when the call ends the phone gets a gov.sg SMS: "the call you received at 19:25 was a practice scam call… Awareness 30/100".
- **UI:** left = mock iPhone (incoming call → in-call → home → Messages debrief); right = agency console (4 scam modes, live transcript, latency, report).
- **Stack:** ElevenLabs Agents over WebRTC (`@elevenlabs/client`, conversation token minted server-side), one agent with per-mode prompt / first message / voice overrides and the `end_call` tool. Report: GPT (`gpt-5.4-mini`, strict JSON schema) only extracts quoted signals; the score, verdict and confidence are computed in `server.js`.
- **Languages:** English ↔ Tamil, switched mid-call by the agent's language_detection tool (no prompt to the user).
- **Modes:** Bank OTP · Fake police · Parcel fee · Grandchild in trouble (fictional names only).
- **Run:** `npm i && npm run dev` → http://localhost:5104 (API on :5114). Needs `ELEVENLABS_API_KEY`, `ELEVENLABS_SCAM_AGENT_ID`, `OPENAI_API_KEY` in repo-root `.env`.
- **Prod:** `npm run build && npm start` (serves dist + API on :5104).
- **URL:** TBD
