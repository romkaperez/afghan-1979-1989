'use strict';
// ======================= TEXT =======================
const STR = {
  ru: {
    bandaging: 'Аптечка…', bandaged: 'Подлечился — здоровье полное', grenadeOut: 'Граната!', noAir: 'Авиаподдержки нет', airWait: 'Авиация будет через ', airNoPoint: 'Не вижу точки — наведи на землю',
    airCalled: 'Цель обозначена дымом. Ждите «грачей»', airIn: '«Грачи» на боевом курсе, работаем!', in: 'Вы в машине: ', tooHigh: 'Слишком высоко — сначала сядь', reloading: 'Заряжаю…',
    leaveArea: 'Покидаете район операции!', minePlaced: 'Мина установлена', wirePlaced: 'Растяжка поставлена', w_shovel: 'Сапёрная лопата', evacCd: 'Транспорт будет через % с', evacBusy: 'Транспорт уже идёт к тебе', evacNone: 'Свои далеко — транспорту некуда тебя везти', evacInVeh: 'Это вызывают пешком. Из наземной машины можно вызвать вертолёт — I', liftCall: 'Вызвал вертушку: остановись, она заберёт тебя вместе с машиной', liftGo: 'Зацепили! Поднимаемся, летим: %', liftThere: 'Приехали! Машина на земле — можно ехать', liftNoExit: 'Ты висишь на тросе — выйти можно на земле', liftFly: 'Летим на тросе · V — вид', evacAirV: 'Вызвал вертушку: остановись, она сядет рядом', evacHereV: 'Вертушка села рядом: E — выйти из машины, потом у вертолёта F', heliKey: 'вертолёт заберёт с машиной', evacGround: 'Вызвал БМП: держись, идёт к тебе', evacAir: 'Вызвал вертушку: держись, летит к тебе', evacHere: 'Транспорт на месте — подойди, F — в десант', evacHereT: 'Броня на месте — подойди, F/T — на броню', evacGo: 'Едем к своим: %', evacGoAir: 'Летим к своим: %', evacThere: 'Свои рядом — вылезай (E)', evacLost: 'Транспорт подбит — вызывай другой', evacLeft: 'Не дождались тебя — транспорт ушёл', evacBase: 'база', friendIn: 'Товарищ сел к тебе в десант', friendTop: 'Товарищ сел к тебе на броню', evacKeys: 'U — вызвать БМП, I — вертолёт', emap_ground: 'БМП: мышь — куда везти · ЛКМ — сюда · ПКМ — к ближайшим своим · U — отмена', emap_air: 'ВЕРТОЛЁТ: мышь — куда лететь · ЛКМ — сюда · ПКМ — к ближайшим своим · I — отмена', emap_rein: 'ДЕСАНТ: мышь — где высадить · ЛКМ — там · ПКМ — ко мне · O — отмена', evacPoint: 'точка на карте', evacAt: 'На месте — вылезай (E)', evacNear: 'Это слишком близко — выбери дальше 100 м', evacWater: 'Там вода', reinCalled: 'Вызвал подмогу: вертушка с десантом летит', reinHere: 'Десант высадился — бойцы идут за тобой', reinThere: 'Десант высадился в точке и вступил в бой', reinCd: 'Подмога будет через % с', reinMax: 'С тобой и так два отделения', w_lamp: 'Фонарь и свечи', shovelHint: 'R — что копать, держи ЛКМ — копать', dm_trench: 'окоп', dm_dug: 'блиндаж', dm_para: 'насыпь', digTrench: 'Копаю окоп…', digTrenchOk: 'Окоп готов: пригнись — и ты под землёй. Пробел у стенки — вылезти', digRoad: 'На дороге не копают', lampHint: 'ЛКМ — фонарь, ПКМ — свеча', digPara: 'Насыпаю бруствер…', digDug: 'Копаю блиндаж…', digParaOk: 'Насыпь готова — пригнись за ней', digDugOk: 'Блиндаж готов: спуск перед тобой, внутри под накатом', digWater: 'Здесь вода — не выкопать', digSteep: 'Слишком круто', digBlocked: 'Мешает стена или постройка', lampNone: 'Фонари и свечи кончились', lampSet: 'Фонарь поставлен', candleSet: 'Свеча поставлена', useStop: 'Прервано', trapCleared: 'Ловушка снята', missileWarn: 'ПУСК РАКЕТЫ! ЛОВУШКИ — F',
    veh_t62: 'танк Т-62', veh_bmp: 'БМП-1', veh_btr: 'БТР-70', veh_zil: 'ЗИЛ-131', veh_fuel: 'бензовоз', veh_uaz: 'УАЗ-469', veh_mi24: 'Ми-24', veh_mi8: 'Ми-8 (десант)', veh_su25: 'Су-25', veh_mig21: 'МиГ-21', veh_dshk: 'ДШК', veh_depot: 'склад',
    w_ak: 'АКМ', w_akS: 'АК-74', w_rpg: 'РПГ-7', w_stinger: '«Стингер»', w_tm62: 'мина ТМ-62', veh_grad: 'БМ-21 «Град» (катюша)', veh_mlrs: 'реактивная M270 MLRS', veh_podnos: 'миномёт 2Б14 «Поднос»', veh_m29: 'миномёт M29', cArty: 'M — карта-прицел · Мышь — наводка · ЛКМ — огонь · ПКМ — оптика · V камера', artyMapHint: 'Мышь — точка · ЛКМ — огонь · ПКМ — сброс цели · M — закрыть', artyTgtOff: 'Цель сброшена — наводка камерой', title: 'АФГАН', mode: 'Режим', mArc: 'аркада', mReal: 'реалистичный (только от первого лица, без надписей об убийствах)', u_kmh: 'км/ч', u_m: 'м', u_s: 'с', u_km: 'км', out: 'выйти', readyM: 'готов', callKeys: ' · N/B — бомберы/авиация по карте', manpads: 'ПЗРК', lmb: 'ЛКМ', callMapB: 'БОМБАРДИРОВЩИКИ: мышь — точка · ЛКМ — вызвать · ПКМ / N — отмена', callMapA: 'АВИАУДАР: мышь — точка · ЛКМ — вызвать · ПКМ / B — отмена', artyDist: 'Дальность', artyMax: 'макс.', artyFiring: 'залп!', artyReady: 'готов к залпу', artyFar: 'Слишком далеко или не видно земли', ejKey: 'катапульта', ejected: 'Катапультирование! Купол раскроется сам (Пробел — раньше)', climbOut: 'Ты вылез из кабины! Воздух тормозит тебя, самолёт уходит вперёд. Пробел — парашют', boardPlane: 'залезть в самолёт', skyHint: 'W/A/S/D — лететь · Ctrl — пикировать · Пробел — парашют', planeAt: 'самолёт', wingLost: 'Потеряно крыло!', airBlast: 'Встречный поток бьёт — ранен', airBlastDead: 'Встречный поток на такой скорости смертелен', tipLost: 'Отстрелена законцовка крыла — тянет в сторону', tailDmg: 'Хвост повреждён — рули вялые', tailLost: 'Потерян хвост!', engFire: 'Пожар двигателя!', engOut: 'Двигатель отказал — тяга упала', fireOut: 'Пожар потушен', stall: 'СВАЛИВАНИЕ! Опусти нос и дай газ', lowSpeed: 'Малая скорость!', rideIn: 'десантом внутрь', rideTop: 'на броню', armorHint: 'Ты на броне · стреляй как обычно · E или Пробел — спрыгнуть', onArmor: 'Залез на броню! Держись. E — спрыгнуть', offArmor: 'Спрыгнул с брони', inTroop: 'Ты в десанте. E — открыть люк, E ещё раз — выпрыгнуть', noDriver: 'Нет экипажа — садись за руль сам (E)', noSeats: 'Внутри нет мест — лезь на броню (T)',net: 'Сетевая игра', netHost: 'Создать игру', netJoinSov: 'Войти за СССР', netJoinMuj: 'Войти за моджахедов', netCodeP: 'КОД', netLoading: 'Подключаюсь к сети…', netCode: 'Код игры:', netHostHint: 'Передай код другу. Теперь выбери сторону и бой — друг попадёт в него.', netConnecting: 'Подключаюсь к игре…', netWait: 'Подключено! Ждём, пока хост начнёт бой…', netErr: 'Ошибка сети:', netNoGame: 'игра с таким кодом не найдена', netNoCode: 'Введи код игры', netJoined: 'В бой вошёл ещё один игрок', netLeft: 'Игрок вышел из боя', netLost: 'Связь с хостом потеряна', netOr: 'или подключись к другу:', sightL: 'Прицел', micNo: 'Нет доступа к микрофону — разреши его в браузере', voxMe: '📻 Передача…', voxAlly: '📻 Союзник на связи', veh_mig25: 'МиГ-25 (перехватчик)', veh_f14: 'F-14 «Томкэт» (перехватчик)', sonic: 'Звуковой барьер пройден!', veh_mig23: 'МиГ-23 (изменяемая стреловидность)', wing0: 'Крыло: автомат по скорости', wing1: 'Крыло выпущено (20°) — лучше манёвр', wing2: 'Крыло сложено (68°) — больше скорость', wingL: 'крыло', wingAuto: 'авто', wingKey: 'стреловидность', artyGo: 'Огонь!', fiberGo: 'Ракета пошла! Мышь — вести, ЛКМ или G — подорвать', fiberNone: 'Ракет по оптоволокну больше нет', fiberAmmo: 'ПТУР-оптоволокно', fiberKey: 'ракета по оптоволокну', fiberHud: 'ОПТОВОЛОКНО · %d км · высота %h м · осталось ракет: %n', fiberLeft: 'катушки хватит ещё на %s с · ЛКМ / G — подрыв', w_rpgM: '«Карл Густав»', w_tm62M: 'мина M15', sec_rpgM: '«Карл Густав» M2', veh_m60: 'танк M60A1', veh_mig15: 'МиГ-15', veh_f86: 'F-86 «Сейбр»', veh_m113: 'M113 (БТР)', veh_tech: 'пикап с пулемётом', veh_jeep: 'джип M151', veh_m2: 'пулемёт M2', veh_vulcan: 'M167 «Вулкан»', w_wire: 'растяжка',
    play: 'Играть', sideSov: 'Советская армия', sideMuj: 'Моджахеды', sideSovT: 'ОКСВА, 40-я армия: мотострелки, ВДВ, танки, «крокодилы», «грачи» и МиГи.', sideMujT: 'Моджахеды: танки M60, M113, «Вулканы», «Стингеры», «Фантомы» и «Кобры».',
    settings: 'Настройки', back: 'Назад', toBattle: 'В бой', resume: 'Продолжить', restart: 'Заново', toMenu: 'В меню', quitGame: 'Выйти из игры', missions: 'Миссии', win: 'ЗАДАНИЕ ВЫПОЛНЕНО', lose: 'ЗАДАНИЕ ПРОВАЛЕНО',
    pause: 'Пауза', sens: 'Чувствительность мыши', gfx: 'Графика', gLow: 'низкая', gMid: 'средняя', gHigh: 'высокая', drawDist: 'Дальность прорисовки', km: 'км', viewHint: 'Больше 6 км работает на картах большой войны 25×25 км. Чем дальше, тем сильнее нагрузка на видеокарту.', diff: 'Сложность', dEasy: 'новобранец', dNorm: 'солдат', dHard: 'ветеран', lang: 'Язык',
    time: 'Время', kills: 'Уничтожено', done: 'пройдена', controls: 'Управление', killed: 'Уничтожен: ', dead: 'убит', sov: 'шурави', muj: 'дух', hold: '(держать)', enter: 'сесть: ', clear: 'снять ловушку',
    hp: 'Здоровье', air: 'Авиация', ready: 'готова', alt: 'Высота', spd: 'Скорость', flares: 'Ловушки', rockets: 'НУРС', bombs: 'Бомбы', lock: 'ЗАХВАТ', seek: 'поиск цели…', credits: 'Текстуры: Poly Haven (CC0). Модели, звук и код — процедурные.',
    help: 'WASD — ходьба, Shift — бег, Пробел — прыжок, C/Ctrl — присесть, ЛКМ — огонь, ПКМ — прицел, R — перезарядка, 1–5 — оружие, 6 — лопата, 7 — фонарь/свеча, 8 — бинокль, U — вызвать БМП, I — вертолёт (точку выбираешь на карте; в машине — заберёт вместе с ней на тросе), O — подмога десанта, Y — снабжение (провизия, патроны, техника под вертолётом), 9 — съесть сухпай, P — артудар по карте, H в машине — прицепить пушку, U у пушки — вызвать тягач, L — фары, G — граната, H — аптечка, J — антирадин, E — сесть/выйти/действие, B — штурмовики, N — бомбардировщики на выбор (Ту-22 или Ту-160), V — вид из машины, F — ловушки, Q/E — наклон влево/вправо, Esc — пауза',
    load: 'Загрузка…', veh_tu22: 'бомбардировщик Ту-22М3', troopsOut: 'Десант, к машине!', seat: 'Место', roleDrive: 'За рулём — сам ведёшь и стреляешь', roleRide: 'Десантом — едешь 30 с, прыгаешь сам', cineTxt: 'ДЕСАНТ · до высадки % с', cineSkip: 'Пробел — пропустить', jump: 'прыгнуть', waitLand: 'Ждите посадки…', jumped: 'За мной! К бою!', openDoor: 'открыть дверь', lz: 'Высадка', veh_f4: 'F-4 «Фантом»', veh_il76: 'Ил-76 (парашютный десант)', veh_c141: 'C-141 «Старлифтер» (парашютный десант)', veh_b52: 'бомбардировщик B-52', veh_c130: 'C-130 «Геркулес» (парашютный десант)', veh_ah1: 'AH-1 «Кобра»', veh_uh1: 'UH-1 «Ирокез» (десант)', bombs3M: 'B-52', airCalledM: 'Цель обозначена дымом. Ждите «Фантомы»', airInM: '«Фантомы» на боевом курсе!', bombCalledM: 'Квадрат обозначен. Три B-52 на подходе, ковёр через полминуты — всем в укрытие!', ourBombersM: 'Наши B-52 идут на точку % — держитесь подальше!', mortS: 'миномёт', rocketsS: 'реактивные', mortCalled: 'Цель обозначена дымом. Миномёт пристреливается', mortIn: 'Миномёт, огонь по дыму!', rocketsCalled: 'Реактивные снаряды ушли — уходи от дыма!', ourRockets: 'Братья дали залп реактивными по точке %', enemyRockets: 'Духи бьют реактивными снарядами по точке %!', rocketsWarn: 'ОБСТРЕЛ!', vol: 'Громкость', veh_an12: 'Ан-12 (парашютный десант)', ourDrop: 'Наш Ан-12 с десантом идёт на точку %', enemyDrop: 'Вражеский десант над точкой %!', arrivedAir: 'Зелёный! Над точкой — пошёл! Жми E!', lzHereAir: 'Над точкой! X — сброс десанта', tooLowJump: 'Низко для парашютов — нужно выше 60 м', paraOut: 'Десант пошёл!', jumpChute: 'прыгнуть с парашютом', fireDoor: 'огонь из двери', chuteJump: 'Пошёл! Купол раскроется сам (или Пробел)', landed: 'Приземлился! К бою!', lzSet: 'Точка высадки у точки % — жёлтый дым. Довези десант!', lzHere: 'Точка высадки! Остановись и жми X', lzHereHeli: 'Точка высадки! Садись и жми X', lzDone: 'Десант высажен на точке, молодец!', dropHere: 'высадить десант', doorOpen: 'Дверь открыта!', view: 'вид', arrived: 'Приехали! Открывай дверь — E', noTroops: 'Десанта нет', ourBombers: 'Наши Ту-22 идут на точку % — держитесь подальше!', enemyBombers: 'Вражеские бомбардировщики над точкой %!', bombersWarn: 'БОМБАРДИРОВЩИКИ!', arms: 'Вооружение', ammoG: 'ПТУР/Х-25', sel: 'Выбрано',
    cPlane: 'Мышь — курс · W/S газ · Shift форсаж · A/D крен · ЛКМ пушка · ПКМ выбранное (1–5) · R НУРС · Пробел бомбы (КАБ — на метку: земля под прицелом или враг впереди) · T Х-25 (лазер, на метку) · Q Р-60 · G крылатая ракета · F ловушки (S — сбрось газ и резко отвернись поперёк ракеты) · C обзор', cHeli: 'Мышь — курс · W/S/A/D · Пробел/Ctrl высота · ЛКМ пулемёт · ПКМ выбранное (1–4) · R НУРС · T ПТУР · X десант · F ловушки (Ctrl — сбрось шаг и отвернись)', cTank: 'Мышь — башня · ЛКМ пушка · Пробел пулемёт · ПКМ прицел · X десант · V камера',
    help: 'WASD — ходьба, Shift — бег, Пробел — прыжок, C — присесть, Z — лечь, ЛКМ — огонь, ПКМ — прицел, R — перезарядка, 1–5 — оружие (2 — РПГ: ЛКМ пуск; 3 — ПЗРК: держать ПКМ до писка захвата, потом ЛКМ), G — граната, H — аптечка, J — антирадин, E — сесть/выйти, B — штурмовики, N — бомбардировщики, Esc — пауза',  veh_zu23: 'ЗУ-23-2', foot: 'Пешком', ownVeh: 'Своя техника', loadout: 'Снаряжение', char: 'Персонаж', camo: 'Камуфляж', wPri: 'Основное оружие', wSec: 'Дополнительное', vehSel: 'Техника', sec_rpg: 'РПГ-7', sec_stinger: 'ПЗРК', sec_mines: 'Мины и растяжки', sec_none: 'Нет (+3 гранаты)', sec_fmortar: 'Складной миномёт «Поднос»', sec_fmortarM: 'Складной миномёт M29', sec_fmg: 'Складной пулемёт ДШК', sec_fmgM: 'Складной пулемёт M2', w_kit_podnos: '«Поднос» (сложен)', w_kit_m29: 'M29 (сложен)', w_kit_dshk: 'ДШК (сложен)', w_kit_m2: 'M2 (сложен)', kitHint: 'держи ЛКМ — поставить', kitSetting: 'Ставлю…', kitSet: 'Поставил — ты за ним. E — отойти, F рядом — сложить', kitFolding: 'Складываю…', kitFolded: 'Сложил — можно нести', kitFoldStop: 'Не сложил — отошёл', kitHave: 'У тебя уже есть сложенный — второй не унести', kitFold: 'сложить',
    respawn: 'Вы погибли — снова в бой', toRespawn: 'В бой', camoFit: 'Маскировка на этой карте', fitGood: 'отличная', fitMid: 'средняя', fitBad: 'плохая', vehWait: 'через', ptTaken: 'Точка % наша!', ptLost: 'Мы потеряли точку %!', enemyBroken: 'Противник разбит — его резервы кончились!', weBroken: 'Наши резервы иссякли.',
    warBombOur: 'Наши бомбардировщики идут на колонны врага у точки %', warBombEnemy: 'Вражеские бомбардировщики идут на наши колонны у точки %!',
    netRetry: 'Нет связи с сервером соединения — пробую снова (%/6)…', netTimeout: 'Не удаётся соединиться с другом напрямую. Попробуйте ещё раз; если не выйдет — пусть игру создаст другой из вас.',
    warSect: '⚔ Большая война — 1000 на 1000, карта 25×25 км', warTag: '25 км, 1000 на 1000', loadBig: 'Строю большую карту 25×25 км…',
    w_rain: 'Пошёл дождь', w_snow: 'Пошёл снег', w_dust: 'Поднимается пыльная буря', w_clear: 'Распогодилось', w_cloudy: 'Набегают облака', w_overcast: 'Небо затянуло', w_fog: 'Опускается туман', nightFall: 'Темнеет. Ночью видно хуже — и тебя, и врага', dawn: 'Светает',
    sideSovS: 'СССР', sideMujS: 'Моджахеды', point: 'Точка', fight: 'идёт бой', holdPts: 'Захватите и удерживайте точки', vis: 'Заметность', aam: 'Р-60', cm: 'Крылатые', kab: 'КАБ', cmGo: 'Крылатая ракета пошла — лазер держит цель, не теряй её из виду', kabLock: 'КАБ сброшен — лазер на цели, бомба идёт за ней', projDown: 'Сбит в воздухе!', kabGo: 'КАБ сброшен — лазер ведёт прицел, наведи на цель', kabNone: 'Нет цели: КАБ упадёт как обычная бомба', help2: 'Q — ракета «воздух-воздух» (держать цель в прицеле), M — карта (держи M: ЛКМ — метка, ПКМ — убрать), K — рация (сетевая игра, держать)', tickets: 'Резервы', noBomb: 'Бомбардировщиков нет', bombClose: 'Слишком близко к нам — нужно дальше 150 м', bombCalled: '«Береза», квадрат обозначен. Три «Ту-22» на подходе, ковёр через полминуты — всем в укрытие!', bombs3: 'Ту-22',
  },
  uk: {
    bandaging: 'Аптечка…', bandaged: 'Підлікувався — здоров’я повне', grenadeOut: 'Граната!', noAir: 'Авіапідтримки немає', airWait: 'Авіація буде за ', airNoPoint: 'Не бачу точки — наведи на землю',
    airCalled: 'Ціль позначено димом. Чекайте «грачів»', airIn: '«Грачі» на бойовому курсі, працюємо!', in: 'Ви в машині: ', tooHigh: 'Задто високо — спершу сядь', reloading: 'Заряджаю…',
    leaveArea: 'Залишаєте район операції!', minePlaced: 'Міну встановлено', wirePlaced: 'Розтяжку поставлено', w_shovel: 'Саперна лопата', evacCd: 'Транспорт буде через % с', evacBusy: 'Транспорт уже йде до тебе', evacNone: 'Свої далеко — транспорту нікуди тебе везти', evacInVeh: 'Це викликають пішки. З наземної машини можна викликати вертоліт — I', liftCall: 'Викликав вертушку: зупинись, вона забере тебе разом із машиною', liftGo: 'Зачепили! Піднімаємось, летимо: %', liftThere: 'Приїхали! Машина на землі — можна їхати', liftNoExit: 'Ти висиш на тросі — вийти можна на землі', liftFly: 'Летимо на тросі · V — вигляд', evacAirV: 'Викликав вертушку: зупинись, вона сяде поруч', evacHereV: 'Вертушка сіла поруч: E — вийти з машини, потім біля вертольота F', heliKey: 'вертоліт забере з машиною', evacGround: 'Викликав БМП: тримайся, йде до тебе', evacAir: 'Викликав вертушку: тримайся, летить до тебе', evacHere: 'Транспорт на місці — підійди, F — в десант', evacHereT: 'Броня на місці — підійди, F/T — на броню', evacGo: 'Їдемо до своїх: %', evacGoAir: 'Летимо до своїх: %', evacThere: 'Свої поруч — вилазь (E)', evacLost: 'Транспорт підбито — викликай інший', evacLeft: 'Не дочекалися тебе — транспорт пішов', evacBase: 'база', friendIn: 'Товариш сів до тебе в десант', friendTop: 'Товариш сів до тебе на броню', evacKeys: 'U — викликати БМП, I — вертоліт', emap_ground: 'БМП: миша — куди везти · ЛКМ — сюди · ПКМ — до найближчих своїх · U — скасувати', emap_air: 'ВЕРТОЛІТ: миша — куди летіти · ЛКМ — сюди · ПКМ — до найближчих своїх · I — скасувати', emap_rein: 'ДЕСАНТ: миша — де висадити · ЛКМ — там · ПКМ — до мене · O — скасувати', evacPoint: 'точка на мапі', evacAt: 'На місці — вилазь (E)', evacNear: 'Це надто близько — обери далі 100 м', evacWater: 'Там вода', reinCalled: 'Викликав підмогу: вертушка з десантом летить', reinHere: 'Десант висадився — бійці йдуть за тобою', reinThere: 'Десант висадився в точці й вступив у бій', reinCd: 'Підмога буде через % с', reinMax: 'З тобою й так два відділення', w_lamp: 'Ліхтар і свічки', shovelHint: 'R — що копати, тримай ЛКМ — копати', dm_trench: 'окоп', dm_dug: 'бліндаж', dm_para: 'насип', digTrench: 'Копаю окоп…', digTrenchOk: 'Окоп готовий: пригнися — і ти під землею. Пробіл біля стінки — вилізти', digRoad: 'На дорозі не копають', lampHint: 'ЛКМ — ліхтар, ПКМ — свічка', digPara: 'Насипаю бруствер…', digDug: 'Копаю бліндаж…', digParaOk: 'Насип готовий — пригнися за ним', digDugOk: 'Бліндаж готовий: спуск перед тобою, всередині під накатом', digWater: 'Тут вода — не викопати', digSteep: 'Надто круто', digBlocked: 'Заважає стіна або будова', lampNone: 'Ліхтарі та свічки скінчилися', lampSet: 'Ліхтар поставлено', candleSet: 'Свічку поставлено', useStop: 'Перервано', trapCleared: 'Пастку знято', missileWarn: 'ПУСК РАКЕТИ! ПАСТКИ — F',
    veh_t62: 'танк Т-62', veh_bmp: 'БМП-1', veh_btr: 'БТР-70', veh_zil: 'ЗІЛ-131', veh_fuel: 'бензовоз', veh_uaz: 'УАЗ-469', veh_mi24: 'Мі-24', veh_mi8: 'Мі-8 (десант)', veh_su25: 'Су-25', veh_mig21: 'МіГ-21', veh_dshk: 'ДШК', veh_depot: 'склад',
    w_ak: 'АКМ', w_akS: 'АК-74', w_rpg: 'РПГ-7', w_stinger: '«Стінгер»', w_tm62: 'міна ТМ-62', veh_grad: 'БМ-21 «Град» (катюша)', veh_mlrs: 'реактивна M270 MLRS', veh_podnos: 'міномет 2Б14 «Піднос»', veh_m29: 'міномет M29', cArty: 'M — карта-приціл · Миша — наводка · ЛКМ — вогонь · ПКМ — оптика · V камера', artyMapHint: 'Миша — точка · ЛКМ — вогонь · ПКМ — скинути ціль · M — закрити', artyTgtOff: 'Ціль скинуто — наведення камерою', title: 'АФГАН', mode: 'Режим', mArc: 'аркада', mReal: 'реалістичний (лише від першої особи, без написів про вбивства)', u_kmh: 'км/год', u_m: 'м', u_s: 'с', u_km: 'км', out: 'вийти', readyM: 'готовий', callKeys: ' · N/B — бомбери/авіація по карті', manpads: 'ПЗРК', lmb: 'ЛКМ', callMapB: 'БОМБАРДУВАЛЬНИКИ: миша — точка · ЛКМ — викликати · ПКМ / N — скасувати', callMapA: 'АВІАУДАР: миша — точка · ЛКМ — викликати · ПКМ / B — скасувати', artyDist: 'Дальність', artyMax: 'макс.', artyFiring: 'залп!', artyReady: 'готовий до залпу', artyFar: 'Задалеко або не видно землі', ejKey: 'катапульта', ejected: 'Катапультування! Купол розкриється сам (Пробіл — раніше)', climbOut: 'Ти виліз з кабіни! Повітря гальмує тебе, літак іде вперед. Пробіл — парашут', boardPlane: 'залізти в літак', skyHint: 'W/A/S/D — летіти · Ctrl — пікірувати · Пробіл — парашут', planeAt: 'літак', wingLost: 'Втрачено крило!', airBlast: 'Зустрічний потік б’є — поранений', airBlastDead: 'Зустрічний потік на такій швидкості смертельний', tipLost: 'Відстріляно законцівку крила — тягне вбік', tailDmg: 'Хвіст пошкоджено — керма мляві', tailLost: 'Втрачено хвіст!', engFire: 'Пожежа двигуна!', engOut: 'Двигун відмовив — тяга впала', fireOut: 'Пожежу загашено', stall: 'ЗВАЛЮВАННЯ! Опусти ніс і дай газ', lowSpeed: 'Мала швидкість!', rideIn: 'десантом усередину', rideTop: 'на броню', armorHint: 'Ти на броні · стріляй як звичайно · E або Пробіл — зістрибнути', onArmor: 'Заліз на броню! Тримайся. E — зістрибнути', offArmor: 'Зістрибнув з броні', inTroop: 'Ти в десанті. E — відчинити люк, E ще раз — вистрибнути', noDriver: 'Немає екіпажу — сідай за кермо сам (E)', noSeats: 'Усередині немає місць — лізь на броню (T)',net: 'Мережева гра', netHost: 'Створити гру', netJoinSov: 'Увійти за СРСР', netJoinMuj: 'Увійти за моджахедів', netCodeP: 'КОД', netLoading: 'Підключаюся до мережі…', netCode: 'Код гри:', netHostHint: 'Передай код другові. Тепер обери сторону й бій — друг потрапить у нього.', netConnecting: 'Підключаюся до гри…', netWait: 'Підключено! Чекаємо, поки хост почне бій…', netErr: 'Помилка мережі:', netNoGame: 'гру з таким кодом не знайдено', netNoCode: 'Введи код гри', netJoined: 'У бій увійшов ще один гравець', netLeft: 'Гравець вийшов із бою', netLost: 'Зв’язок із хостом втрачено', netOr: 'або підключися до друга:', sightL: 'Приціл', micNo: 'Немає доступу до мікрофона — дозволь його в браузері', voxMe: '📻 Передача…', voxAlly: '📻 Союзник на зв’язку', veh_mig25: 'МіГ-25 (перехоплювач)', veh_f14: 'F-14 «Томкет» (перехоплювач)', sonic: 'Звуковий бар’єр подолано!', veh_mig23: 'МіГ-23 (змінна стрілоподібність)', wing0: 'Крило: автомат за швидкістю', wing1: 'Крило розкрите (20°) — кращий маневр', wing2: 'Крило складене (68°) — більша швидкість', wingL: 'крило', wingAuto: 'авто', wingKey: 'стрілоподібність', artyGo: 'Вогонь!', fiberGo: 'Ракета пішла! Миша — вести, ЛКМ або G — підірвати', fiberNone: 'Ракет по оптоволокну більше немає', fiberAmmo: 'ПТКР-оптоволокно', fiberKey: 'ракета по оптоволокну', fiberHud: 'ОПТОВОЛОКНО · %d км · висота %h м · лишилось ракет: %n', fiberLeft: 'котушки вистачить ще на %s с · ЛКМ / G — підрив', w_rpgM: '«Карл Густав»', w_tm62M: 'міна M15', sec_rpgM: '«Карл Густав» M2', veh_m60: 'танк M60A1', veh_mig15: 'МіГ-15', veh_f86: 'F-86 «Сейбр»', veh_m113: 'M113 (БТР)', veh_tech: 'пікап з кулеметом', veh_jeep: 'джип M151', veh_m2: 'кулемет M2', veh_vulcan: 'M167 «Вулкан»', w_wire: 'розтяжка',
    play: 'Грати', sideSov: 'Радянська армія', sideMuj: 'Моджахеди', sideSovT: 'ОКСВА, 40-ва армія: мотострільці, ВДВ, танки, «крокодили», «грачі» й МіГи.', sideMujT: 'Моджахеди: танки M60, M113, «Вулкани», «Стінгери», «Фантоми» й «Кобри».',
    settings: 'Налаштування', back: 'Назад', toBattle: 'У бій', resume: 'Продовжити', restart: 'Наново', toMenu: 'У меню', quitGame: 'Вийти з гри', missions: 'Місії', win: 'ЗАВДАННЯ ВИКОНАНО', lose: 'ЗАВДАННЯ ПРОВАЛЕНО',
    pause: 'Пауза', sens: 'Чутливість миші', gfx: 'Графіка', gLow: 'низька', gMid: 'середня', gHigh: 'висока', drawDist: 'Дальність промальовування', km: 'км', viewHint: 'Понад 6 км працює на картах великої війни 25×25 км. Що далі, то більше навантаження на відеокарту.', diff: 'Складність', dEasy: 'новобранець', dNorm: 'солдат', dHard: 'ветеран', lang: 'Мова',
    time: 'Час', kills: 'Знищено', done: 'пройдена', controls: 'Керування', killed: 'Знищено: ', dead: 'вбитий', sov: 'шураві', muj: 'дух', hold: '(тримати)', enter: 'сісти: ', clear: 'зняти пастку',
    hp: 'Здоров’я', air: 'Авіація', ready: 'готова', alt: 'Висота', spd: 'Швидкість', flares: 'Пастки', rockets: 'НКРС', bombs: 'Бомби', lock: 'ЗАХОПЛЕННЯ', seek: 'пошук цілі…', credits: 'Текстури: Poly Haven (CC0). Моделі, звук і код — процедурні.',
    help: 'WASD — ходьба, Shift — біг, Пробіл — стрибок, C/Ctrl — присісти, ЛКМ — вогонь, ПКМ — приціл, R — перезарядка, 1–5 — зброя, 6 — лопата, 7 — ліхтар/свічка, 8 — бінокль, U — викликати БМП, I — вертоліт (точку обираєш на мапі; у машині — забере разом із нею на тросі), O — підмога десанту, Y — постачання (провізія, набої, техніка під вертольотом), 9 — з\'їсти сухпай, P — артудар по мапі, H у машині — причепити гармату, U біля гармати — викликати тягач, L — фари, G — граната, H — аптечка, J — антирадин, E — сісти/вийти/дія, B — штурмовики, N — бомбардувальники на вибір (Ту-22 або Ту-160), V — вид з машини, F — пастки, Q/E — нахил вліво/вправо, Esc — пауза',
    load: 'Завантаження…', veh_tu22: 'бомбардувальник Ту-22М3', troopsOut: 'Десант, до машини!', seat: 'Місце', roleDrive: 'За кермом — сам ведеш і стріляєш', roleRide: 'Десантом — їдеш 30 с, стрибаєш сам', cineTxt: 'ДЕСАНТ · до висадки % с', cineSkip: 'Пробіл — пропустити', jump: 'зістрибнути', waitLand: 'Чекайте посадки…', jumped: 'За мною! До бою!', openDoor: 'відчинити двері', lz: 'Висадка', veh_f4: 'F-4 «Фантом»', veh_il76: 'Іл-76 (парашутний десант)', veh_c141: 'C-141 «Старліфтер» (парашутний десант)', veh_b52: 'бомбардувальник B-52', veh_c130: 'C-130 «Геркулес» (парашутний десант)', veh_ah1: 'AH-1 «Кобра»', veh_uh1: 'UH-1 «Ірокез» (десант)', bombs3M: 'B-52', airCalledM: 'Ціль позначено димом. Чекайте «Фантоми»', airInM: '«Фантоми» на бойовому курсі!', bombCalledM: 'Квадрат позначено. Три B-52 на підході, килим за пів хвилини — всім в укриття!', ourBombersM: 'Наші B-52 йдуть на точку % — тримайтеся подалі!', mortS: 'міномет', rocketsS: 'реактивні', mortCalled: 'Ціль позначено димом. Міномет пристрілюється', mortIn: 'Міномет, вогонь по диму!', rocketsCalled: 'Реактивні снаряди пішли — тікай від диму!', ourRockets: 'Брати дали залп реактивними по точці %', enemyRockets: 'Духи б’ють реактивними снарядами по точці %!', rocketsWarn: 'ОБСТРІЛ!', vol: 'Гучність', veh_an12: 'Ан-12 (парашутний десант)', ourDrop: 'Наш Ан-12 з десантом йде на точку %', enemyDrop: 'Ворожий десант над точкою %!', arrivedAir: 'Зелений! Над точкою — пішов! Тисни E!', lzHereAir: 'Над точкою! X — скинути десант', tooLowJump: 'Низько для парашутів — треба вище 60 м', paraOut: 'Десант пішов!', jumpChute: 'стрибнути з парашутом', fireDoor: 'вогонь з дверей', chuteJump: 'Пішов! Купол розкриється сам (або Пробіл)', landed: 'Приземлився! До бою!', lzSet: 'Точка висадки біля точки % — жовтий дим. Довези десант!', lzHere: 'Точка висадки! Зупинись і тисни X', lzHereHeli: 'Точка висадки! Сідай і тисни X', lzDone: 'Десант висаджено на точці, молодець!', dropHere: 'висадити десант', doorOpen: 'Двері відчинено!', view: 'вигляд', arrived: 'Приїхали! Відчиняй двері — E', noTroops: 'Десанту немає', ourBombers: 'Наші Ту-22 йдуть на точку % — тримайтеся подалі!', enemyBombers: 'Ворожі бомбардувальники над точкою %!', bombersWarn: 'БОМБАРДУВАЛЬНИКИ!', arms: 'Озброєння', ammoG: 'ПТКР/Х-25', sel: 'Вибрано',
    cPlane: 'Миша — курс · W/S газ · Shift форсаж · A/D крен · ЛКМ гармата · ПКМ вибране (1–5) · R НКРС · Пробіл бомби (КАБ — на мітку: земля під прицілом або ворог попереду) · T Х-25 (лазер, на мітку) · Q Р-60 · G крилата ракета · F пастки (S — скинь газ і різко відвернись поперек ракети) · C огляд', cHeli: 'Миша — курс · W/S/A/D · Пробіл/Ctrl висота · ЛКМ кулемет · ПКМ вибране (1–4) · R НКРС · T ПТКР · X десант · F пастки (Ctrl — скинь крок і відвернись)', cTank: 'Миша — башта · ЛКМ гармата · Пробіл кулемет · ПКМ приціл · X десант · V камера',
    help: 'WASD — ходьба, Shift — біг, Пробіл — стрибок, C — присісти, Z — лягти, ЛКМ — вогонь, ПКМ — приціл, R — перезарядка, 1–5 — зброя (2 — РПГ: ЛКМ пуск; 3 — ПЗРК: тримати ПКМ до писку захоплення, потім ЛКМ), G — граната, H — аптечка, J — антирадин, E — сісти/вийти, B — штурмовики, N — бомбардувальники, Esc — пауза',  veh_zu23: 'ЗУ-23-2', foot: 'Пішки', ownVeh: 'Своя техніка', loadout: 'Спорядження', char: 'Персонаж', camo: 'Камуфляж', wPri: 'Основна зброя', wSec: 'Додаткова', vehSel: 'Техніка', sec_rpg: 'РПГ-7', sec_stinger: 'ПЗРК', sec_mines: 'Міни й розтяжки', sec_none: 'Немає (+3 гранати)', sec_fmortar: 'Складаний міномет «Піднос»', sec_fmortarM: 'Складаний міномет M29', sec_fmg: 'Складаний кулемет ДШК', sec_fmgM: 'Складаний кулемет M2', w_kit_podnos: '«Піднос» (складений)', w_kit_m29: 'M29 (складений)', w_kit_dshk: 'ДШК (складений)', w_kit_m2: 'M2 (складений)', kitHint: 'тримай ЛКМ — поставити', kitSetting: 'Ставлю…', kitSet: 'Поставив — ти за ним. E — відійти, F поруч — скласти', kitFolding: 'Складаю…', kitFolded: 'Склав — можна нести', kitFoldStop: 'Не склав — відійшов', kitHave: 'У тебе вже є складений — другий не понести', kitFold: 'скласти',
    respawn: 'Ви загинули — знову в бій', toRespawn: 'У бій', camoFit: 'Маскування на цій карті', fitGood: 'відмінне', fitMid: 'середнє', fitBad: 'погане', vehWait: 'за', ptTaken: 'Точка % наша!', ptLost: 'Ми втратили точку %!', enemyBroken: 'Противника розбито — його резерви скінчилися!', weBroken: 'Наші резерви вичерпано.',
    warBombOur: 'Наші бомбардувальники йдуть на колони ворога біля точки %', warBombEnemy: 'Ворожі бомбардувальники йдуть на наші колони біля точки %!',
    netRetry: 'Немає зв\'язку з сервером з\'єднання — пробую знову (%/6)…', netTimeout: 'Не вдається з\'єднатися з другом напряму. Спробуйте ще раз; якщо не вийде — нехай гру створить інший із вас.',
    warSect: '⚔ Велика війна — 1000 на 1000, мапа 25×25 км', warTag: '25 км, 1000 на 1000', loadBig: 'Будую велику мапу 25×25 км…',
    w_rain: 'Пішов дощ', w_snow: 'Пішов сніг', w_dust: 'Здіймається пилова буря', w_clear: 'Розпогодилося', w_cloudy: 'Набігають хмари', w_overcast: 'Небо затягло', w_fog: 'Опускається туман', nightFall: 'Темніє. Уночі видно гірше — і тебе, і ворога', dawn: 'Світає',
    sideSovS: 'СРСР', sideMujS: 'Моджахеди', point: 'Точка', fight: 'йде бій', holdPts: 'Захопіть і утримуйте точки', vis: 'Помітність', aam: 'Р-60', cm: 'Крилаті', kab: 'КАБ', cmGo: 'Крилата ракета пішла — лазер тримає ціль, не втрачай її з виду', kabLock: 'КАБ скинуто — лазер на цілі, бомба йде за нею', projDown: 'Збито в повітрі!', kabGo: 'КАБ скинуто — лазер іде за прицілом, наведи на ціль', kabNone: 'Немає цілі: КАБ впаде як звичайна бомба', help2: 'Q — ракета «повітря-повітря» (тримати ціль у прицілі), M — мапа (тримай M: ЛКМ — мітка, ПКМ — прибрати), K — рація (мережева гра, тримати)', tickets: 'Резерви', noBomb: 'Бомбардувальників немає', bombClose: 'Задто близько до нас — треба далі 150 м', bombCalled: '«Береза», квадрат позначено. Три «Ту-22» на підході, килим за пів хвилини — всім в укриття!', bombs3: 'Ту-22',
  },
};
STR.en = STR_EN; STR_EN.lmb = 'LMB';
for (const l of Object.keys(ARTY_STR)) Object.assign(STR[l], ARTY_STR[l], MARK_STR[l], LIGHT_STR[l], MISC_STR[l], SAM_STR[l], HUNTER_STR[l], JAM_STR[l], BN_STR[l], BOMBER_STR[l], AERO_STR[l], AD_STR[l], RAD_STR[l], NUKE_STR[l], STRIKE_STR[l], ATGM_STR[l], CHEAT_STR[l]);   // js/arty.js
const tr = k => (STR[GAME.lang] && STR[GAME.lang][k]) ?? STR.ru[k] ?? k;

// ======================= SETTINGS =======================
const CFG = Object.assign({ sens: 1, vol: 0.55, gfx: 'mid', view: 6, diff: 'norm', mode: 'arcade', lang: 'en', stereo: 'norm', cheat: 'on', cheatNet: 'off', done: {}, load: {} }, (() => { try { return JSON.parse(localStorage.getItem('afgan_cfg')) || {}; } catch (e) { return {}; } })());
const saveCfg = () => { try { localStorage.setItem('afgan_cfg', JSON.stringify(CFG)); } catch (e) {} };
function applyCfg() {
  if (!CFG.langV) { CFG.langV = 1; CFG.lang = 'en'; } if (CFG.lang !== 'ru' && CFG.lang !== 'uk') CFG.lang = 'en';   // English by default, Russian or Ukrainian on request
  GAME.lang = CFG.lang; SENS.v = 0.0022 * CFG.sens;
  const g = { low: [0.7, false, 1024], mid: [1, true, 1024], high: [Math.min(devicePixelRatio, 1.5), true, 4096] }[CFG.gfx] || [1, true, 1024];
  RES.base = g[0]; RES.k = 1; renderer.setPixelRatio(g[0]); renderer.setSize(innerWidth, innerHeight);
  const st = CFG.gfx === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  if (renderer.shadowMap.enabled !== g[1] || renderer.shadowMap.type !== st) { renderer.shadowMap.enabled = g[1]; renderer.shadowMap.type = st; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  if (sun.shadow.mapSize.x !== g[2]) { sun.shadow.mapSize.set(g[2], g[2]); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  postSetup(); if (MAP && GRASS.gfx !== grKey()) { GRASS.gfx = grKey(); initGrass(); }
  Object.assign(DIFF, { easy: { acc: 0.6, dmg: 0.5 }, norm: { acc: 1, dmg: 1 }, hard: { acc: 1.3, dmg: 1.5 } }[CFG.diff]);
}

// ======================= HUD =======================
const HUD = {
  feed: [], msgT: 0, radioT: 0, warnT: 0, hitT: 0, slow: 0, prompt: '',
  msg(t) { $('msg').textContent = t; $('msg').style.opacity = 1; this.msgT = 2.5; },
  radio(t) { $('radio').innerHTML = '<b>📻</b> ' + t; $('radio').style.opacity = 1; this.radioT = 6; },
  warn(t) { $('warn').textContent = t; this.warnT = 2.5; SND.beep(2000, 0.15); },
  hitMark(k) { if (CFG.mode === 'real') return; const h = $('hit'); h.className = 'k' + k; this.hitT = k === 2 ? 0.35 : 0.15; },
  kill(u) { if (CFG.mode === 'real') return;
    const t = u.kind === 'man' ? (tr(u.side) + ' ' + tr('dead')) : tr('killed') + tr('veh_' + u.type);
    const d = document.createElement('div'); d.textContent = t; $('feed').appendChild(d); setTimeout(() => d.remove(), 4500);
  },
  update(dt) {
    for (const k of ['msg', 'radio']) { if ((this[k + 'T'] -= dt) <= 0) $(k).style.opacity = 0; }
    $('warn').style.opacity = (this.warnT -= dt) > 0 ? (Math.floor(this.warnT * 6) % 2 ? 1 : 0.35) : 0;
    $('hit').style.opacity = (this.hitT -= dt) > 0 ? 1 : 0;
    const B = PL.body; if (!B) return;
    // health, suppression, pain
    const hp = B.hp / (B.maxHp || 100) * 100;
    $('hpBar').style.width = Math.max(0, hp) + '%'; $('hpBar').style.background = hp > 50 ? '#c9c2a3' : hp > 25 ? '#d9a441' : '#c3402f';
    $('blood').style.opacity = clamp((60 - hp) / 60, 0, wdFx(B).bleed > 0 ? 0.75 : 0.28) + PL.hurtT * 0.3;
    $('supp').style.opacity = clamp(PL.supp, 0, 1) * 0.8;
    $('hurt').style.opacity = PL.hurtT; $('hurt').style.transform = `translate(-50%,-50%) rotate(${-PL.hurtDir + Math.PI}rad)`;
    // the weapon or vehicle panel
    const V = PL.veh;
    let w = '';
    if (V) {
      w = `<b>${tr('veh_' + V.type)}</b> <span class="bar"><i style="width:${(V.hp / V.maxHp * 100).toFixed(0)}%"></i></span>`;
      if (isAir(V)) w += `<br>${tr('alt')} ${Math.max(0, V.pos.y - heightAt(V.pos.x, V.pos.z)).toFixed(0)} ${tr('u_m')} · ${tr('spd')} ${(V.speed * 3.6).toFixed(0)} ${tr('u_kmh')}${V.cls === 'plane' ? ' · M ' + (V.speed / SOUND_V).toFixed(2) + gearHud(V) : ''}${V.m.wings ? ' · ' + tr('wingL') + ' ' + Math.round(20 + (V.sweep || 0) * 48) + '°' + (PL.wingMode ? '' : ' (' + tr('wingAuto') + ')') : ''}<br>${V.S.recon ? Lx({ ru: 'Фотокамеры', uk: 'Фотокамери', en: 'Cameras' }) : V.S.hold ? Lx({ ru: 'Отсек: ', uk: 'Відсік: ', en: 'Hold: ' }) + (cgIn(V).map(q => tr('veh_' + q.v.type)).join(', ') || Lx({ ru: 'пусто', uk: 'порожньо', en: 'empty' })) : tr('rockets') + ' ' + V.ammoR}${V.S.bombs || V.ammoB ? ' · ' + tr(PSPEC[V.bombK || 'bomb'].guided ? 'kab' : 'bombs') + ' ' + V.ammoB : ''}${V.ammoA ? ' · Q ' + tr('aam') + ' ' + V.ammoA : ''}${V.ammoM ? ' · H ' + tr('rm_' + V.radK) + ' ' + V.ammoM : ''}${V.ammoG ? ' · T ' + tr('ammoG') + ' ' + V.ammoG : ''}${V.ammoC ? ' · G ' + tr(V.cmK ? 'cm_' + V.cmK : 'cm') + ' ' + V.ammoC : ''} · ${tr('flares')} ${PL.flares}${V.S.recon || V.S.hold ? '<span style="display:none">' : '<span>'}<br>${tr('sel')}: <b>${PL.sel === 'rocket' ? tr('rockets') : PL.sel === 'bomb' ? tr(PSPEC[V.bombK || 'bomb'].guided ? 'kab' : 'bombs') : PL.sel === 'agm' ? tr('ammoG') : PL.sel === 'cm' ? tr('cm') : PL.sel === 'rad' ? tr('rm_' + V.radK) : tr('aam')}</b></span>${V.cargo ? ' · 👥 ' + V.cargo : ''}${V.S.fiber ? ' · G ' + tr('fiberAmmo') + ' ' + V.ammoF : ''}`;
      else w += `<br>${tr('spd')} ${(Math.abs(V.speed) * 3.6).toFixed(0)} ${tr('u_kmh')}${V.reload > 0 ? ' · ' + tr('reloading') : ''}${V.cargo ? ' · 👥 ' + V.cargo : ''}${V.S.fiber ? ' · G ' + tr('fiberAmmo') + ' ' + V.ammoF : ''}${V.S.arty && PL.artyInfo ? '<br>' + tr('artyDist') + ' ' + PL.artyInfo.dist.toFixed(0) + ' ' + tr('u_m') + (PL.artyInfo.ok ? '' : ' (' + tr('artyMax') + ' ' + V.S.arty.range + ')') + ' · ' + (V.salvo > 0 ? tr('artyFiring') : V.reload > 0 ? tr('reloading') + ' ' + Math.ceil(V.reload) + ' ' + tr('u_s') : tr('artyReady')) : ''}${tkHud(V)}`;
    } else {
      const W = PL.weapons[PL.w];
      if (W) w = PL.w === 'shovel' ? `<b>${wName(PL.w)}</b> <span class="big">${PL.body && digRoomOf(PL.body.pos) ? tr('dm_' + DIG.sub) + ' · ' + tr('digLvl') + ' ' + tnLevel(PL.body.pos) : tr('dm_' + DIG.mode)}</span> · ${tr('shovelHint')}` : PL.w === 'kit' ? `<b>${wName(PL.w)}</b> · ${tr('kitHint')}` : PL.w === 'lamp' ? `<b>${wName(PL.w)}</b> <span class="big">${W.mag}</span> · ${tr('lampHint')}` : `<b>${wName(PL.w)}</b> <span class="big">${W.mag}</span> / ${W.res}${PL.reloadT > 0 ? ' · ' + tr('reloading') : ''}`;
      w += `<br>${wdKit()}<br>💣 ${PL.grenades} ${PL.airOK ? (PL.char && PL.char.fastSupport ? ' · B ' + tr('mortS') + ' ' : ' · ✈ ') + (PL.airT > 0 ? Math.ceil(PL.airT) + ' ' + tr('u_s') : PL.char && PL.char.fastSupport ? tr('readyM') : tr('ready')) : ''}${MISSION ? ' · N ' + (MISSION.bombCd > MISSION.t ? Math.ceil(MISSION.bombCd - MISSION.t) + ' ' + tr('u_s') : tr(PL.char && PL.char.fastSupport ? 'rocketsS' : PL.side === 'muj' ? 'bombs3M' : 'bombs3')) : ''}`;
      w += `<div class="slots">${WSLOT.map((s, i) => PL.weapons[s] ? `<span class="${s === PL.w ? 'on' : ''}">${i + 1} ${wName(s)}</span>` : '').join('')}<span class="${BN.on ? 'on' : ''}">8 ${tr('bnName')}</span><span class="${PL.eatT > 0 ? 'on' : ''}">9 ${tr('ration')} ${PL.food || 0}</span><span class="${SUP.open ? 'on' : ''}">Y ${tr('supKey')}</span></div>`;
      const vb = Math.round(PL.vis * 5); w += `<div class="slots">${tr('vis')}: <span class="on">${'▮'.repeat(vb)}</span>${'▯'.repeat(5 - vb)}</div>`;
    }
    if (w !== this._w) { $('weap').innerHTML = w; this._w = w; }
    // crosshair: hidden while aiming down the sights on foot
    $('cross').style.display = !V && PL.zoom && PL.w !== 'stinger' ? 'none' : 'block';
    { const h = battleHud(); if (h !== this._p) { $('pts').innerHTML = h; this._p = h; } }
    $('cross').style.setProperty('--g', (V ? 6 : 6 + PL.spread * 300) + 'px');
    // the Stinger lock box
    const L = $('lockBox');
    const lk = V && V.S.sam ? SAM_LOCK : V && V.cls === 'plane' ? 1 : 1.4;
    if (!V && PL.w === 'stinger' && PL.zoom || V && isAir(V) && (V.ammoA > 0 || V.ammoM > 0 || RAD.mine) || V && V.S.sam && V.ammoS > 0) {
      $('lockTxt').textContent = (PL.lockT > lk ? tr('lock') : tr('seek')) + radNote(V); $('lockTxt').className = PL.lockT > lk ? 'on' : '';
      if (PL.lockU && PL.lockU.alive) { const s = toScreen(unitCenter(PL.lockU, _v1)); if (s) { L.style.display = 'block'; L.style.left = s.x + 'px'; L.style.top = s.y + 'px'; L.className = PL.lockT > lk ? 'on' : ''; } else L.style.display = 'none'; } else L.style.display = 'none';
      $('lockTxt').style.display = 'block';
    } else { L.style.display = 'none'; $('lockTxt').style.display = 'none'; }
    // "E" prompt and the progress of a held action
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.2;
      let p = '';
      if (PL.ride) p = !PL.doorOpen ? 'E — ' + tr('openDoor') + ' · V — ' + tr('view') : (rideLow(PL.ride) ? 'E — ' + tr('jump') : 'E — ' + tr('jumpChute')) + ' · ' + tr('lmb') + ' — ' + tr('fireDoor');
      else if (!V && B.alive && !PL.onGround && (PL.chute && PL.chute.sky || loosePlane(10))) {   // falling next to the plane you climbed out of
        const lp = loosePlane(3000);
        p = (lp ? (lp.d < 10 ? 'E — ' + tr('boardPlane') : tr('planeAt') + ': ' + Math.round(lp.d) + ' ' + tr('u_m')) + ' · ' : '') + (PL.chute && PL.chute.open ? '' : tr('skyHint'));
      }
      else if (PL.armor) p = tr('armorHint');
      else if (!V && B.alive) { const n = nearestUse(), fl = !n || n.kind !== 'veh' ? nearLift() : null;
        if (fl && canLift(fl)) p = tr('veh_' + fl.type) + ': ' + ((fl.S.seats || 0) > 0 ? 'F — ' + tr('rideIn') + (fl.cls !== 'heli' ? ' · T — ' + tr('rideTop') : '') : 'F / T — ' + tr('rideTop'));
        else if (n) p =n.kind === 'veh' ? 'E — ' + tr('enter') + tr('veh_' + n.u.type) + (n.u.kit ? ' · F — ' + tr('kitFold') : '') + (canLift(n.u) ? (canRideIn(n.u) ? ' · F — ' + tr('rideIn') : '') + (n.u.cls !== 'heli' ? ' · T — ' + tr('rideTop') : '') : '') : n.kind === 'trap' ? 'E ' + tr('hold') + ' — ' + tr('clear') : 'E ' + tr('hold') + ' — ' + (n.label || ''); }
      else if (V && liftOn(V)) p = tr('liftFly');
      else if (V) p = (LZ.inside ? 'X — ' + tr('dropHere') + ' · ' : '') + 'E — ' + tr('out') + ' · ' + tr(V.cls === 'plane' ? (V.onGear ? 'cRoll' : V.S.recon ? 'cRecon' : 'cPlane') : V.S.hold ? 'cCargo' : V.cls === 'heli' ? 'cHeli' : V.S.arty ? 'cArty' : V.S.sam ? 'cSam' : V.S.hunt ? 'cHunt' : V.S.radar ? 'cAA' : 'cTank') + (V.S.fiber && !V.S.hunt ? ' · G ' + tr('fiberKey') : '') + (isAir(V) && !V.onGear ? ' · J ' + tr('ejKey') : '') + (V.cls === 'plane' && !V.onGear ? ' · L ' + tr('gearKey') + ' · Z ' + tr('brk') : '') + tr('callKeys') + (isAir(V) ? '' : ' · I ' + tr('heliKey')) + (V.m.wings ? ' · Y ' + tr('wingKey') : '') + towPrompt(V) + lightPrompt(V);
      $('prompt').textContent = supPrompt(p);
      updateObjectives();
    }
    if (PL.useT > 0 && PL.useWhat) { $('prog').style.display = 'block'; const T = PL.useWhat.kind === 'trap' ? 2.5 : PL.useWhat.time || 2; $('progBar').style.width = (100 * (1 - PL.useT / T)) + '%'; } else $('prog').style.display = 'none';
    drawCompass(); drawMap(); drawMarker(); aeroMark(); markWorld(); vehMarks();
  },
};
const _sv = V3();
function toScreen(p) { _sv.copy(p).project(camera); if (_sv.z > 1) return null; return { x: (_sv.x + 1) / 2 * innerWidth, y: (1 - _sv.y) / 2 * innerHeight, off: Math.abs(_sv.x) > 1 || Math.abs(_sv.y) > 1 }; }
function updateObjectives() {
  const M = MISSION; if (!M) return;
  const list = battleObjectives(M);
  const h = list.map(o => `<div class="${o.done ? 'ok' : ''}">${o.done ? '☑' : '☐'} ${o.text}${o.opt ? ' <i>*</i>' : ''}</div>`).join('');
  if (h !== HUD._o) { $('obj').innerHTML = `<h4>${Lx(M.def.name[M.side])}</h4>` + h; HUD._o = h; }
}
// heading of the camera, 0 = north (-z)
const heading = () => { const d = V3(0, 0, -1).applyQuaternion(camera.quaternion); return Math.atan2(-d.x, -d.z); };
function drawCompass() {
  const h = heading(), c = $('compass'), x = c.getContext('2d'), W = c.width; x.clearRect(0, 0, W, c.height);
  x.fillStyle = 'rgba(230,225,205,0.9)'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center';
  const names = GAME.lang === 'en' ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] : GAME.lang === 'uk' ? ['Пн', 'ПнСх', 'Сх', 'ПдСх', 'Пд', 'ПдЗх', 'Зх', 'ПнЗх'] : ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36; const d = wrapA(a + h); if (Math.abs(d) > 1.2) continue;
    const px = W / 2 + d / 1.2 * W / 2;
    if (i % 9 === 0) x.fillText(names[i / 9], px, 15); else { x.fillRect(px, i % 3 === 0 ? 8 : 12, 1, i % 3 === 0 ? 10 : 6); }
  }
  x.fillStyle = '#d9a441'; x.fillRect(W / 2 - 1, 18, 2, 8);
  const deg = ((-h * 180 / Math.PI) % 360 + 360) % 360; x.fillText(deg.toFixed(0) + '°', W / 2, 38);
}
let mapT = 0;
function drawMap() {
  const big = !!(KEY.KeyM || PL.artyMap && PL.veh && PL.veh.S.arty || PL.callMap && PL.veh || PL.evacMap);
  if (!big && (mapT = (mapT || 0) + 1) % 4) return;
  const c = big ? $('bigmap') : $('map'), x = c.getContext('2d'), S = c.width, R = S / 2, scale = big ? S / (WORLD.play * 2.1) : PL.veh && isAir(PL.veh) ? 0.08 : 0.3;   // px per metre
  $('bigmap').style.display = big ? 'block' : 'none';
  const P0 = PL.veh ? PL.veh.pos : PL.body.pos, P = big ? V3(0, 0, 0) : P0, h = big ? 0 : heading(), span = big ? WORLD.play * 1.1 : 900;
  x.clearRect(0, 0, S, S); x.save(); x.beginPath(); if (big) x.rect(0, 0, S, S); else x.arc(R, R, R - 1, 0, 7); x.clip();
  x.fillStyle = 'rgba(40,36,28,0.55)'; x.fillRect(0, 0, S, S);
  x.translate(R, R); x.rotate(h);
  drawMapWoods(x, P, scale); if (MAP.sea) seaDrawMap(x, P, scale, span);   // js/sea.js
  // the road and the river
  x.strokeStyle = 'rgba(200,185,150,0.7)'; x.lineWidth = 3; x.beginPath();
  for (let z = P.z - span; z < P.z + span; z += 20) { const px = (roadX(z) - P.x) * scale, pz = (z - P.z) * scale; z === P.z - span ? x.moveTo(px, pz) : x.lineTo(px, pz); } x.stroke();
  x.strokeStyle = 'rgba(90,130,150,0.6)'; x.lineWidth = 2; x.beginPath();
  for (let z = P.z - span; z < P.z + span; z += 20) { const px = (riverX(z) - P.x) * scale, pz = (z - P.z) * scale; z === P.z - span ? x.moveTo(px, pz) : x.lineTo(px, pz); } x.stroke();
  // places, and the capture points in the colour of their owner
  for (const q of Object.values(PLACES)) { x.strokeStyle = 'rgba(220,210,180,0.3)'; x.beginPath(); x.arc((q.x - P.x) * scale, (q.z - P.z) * scale, Math.max(3, q.r * scale), 0, 7); x.stroke(); }
  aeroDrawMap(x, P, scale);   // js/aero.js
  if (MISSION) for (const p of MISSION.pts) {
    const px = (p.x - P.x) * scale, pz = (p.z - P.z) * scale; x.fillStyle = p.owner === PL.side ? 'rgba(127,178,224,0.45)' : p.owner ? 'rgba(224,90,69,0.45)' : 'rgba(230,225,205,0.3)';
    x.beginPath(); x.arc(px, pz, Math.max(big ? 12 : 6, p.r * scale), 0, 7); x.fill(); x.save(); x.translate(px, pz); x.rotate(-h); x.fillStyle = '#fff'; x.font = 'bold ' + (big ? 16 : 11) + 'px sans-serif'; x.textAlign = 'center'; x.fillText(p.name, 0, 4); x.restore();
  }
  // units: friends always, enemies when spotted or close and visible
  for (const u of UNITS) {
    if (!u.alive || u.isPlayer || u === PL.veh) continue;
    const friend = u.side === PL.side;
    if (!friend) { u.spotT = Math.max(0, (u.spotT || 0) - 0.016); if (u.spotT <= 0 && u.pos.distanceTo(P0) > 35) continue; }
    const px = (u.pos.x - P.x) * scale, pz = (u.pos.z - P.z) * scale; if (px * px + pz * pz > R * R) continue;
    x.fillStyle = friend ? '#7fb2e0' : '#e05a45';
    if (u.kind === 'man') { x.beginPath(); x.arc(px, pz, 2.2, 0, 7); x.fill(); } else if (isAir(u)) { x.save(); x.translate(px, pz); x.rotate(-u.yaw); x.beginPath(); x.moveTo(0, -6); x.lineTo(4, 4); x.lineTo(-4, 4); x.fill(); x.restore(); } else x.fillRect(px - 3.5, pz - 3.5, 7, 7);
  }
  warDrawMap(x, P, scale, R, big); fdMap(x, P, scale, R, big);   // the big war's squads
  // the objective
  const mk = MISSION ? battleMarker(MISSION) : null;
  if (mk) { let px = (mk.x - P.x) * scale, pz = (mk.z - P.z) * scale; const l = Math.hypot(px, pz); if (l > R - 8) { px *= (R - 8) / l; pz *= (R - 8) / l; } x.fillStyle = '#f2c94c'; x.save(); x.translate(px, pz); x.rotate(Math.PI / 4); x.fillRect(-4, -4, 8, 8); x.restore(); }
  markDrawMap(x, P, scale, R, big, h);   // js/marks.js
  x.restore();
  if (big) { x.save(); x.translate(R + P0.x * scale, R + P0.z * scale); x.rotate(-heading()); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -8); x.lineTo(6, 6); x.lineTo(0, 3); x.lineTo(-6, 6); x.fill(); x.restore(); }
  else { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(R, R - 7); x.lineTo(R + 5, R + 5); x.lineTo(R, R + 2); x.lineTo(R - 5, R + 5); x.fill(); }
  const AV = PL.veh && PL.veh.S.arty ? PL.veh : null;
  if (big && AV) {   // artillery: the range, the target, the cursor
    const vx = R + AV.pos.x * scale, vz = R + AV.pos.z * scale;
    x.strokeStyle = 'rgba(242,201,76,0.7)'; x.lineWidth = 1.5; x.setLineDash([8, 6]); x.beginPath(); x.arc(vx, vz, AV.S.arty.range * scale, 0, 7); x.stroke(); x.setLineDash([]);
    const mark = (p, col, rr) => { const px = R + p.x * scale, pz = R + p.z * scale; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.arc(px, pz, rr, 0, 7); x.moveTo(px - rr - 5, pz); x.lineTo(px + rr + 5, pz); x.moveTo(px, pz - rr - 5); x.lineTo(px, pz + rr + 5); x.stroke(); };
    if (AV.salvoAt && AV.salvo > 0) mark(AV.salvoAt, 'rgba(255,120,60,0.9)', 6);
    if (PL.artyTgt) mark(PL.artyTgt, '#e05a45', Math.max(5, AV.S.arty.spread * scale));
    if (PL.artyMap && PL.mapCur) {
      const sc = scale, wx = (PL.mapCur.x - R) / sc, wz = (PL.mapCur.y - R) / sc, dd = Math.hypot(wx - AV.pos.x, wz - AV.pos.z), ok = dd <= AV.S.arty.range;
      x.strokeStyle = ok ? '#fff' : '#e05a45'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(PL.mapCur.x - 14, PL.mapCur.y); x.lineTo(PL.mapCur.x - 4, PL.mapCur.y); x.moveTo(PL.mapCur.x + 4, PL.mapCur.y); x.lineTo(PL.mapCur.x + 14, PL.mapCur.y); x.moveTo(PL.mapCur.x, PL.mapCur.y - 14); x.lineTo(PL.mapCur.x, PL.mapCur.y - 4); x.moveTo(PL.mapCur.x, PL.mapCur.y + 4); x.lineTo(PL.mapCur.x, PL.mapCur.y + 14); x.stroke();
      x.fillStyle = ok ? '#fff' : '#e05a45'; x.font = 'bold 13px sans-serif'; x.textAlign = 'left'; x.fillText(dd.toFixed(0) + ' ' + tr('u_m'), PL.mapCur.x + 10, PL.mapCur.y - 10);
      x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 0, S, 24); x.fillStyle = '#f2c94c'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText(tr('artyMapHint'), R, 16);
    }
  }
  if (big && PL.callMap && PL.veh && PL.mapCur) {   // calling bombers or an airstrike from a vehicle
    const c = PL.mapCur, bomb = PL.callMap === 'bomb', tow = PL.callMap === 'tow', wx = (c.x - R) / scale, wz = (c.y - R) / scale, dd = Math.hypot(wx - PL.veh.pos.x, wz - PL.veh.pos.z), ok = tow ? dd >= 100 && !evacWet(wx, wz) : !bomb || dd >= strikeMin();
    if (bomb) { x.strokeStyle = 'rgba(224,90,69,0.6)'; x.setLineDash([5, 5]); x.beginPath(); x.arc(R + PL.veh.pos.x * scale, R + PL.veh.pos.z * scale, Math.max(4, strikeMin() * scale), 0, 7); x.stroke(); x.setLineDash([]); }
    const rr = tow ? 7 : Math.max(6, (bomb ? 120 : 40) * scale);
    x.strokeStyle = ok ? '#fff' : '#e05a45'; x.lineWidth = 1.5; x.beginPath(); x.arc(c.x, c.y, rr, 0, 7); x.moveTo(c.x - rr - 8, c.y); x.lineTo(c.x + rr + 8, c.y); x.moveTo(c.x, c.y - rr - 8); x.lineTo(c.x, c.y + rr + 8); x.stroke();
    x.fillStyle = ok ? '#fff' : '#e05a45'; x.font = 'bold 13px sans-serif'; x.textAlign = 'left'; x.fillText(dd.toFixed(0) + ' ' + tr('u_m'), c.x + rr + 6, c.y - rr - 4);
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 0, S, 24); x.fillStyle = '#f2c94c'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText(tr(tow ? 'towMap' : bomb ? 'callMapB' : 'callMapA'), R, 16);
  }
  if (big && PL.evacMap && PL.mapCur && PL.body) {   // where the transport or the reinforcements should go
    const c = PL.mapCur, wx = (c.x - R) / scale, wz = (c.y - R) / scale, dd = Math.hypot(wx - PL.body.pos.x, wz - PL.body.pos.z), art = PL.evacMap === 'arty', ok = PL.evacMap === 'bomb' ? dd >= strikeMin() : art ? dd >= ARTY_MIN : dd >= (PL.evacMap === 'rein' || PL.evacMap === 'sup' ? 0 : 100) && !evacWet(wx, wz), rr = art ? Math.max(7, ARTY_SPREAD * scale) : 7;
    x.strokeStyle = ok ? '#7fe08a' : '#e05a45'; x.lineWidth = 2; x.beginPath(); x.arc(c.x, c.y, rr, 0, 7); x.moveTo(c.x - rr - 8, c.y); x.lineTo(c.x + rr + 8, c.y); x.moveTo(c.x, c.y - rr - 8); x.lineTo(c.x, c.y + rr + 8); x.stroke();
    x.fillStyle = ok ? '#fff' : '#e05a45'; x.font = 'bold 13px sans-serif'; x.textAlign = 'left'; x.fillText(dd.toFixed(0) + ' ' + tr('u_m'), c.x + rr + 6, c.y - rr - 4);
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 0, S, 24); x.fillStyle = '#f2c94c'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText(tr('emap_' + PL.evacMap), R, 16);
  }
  if (big) markDrawCursor(x, S, R);
  if (!big) { x.strokeStyle = 'rgba(230,225,205,0.5)'; x.lineWidth = 1.5; x.beginPath(); x.arc(R, R, R - 1, 0, 7); x.stroke(); }
}
function drawMarker() {
  const mk = MISSION ? battleMarker(MISSION) : null, el = $('marker');
  if (!mk) { el.style.display = 'none'; return; }
  const p = V3(mk.x, (mk.y || heightAt(mk.x, mk.z)) + 2, mk.z), s = toScreen(p);
  if (!s || s.off) { el.style.display = 'none'; return; }
  el.style.display = 'block'; el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
  el.lastChild.textContent = (LZ.p ? tr('lz') + ' · ' : '') + camera.position.distanceTo(p).toFixed(0) + ' ' + tr('u_m');
}

// ======================= MENUS =======================
function show(id) { for (const e of document.querySelectorAll('.screen')) e.style.display = e.id === id ? 'flex' : 'none'; $('hud').style.display = id ? 'none' : 'block'; }
function i18n() { for (const e of document.querySelectorAll('[data-t]')) e.textContent = tr(e.dataset.t); }
function mainMenu() {
  GAME.state = 'menu'; if (document.pointerLockElement) document.exitPointerLock();
  i18n(); show('mMain'); demoScene(); if (VIEW.root) VIEW.root.visible = false;
}
function missionMenu(side) {
  GAME.side = side; const box = $('mList'); box.innerHTML = '';
  $('mSide').textContent = tr(side === 'sov' ? 'sideSov' : 'sideMuj');
  const head = t => { const h = document.createElement('div'); h.className = 'sect'; h.textContent = t; box.appendChild(h); };
  for (const d of [...BATTLES, ...NUKE_BATTLES, ...WAR_BATTLES]) {
    if (d === NUKE_BATTLES[0]) head(tr('nkSect'));
    if (d === WAR_BATTLES[0]) head(tr('warSect'));
    const b = document.createElement('button'); b.className = 'mis' + (d.war ? ' war' : '');
    const brief = Lx(d.brief[side]), first = d.war ? brief.slice(Lx(d.nuke ? NK_PRE : WAR_PRE).length).split('. ')[0] : brief.split('. ')[0];
    b.innerHTML = `<b>${d.nuke ? '☢ ' : d.war ? '⚔ ' : ''}${Lx(d.name[side])}</b>${CFG.done[d.id + '_' + side] ? ' <span class="ok">✓ ' + tr('done') + '</span>' : ''}<small>${Lx(MAPS[d.map].name)}${d.war && !d.nuke ? ' · ' + tr('warTag') : ''}${d.nuke ? ' · ' + tr('nkTag') : ''} — ${first}.</small>`;
    b.onclick = () => briefing(d); box.appendChild(b);
  }
  show('mMis');
}
function dayPick(d) {   // how long a day lasts: only where day and night change, that is in the big war
  const el = $('bDay'), cur = DAY_LENS.includes(CFG.dayLen) ? CFG.dayLen : 20; el.style.display = d.war ? '' : 'none'; el.innerHTML = ''; if (!d.war) return;
  const t = document.createElement('div'); t.style.cssText = 'width:100%'; el.appendChild(t);
  t.textContent = Lx({ ru: 'Длина суток, минут (половина день, половина ночь)', uk: 'Довжина доби, хвилин (половина день, половина ніч)', en: 'Length of a day, minutes (half day, half night)' });
  for (const n of DAY_LENS) { const b = document.createElement('button'); b.textContent = n; b.style.cssText = 'min-width:90px' + (n === cur ? ';outline:2px solid #f2c94c;color:#f2c94c' : ';opacity:.7'); b.onclick = () => { CFG.dayLen = n; saveCfg(); dayPick(d); }; el.appendChild(b); }
}
function briefing(d) {
  GAME.mission = d; const side = GAME.side;
  $('bName').textContent = Lx(d.name[side]); $('bText').textContent = Lx(d.brief[side]); $('bHelp').textContent = tr('help') + ', ' + tr('help2');
  dayPick(d); show('mBrief');
}
// ---- the loadout screen: before the battle and after every death ----
function curLoad() {
  const side = GAME.side, L = CFG.load[side] = CFG.load[side] || {}, C = CHARS[side];
  if (!C.find(c => c.id === L.char)) L.char = C[0].id;
  const ch = C.find(c => c.id === L.char);
  if (!CAMO_CHOICE[side].includes(L.camo)) L.camo = CAMO_CHOICE[side][0];
  if (!PRI_CHOICE[side].includes(L.pri)) L.pri = ch.pri;
  if (!SEC_CHOICE.includes(L.sec) || L.sec === 'mask' && GAME.mission && !GAME.mission.nuke) L.sec = ch.sec;
  if (!SIGHTS[L.sight]) L.sight = L.pri === 'svd' ? 'iron' : 'iron';
  if (!VEH_CHOICE[side].includes(L.veh)) L.veh = 'foot';
  return L;
}
// death: the battle goes on, the player picks their own surviving machine or a new loadout
const ownVehOK = () => { const v = PL.ownVeh; return !!(v && v.alive && UNITS.includes(v) && !(v.crew && !v.player && v.ai && v.ai.driver)); };
function openRespawn() { GAME.respOwn = ownVehOK(); openLoadout(true); }
function respawnOwn(l) {
  const v = PL.ownVeh, sp = v.speed, vel = v.vel.clone();
  spawnPlayer(MISSION.side, v.pos.x + 3, v.pos.z + 3, v.yaw, l);
  enterVeh(v); if (isAir(v) && v.pos.y - heightAt(v.pos.x, v.pos.z) > 3) { v.speed = sp; v.vel.copy(vel); }
}
function openLoadout(respawn, fromPause = false) {
  GAME.loadRespawn = respawn; GAME.loadFromPause = fromPause;
  if (respawn && !fromPause) { GAME.state = 'respawn'; if (document.pointerLockElement) document.exitPointerLock(); }
  $('lTitle').textContent = tr(respawn && !fromPause ? 'respawn' : 'loadout');
  $('lGo').textContent = tr(fromPause ? 'resume' : respawn ? 'toRespawn' : 'toBattle');
  $('lMenu').textContent = tr(respawn && !fromPause ? 'toMenu' : 'back');
  renderLoadout(); show('mLoad');
}
function optBtn(box, html, on, click, dis) { const b = document.createElement('button'); b.innerHTML = html; if (on) b.classList.add('on'); if (dis) b.disabled = true; b.onclick = click; box.appendChild(b); return b; }
function renderLoadout() {
  nkLoadout();
  const side = GAME.side, L = curLoad(), d = GAME.mission, biome = MAPS[d.map].biome;
  const cb = $('lChar'); cb.innerHTML = '';
  for (const c of CHARS[side]) optBtn(cb, `<b>${Lx(c.name)}</b><small>${Lx(c.desc)}</small>`, c.id === L.char, () => {
    L.char = c.id; L.pri = c.pri; L.sec = c.sec;
    if (c.veh && VEH_CHOICE[side].includes(c.veh)) L.veh = c.veh; else if (!c.veh) L.veh = 'foot';
    renderLoadout();
  });
  const kb = $('lCamo'); kb.innerHTML = '';
  for (const id of CAMO_CHOICE[side]) { const b = optBtn(kb, `<i class="sw"></i>${Lx(CAMO[id].name)}`, id === L.camo, () => { L.camo = id; renderLoadout(); }); b.querySelector('.sw').style.backgroundImage = `url(${camoCanvas(id).toDataURL()})`; }
  const m = camoMatch(L.camo, biome);
  $('lCamoInfo').innerHTML = `${tr('camoFit')} «${Lx(MAPS[d.map].name)}»: <b class="${m > 0.75 ? 'good' : m > 0.5 ? 'mid' : 'bad'}">${tr(m > 0.75 ? 'fitGood' : m > 0.5 ? 'fitMid' : 'fitBad')}</b>` + coldInfo(L.camo, d);
  const pb = $('lPri'); pb.innerHTML = '';
  for (const id of PRI_CHOICE[side]) optBtn(pb, enText(WSPEC[id].name), id === L.pri, () => { L.pri = id; renderLoadout(); });
  const sb = $('lSec'); sb.innerHTML = '';
  for (const id of SEC_CHOICE) if (id !== 'mask' || d.nuke) optBtn(sb, id === 'stinger' ? (side === 'sov' ? enText('ПЗРК «Стрела-2М»') : tr('manpads') + ' ' + tr('w_stinger')) : tr('sec_' + id + (side === 'muj' && (id === 'rpg' || id === 'atgm' || id === 'fmortar' || id === 'fmg') ? 'M' : '')), id === L.sec, () => { L.sec = id; renderLoadout(); });
  const gb = $('lSight'); gb.innerHTML = '';
  for (const id of Object.keys(SIGHTS)) optBtn(gb, sightName(id, side), id === L.sight, () => { L.sight = id; renderLoadout(); });
  const vb = $('lVeh'); vb.innerHTML = '';
  const own = GAME.loadRespawn && !GAME.loadFromPause && ownVehOK();
  if (own) optBtn(vb, '★ ' + tr('ownVeh') + ': ' + tr('veh_' + PL.ownVeh.type) + ` <small>${(PL.ownVeh.hp / PL.ownVeh.maxHp * 100 || 0).toFixed(0)}%</small>`, GAME.respOwn, () => { GAME.respOwn = true; renderLoadout(); });
  else GAME.respOwn = false;
  for (const id of VEH_CHOICE[side]) {
    const wait = MISSION && MISSION.vcd[id] > MISSION.t ? Math.ceil(MISSION.vcd[id] - MISSION.t) : 0;
    optBtn(vb, (id === 'foot' ? tr('foot') : (d.nuke && NK_PLANES.includes(id) ? '☢ ' : '') + tr('veh_' + id)) + (wait ? ` <small>${tr('vehWait')} ${wait} ${tr('u_s')}</small>` : ''), id === L.veh && !GAME.respOwn, () => { L.veh = id; GAME.respOwn = false; renderLoadout(); }, wait > 0);
  }
  const seats = VSPEC[L.veh] && VSPEC[L.veh].seats, rb = $('lRole'); rb.innerHTML = ''; $('lRoleL').style.display = seats ? 'block' : 'none';
  const sn = !!SN.type[L.veh]; if (!seats || !sn && (L.role === 'drives' || L.role === 'snipe')) L.role = 'drive'; L.role = L.role || 'drive';
  if (seats) for (const r of sn ? ['drive', 'drives', 'ride', 'snipe'] : ['drive', 'ride']) optBtn(rb, sn ? Lx(SN.role[r]) : tr(r === 'drive' ? 'roleDrive' : 'roleRide'), L.role === r, () => { L.role = r; renderLoadout(); });
  const ride = L.role === 'ride' || L.role === 'snipe';
  const jet = VSPEC[L.veh] && VSPEC[L.veh].cls === 'plane' && !ride, fb = $('lStart'); fb.innerHTML = ''; $('lStartL').style.display = jet ? 'block' : 'none';
  if (jet) for (const r of ['field', 'air']) optBtn(fb, tr(r === 'field' ? 'stField' : 'stAir'), (L.start || 'field') === r, () => { L.start = r; renderLoadout(); });
  const ab = $('lArm'); ab.innerHTML = ''; $('lArmL').style.display = ARMS[L.veh] && !ride ? 'block' : 'none';
  L.arm = L.arm || {};
  if (ARMS[L.veh] && !ride) { if (!ARMS[L.veh].find(x => x.id === L.arm[L.veh])) L.arm[L.veh] = ARMS[L.veh][0].id; for (const A of ARMS[L.veh]) optBtn(ab, Lx(A.name), A.id === L.arm[L.veh], () => { L.arm[L.veh] = A.id; renderLoadout(); }); }
}
function confirmLoadout() {
  const L = curLoad(); saveCfg();
  if (GAME.loadFromPause) { resumeGame(); return; }   // the new loadout is used from the next life
  if (GAME.loadRespawn) {
    if (!MISSION || MISSION.ended) return;
    const l = Object.assign({}, L);
    if (GAME.respOwn && ownVehOK()) { respawnOwn(l); GAME.state = 'play'; HUD._o = HUD._w = HUD._p = null; show(null); lockMouse(); return; } if (!vehReady(l.veh) && l.role !== 'ride' && l.role !== 'snipe') l.veh = 'foot';
    spawnPlayerBattle(l); GAME.state = 'play'; HUD._o = HUD._w = HUD._p = null; show(null); lockMouse(); return;
  }
  startGame();
}
function loadoutBack() {
  if (GAME.loadFromPause) show('mPause');
  else if (GAME.loadRespawn) mainMenu();
  else briefing(GAME.mission);
}
function startGame() {
  initAudio(); const d = GAME.mission, L = Object.assign({}, curLoad());
  $('loading').style.display = 'flex'; $('loading').textContent = tr(d.war ? 'loadBig' : 'load');
  setTimeout(() => {
    buildMap(d.map);
    startMission(d, GAME.side, L); GAME.state = 'play'; GAME.t = 0; HUD._o = HUD._w = HUD._p = null; $('feed').innerHTML = ''; $('obj').innerHTML = '';
    $('loading').style.display = 'none';
    show(null); lockMouse(); HUD.radio(Lx(d.name[GAME.side]) + ' — ' + Lx(d.brief[GAME.side]).split('. ')[0] + '.');
  }, 30);
}
// while the player chooses the next life, the camera circles over the fight
function specCam(dt) {
  const M = MISSION; if (!M) return;
  const p = M.pts.find(q => q.contested) || battleMarker(M) || M.pts[0];
  GAME.specA = (GAME.specA || 0) + dt * 0.08;
  const cx = p.x + Math.cos(GAME.specA) * 220, cz = p.z + Math.sin(GAME.specA) * 220;
  camera.fov = 60; camera.updateProjectionMatrix(); camera.rotation.z = 0;
  camera.position.set(cx, Math.max(heightAt(cx, cz), heightAt(p.x, p.z)) + 110, cz); camera.lookAt(p.x, heightAt(p.x, p.z), p.z);
}
function pauseGame() {
  if (GAME.state !== 'play') return;
  GAME.state = 'pause'; if (AU.master) AU.master.gain.setTargetAtTime(0.15, anow(), 0.05);
  MOUSE.l = MOUSE.r = false; for (const k in KEY) KEY[k] = false;
  show('mPause'); $('pObj').innerHTML = $('obj').innerHTML;
}
function resumeGame() { GAME.state = 'play'; show(null); lockMouse(); }
function endMission(win, why) {
  if (GAME.state !== 'play' && GAME.state !== 'pause' && GAME.state !== 'respawn') return;
  GAME.state = 'end'; if (document.pointerLockElement) document.exitPointerLock();
  if (win) { CFG.done[MISSION.def.id + '_' + MISSION.side] = true; saveCfg(); }
  $('eTitle').textContent = tr(win ? 'win' : 'lose'); $('eTitle').className = win ? 'win' : 'lose';
  $('eWhy').textContent = win ? '' : why || '';
  const t = MISSION.t; $('eStats').textContent = `${tr('time')}: ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} · ${tr('kills')}: ${GAME.kills || 0} · ${tr('tickets')}: ${tr('sideSovS')} ${Math.ceil(MISSION.tickets.sov)} / ${tr('sideMujS')} ${Math.ceil(MISSION.tickets.muj)}`;
  show('mEnd');
  if (AU.master) AU.master.gain.setTargetAtTime(0.3, anow(), 0.3);
}
function settingsMenu(from) {
  HUD._from = from;
  $('sSens').value = CFG.sens; $('sSensV').textContent = CFG.sens.toFixed(2); $('sVol').value = CFG.vol; $('sVolV').textContent = Math.round(CFG.vol * 100) + '%';
  $('sView').value = CFG.view; $('sViewV').textContent = $('sView').value; grUI();
  for (const [id, key] of [['sGfx', 'gfx'], ['sDiff', 'diff'], ['sMode', 'mode'], ['sLang', 'lang'], ['sStereo', 'stereo'], ['sCh', 'cheat'], ['sChN', 'cheatNet']]) for (const b of $(id).children) b.classList.toggle('on', b.dataset.v === CFG[key]);
  show('mSet');
}
// a slow flight over the gorge behind the menu, with a convoy and helicopters
function demoScene() {
  clearWorld(); MISSION = null;
  makeConvoy(['btr', 'zil', 'fuel', 'zil', 'bmp'], 'sov', 300, -800, 26, 0.5);
  for (let k = 0; k < 2; k++) { const h = addVeh('mi24', 'sov', roadX(100) + k * 40, 100 + k * 30, 0, { alt: 70 + k * 15 }); h.ai.center = V3(roadX(-50), 0, -50); h.ai.ang = k * 2; }
  GAME.demoT = 0; GAME.demoBomb = false;
}
function demoCam(dt) {
  GAME.demoT += dt; const t = GAME.demoT * 0.03, z = 260 - (GAME.demoT * 4) % 900;
  const lead = UNITS.find(u => u.type === 'btr' && u.alive), fz = lead ? lead.pos.z : z;
  const cx = roadX(fz) + Math.sin(t) * 90, cz = fz + 60 + Math.cos(t) * 40, cy = heightAt(cx, cz) + 35;
  camera.position.set(cx, Math.max(cy, heightAt(roadX(fz), fz) + 30), cz);
  camera.lookAt(roadX(fz - 30), heightAt(roadX(fz - 30), fz - 30) + 2, fz - 30);
  if (lead && lead.pos.z < -700) demoScene();
  if (!GAME.demoBomb && GAME.demoT > 25 && lead) { GAME.demoBomb = true; const q = slopeSpot(lead.pos.z - 260, 1, 60); callBombers(q, 'sov'); }
}

// ======================= WIRING =======================
onKey = code => {
  if (code === 'F3') { const f = $('fps'); f.style.display = f.style.display === 'block' ? 'none' : 'block'; }
  if (GAME.state === 'play') playerKey(code);
  // a browser frees the mouse on Esc by itself; a desktop window may pass the key on instead, so free it here and the game pauses
  if (code === 'Escape' && document.pointerLockElement) document.exitPointerLock();
  else if (GAME.state === 'menu' && $('mMis').style.display === 'flex' && /^(ArrowUp|ArrowDown|PageUp|PageDown|KeyW|KeyS)$/.test(code)) {
    const l = $('mList'), step = /Page/.test(code) ? l.clientHeight * 0.9 : 90; l.scrollTop += /Up|KeyW/.test(code) ? -step : step;
  }
  else if (code === 'Escape' && GAME.state === 'menu') { if ($('mMis').style.display === 'flex') show('mMain'); else if ($('mBrief').style.display === 'flex') missionMenu(GAME.side); }
};
// the wheel scrolls the mission list wherever the cursor is
addEventListener('wheel', e => {
  const l = $('mList');
  if (GAME.state === 'menu' && $('mMis').style.display === 'flex' && !(e.target instanceof Node && l.contains(e.target))) l.scrollTop += e.deltaY;
}, { passive: true });
function bindUI() {
  $('bSov').onclick = () => missionMenu('sov'); $('bMuj').onclick = () => missionMenu('muj');
  $('bSet').onclick = () => settingsMenu('mMain'); $('pSet').onclick = () => settingsMenu('mPause');
  for (const b of document.querySelectorAll('.back')) b.onclick = () => b.dataset.to === 'mis' ? missionMenu(GAME.side) : show('mMain');
  $('bGo').onclick = () => openLoadout(false); $('lGo').onclick = confirmLoadout; $('lMenu').onclick = loadoutBack;
  $('pResume').onclick = resumeGame; $('pRestart').onclick = () => { GAME.state = 'menu'; startGame(); }; $('pLoad').onclick = () => openLoadout(true, true); $('pMenu').onclick = mainMenu;
  $('eRetry').onclick = () => { GAME.state = 'menu'; startGame(); }; $('eMenu').onclick = () => { mainMenu(); missionMenu(GAME.side); }; $('eMain').onclick = mainMenu;
  $('sBack').onclick = () => { saveCfg(); applyCfg(); i18n(); show(HUD._from); if (HUD._from === 'mPause') $('pObj').innerHTML = $('obj').innerHTML; };
  $('sVol').oninput = e => { CFG.vol = +e.target.value; $('sVolV').textContent = Math.round(CFG.vol * 100) + '%'; if (AU.out) AU.out.gain.value = CFG.vol; };
  $('sView').oninput = e => { CFG.view = +e.target.value; $('sViewV').textContent = CFG.view; };
  $('sSens').oninput = e => { CFG.sens = +e.target.value; $('sSensV').textContent = CFG.sens.toFixed(2); };
  for (const [id, key] of [['sGfx', 'gfx'], ['sDiff', 'diff'], ['sMode', 'mode'], ['sLang', 'lang'], ['sStereo', 'stereo'], ['sCh', 'cheat'], ['sChN', 'cheatNet']]) for (const b of $(id).children) b.onclick = () => { CFG[key] = b.dataset.v; for (const c of $(id).children) c.classList.toggle('on', c === b); if (key === 'lang') { GAME.lang = CFG.lang; i18n(); } };
  addEventListener('contextmenu', e => e.preventDefault());
  // the desktop (exe) build: a button to quit the game, in the main menu and the pause menu
  if (window.desktop) { for (const id of ['bQuit', 'pQuit', 'eQuit']) { $(id).style.display = ''; $(id).onclick = () => window.desktop.quit(); } }
  // a click on the game while playing takes the mouse back if it was lost
  renderer.domElement.addEventListener('click', () => { if (GAME.state === 'play' && !locked) lockMouse(); });
}

// ======================= LOOP =======================
let last = performance.now(), fpsN = 0, fpsT = 0;
// dynamic resolution: when the frame rate sags the picture is rendered smaller, and back up when there is room
const RES = { base: 1, k: 1, t: 0, n: 0 };
function autoRes(dt) {
  if (CFG.autoRes === false || GAME.state !== 'play') return;
  RES.t += dt; RES.n++; if (RES.t < 2) return;
  const fps = RES.n / RES.t; RES.t = RES.n = 0;
  // down at the second slow measurement (one explosion is no reason: changing the size stops the picture for a moment), up only after a calm time
  RES.lo = fps < 40 ? (RES.lo || 0) + 1 : 0; RES.hi = fps > 57 ? (RES.hi || 0) + 1 : 0;
  const k = RES.lo >= 2 ? Math.max(0.5, RES.k - (fps < 25 ? 0.2 : 0.1)) : RES.hi >= 4 ? Math.min(1, RES.k + 0.1) : RES.k; if (RES.lo >= 2) RES.lo = 0; if (RES.hi >= 4) RES.hi = 0;
  if (k !== RES.k) { RES.k = k; renderer.setPixelRatio(RES.base * k); renderer.setSize(innerWidth, innerHeight); }
}
// the battle itself: one part that fails does not stop the others (guard.js)
function battleStep(dt) {
  guard('units', () => updateUnits(dt)); try { updateProjectiles(dt); } catch (e) { guardProj(e); } guard('fx', () => updateFx(dt)); guard('sound', () => updateSonic(dt));
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt0 = Math.max(0, (now - last) / 1000); let dt = Math.min(0.05, dt0); last = now;
  fpsN++; fpsT += dt0; if (fpsT > 0.5) { $('fps').textContent = (fpsN / fpsT).toFixed(0) + ' FPS' + (typeof GPU !== 'undefined' ? ' · ' + GPU.name : '') + (GRD.n ? ' · ' + GRD.n + ' err · ' + GRD.last : ''); fpsN = fpsT = 0; }
  if (CHEAT.slow && GAME.state === 'play') dt *= 0.35;
  const netRun = MP.on && GAME.state === 'pause';
  if (GAME.state === 'play' || GAME.state === 'end' || netRun) {
    GAME.t += dt;
    guard('player', () => updatePlayer(dt)); battleStep(dt);
    if (GAME.state === 'play' || netRun) guard('mission', () => updateMission(dt));
    if (GAME.state === 'play') guard('hud', () => HUD.update(dt));
  } else if (GAME.state === 'respawn') {
    // the battle goes on while the player chooses the next loadout
    GAME.t += dt; battleStep(dt); guard('mission', () => updateMission(dt)); guard('camera', () => { specCam(dt); followSun(camera.position); followSun(PL.veh ? PL.veh.pos : PL.body ? PL.body.pos : camera.position); });
  } else if (GAME.state === 'menu') {
    battleStep(dt); guard('camera', () => { demoCam(dt); followSun(camera.position); });
  }
  if (MP.on && typeof netTick === 'function') guard('net', () => netTick(dt));
  guard('radio', () => RADIO.update(dt)); guard('grass', () => updateGrass(dt, camera.position)); guard('sky', () => updateAtmo(dt)); guard('war', () => warFrame(dt)); guard('lamps', () => updateLamps(dt)); guard('evac', () => evacUpdate(dt));
  guard('arty', () => artyUpdate(dt)); guard('supply', () => supUpdate(dt)); guard('lights', () => lightsUpdate(dt)); guard('res', () => autoRes(dt)); guardDraw(dt);
}
function boot() {
  buildMap('pass');
  for (const m of [...Object.values(M), ...Object.values(MAT), DEB.mesh.material, wireMat]) linMat(m);
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(linMat); });
  applyCfg(); bindUI(); i18n();
  $('loading').style.display = 'none';
  mainMenu(); requestAnimationFrame(frame);
}
boot();
