import './phone.css';
import type { PhoneController, PhoneEvents, Report, Scenario, Speaker } from './types';

const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const sv = (inner: string, vb = '0 0 24 24') => `<svg class="ph-g" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
const W = 'fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const G = {
  phone: sv('<path fill="#fff" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/>'),
  msg: sv('<path fill="#fff" d="M12 3.5c-5 0-9 3.2-9 7.2 0 2.200 1.200 4.200 3.100 5.500-.1 1.200-.7 2.400-1.600 3.300 1.800-.1 3.400-.8 4.600-1.800.9.200 1.900.3 2.900.3 5 0 9-3.200 9-7.300S17 3.500 12 3.500z"/>'),
  cam: sv('<path fill="#fff" d="M8.500 5.500 7.200 7.500H5a2 2 0 0 0-2 2V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9.500a2 2 0 0 0-2-2h-2.200l-1.300-2z"/><circle cx="12" cy="13.200" r="3.600" fill="#6a6a70"/><circle cx="12" cy="13.200" r="2.200" fill="#2c2c30"/>'),
  photos: sv([['#ff9f0a',0],['#ff453a',45],['#ff2d92',90],['#bf5af2',135],['#5e5ce6',180],['#0a84ff',225],['#30d158',270],['#ffd60a',315]].map(([c,r])=>`<ellipse cx="12" cy="6.800" rx="3.100" ry="4.600" fill="${c}" fill-opacity=".72" transform="rotate(${r} 12 12)"/>`).join('')),
  clock: sv('<circle cx="12" cy="12" r="9.200" fill="#fff"/><path d="M12 6.200V12l3.800 2.300" fill="none" stroke="#111" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>'),
  weather: sv('<circle cx="9" cy="9" r="3.600" fill="#ffd60a"/><path fill="#fff" d="M8 19a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.600 1.200A3.500 3.500 0 0 1 17.500 19z"/>'),
  settings: sv(`<circle cx="12" cy="12" r="6.300" fill="#fff"/>${[0,45,90,135].map((r)=>`<rect x="10.200" y="2.400" width="3.600" height="19.200" rx="1.200" fill="#fff" transform="rotate(${r} 12 12)"/>`).join('')}<circle cx="12" cy="12" r="2.800" fill="#76767b"/>`),
  maps: sv('<path fill="#fff" d="M12 2.800a6.200 6.200 0 0 0-6.200 6.200c0 4.500 6.200 12.200 6.200 12.200s6.200-7.700 6.200-12.200A6.200 6.200 0 0 0 12 2.800z"/><circle cx="12" cy="9" r="2.400" fill="#3aa0f0"/>'),
  mute: sv(`<rect x="9" y="3" width="6" height="11" rx="3" ${W}/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M4 4l16 16" ${W}/>`),
  keypad: sv([5,12,19].flatMap((y)=>[5,12,19].map((x)=>`<circle cx="${x}" cy="${y}" r="1.700" fill="#fff"/>`)).join('')),
  speaker: sv(`<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" fill="#fff" stroke="#fff" stroke-width="1.200" stroke-linejoin="round"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" ${W}/>`),
  add: sv(`<path d="M12 5v14M5 12h14" ${W} stroke-width="2"/>`),
  video: sv('<rect x="3" y="6.500" width="12.500" height="11" rx="2.600" fill="#fff"/><path d="m16.800 10.800 4.200-2.500v7.400l-4.200-2.500z" fill="#fff"/>'),
  person: sv('<circle cx="12" cy="8" r="3.800" fill="#fff"/><path d="M4.500 20c0-4 3.400-6.500 7.500-6.500s7.500 2.500 7.500 6.500z" fill="#fff"/>'),
  ok: sv('<path d="m5 12.500 4.500 4.500L19 7.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  no: sv('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
};
const APPS: [string, string, string][] = [
  ['Phone', G.phone, 'linear-gradient(#5be07a,#1fb44a)'],
  ['Messages', G.msg, 'linear-gradient(#5be07a,#1fb44a)'],
  ['Camera', G.cam, 'linear-gradient(#9a9a9f,#5c5c61)'],
  ['Photos', G.photos, 'linear-gradient(#fff,#e9e9ee)'],
  ['Clock', G.clock, 'linear-gradient(#2a2a2e,#000)'],
  ['Weather', G.weather, 'linear-gradient(#4ba3ff,#1b66d6)'],
  ['Settings', G.settings, 'linear-gradient(#a8a8ad,#6d6d72)'],
  ['Maps', G.maps, 'linear-gradient(#7fe0a0,#3aa0f0)'],
];
const DOCK = ['Phone', 'Messages', 'Camera', 'Settings'];
const appIcon = (n: string) => {
  const a = APPS.find((x) => x[0] === n)!;
  return `<div class="ph-icon" data-app="${a[0]}"><div class="ph-icon-art" style="background:${a[2]}">${a[1]}${
    a[0] === 'Messages' ? '<i class="ph-badge" hidden>1</i>' : ''
  }</div><span>${a[0]}</span></div>`;
};

const KEYS: [string, string][] = [
  [G.mute, 'mute'], [G.keypad, 'keypad'], [G.speaker, 'speaker'], [G.add, 'add call'], [G.video, 'FaceTime'], [G.person, 'contacts'],
];

export function mountPhone(el: HTMLElement, ev: PhoneEvents): PhoneController {
  el.innerHTML = `
  <div class="phone" data-theme="dark" data-screen="home">
    <div class="ph-frame"><div class="ph-screen">
      <div class="ph-layer ph-home">
        <div class="ph-grid">${APPS.map((a) => appIcon(a[0])).join('')}</div>
        <div class="ph-dock">${DOCK.map(appIcon).join('')}</div>
      </div>

      <div class="ph-layer ph-call" data-on="0">
        <div class="ph-call-bg"></div>
        <div class="ph-call-top">
          <div class="ph-call-label"></div>
          <div class="ph-call-name"></div>
          <div class="ph-call-sub"></div>
          <div class="ph-wave" data-who=""><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <div class="ph-speak"></div>
        </div>
        <div class="ph-ring-btns">
          <div class="ph-rb"><button class="ph-round red" data-act="decline"><svg viewBox="0 0 24 24"><path d="M12 9c-3 0-5.7.8-7.9 2.2-.5.4-.6 1-.3 1.5l1.2 1.9c.3.5 1 .7 1.5.4l2.3-1.2c.4-.2.6-.6.6-1V11.3c1.3-.4 2.7-.4 4 0v1.5c0 .4.2.8.6 1l2.3 1.2c.5.3 1.2.1 1.5-.4l1.2-1.9c.3-.5.2-1.1-.3-1.5C17.700 9.800 15 9 12 9z" fill="#fff"/></svg></button><span>Decline</span></div>
          <div class="ph-rb"><button class="ph-round green" data-act="accept"><svg viewBox="0 0 24 24"><path d="M6.6 10.800c1.400 2.800 3.800 5.100 6.600 6.600l2.200-2.200c.3-.3.700-.4 1-.2 1.100.4 2.300.6 3.600.6.600 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.600 21 3 13.400 3 4c0-.6.4-1 1-1h3.500c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.300 0 .700-.2 1l-2.300 2.200z" fill="#fff"/></svg></button><span>Accept</span></div>
        </div>
        <div class="ph-incall">
          <div class="ph-keys">${KEYS.map((k) => `<div class="ph-key"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('')}</div>
          <div class="ph-hang"><button class="ph-round red" data-act="hangup"><svg viewBox="0 0 24 24"><path d="M12 9c-3 0-5.700.8-7.900 2.200-.5.400-.6 1-.3 1.500l1.200 1.900c.3.500 1 .7 1.500.4l2.300-1.200c.4-.2.6-.6.6-1V11.300c1.300-.4 2.700-.4 4 0v1.500c0 .4.2.8.6 1l2.300 1.200c.5.300 1.200.1 1.500-.4l1.200-1.900c.3-.5.2-1.100-.3-1.500C17.700 9.800 15 9 12 9z" fill="#fff"/></svg></button></div>
        </div>
      </div>

      <div class="ph-layer ph-msgs" data-on="0">
        <div class="ph-msgs-head">
          <button class="ph-back" data-act="back"><svg viewBox="0 0 12 20"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>Home</button>
          <div class="ph-contact"><div class="ph-avatar">gov</div><div class="ph-cname">gov.sg <svg viewBox="0 0 20 20" class="ph-tick"><circle cx="10" cy="10" r="10" fill="#0a84ff"/><path d="m5.500 10.300 3 3 6-6.300" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
        </div>
        <div class="ph-thread"></div>
      </div>

      <div class="ph-banner" data-on="0" role="button">
        <div class="ph-banner-ico">${G.msg}</div>
        <div class="ph-banner-txt"><div class="ph-banner-top"><b>gov.sg</b><span>Messages · now</span></div><div class="ph-banner-body"></div></div>
      </div>

      <div class="ph-status"><span class="ph-clock">9:41</span><span class="ph-sright">
        <svg viewBox="0 0 18 12" class="ph-sig"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.500" width="3" height="9.500" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
        <svg viewBox="0 0 16 12" class="ph-wifi"><path d="M8 11.500 5.800 9.200a3.100 3.100 0 0 1 4.400 0zM3.800 7.200a6 6 0 0 1 8.400 0l1.200-1.300a7.800 7.800 0 0 0-10.800 0zM1.200 4.600a9.700 9.700 0 0 1 13.600 0L16 3.300a11.500 11.500 0 0 0-16 0z"/></svg>
        <span class="ph-batt"><i></i></span></span></div>
      <div class="ph-island"></div>
      <div class="ph-homebar"></div>
    </div></div>
  </div>`;

  const $ = <T extends HTMLElement>(sel: string) => el.querySelector(sel) as T;
  const root = $<HTMLElement>('.phone');
  const call = $<HTMLElement>('.ph-call');
  const msgs = $<HTMLElement>('.ph-msgs');
  const banner = $<HTMLElement>('.ph-banner');
  const badge = $<HTMLElement>('.ph-badge');
  const wave = $<HTMLElement>('.ph-wave');
  const speak = $<HTMLElement>('.ph-speak');
  const thread = $<HTMLElement>('.ph-thread');
  const clock = $<HTMLElement>('.ph-clock');

  let scenario: Scenario | null = null;
  let hasSms = false;
  let timer: number | undefined;
  let endTimer: number | undefined;
  let bannerTimer: number | undefined;
  let t0 = 0;

  const tick = () => {
    const d = new Date();
    clock.textContent = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  tick();
  window.setInterval(tick, 10000);

  const setTheme = (t: 'dark' | 'light') => (root.dataset.theme = t);
  const setScreen = (s: 'home' | 'ring' | 'connected' | 'ended' | 'msgs') => {
    root.dataset.screen = s;
    call.dataset.on = s === 'ring' || s === 'connected' || s === 'ended' ? '1' : '0';
    msgs.dataset.on = s === 'msgs' ? '1' : '0';
    setTheme(s === 'msgs' ? 'light' : 'dark');
  };

  // ---- ringtone ----
  let ctx: AudioContext | null = null;
  let ringIv: number | undefined;
  const beep = (when: number, f: number) => {
    if (!ctx) return;
    const g = ctx.createGain();
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.frequency.value = f;
    o2.frequency.value = f + 40;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.12, when + 0.02);
    g.gain.setValueAtTime(0.12, when + 0.38);
    g.gain.linearRampToValueAtTime(0, when + 0.42);
    o1.connect(g); o2.connect(g); g.connect(ctx.destination);
    o1.start(when); o2.start(when); o1.stop(when + 0.45); o2.stop(when + 0.45);
  };
  const cycle = () => {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05;
    beep(t, 440); beep(t + 0.5, 440);
  };
  const startRing = () => {
    stopRing();
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      ctx = ctx || new AC();
      void ctx.resume();
      cycle();
      ringIv = window.setInterval(cycle, 2600);
    } catch { /* audio unavailable */ }
  };
  const stopRing = () => {
    if (ringIv !== undefined) clearInterval(ringIv);
    ringIv = undefined;
  };

  // ---- call ----
  const stopTimer = () => { if (timer !== undefined) clearInterval(timer); timer = undefined; };
  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const setSpeaking = (who: Speaker | null) => {
    wave.dataset.who = who ?? '';
    speak.textContent = who === 'agent' ? `${scenario?.callerName ?? 'Caller'} speaking…` : who === 'user' ? 'You are speaking…' : '';
  };

  // ---- sms ----
  const hideBanner = () => { banner.dataset.on = '0'; if (bannerTimer) clearTimeout(bannerTimer); };
  const openMessages = () => {
    hideBanner();
    badge.hidden = true;
    setScreen('msgs');
    thread.scrollTop = 0;
  };

  const scoreColor = (n: number) => (n >= 75 ? '#30b950' : n >= 40 ? '#ff9f0a' : '#ff453a');
  const buildThread = (r: Report, s: Scenario) => {
    const d = new Date(r.callStartedAt);
    const time = isNaN(d.getTime()) ? 'earlier' : d.toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', hour12: false });
    const col = scoreColor(r.awarenessScore);
    const C = 2 * Math.PI * 42;
    const off = C * (1 - Math.max(0, Math.min(100, r.awarenessScore)) / 100);
    const good = r.flags.filter((f) => f.good);
    const bad = r.flags.filter((f) => !f.good);
    const li = (f: { label: string; quote?: string }, mark: string, cls: string) =>
      `<li class="${cls}"><b>${mark}</b><div>${esc(f.label)}${f.quote ? `<em>“${esc(f.quote)}”</em>` : ''}</div></li>`;
    const now = new Date().toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' });
    thread.innerHTML = `
      <div class="ph-stamp">Text Message<br>Today ${esc(now)}</div>
      <div class="ph-bub">Hi, the call you received at ${esc(time)} from “${esc(s.callerName)}” was a practice scam call by the Singapore Government's Kena Scam programme. No money or information was taken.</div>
      <div class="ph-bub ph-card">
        <div class="ph-gauge">
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="trk"/><circle cx="50" cy="50" r="42" class="val" style="stroke:${col};stroke-dasharray:${C};stroke-dashoffset:${C}" data-off="${off}"/></svg>
          <div class="ph-gnum" style="color:${col}"><b>${Math.round(r.awarenessScore)}</b><small>/100</small></div>
        </div>
        <div class="ph-gtitle">Awareness Score</div>
        <div class="ph-verdict" style="background:${col}1f;color:${col}">${esc(r.verdict)}</div>
        <div class="ph-conf">Confidence ${Math.round(r.confidence)}%</div>
        ${r.summary ? `<p class="ph-sum">${esc(r.summary)}</p>` : ''}
        ${good.length ? `<h4>What you did well</h4><ul>${good.map((f) => li(f, G.ok, 'ok')).join('')}</ul>` : ''}
        ${bad.length ? `<h4>Watch out for</h4><ul>${bad.map((f) => li(f, G.no, 'no')).join('')}</ul>` : ''}
        ${r.tips.length ? `<h4>Tips</h4><ol class="tips">${r.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
      </div>
      <div class="ph-bub">To learn more on how to keep you and your loved ones safe from scams: call the Anti-Scam Helpline <span class="ph-link">1799</span>, download <span class="ph-link">ScamShield</span>, or visit <span class="ph-link">scamshield.gov.sg</span>. Remember: <b>Add, Check, Tell.</b></div>
      <div class="ph-delivered">Delivered</div>`;
    // animate gauge + staged bubbles
    thread.querySelectorAll<HTMLElement>('.ph-bub').forEach((b, i) => (b.style.animationDelay = `${i * 0.35}s`));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const v = thread.querySelector<SVGElement>('.val');
      if (v) v.style.strokeDashoffset = v.dataset.off!;
    }));
  };

  // ---- events ----
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'accept') { stopRing(); ev.onAccept(); }
    else if (act === 'decline') { stopRing(); ev.onDecline(); }
    else if (act === 'hangup') ev.onHangup();
    else if (act === 'back') setScreen('home');
    else if (t.closest('.ph-banner')) openMessages();
    else if (t.closest('[data-app="Messages"]') && hasSms) openMessages();
  });

  const clearTimers = () => {
    stopRing(); stopTimer();
    if (endTimer) clearTimeout(endTimer);
    endTimer = undefined;
  };

  return {
    ring(s) {
      clearTimers();
      scenario = s;
      hideBanner();
      $('.ph-call-label').textContent = 'mobile';
      $('.ph-call-name').textContent = s.callerName;
      $('.ph-call-sub').textContent = s.callerNumber;
      setSpeaking(null);
      setScreen('ring');
      startRing();
    },
    connected() {
      stopRing(); stopTimer();
      if (endTimer) clearTimeout(endTimer);
      if (scenario) {
        $('.ph-call-name').textContent = scenario.callerName;
        $('.ph-call-sub').textContent = scenario.callerNumber;
      }
      t0 = Date.now();
      $('.ph-call-label').textContent = '00:00';
      setScreen('connected');
      timer = window.setInterval(() => ($('.ph-call-label').textContent = fmt(Date.now() - t0)), 500);
    },
    setSpeaking,
    ended() {
      stopRing(); stopTimer();
      setSpeaking(null);
      $('.ph-call-label').textContent = 'Call Ended';
      setScreen('ended');
      if (endTimer) clearTimeout(endTimer);
      endTimer = window.setTimeout(() => { if (root.dataset.screen === 'ended') setScreen('home'); }, 1500);
    },
    deliverSms(r, s) {
      hasSms = true;
      buildThread(r, s);
      badge.hidden = false;
      const d = new Date(r.callStartedAt);
      const time = isNaN(d.getTime()) ? '' : ` at ${d.toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
      $('.ph-banner-body').textContent = `The call you received${time} was a scam-awareness drill…`;
      banner.dataset.on = '1';
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(hideBanner, 8000);
    },
    reset() {
      clearTimers();
      hideBanner();
      hasSms = false;
      badge.hidden = true;
      thread.innerHTML = '';
      setSpeaking(null);
      scenario = null;
      setScreen('home');
    },
  };
}
