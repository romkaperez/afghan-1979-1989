'use strict';
// ======================= RADIO =======================
// Radio talk as subtitles: the words are typed out letter by letter with a short "trrrt" blip,
// a squelch click before and after a transmission. Background chatter during the battle and the
// shouts at the drop: "Пошёл! Прыгай, прыгай!"
const RADIO = { q: [], cur: null, t: 8, jumpN: 0, jumpT: 0 };

function radioSquelch(vol = 0.06) { if (AU.ctx) burst(AU.master, anow(), 'bandpass', 2400, 1.5, 0.1, vol); }
function blip(freq, vol) {
  if (!AU.ctx) return;
  const C = AU.ctx, t = anow(), o = C.createOscillator(), g = C.createGain();
  o.type = 'square'; o.frequency.value = freq * rand(0.94, 1.06);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
  o.connect(g); g.connect(AU.master); o.onended = () => g.disconnect(); o.start(t); o.stop(t + 0.05);
}
// o: shout (big, fast, no radio click), pitch (the speaker's voice), vol
RADIO.say = function (text, o = {}) {
  text = enText(text);
  if (!text) return;
  text = String(text).replace(/<[^>]+>/g, '').replace(/📻/g, '').trim(); if (!text) return;
  const m = { text, shout: !!o.shout, pitch: o.pitch || (o.shout ? 330 : rand(150, 260)), vol: o.vol ?? (o.shout ? 0.05 : 0.03), i: 0, t: 0, hold: 0 };
  if (o.shout) { RADIO.q.length = 0; RADIO.cur = null; RADIO.q.push(m); }
  else if (RADIO.q.length < 3) RADIO.q.push(m);
};
RADIO.shout = t => RADIO.say(t, { shout: true });
RADIO.jump = () => { RADIO.jumpN = 3; RADIO.jumpT = 0; };

// background talk on the net: fictional call signs, nothing from real operations
const CHATTER = {
  sov: [
    'Берёза, я Сокол-два, наблюдаю движение в зелёнке, приём.', 'Сокол-два, понял тебя, работай.', 'Коробочки выходят на рубеж, прикройте с высоты.',
    'Вертушки, отработайте по склону, левее кишлака.', 'Трёхсотый один, нужна эвакуация, приём.', 'Внимание всем! Дух с трубой на крыше!',
    'Броня, стоп! Впереди мины.', 'Грач, повторите заход, цель на десять часов.', 'Связь проверка. Как слышите меня, приём.', 'Слышу хорошо, приём.',
    'Ястреб, я Берёза, огонь по дувалу, ориентир два.', 'Патроны на исходе, подбросьте цинк.', 'Работает ДШК с горки, подавить!', 'Высота наша, закрепляемся.',
    'Внимание, ПЗРК в районе ущелья, вертушкам выше не подниматься.', 'Понял, отходим за броню.', 'Двигаемся к точке, будем через пять минут.',
    'Берёза, я Гроза, вижу колонну, иду на сближение.', 'Всем постам, усилить наблюдение.', 'Миномёт бьёт с юга, корректирую.',
  ],
  muj: [
    'Братья, шурави идут по дороге, готовьте засаду.', 'Держите кишлак, не отходить!', 'Вертолёт над ущельем, стреляйте «Стингером»!', 'Танк у арыка, нужен гранатомёт.',
    'Патроны несут с перевала, ждите.', 'Отходим в сады, там не увидят.', 'Пулемёт на горку, быстро!', 'Самолёты! Всем в укрытие!',
    'Мы на позиции, ждём сигнала.', 'Двое ранены, уносим в пещеру.', 'Шурави высаживаются у реки!', 'Держите дорогу, броня не должна пройти.',
  ],
};
RADIO.update = function (dt) {
  COCKPIT.prep();   // the cockpit voice is decoded before the first warning
  const el = $('sub'); if (!el) return;
  const play = GAME.state === 'play';
  if (!play && GAME.state !== 'respawn') { if (RADIO.cur || RADIO.q.length) { RADIO.cur = null; RADIO.q.length = 0; el.style.opacity = 0; } return; }
  // the jumpmaster repeats while you are still aboard
  if (play && RADIO.jumpN > 0 && (RADIO.jumpT -= dt) <= 0) {
    if (!PL.ride || !PL.doorOpen) RADIO.jumpN = 0;
    else { RADIO.jumpN--; RADIO.jumpT = 4; RADIO.shout(RADIO.jumpN === 2 ? 'Пошёл! Пошёл! Прыгай, прыгай!' : 'Прыгай! Прыгай!'); }
  }
  if (play && MISSION && (RADIO.t -= dt) <= 0) { RADIO.t = rand(14, 28); if (!RADIO.cur && !RADIO.q.length) RADIO.say(pick(CHATTER[PL.side] || CHATTER.sov)); }
  // typing out the current line
  if (!RADIO.cur && RADIO.q.length) {
    RADIO.cur = RADIO.q.shift(); el.className = RADIO.cur.shout ? 'shout' : ''; el.style.opacity = 1;
    if (!RADIO.cur.shout) radioSquelch();
  }
  const m = RADIO.cur; if (!m) return;
  if (m.i < m.text.length) {
    m.t += dt * (m.shout ? 45 : 32);
    while (m.t >= 1 && m.i < m.text.length) {
      m.t -= 1; const ch = m.text[m.i++];
      if (/[A-Za-zА-Яа-яЁёІіЇїЄє0-9]/.test(ch) && m.i % 2) blip(m.pitch, m.vol);
    }
    el.textContent = (m.shout ? '' : '📻 ') + m.text.slice(0, m.i);
    if (m.i >= m.text.length) { m.hold = m.shout ? 1.6 : 2.8; if (!m.shout) radioSquelch(0.04); }
  } else if ((m.hold -= dt) <= 0) { RADIO.cur = null; if (!RADIO.q.length) el.style.opacity = 0; }
};

// ======================= COCKPIT VOICE =======================
// The warning voice in the headset, through a radio: narrow band, a little overdriven, with static and a squelch
// click. A Soviet aircraft talks in a Russian woman's voice, the mujahideen aircraft in a man's voice in English.
// The flight code may call COCKPIT.say every frame while the danger lasts: the voice repeats the phrase with a short
// pause, a more urgent phrase cuts in over a less urgent one.
const COCKPIT = { buf: {}, cur: null, next: null, last: {} };
COCKPIT.PRI = { pull: 9, alt: 8, stall: 8, missile: 7, bank: 6, eject: 6, fire: 5, engOut: 5, ctrl: 4, dmg: 4, over: 3, speed: 3, lock: 2, drop: 2, ammo: 2, fireOut: 1, area: 1 };
// seconds of quiet before the same phrase again
COCKPIT.GAP = { pull: 0.35, alt: 0.5, stall: 0.7, missile: 4, bank: 1, eject: 10, fire: 8, engOut: 8, ctrl: 6, dmg: 5, over: 3, speed: 6, lock: 3, drop: 3, ammo: 10, fireOut: 5, area: 10 };
// the recordings are mp3: decoded all at once when the sound is first there, then trimmed of silence and evened out
COCKPIT.prep = function () {
  if (COCKPIT.prepped || !AU.ctx || typeof VOICE_DATA === 'undefined') return; COCKPIT.prepped = true;
  for (const id in VOICE_DATA) {
    const raw = atob(VOICE_DATA[id]), a = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i);
    AU.ctx.decodeAudioData(a.buffer).then(b => {
      const d = b.getChannelData(0); let s = 0, e = d.length - 1, pk = 0.05;
      while (s < e && Math.abs(d[s]) < 0.01) s++; while (e > s && Math.abs(d[e]) < 0.01) e--;
      s = Math.max(0, s - 200); e = Math.min(d.length - 1, e + 800);
      for (let i = s; i <= e; i++) pk = Math.max(pk, Math.abs(d[i]));
      const o = AU.ctx.createBuffer(1, e - s + 1, b.sampleRate), od = o.getChannelData(0);
      for (let i = s; i <= e; i++) od[i - s] = d[i] * 0.9 / pk;
      COCKPIT.buf[id] = o;
    }).catch(() => {});
  }
};
COCKPIT.get = (key, lang) => COCKPIT.buf[lang + '_' + key];COCKPIT.say = function (key) {
  if (!AU.ctx || GAME.state !== 'play') return;
  COCKPIT.prep();
  const now = anow(), lang = PL.side === 'muj' ? 'en' : GAME.lang === 'uk' ? 'uk' : 'ru', P = COCKPIT.PRI[key] || 0;
  if (COCKPIT.cur && now < COCKPIT.cur.end) {
    if (COCKPIT.cur.key === key) return;
    if (P <= (COCKPIT.PRI[COCKPIT.cur.key] || 0)) { if (!COCKPIT.next || P > (COCKPIT.PRI[COCKPIT.next] || 0)) COCKPIT.next = key; return; }
    COCKPIT.stop();
  }
  if (key in COCKPIT.last && now < COCKPIT.last[key] + (COCKPIT.GAP[key] ?? 2)) return;
  const b = COCKPIT.get(key, lang); if (!b) return;
  const C = AU.ctx, t = now + 0.06, out = C.createGain(); out.gain.value = 0.55; out.connect(AU.out);
  // the radio: a narrow band, a bump in the middle and a soft overdrive
  const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380;
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2900;
  const pk = C.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1600; pk.Q.value = 0.9; pk.gain.value = 7;
  const sh = C.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; cv[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } sh.curve = cv;
  const s = C.createBufferSource(); s.buffer = b;
  s.connect(sh); sh.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(out);
  // static under the voice, crackling
  const len = b.duration + 0.25, ns = C.createBufferSource(); ns.buffer = AU.noise; ns.loop = true;
  const nf = C.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2100; nf.Q.value = 0.6;
  const ng = C.createGain(); ng.gain.setValueAtTime(0.0001, now);
  for (let k = 0; k * 0.04 < len; k++) ng.gain.setValueAtTime(Math.random() < 0.12 ? rand(0.25, 0.45) : rand(0.05, 0.11), t + k * 0.04);
  ng.gain.setValueAtTime(0.0001, t + len);
  ns.connect(nf); nf.connect(ng); ng.connect(out);
  burst(out, now, 'bandpass', 2600, 0.9, 0.07, 0.5);   // the squelch opening
  burst(out, t + len, 'bandpass', 1900, 0.9, 0.14, 0.4);   // and closing
  s.start(t); ns.start(now, Math.random() * 1.5); ns.stop(t + len + 0.2);
  COCKPIT.cur = { key, end: t + b.duration, nodes: [s, ns], out };
  ns.onended = () => out.disconnect();
  s.onended = () => { if (COCKPIT.cur && COCKPIT.cur.nodes[0] === s) { COCKPIT.last[key] = anow(); COCKPIT.cur = null; const nx = COCKPIT.next; COCKPIT.next = null; if (nx) COCKPIT.say(nx); } };
};
COCKPIT.stop = function () {
  const c = COCKPIT.cur; if (!c) return; COCKPIT.cur = null; COCKPIT.last[c.key] = anow();
  try { c.out.gain.setTargetAtTime(0, anow(), 0.02); c.nodes.forEach(n => n.stop(anow() + 0.1)); } catch (e) {}
};