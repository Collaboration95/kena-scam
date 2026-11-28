import './console.css';
import { SCENARIOS } from './scenarios';
import type { ConsoleController, ConsoleEvents, Report, Speaker } from './types';

type Status = 'idle' | 'ringing' | 'live' | 'analysing' | 'done' | 'error';

const STATUS_LABEL: Record<Status, string> = {
  idle: 'Idle',
  ringing: 'Ringing',
  live: 'Live',
  analysing: 'Analysing',
  done: 'Complete',
  error: 'Error',
};

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function mountConsole(el: HTMLElement, ev: ConsoleEvents): ConsoleController {
  el.classList.add('console');
  el.innerHTML = '';

  let selected = SCENARIOS[0].id;
  let status: Status = 'idle';
  let t0 = 0;

  // Header
  const header = h('header', 'c-head');
  const titleWrap = h('div', 'c-title');
  titleWrap.append(h('h1', '', 'Kena Scam'), h('span', 'c-sub', 'Drill console'));
  const right = h('div', 'c-head-right');
  const stat = h('span', 'c-status c-status-idle');
  const dot = h('i', 'c-dot');
  const statText = h('span', '', STATUS_LABEL.idle);
  stat.append(dot, statText);
  const vendor = h('span', 'c-vendor', 'ElevenLabs Agents');
  const lat = h('span', 'c-lat', 'turn latency — ms');
  lat.title = 'Recipient stops speaking to agent audio';
  right.append(stat, vendor, lat);
  header.append(titleWrap, right);

  // Scenarios
  const modesSec = h('section', 'c-sec');
  modesSec.append(h('h2', 'c-h2', 'Scenario'));
  const grid = h('div', 'c-modes');
  const cards = new Map<string, HTMLButtonElement>();
  for (const s of SCENARIOS) {
    const b = h('button', 'c-mode');
    b.type = 'button';
    b.append(h('span', 'c-mode-label', s.label), h('span', 'c-mode-blurb', s.blurb));
    b.onclick = () => {
      if (b.disabled) return;
      selected = s.id;
      syncCards();
    };
    cards.set(s.id, b);
    grid.append(b);
  }
  modesSec.append(grid);
  const syncCards = () => cards.forEach((b, id) => b.classList.toggle('sel', id === selected));
  syncCards();

  // Target + button
  const callRow = h('section', 'c-callrow');
  const target = h('div', 'c-target');
  target.append(h('span', 'c-k', 'Recipient'), h('span', '', 'Mdm Lim, 74 · opted in 12 Nov'));
  const btn = h('button', 'c-btn', 'Place drill call');
  btn.type = 'button';
  btn.onclick = () => {
    if (status === 'ringing' || status === 'live') ev.onEndCall();
    else if (status !== 'analysing') ev.onStartCall(selected);
  };
  callRow.append(target, btn);

  // Transcript
  const trSec = h('section', 'c-sec');
  const trHead = h('div', 'c-tr-head');
  trHead.append(h('h2', 'c-h2', 'Transcript'));
  const mode = h('span', 'c-mode-ind');
  trHead.append(mode);
  const tr = h('div', 'c-transcript');
  const empty = h('div', 'c-empty', 'No call in progress.');
  tr.append(empty);
  trSec.append(trHead, tr);

  // Report
  const rep = h('section', 'c-sec c-report');
  rep.hidden = true;

  el.append(header, modesSec, callRow, trSec, rep);

  function setStatus(s: Status, note?: string) {
    status = s;
    stat.className = `c-status c-status-${s}`;
    statText.textContent = STATUS_LABEL[s] + (note ? ` · ${note}` : '');
    const active = s === 'ringing' || s === 'live';
    cards.forEach((b) => (b.disabled = active || s === 'analysing'));
    btn.classList.toggle('end', active);
    btn.textContent = active ? 'End call' : 'Place drill call';
    btn.disabled = s === 'analysing';
  }

  function addLine(who: Speaker, text: string) {
    empty.remove();
    if (!t0) t0 = Date.now();
    const sec = Math.floor((Date.now() - t0) / 1000);
    const row = h('div', `c-line c-${who}`);
    row.append(
      h('span', 'c-ts', `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`),
      h('span', 'c-who', who === 'agent' ? 'Caller' : 'Recipient'),
      h('span', 'c-text', text),
    );
    tr.append(row);
    tr.scrollTop = tr.scrollHeight;
  }

  function setAgentMode(m: 'speaking' | 'listening' | null) {
    mode.className = `c-mode-ind ${m ?? ''}`;
    mode.textContent = m === 'speaking' ? 'Caller speaking' : m === 'listening' ? 'Listening' : '';
  }

  function setLatency(ms: number) {
    lat.textContent = `turn latency ${Math.round(ms)} ms`;
  }

  function showReport(r: Report) {
    rep.innerHTML = '';
    const score = Math.max(0, Math.min(100, Math.round(r.awarenessScore)));
    const tone = score >= 75 ? 'good' : score >= 40 ? 'mid' : 'bad';
    const sc = SCENARIOS.find((s) => s.id === r.scenarioId);

    rep.append(h('h2', 'c-h2', `Drill report${sc ? ` · ${sc.label}` : ''}`));

    const top = h('div', 'c-rep-top');
    const num = h('div', 'c-score');
    num.append(h('b', '', String(score)), h('span', '', '/ 100'));
    const meta = h('div', 'c-rep-meta');
    const bar = h('div', 'c-bar');
    const fill = h('i', `c-bar-fill ${tone}`);
    fill.style.width = `${score}%`;
    bar.append(fill);
    meta.append(
      bar,
      h('div', `c-verdict ${tone}`, r.verdict),
      h(
        'div',
        'c-stats',
        `confidence ${Math.round(r.confidence)}% · ${Math.floor(r.durationSec / 60)}m ${Math.round(r.durationSec % 60)}s · ${r.turns} turns`,
      ),
    );
    top.append(num, meta);
    rep.append(top, h('p', 'c-summary', r.summary));

    if (r.flags.length) {
      const ul = h('ul', 'c-flags');
      for (const f of r.flags) {
        const li = h('li', `c-flag ${f.good ? 'good' : 'bad'}`);
        li.append(h('span', 'c-mark', f.good ? '✓' : '✕'));
        const body = h('div', 'c-flag-body');
        body.append(h('span', '', f.label));
        if (f.quote) body.append(h('em', '', `“${f.quote}”`));
        li.append(body);
        ul.append(li);
      }
      rep.append(ul);
    }

    if (r.tips.length) {
      rep.append(h('h3', 'c-h3', 'Tips'));
      const ul = h('ul', 'c-tips');
      r.tips.forEach((t) => ul.append(h('li', '', t)));
      rep.append(ul);
    }

    rep.append(h('div', 'c-sms', "SMS debrief sent to recipient's phone."));
    rep.hidden = false;
    rep.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function reset() {
    t0 = 0;
    tr.innerHTML = '';
    tr.append(empty);
    rep.hidden = true;
    rep.innerHTML = '';
    setAgentMode(null);
    setStatus('idle');
  }

  setStatus('idle');
  return { setStatus, addLine, setAgentMode, setLatency, showReport, reset };
}
