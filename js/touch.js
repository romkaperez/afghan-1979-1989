'use strict';
// ======================= THE PHONE =======================
// A phone or a tablet has no keys and no mouse: a stick under the left thumb walks and drives, the right side of the screen turns
// the head, and round it lie the buttons of what the player is doing now: on foot, in a machine, in the air. Every button
// presses the very key of the computer version and shows its letter, so the hints on the screen stay true.
const TCH = { on: false, box: null, mode: '', stick: null, look: null, more: false, btn: [], held: {}, t: 0 };
const tchWant = () => { const c = CFG.touch || 'auto'; return c === 'on' || c === 'auto' && navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; };
const tchKey = (code, down) => { if (down) { if (TCH.held[code]) return; TCH.held[code] = 1; } else { if (!TCH.held[code]) return; delete TCH.held[code]; } dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); };
const tchFree = () => { for (const c of Object.keys(TCH.held)) tchKey(c, false); MOUSE.l = MOUSE.r = false; for (const b of TCH.btn) b.classList.remove('on'); if (TCH.knob) TCH.knob.style.transform = ''; TCH.stick = TCH.look = null; };
// what: a key; L, R: the buttons of the mouse; W+, W-: its wheel; tog: stays pressed until the next touch
const TCH_T = {
  fire: { ru: 'ОГОНЬ', uk: 'ВОГОНЬ', en: 'FIRE' }, aim: { ru: 'Прицел', uk: 'Приціл', en: 'Aim' }, second: { ru: 'Ракеты', uk: 'Ракети', en: 'Weapon' }, jump: { ru: 'Прыжок', uk: 'Стрибок', en: 'Jump' }, crouch: { ru: 'Сесть', uk: 'Сісти', en: 'Crouch' }, prone: { ru: 'Лечь', uk: 'Лягти', en: 'Prone' },
  reload: { ru: 'Заряд', uk: 'Заряд', en: 'Reload' }, gren: { ru: 'Граната', uk: 'Граната', en: 'Grenade' }, heal: { ru: 'Лечить', uk: 'Лікувати', en: 'Heal' }, use: { ru: 'Взять', uk: 'Взяти', en: 'Use' }, out: { ru: 'Выйти', uk: 'Вийти', en: 'Get out' }, take: { ru: 'Сесть / взять', uk: 'Сісти / взяти', en: 'Ride / take' }, map: { ru: 'Карта', uk: 'Мапа', en: 'Map' }, more: { ru: 'Ещё', uk: 'Ще', en: 'More' },
  mg: { ru: 'Пулемёт', uk: 'Кулемет', en: 'MG' }, up: { ru: 'Вверх', uk: 'Вгору', en: 'Up' }, down: { ru: 'Вниз', uk: 'Вниз', en: 'Down' }, rock: { ru: 'НУРС', uk: 'НКРС', en: 'Rockets' }, atgm: { ru: 'ПТУР', uk: 'ПТКР', en: 'Missile' }, flare: { ru: 'Ловушки', uk: 'Пастки', en: 'Flares' }, bomb: { ru: 'Бомбы', uk: 'Бомби', en: 'Bombs' }, boost: { ru: 'Форсаж', uk: 'Форсаж', en: 'Burner' }, aam: { ru: 'Возд.', uk: 'Пов.', en: 'Air-air' }, cruise: { ru: 'Крылатая', uk: 'Крилата', en: 'Cruise' },
  armor: { ru: 'На броню', uk: 'На броню', en: 'On armour' }, bmp: { ru: 'Вызвать БМП', uk: 'Викликати БМП', en: 'Call an APC' }, heli: { ru: 'Вертолёт', uk: 'Вертоліт', en: 'Helicopter' }, rein: { ru: 'Подмога', uk: 'Підмога', en: 'Reinforce' }, arty: { ru: 'Артиллерия', uk: 'Артилерія', en: 'Artillery' }, strike: { ru: 'Удар', uk: 'Удар', en: 'Strike' }, air: { ru: 'Авиация', uk: 'Авіація', en: 'Air support' }, sup: { ru: 'Снабжение', uk: 'Постачання', en: 'Supplies' }, cam: { ru: 'Камера', uk: 'Камера', en: 'Camera' }, troops: { ru: 'Десант', uk: 'Десант', en: 'Troops' },
  gsw: { ru: 'Другая граната', uk: 'Інша граната', en: 'Other grenade' }, fix: { ru: 'Чинить', uk: 'Лагодити', en: 'Repair' }, light: { ru: 'Фары / шасси', uk: 'Фари / шасі', en: 'Lights / gear' }, hook: { ru: 'Прицеп / трос', uk: 'Причіп / трос', en: 'Tow / sling' }, dig: { ru: 'Окоп', uk: 'Окоп', en: 'Dig in' }, motor: { ru: 'Мотор', uk: 'Мотор', en: 'Engine' }, eject: { ru: 'Прыгнуть', uk: 'Стрибнути', en: 'Eject' }, arad: { ru: 'Антирадин', uk: 'Антирадин', en: 'Anti-rad' }, wings: { ru: 'Крыло', uk: 'Крило', en: 'Wings' }, recon: { ru: 'Снимки', uk: 'Знімки', en: 'Photos' }, zin: { ru: 'Дальше', uk: 'Далі', en: 'Zoom in' }, zout: { ru: 'Ближе', uk: 'Ближче', en: 'Zoom out' }, far: { ru: 'Прицел +', uk: 'Приціл +', en: 'Sight +' }, near: { ru: 'Прицел −', uk: 'Приціл −', en: 'Sight −' }, code: { ru: 'Код', uk: 'Код', en: 'Code' }, talk: { ru: 'Рация', uk: 'Рація', en: 'Radio' }, lean1: { ru: 'Влево', uk: 'Вліво', en: 'Lean left' }, rkt: { ru: 'Ракета', uk: 'Ракета', en: 'Missile' },
};
// [label, what, right, bottom, size, tog] in units of one button
const TCH_B = {
  foot: [['fire', 'L', 0.15, 1.05, 1.55], ['aim', 'R', 1.9, 0.5, 1.15, 1], ['jump', 'Space', 0.3, 0, 1], ['crouch', 'KeyC', 4.25, 0, 0.95], ['prone', 'KeyZ', 3.15, 0, 0.95], ['reload', 'KeyR', 1.85, 1.75, 0.95], ['gren', 'KeyG', 0.35, 2.7, 0.95], ['heal', 'KeyH', 1.45, 2.8, 0.95], ['use', 'KeyE', 3.15, 1.05, 1.05]],
  ground: [['fire', 'L', 0.15, 1.05, 1.55], ['aim', 'R', 1.9, 0.5, 1.15, 1], ['mg', 'Space', 0.3, 0, 1], ['troops', 'KeyX', 1.85, 1.75, 0.95], ['rkt', 'KeyG', 0.35, 2.7, 0.95], ['out', 'KeyE', 3.15, 1.05, 1.05]],
  heli: [['fire', 'L', 0.15, 1.05, 1.55], ['second', 'R', 1.9, 0.5, 1.15], ['up', 'Space', 4.35, 1.25, 1.1], ['down', 'ControlLeft', 4.35, 0, 1.1], ['rock', 'KeyR', 1.85, 1.75, 0.95], ['atgm', 'KeyT', 0.35, 2.7, 0.95], ['flare', 'KeyF', 1.45, 2.8, 0.95], ['out', 'KeyE', 3.15, 1.05, 1.05], ['troops', 'KeyX', 3.15, 0, 0.95]],
  plane: [['fire', 'L', 0.15, 1.05, 1.55], ['second', 'R', 1.9, 0.5, 1.15], ['bomb', 'Space', 0.3, 0, 1], ['boost', 'ShiftLeft', 4.35, 0, 1.1, 1], ['rock', 'KeyR', 1.85, 1.75, 0.95], ['atgm', 'KeyT', 0.35, 2.7, 0.95], ['flare', 'KeyF', 1.45, 2.8, 0.95], ['aam', 'KeyQ', 3.15, 1.05, 1.05], ['cruise', 'KeyG', 3.15, 0, 0.95], ['out', 'KeyE', 4.35, 1.25, 0.95]],
};
const TCH_M = {
  foot: [['take', 'KeyF'], ['arad', 'KeyJ'], ['armor', 'KeyT'], ['bmp', 'KeyU'], ['heli', 'KeyI'], ['rein', 'KeyO'], ['arty', 'KeyP'], ['strike', 'KeyN'], ['air', 'KeyB'], ['sup', 'KeyY'], ['recon', 'Comma'], ['far', 'PageUp'], ['near', 'PageDown'], ['zin', 'W-'], ['zout', 'W+'], ['gsw', 'KeyV'], ['troops', 'KeyX'], ['talk', 'KeyK', 1], ['code', 'code']],
  ground: [['fix', 'KeyT'], ['cam', 'KeyV'], ['light', 'KeyL'], ['motor', 'KeyR'], ['hook', 'KeyH'], ['dig', 'KeyZ'], ['take', 'KeyF'], ['bmp', 'KeyU'], ['heli', 'KeyI'], ['rein', 'KeyO'], ['arty', 'KeyP'], ['strike', 'KeyN'], ['air', 'KeyB'], ['sup', 'KeyY'], ['recon', 'Comma'], ['zin', 'W-'], ['zout', 'W+'], ['talk', 'KeyK', 1], ['code', 'code']],
  heli: [['cam', 'KeyV'], ['light', 'KeyL'], ['hook', 'KeyH'], ['eject', 'KeyJ'], ['motor', 'KeyO'], ['strike', 'KeyN'], ['sup', 'KeyY'], ['recon', 'Comma'], ['zin', 'W-'], ['zout', 'W+'], ['talk', 'KeyK', 1], ['code', 'code']],
};
TCH_M.heli[4] = ['rein', 'KeyO']; TCH_M.plane = [['cam', 'KeyV'], ['light', 'KeyL'], ['wings', 'KeyY'], ['eject', 'KeyJ'], ['strike', 'KeyN'], ['recon', 'Comma'], ['zin', 'W-'], ['zout', 'W+'], ['talk', 'KeyK', 1], ['code', 'code']];
const tchLet = w => w === 'Space' || w.length < 3 || w === 'code' ? '' : w.replace('Key', '').replace('ControlLeft', 'Ctrl').replace('ShiftLeft', 'Shift').replace('Comma', ',').replace('PageUp', 'PgUp').replace('PageDown', 'PgDn');
function tchDo(w, down) {
  if (w === 'L') MOUSE.l = down; else if (w === 'R') MOUSE.r = down; else if (w === 'W+' || w === 'W-') { if (down) MOUSE.wheel += w === 'W+' ? 1 : -1; }
  else if (w === 'code') { if (down) { const s = prompt(Lx({ ru: 'Чит-код:', uk: 'Чит-код:', en: 'Cheat code:' })); if (s) cheatRun(s); } } else tchKey(w, down);
}
function tchButton(par, [l, w, x, y, s, tog], more) {
  const b = document.createElement('div'); b.className = 'tb' + (w === 'L' ? ' fire' : ''); b.innerHTML = `<span>${l === '' ? w.slice(-1) : Lx(TCH_T[l])}</span>${more || l ? `<i>${tchLet(w)}</i>` : ''}`; b.dataset.w = w; if (more ? x : tog) b.dataset.tog = 1;
  if (!more && x !== undefined) { b.style.cssText = `right:calc(var(--u) * ${x});bottom:calc(var(--u) * ${Math.max(0, y)});width:calc(var(--u) * ${s});height:calc(var(--u) * ${s})`; }
  par.appendChild(b); TCH.btn.push(b); return b;
}
const tchMode = () => { const v = PL.veh; if (!v) return 'foot'; return v.cls === 'plane' ? 'plane' : v.cls === 'heli' ? 'heli' : 'ground'; };
function tchBuild(m) {
  tchFree(); TCH.mode = m; TCH.lang = GAME.lang; TCH.btn = []; const P = TCH.box.querySelector('#tP'), M = TCH.box.querySelector('#tM'), S = TCH.box.querySelector('#tS'), T = TCH.box.querySelector('#tT'); P.innerHTML = M.innerHTML = S.innerHTML = T.innerHTML = '';
  for (const q of TCH_B[m]) tchButton(P, q); for (const q of TCH_M[m]) tchButton(M, q, true);
  for (let i = 1; i <= 10; i++) tchButton(S, ['', 'Digit' + i % 10]);
  for (const [l, w] of [['pause', 'pause'], ['map', 'map'], ['more', 'more']]) { const b = document.createElement('div'); b.className = 'tb'; b.dataset.w = w; b.innerHTML = `<span>${l === 'pause' ? 'II' : Lx(TCH_T[l])}</span>`; T.appendChild(b); TCH.btn.push(b); }
  tchMore(false); tchSlots();
}
// the row of numbers: on foot they carry the names of the weapons; while a list is open (strikes, supplies) they choose from it
function tchSlots() {
  const foot = TCH.mode === 'foot', list = STRIKE.open || SUP.open;
  for (const b of TCH.btn) {
    if (!/^Digit/.test(b.dataset.w)) continue; const n = +b.dataset.w.slice(5), s = WSLOT[n - 1], own = foot && n > 0 && s && PL.weapons && PL.weapons[s];
    const tk = !foot && !list && n > 0 && tkIs(PL.veh) && n <= tkL(PL.veh).length, nm = tk ? Lx(TK_S[tkL(PL.veh)[n - 1]]) + ' ' + tkOf(PL.veh).n[n - 1] : !foot || list ? '' : own ? wName(s) : n === 8 ? tr('bnName') : n === 9 ? tr('ration') + ' ' + (PL.food || 0) : n === 0 && GAME.mission && GAME.mission.nuke ? Lx({ ru: 'Маска', uk: 'Маска', en: 'Mask' }) : '', show = list || !foot && n > 0 && n < 7 || !!nm, k = n + nm;
    b.style.display = show ? '' : 'none'; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = `<span>${n}</span>` + (nm ? `<i>${nm}</i>` : ''); } b.classList.toggle('cur', tk ? tkOf(PL.veh).k === n - 1 : !!own && PL.w === s);
  }
}
function tchMore(on) { TCH.more = on; TCH.box.querySelector('#tM').style.display = on ? 'flex' : 'none'; }
const tchSpecial = { pause: () => { tchFree(); pauseGame(); }, more: () => tchMore(!TCH.more), map: b => { if (PL.veh && (PL.veh.S.arty || PL.veh.S.how)) { tchKey('KeyM', true); tchKey('KeyM', false); return; } const on = !TCH.held.KeyM; tchKey('KeyM', on); b.classList.toggle('on', on); } };
// a finger on a map puts the cursor there: a short touch is the left button, a long one the right
function tchMap(t) {
  for (const e of [$('bigmap'), typeof rcEl !== 'undefined' && RC.on ? rcEl : null]) {
    if (!e || getComputedStyle(e).display === 'none') continue; const r = e.getBoundingClientRect(); if (t.clientX < r.left || t.clientX > r.right || t.clientY < r.top || t.clientY > r.bottom) continue;
    const x = (t.clientX - r.left) / r.width * e.width, y = (t.clientY - r.top) / r.height * e.height; return { e, x, y };
  }
  return null;
}
function tchPut(q) { if (q.e === $('bigmap')) { if (PL.mapCur) { PL.mapCur.x = q.x; PL.mapCur.y = q.y; } } else { RC.mx = q.x; RC.my = q.y; } }
function tchStart(e) {
  if (GAME.state !== 'play') return; e.preventDefault(); audioWake();
  for (const t of e.changedTouches) {
    const b = t.target.closest && t.target.closest('.tb');
    if (b) {
      const w = b.dataset.w; if (tchSpecial[w]) { tchSpecial[w](b); continue; } b.tid = t.identifier; b.lx = t.clientX; b.ly = t.clientY;
      if (b.dataset.tog) { const on = !b.classList.contains('on'); b.classList.toggle('on', on); tchDo(w, on); } else { b.classList.add('on'); tchDo(w, true); }
      if (TCH.more && b.parentNode.id === 'tM' && !b.dataset.tog && !/^W/.test(w)) { tchDo(w, false); b.classList.remove('on'); b.tid = null; tchMore(false); }
      continue;
    }
    const q = tchMap(t); if (q) { tchPut(q); TCH.map = { id: t.identifier, at: performance.now(), q }; continue; }
    if (t.clientX < innerWidth * 0.42 && !TCH.stick) { const s = TCH.st, R = parseFloat(getComputedStyle(TCH.box).getPropertyValue('--px')) * 1.25; TCH.stick = { id: t.identifier, x: t.clientX, y: t.clientY, R }; s.style.left = t.clientX + 'px'; s.style.top = t.clientY + 'px'; }
    else if (!TCH.look) TCH.look = { id: t.identifier, x: t.clientX, y: t.clientY };
  }
}
function tchTurn(dx, dy) { const k = 2.1 * Math.min(1.6, 900 / Math.max(500, innerWidth)); MOUSE.dx += dx * k; MOUSE.dy += dy * k; }
function tchMove(e) {
  if (GAME.state !== 'play') return; e.preventDefault();
  for (const t of e.changedTouches) {
    const s = TCH.stick, l = TCH.look;
    if (s && t.identifier === s.id) {
      let dx = (t.clientX - s.x) / s.R, dy = (t.clientY - s.y) / s.R; const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } TCH.knob.style.transform = `translate(${dx * s.R}px,${dy * s.R}px)`;
      tchKey('KeyW', dy < -0.35); tchKey('KeyS', dy > 0.35); tchKey('KeyA', dx < -0.38); tchKey('KeyD', dx > 0.38); if (TCH.mode === 'foot') tchKey('ShiftLeft', dy < -0.6 && L > 1.15);
    } else if (l && t.identifier === l.id) { tchTurn(t.clientX - l.x, t.clientY - l.y); l.x = t.clientX; l.y = t.clientY; }
    else if (TCH.map && TCH.map.id === t.identifier) { const q = tchMap(t); if (q) { tchPut(q); TCH.map.q = q; } }
    else { const b = TCH.btn.find(q => q.tid === t.identifier); if (b && (b.dataset.w === 'L' || b.dataset.w === 'R')) { tchTurn(t.clientX - b.lx, t.clientY - b.ly); b.lx = t.clientX; b.ly = t.clientY; } }   // firing, the same thumb goes on aiming
  }
}
function tchEnd(e) {
  if (GAME.state === 'play') e.preventDefault();
  for (const t of e.changedTouches) {
    if (TCH.stick && t.identifier === TCH.stick.id) { TCH.stick = null; TCH.knob.style.transform = ''; TCH.st.style.left = TCH.st.style.top = ''; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) tchKey(k, false); if (TCH.mode === 'foot') tchKey('ShiftLeft', false); continue; }
    if (TCH.look && t.identifier === TCH.look.id) { TCH.look = null; continue; }
    if (TCH.map && TCH.map.id === t.identifier) { const k = performance.now() - TCH.map.at > 550 ? 'r' : 'l'; TCH.map = null; MOUSE[k] = true; setTimeout(() => { MOUSE[k] = false; }, 120); continue; }
    const b = TCH.btn.find(q => q.tid === t.identifier); if (b) { b.tid = null; if (!b.dataset.tog) { b.classList.remove('on'); tchDo(b.dataset.w, false); } }
  }
}
function tchInit() {
  if (TCH.box) return; const st = document.createElement('style'); st.textContent = `
body.tch{--u:clamp(44px,12.6vh,74px);touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;overscroll-behavior:none}
#touch{position:fixed;inset:0;z-index:12;display:none;touch-action:none;font:600 11px 'Segoe UI',Roboto,sans-serif;color:#efe6c8}
#touch .tb{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.05;border-radius:50%;background:rgba(20,17,12,.42);border:1.5px solid rgba(239,230,200,.45);text-shadow:0 1px 2px #000;overflow:hidden}
#touch .tb span,#touch .tb i{pointer-events:none}#touch .tb i{font:600 9px sans-serif;color:#e3c27a}#touch .tb.fire{background:rgba(150,45,25,.5);border-color:rgba(255,170,130,.7);font-size:14px}#touch .tb.on{background:rgba(200,160,80,.65);border-color:#ffe2a0}
#tP{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));width:0;height:0}
#tT{position:absolute;right:calc(10px + env(safe-area-inset-right));top:8px;display:flex;gap:6px}#tT .tb{position:static;width:auto;min-width:44px;height:34px;padding:0 9px;border-radius:6px}
#tS{position:absolute;left:50%;bottom:4px;transform:translateX(-64%);display:flex;gap:3px}#tS .tb{position:static;min-width:34px;max-width:62px;height:34px;padding:0 4px;border-radius:5px;font-size:13px}#tS .tb i{max-width:54px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:8.5px;font-weight:500}#tS .tb.cur{background:rgba(140,111,52,.75);border-color:#e3c27a}
#tM{position:absolute;right:calc(10px + env(safe-area-inset-right));top:50px;width:min(560px,72vw);flex-wrap:wrap;justify-content:flex-end;gap:6px;padding:8px;background:rgba(20,17,12,.82);border-radius:8px;z-index:3}#tM .tb{position:static;width:auto;min-width:78px;height:42px;padding:0 8px;border-radius:6px}
#tJ{position:absolute;left:calc(var(--u) * 1.75 + env(safe-area-inset-left));top:calc(100% - var(--u) * 1.75);width:0;height:0}#tJ>b{position:absolute;width:calc(var(--u) * 2.5);height:calc(var(--u) * 2.5);left:calc(var(--u) * -1.25);top:calc(var(--u) * -1.25);border-radius:50%;border:1.5px solid rgba(239,230,200,.4);background:rgba(20,17,12,.25)}#tJ>u{position:absolute;width:calc(var(--u) * 1.05);height:calc(var(--u) * 1.05);left:calc(var(--u) * -.525);top:calc(var(--u) * -.525);border-radius:50%;background:rgba(239,230,200,.42)}
#tR{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;text-align:center;background:rgba(20,17,12,.93);font-size:20px;padding:30px;color:#efe6c8}
body.tch .screen{padding:14px max(5vw,env(safe-area-inset-left));touch-action:pan-y;-webkit-overflow-scrolling:touch}body.tch .screen *{touch-action:pan-y}body.tch input[type=range]{touch-action:none!important}
body.tch button{min-width:0;width:min(420px,100%);padding:9px 14px;font-size:15px;margin:4px 0;flex-shrink:0}body.tch .screen h1{font-size:clamp(30px,10vh,54px);letter-spacing:3px}body.tch .screen h1 small{font-size:14px;letter-spacing:5px}body.tch .screen h2{font-size:22px;margin:0 0 8px}
body.tch .side{margin:10px 0 6px;gap:8px;width:100%;max-width:640px}body.tch .side button{padding:10px 12px;flex:1;max-width:none}body.tch .side button b{font-size:17px;margin-bottom:3px}body.tch .side button small{font-size:11px}body.tch .credits{position:static;margin-top:8px;font-size:10px}
body.tch #mMis>*,body.tch .mis,body.tch .sect{width:100%;max-width:640px}body.tch #mList{max-height:none;overflow:visible;min-height:0;padding:0;flex-shrink:0}body.tch .mis b{font-size:16px}body.tch .row{flex-wrap:wrap;width:100%;max-width:640px}body.tch .row button{width:auto;flex:1 1 auto}body.tch #bText{font-size:14px;padding:10px 12px}body.tch #bHelp{display:none}
body.tch #mMis,body.tch #mLoad,body.tch #mSet,body.tch #mBrief{justify-content:flex-start}body.tch .lcols{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:100%}body.tch .grid button{width:100%;font-size:12px;padding:7px 7px}body.tch .grid button b{font-size:12px}body.tch .grid button small{font-size:10px}body.tch .lcols label{font-size:11px;letter-spacing:1px}
@media(orientation:portrait){body.tch .lcols{grid-template-columns:repeat(2,minmax(0,1fr))}}
body.tch #map{left:calc(8px + env(safe-area-inset-left));top:8px;bottom:auto;width:112px;height:112px}body.tch #hp{left:calc(8px + env(safe-area-inset-left));top:124px;bottom:auto;width:112px;transform-origin:0 0;z-index:1}body.tch #hp span{font-size:9px}
body.tch #weap{right:calc(var(--u) * 5.75 + 12px + env(safe-area-inset-right));bottom:42px;font-size:11px;line-height:1.3;max-width:34vw}body.tch #weap b{font-size:13px}body.tch #weap .big{font-size:20px}body.tch .slots{display:none}
body.tch #obj{display:none}body.tch #feed{top:50px;right:10px;font-size:10px;max-width:40vw}body.tch #radio{left:130px;top:62px;max-width:36vw;font-size:11px;padding:4px 8px}body.tch #compass{width:260px;height:27px;top:4px}body.tch #pts{top:34px;font-size:11px;gap:3px}body.tch #pts .pt{width:20px;height:20px;line-height:19px;border-width:1px;font-size:11px}body.tch #pts .tk{padding:2px 5px}
body.tch #msg{font-size:13px;top:60%;white-space:normal;text-align:center;width:44vw}body.tch #prompt{font-size:13px;top:53%;width:44vw;text-align:center}body.tch #warn{font-size:18px}body.tch #sub{font-size:12px;bottom:auto;top:36%;max-width:42%;padding:3px 9px}body.tch #sub.shout{font-size:18px}body.tch #vox{bottom:auto;top:230px}
body.tch #hints{display:none!important}body.tlong.tch #prompt{visibility:hidden}body.tch #woundT:empty{padding:0}body.tch #clock{left:calc(126px + env(safe-area-inset-left))!important;top:6px;bottom:auto!important;width:42px!important;height:53px!important}body.tch #wound{left:calc(var(--u) * 3.35 + env(safe-area-inset-left));bottom:44px;width:50px;height:99px}body.tch #woundT{left:calc(var(--u) * 3.35 + 56px + env(safe-area-inset-left));bottom:92px;font-size:10px;padding:2px 5px}
body.tch .tList{left:calc(130px + env(safe-area-inset-left))!important;top:62px!important;right:auto!important;font-size:12px!important;line-height:1.55!important;padding:6px 12px!important;z-index:2}body.tch .tTop{top:62px!important;font-size:10px!important;padding:3px 8px!important}`;
  document.head.appendChild(st); strikeBox.classList.add('tList'); supBox.classList.add('tList'); nkBox.classList.add('tTop'); rcBox.classList.add('tTop');
  const b = TCH.box = document.createElement('div'); b.id = 'touch'; b.innerHTML = '<div id="tJ"><b></b><u></u></div><div id="tS"></div><div id="tP"></div><div id="tT"></div><div id="tM"></div>'; document.body.appendChild(b); TCH.st = b.querySelector('#tJ'); TCH.knob = b.querySelector('u');
  const r = TCH.rot = document.createElement('div'); r.id = 'tR'; document.body.appendChild(r);
  for (const [n, f] of [['touchstart', tchStart], ['touchmove', tchMove], ['touchend', tchEnd], ['touchcancel', tchEnd]]) b.addEventListener(n, f, { passive: false });
  // the mouse presses the same buttons as a finger, or a computer would have no way out of this mode
  const fake = e => ({ target: e.target, changedTouches: [{ identifier: 'mouse', clientX: e.clientX, clientY: e.clientY, target: e.target }], preventDefault: () => e.preventDefault() }); let held = false;
  b.addEventListener('mousedown', e => { if (e.button || held) return; held = true; tchStart(fake(e)); }); addEventListener('mousemove', e => { if (held && TCH.on) tchMove(fake(e)); }); addEventListener('mouseup', e => { if (held && !e.button) { held = false; if (TCH.on) tchEnd(fake(e)); } });
  document.addEventListener('visibilitychange', () => { if (TCH.on && document.hidden) { tchFree(); pauseGame(); } });
}
addEventListener('keydown', e => { if (TCH.on && e.code === 'Escape' && GAME.state === 'play' && !(typeof RC !== 'undefined' && RC.on)) { tchFree(); pauseGame(); } }, true);   // nothing holds the mouse here, so Esc has to pause by itself
const tchPx = () => { if (TCH.box) TCH.box.style.setProperty('--px', Math.min(74, Math.max(44, innerHeight * 0.126))); };
addEventListener('resize', tchPx);
function tchTick() {
  if (!TCH.on) return; const play = GAME.state === 'play', tall = innerHeight > innerWidth;
  if (play !== TCH.was) { TCH.was = play; TCH.box.style.display = play ? 'block' : 'none'; if (!play) tchFree(); else for (const x of TCH.box.querySelectorAll('.on')) x.classList.remove('on'); }
  TCH.rot.style.display = play && tall ? 'flex' : 'none'; if (play && tall) TCH.rot.textContent = Lx({ ru: 'Поверни телефон набок', uk: 'Поверни телефон набік', en: 'Turn the phone sideways' });
  if (play) { document.body.classList.toggle('tlong', !!PL.veh && $('prompt').textContent.length > 80); const m = tchMode(); if (m !== TCH.mode || TCH.lang !== GAME.lang) tchBuild(m); else tchSlots(); }
}
setInterval(tchTick, 120);
// the mouse cannot be caught on a phone: instead the game takes the whole screen and lies on its side
const _tchLock = lockMouse; lockMouse = function () {
  if (!TCH.on) return _tchLock(); const d = document.documentElement; try { if (!document.fullscreenElement && d.requestFullscreen) { const p = d.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } } catch (e) {}
};
// a phone starts with light graphics, but a picture as sharp as its small screen needs
const _tchCfg = applyCfg; applyCfg = function () { _tchCfg(); if (TCH.on) { RES.base = Math.min(devicePixelRatio, { low: 1.1, mid: 1.5, high: 2 }[CFG.gfx] || 1.1); RES.k = 1; renderer.setPixelRatio(RES.base); renderer.setSize(innerWidth, innerHeight); postSetup(); } };
function tchSet() {
  const on = tchWant(); if (on === TCH.on) return; if (on) { tchInit(); tchPx(); } TCH.on = on; TCH.was = null; document.body.classList.toggle('tch', on); if (!on) { TCH.box.style.display = 'none'; TCH.rot.style.display = 'none'; }
  if (on && !CFG.tchV) { CFG.tchV = 1; if (navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer: fine)').matches) { CFG.gfx = 'low'; CFG.view = 3; } saveCfg(); } applyCfg();
}
{ const d = document.createElement('div'); d.className = 'opt'; const lab = document.createElement('label'), row = document.createElement('div'); row.className = 'row'; row.id = 'sTch'; d.append(lab, row); $('sLang').parentNode.before(d);
  const N = { auto: { ru: 'Сами на телефоне', uk: 'Самі на телефоні', en: 'On a phone' }, on: { ru: 'Всегда', uk: 'Завжди', en: 'Always' }, off: { ru: 'Никогда', uk: 'Ніколи', en: 'Never' } };
  const put = () => { lab.textContent = Lx({ ru: 'Кнопки на экране', uk: 'Кнопки на екрані', en: 'Buttons on the screen' }); for (const b of row.children) { b.textContent = Lx(N[b.dataset.v]); b.classList.toggle('on', b.dataset.v === (CFG.touch || 'auto')); } };
  for (const v in N) { const b = document.createElement('button'); b.dataset.v = v; b.onclick = () => { CFG.touch = v; saveCfg(); tchSet(); put(); }; row.appendChild(b); } const _i = i18n; i18n = function () { _i(); put(); }; put(); }
{ const b = document.createElement('button'); b.id = 'pTch'; $('pSet').after(b); b.onclick = () => { CFG.touch = 'off'; saveCfg(); tchSet(); i18n(); b.style.display = 'none'; };   // the way back from the pause menu
  const f = pauseGame; pauseGame = function () { f(); b.textContent = Lx({ ru: 'Убрать кнопки с экрана', uk: 'Прибрати кнопки з екрана', en: 'Remove the on-screen buttons' }); b.style.display = TCH.on && matchMedia('(any-pointer: fine)').matches ? '' : 'none'; }; }
tchSet();

// ======================= WHICH VIDEO CARD =======================
// a laptop with two cards often gives a browser the weak one inside the processor: the game says so and says what to do
const GPU = { name: '', weak: false };
try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); GPU.name = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '').replace(/^ANGLE \((.*)\)$/, '$1').split(',').slice(0, 2).pop().replace(/\s*\(0x\w+\).*|Direct3D.*/g, '').trim(); GPU.weak = /Radeon\(TM\) (Vega|Graphics)|Radeon Graphics|Intel.*(HD|UHD|Iris)|SwiftShader|Basic Render/i.test(GPU.name) && !/RTX|GTX|Radeon RX|Arc/i.test(GPU.name); } catch (e) {}
if (GPU.weak && !TCH.on) {
  const d = document.createElement('div'); d.id = 'gpuNote'; d.style.cssText = 'position:absolute;right:24px;top:24px;max-width:380px;padding:12px 16px;background:rgba(60,30,12,.85);border-left:3px solid #ff9a3c;font-size:14px;line-height:1.5'; $('mMain').appendChild(d);
  const put = () => { d.textContent = Lx({ ru: `Игра идёт на слабой видеокарте процессора (${GPU.name}), кадров будет мало. Если в компьютере есть вторая, мощная: Параметры Windows → Система → Дисплей → Графика → выбери свой браузер → «Высокая производительность», потом перезапусти браузер. Если её нет, поставь низкую графику.`, uk: `Гра йде на слабкій відеокарті процесора (${GPU.name}), кадрів буде мало. Якщо в комп’ютері є друга, потужна: Параметри Windows → Система → Дисплей → Графіка → вибери свій браузер → «Висока продуктивність», потім перезапусти браузер. Якщо її немає, постав низьку графіку.`, en: `The game runs on the weak graphics of the processor (${GPU.name}), so expect few frames. If the computer has a second, powerful card: Windows Settings → System → Display → Graphics → choose your browser → High performance, then restart the browser. If not, set the graphics to low.` }); };
  const _i = i18n; i18n = function () { _i(); put(); }; put();
}
