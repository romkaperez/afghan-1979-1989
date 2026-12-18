// English: the interface strings (by key) and every other Russian text (by its Russian original)
const STR_EN = {
  bandaging: "First aid…", bandaged: "Patched up — full health", grenadeOut: "Grenade!", noAir: "No air support", airWait: "Air support in ", airNoPoint: "No point in sight — aim at the ground",
  airCalled: "Target marked with smoke. Wait for the «Rooks»", airIn: "«Rooks» on the attack run, going in!", in: "In vehicle: ", tooHigh: "Too high — land first", reloading: "Reloading…",
  leaveArea: "You are leaving the area of operations!", minePlaced: "Mine placed", wirePlaced: "Tripwire set", useStop: "Interrupted", trapCleared: "Trap cleared", missileWarn: "MISSILE LAUNCH! FLARES — F",
  veh_t62: "T-62 tank", veh_bmp: "BMP-1", veh_btr: "BTR-70", veh_zil: "ZIL-131", veh_fuel: "fuel truck", veh_uaz: "UAZ-469", veh_mi24: "Mi-24", veh_mi8: "Mi-8 (troops)", veh_su25: "Su-25",
  veh_mig21: "MiG-21", veh_dshk: "DShK", veh_depot: "depot", w_ak: "AKM", w_akS: "AK-74", w_rpg: "RPG-7", w_stinger: "«Stinger»", w_tm62: "TM-62 mine",
  veh_grad: "BM-21 «Grad» (Katyusha)", veh_mlrs: "M270 MLRS rocket launcher", veh_podnos: "2B14 «Podnos» mortar", veh_m29: "M29 mortar",
  cArty: "M — map sight · Mouse — aim · LMB — fire · RMB — optics · V camera", artyMapHint: "Mouse — point · LMB — fire · RMB — clear target · M — close", artyTgtOff: "Target cleared — aim with the camera",
  callMapB: "BOMBERS: mouse — point · LMB — call · RMB / N — cancel", callMapA: "AIRSTRIKE: mouse — point · LMB — call · RMB / B — cancel",
  artyDist: "Range", artyMax: "max", artyFiring: "salvo!", artyReady: "ready to fire", artyFar: "Too far or no ground in sight", ejKey: "eject", ejected: "Ejected! The canopy opens by itself (Space — sooner)", climbOut: "You climbed out! The plane flies on by itself. Catch it and press E", boardPlane: "climb into the plane", skyHint: "W/A/S/D — fly · Ctrl — dive · Space — parachute", planeAt: "plane", wingLost: "Wing lost!", tipLost: "Wing tip shot off — pulling to the side", tailDmg: "Tail damaged — controls are soft", tailLost: "Tail lost!", engFire: "Engine fire!", engOut: "Engine failed — thrust down", fireOut: "Fire is out", stall: "STALL! Nose down and full throttle", lowSpeed: "Low speed!", rideIn: "ride inside", rideTop: "ride on the armour", armorHint: "On the armour · shoot as usual · E or Space — jump off", onArmor: "Up on the armour! Hold on. E — jump off", offArmor: "Jumped off the armour", inTroop: "You are in the troop compartment. E — open the hatch, E again — jump out", noDriver: "No crew — take the wheel yourself (E)", noSeats: "No seats inside — climb on the armour (T)",
  net: "Multiplayer", netHost: "Host a game", netJoinSov: "Join as USSR", netJoinMuj: "Join as Mujahideen", netCodeP: "CODE", netLoading: "Connecting to the network…", netCode: "Game code:",
  netHostHint: "Give the code to a friend. Now pick a side and a battle — your friend will join it.", netConnecting: "Connecting to the game…", netWait: "Connected! Waiting for the host to start the battle…",
  netErr: "Network error:", netNoGame: "no game with this code", netNoCode: "Enter the game code", netJoined: "Another player joined the battle", netLeft: "A player left the battle", netLost: "Lost connection to the host", netOr: "or join a friend:",
  sightL: "Sight", micNo: "No microphone access — allow it in the browser", voxMe: "📻 Transmitting…", voxAlly: "📻 Ally on the radio",
  veh_mig25: "MiG-25 (interceptor)", veh_f14: "F-14 «Tomcat» (interceptor)", sonic: "Sound barrier broken!", veh_mig23: "MiG-23 (swing wing)",
  wing0: "Wings: automatic by speed", wing1: "Wings spread (20°) — better turning", wing2: "Wings swept (68°) — more speed", wingL: "wings", wingAuto: "auto", wingKey: "wing sweep",
  artyGo: "Fire!", fiberGo: "Missile away! Mouse — guide, LMB or G — detonate", fiberNone: "No fiber-optic missiles left", fiberAmmo: "fiber-optic ATGM", fiberKey: "fiber-optic missile",
  fiberHud: "FIBER-OPTIC · %d km · altitude %h m · missiles left: %n", fiberLeft: "the spool lasts %s s more · LMB / G — detonate",
  w_rpgM: "«Carl Gustaf»", w_tm62M: "M15 mine", sec_rpgM: "«Carl Gustaf» M2", veh_m60: "M60A1 tank", veh_mig15: "MiG-15", veh_f86: "F-86 «Sabre»", veh_m113: "M113 (APC)",
  veh_tech: "technical with a machine gun", veh_jeep: "M151 jeep", veh_m2: "M2 machine gun", veh_vulcan: "M167 «Vulcan»", w_wire: "tripwire",
  play: "Play", sideSov: "Soviet Army", sideMuj: "Mujahideen", sideSovT: "40th Army: motor rifles, paratroopers, tanks, «Crocodiles», «Rooks» and MiGs.",
  sideMujT: "Mujahideen: M60 tanks, M113s, «Vulcans», «Stingers», «Phantoms» and «Cobras».", settings: "Settings", back: "Back", toBattle: "To battle", resume: "Resume", restart: "Restart", toMenu: "Main menu", quitGame: "Quit game",
  missions: "Missions", win: "MISSION ACCOMPLISHED", lose: "MISSION FAILED", pause: "Paused", sens: "Mouse sensitivity", gfx: "Graphics", gLow: "low", gMid: "medium", gHigh: "high",
  diff: "Difficulty", dEasy: "recruit", dNorm: "soldier", dHard: "veteran", lang: "Language", time: "Time", kills: "Destroyed", done: "completed", controls: "Controls",
  killed: "Destroyed: ", dead: "killed", sov: "shuravi", muj: "dukh", hold: "(hold)", enter: "get in: ", clear: "clear the trap", hp: "Health", air: "Air support", ready: "ready",
  alt: "Altitude", spd: "Speed", flares: "Flares", rockets: "Rockets", bombs: "Bombs", lock: "LOCK", seek: "searching…", credits: "Textures: Poly Haven (CC0). Models, sound and code are procedural.",
  help: "WASD — move, Shift — run, Space — jump, C — crouch, Z — prone, LMB — fire, RMB — aim, R — reload, 1–5 — weapons (2 — RPG: LMB to launch; 3 — MANPADS: hold RMB until the lock tone, then LMB), G — grenade, H — first aid kit, E — get in/out, B — attack aircraft, N — carpet bombing, Esc — pause",
  load: "Loading…", veh_tu22: "Tu-22M3 bomber", troopsOut: "Troops, dismount!", seat: "Seat", roleDrive: "Driver — you drive and shoot", roleRide: "Trooper — ride for 30 s, then jump out yourself",
  cineTxt: "AIRBORNE · landing in % s", cineSkip: "Space — skip", jump: "jump", waitLand: "Wait for the landing…", jumped: "Follow me! Into battle!", openDoor: "open the door", lz: "Landing zone",
  veh_f4: "F-4 «Phantom»", veh_il76: "Il-76 (paratroopers)", veh_c141: "C-141 «Starlifter» (paratroopers)", veh_b52: "B-52 bomber", veh_c130: "C-130 «Hercules» (paratroopers)", veh_ah1: "AH-1 «Cobra»", veh_uh1: "UH-1 «Huey» (troops)",
  bombs3M: "B-52", airCalledM: "Target marked with smoke. Wait for the «Phantoms»", airInM: "«Phantoms» on the attack run!", bombCalledM: "Square marked. Three B-52s inbound, carpet in half a minute — everyone take cover!",
  ourBombersM: "Our B-52s are heading for point % — stay clear!", mortS: "mortar", rocketsS: "rockets", mortCalled: "Target marked with smoke. The mortar is ranging in", mortIn: "Mortar, fire on the smoke!",
  rocketsCalled: "Rockets away — get away from the smoke!", ourRockets: "The brothers fired a rocket salvo at point %", enemyRockets: "The dukhs are firing rockets at point %!", rocketsWarn: "INCOMING!",
  vol: "Volume", veh_an12: "An-12 (paratroopers)", ourDrop: "Our An-12 with paratroopers is heading for point %", enemyDrop: "Enemy paratroopers over point %!", arrivedAir: "Green light! Over the point — go! Press E!",
  lzHereAir: "Over the point! X — drop the troops", tooLowJump: "Too low for parachutes — climb above 60 m", paraOut: "Troops away!", jumpChute: "jump with a parachute", fireDoor: "fire from the door",
  chuteJump: "Go! The canopy opens by itself (or Space)", landed: "Landed! Into battle!", lzSet: "Landing zone near point % — yellow smoke. Deliver the troops!", lzHere: "Landing zone! Stop and press X",
  lzHereHeli: "Landing zone! Land and press X", lzDone: "Troops delivered to the point, well done!", dropHere: "drop the troops", doorOpen: "Door open!", view: "view", arrived: "We're here! Open the door — E",
  noTroops: "No troops aboard", ourBombers: "Our Tu-22s are heading for point % — stay clear!", enemyBombers: "Enemy bombers over point %!", bombersWarn: "BOMBERS!", arms: "Armament", ammoG: "ATGM/Kh-25", sel: "Selected",
  cPlane: "Mouse — heading · W/S throttle · Shift afterburner · A/D roll · LMB cannon · RMB selected (1–5) · R rockets · Space bombs (guided ones go for the mark: the ground under the crosshair or an enemy ahead) · T Kh-25 · Q R-60 · G cruise missile · F flares · C look around",
  cHeli: "Mouse — heading · W/S/A/D · Space/Ctrl altitude · LMB machine gun · RMB selected (1–4) · R rockets · T ATGM · X troops · F flares",
  cTank: "Mouse — turret · LMB main gun · Space machine gun · RMB sight · X troops · V camera", veh_zu23: "ZU-23-2", foot: "On foot", ownVeh: "Your vehicle", loadout: "Loadout", char: "Character", camo: "Camouflage",
  wPri: "Primary weapon", wSec: "Secondary", vehSel: "Vehicle", sec_rpg: "RPG-7", sec_stinger: "MANPADS", sec_mines: "Mines and tripwires", sec_none: "None (+3 grenades)",
  respawn: "You died — back into battle", toRespawn: "To battle", camoFit: "Camouflage on this map", fitGood: "excellent", fitMid: "average", fitBad: "poor", vehWait: "in",
  ptTaken: "Point % is ours!", ptLost: "We lost point %!", enemyBroken: "The enemy is broken — their reserves are gone!", weBroken: "Our reserves are exhausted.", sideSovS: "USSR", sideMujS: "Mujahideen",
  point: "Point", fight: "contested", holdPts: "Capture and hold the points", vis: "Visibility", aam: "R-60", cm: "Cruise", kab: "Guided bombs", cmGo: "Cruise missile away — the laser holds the target, keep it in sight", kabLock: "Guided bomb away — laser on target, the bomb follows it", projDown: "Shot down in the air!", kabGo: "Guided bomb away — the laser follows the crosshair, put it on a target", kabNone: "No target: the guided bomb falls like a plain one",
  help2: "Q — air-to-air missile (keep the target in the sight), M — map, K — radio (multiplayer, hold)", tickets: "Reserves", noBomb: "No bombers", bombClose: "Too close to us — it must be over 150 m away",
  bombCalled: "«Birch», square marked. Three Tu-22s inbound, carpet in half a minute — everyone take cover!", bombs3: "Tu-22",
  title: "AFGHAN", mode: "Mode", mArc: "arcade", mReal: "realistic (first person only, no kill messages)", u_kmh: "km/h", u_m: "m", u_s: "s", u_km: "km", out: "get out", readyM: "ready", callKeys: " · N/B — bombers/air strike on the map", manpads: "MANPADS"
};
const EN = {
  // maps
  "Перевал Шайтан": "Shaitan Pass", "«Зелёнка» Баграма": "Bagram «Greenzone»", "Аэродром Регистан": "Registan Airfield", "Высокогорье Сафедкох": "Safed Koh Highlands", "Город Калабад": "Kalabad Town",
  "Долина Ширин-Дара": "Shirin-Dara Valley", "Зимний перевал Кафир-Кала": "Kafir-Kala Winter Pass", "Оазис Чахар-Бург": "Chahar-Burg Oasis", "Леса Даре-Нур": "Dara-i-Nur Forests", "Рубеж Сурх-Тепа": "Surkh-Tepa Line",
  // camouflage
  "«Афганка» (хаки)": "«Afghanka» (khaki)", "«Бутан»": "«Butan»", "КЗС «листва»": "KZS «foliage»", "Пустынный": "Desert", "«Горка» (горный)": "«Gorka» (mountain)", "Маскхалат «Трава» (гилли)": "«Grass» suit (ghillie)",
  "Зимний маскхалат": "Winter camo suit", "Светлый перахан": "Light perahan", "Бурая одежда": "Brown clothes", "Тёмная одежда": "Dark clothes", "Накидка-пату": "Patu cloak", "Американский «вудленд»": "American «woodland»",
  // characters
  "Мотострелок": "Motor rifleman", "Надёжный боец: автомат и РПГ-7.": "A reliable soldier: assault rifle and RPG-7.", "Десантник ВДВ": "VDV paratrooper", "Быстрее и крепче, голубой берет, пять гранат.": "Faster and tougher, blue beret, five grenades.",
  "Пулемётчик": "Machine gunner", "ПКМ на сотню патронов, в каске. Бегает медленнее.": "PKM with a hundred rounds, wears a helmet. Runs slower.", "Гранатомётчик": "Grenadier", "Шесть выстрелов к РПГ-7 против брони.": "Six RPG-7 rounds against armour.",
  "Снайпер": "Sniper", "СВД и маскировочная «лохматка»: заметить его намного труднее.": "SVD and a ghillie suit: much harder to spot.", "Сапёр": "Sapper", "Мины ТМ-62 и растяжки, снимает ловушки вдвое быстрее.": "TM-62 mines and tripwires, clears traps twice as fast.",
  "Зенитчик": "Anti-air gunner", "ПЗРК «Стрела-2М» против вертолётов и самолётов.": "«Strela-2M» MANPADS against helicopters and aircraft.", "Танкист": "Tank crewman", "В шлемофоне. По умолчанию садится в Т-62.": "Wears a tank helmet. Starts in a T-62 by default.",
  "Лётчик": "Pilot", "В лётном шлеме. По умолчанию — штурмовик Су-25.": "Wears a flight helmet. Starts in an Su-25 by default.", "Моджахед": "Mujahid", "Винтовка M16 и четыре гранаты.": "M16 rifle and four grenades.",
  "Полевой командир": "Field commander", "Крепкий и опытный: больше здоровья, винтовка FN FAL.": "Tough and experienced: more health, FN FAL rifle.", "Пулемёт M60 на сотню патронов.": "M60 machine gun with a hundred rounds.",
  "Шесть выстрелов к «Карлу Густаву»: жжёт танки и БТР.": "Six «Carl Gustaf» rounds: burns tanks and APCs.", "Стрелок с «Буром»": "Rifleman with a «Bur»", "Старая английская винтовка бьёт далеко и точно. Неприметен.": "An old British rifle hits far and true. Hard to notice.",
  "Минёр": "Mine layer", "Мины M15 и растяжки на дорогах шурави.": "M15 mines and tripwires on the shuravi roads.", "ПЗРК «Стингер» — гроза вертолётов.": "«Stinger» MANPADS — the terror of helicopters.",
  "Механик-водитель": "Driver-mechanic", "Водит западную технику. По умолчанию — танк M60.": "Drives Western vehicles. Starts in an M60 tank by default.", "Летает на «Фантоме» F-4 или вертолёте «Кобра».": "Flies the F-4 «Phantom» or the «Cobra» helicopter.",
  "Наводчик миномёта": "Mortar spotter", "Вместо авиации вызывает миномёт (B) и реактивные снаряды (N), вдвое быстрее.": "Calls mortars (B) and rockets (N) instead of aircraft, twice as fast.",
  // battles
  "Прорыв через перевал Шайтан": "Breakthrough at Shaitan Pass", "Ворота перевала Шайтан": "Gates of Shaitan Pass",
  "Отряд «Тень» засел в развалинах караван-сарая и в кишлаке у южного выхода с перевала. С ним — американские танки M60 и «Фантомы» с пакистанских аэродромов. Наша застава держит север. Захватите развалины и кишлак: сначала пусть Су-25 и «крокодилы» подавят зенитки, потом идёт броня.":
    "The «Shadow» band is dug in at the caravanserai ruins and the village by the southern exit of the pass. With them are American M60 tanks and «Phantoms» from Pakistani airfields. Our outpost holds the north. Take the ruins and the village: first let the Su-25s and «Crocodiles» suppress the anti-air, then the armour goes in.",
  "Шурави хотят пройти перевал и выйти к нашему кишлаку. Развалины караван-сарая — ключ к дороге. Держите кишлак, возьмите развалины, а если хватит сил — сожгите их заставу на севере. Пулемёты M2 и «Вулканы» на склонах прикроют от вертолётов, «Фантомы» — от штурмовиков.":
    "The shuravi want to cross the pass and reach our village. The caravanserai ruins are the key to the road. Hold the village, take the ruins, and if you have the strength, burn their outpost in the north. M2 machine guns and «Vulcans» on the slopes will cover you from helicopters, the «Phantoms» from attack jets.",
  "Битва за «зелёнку»": "Battle for the «Greenzone»", "Сады над рекой": "Orchards above the river",
  "Три кишлака в садах вдоль реки: кто их держит, тот держит долину. Обе стороны выходят одновременно. Сады скрывают пехоту и гранатомётчиков — броне без пехоты туда лучше не лезть. В небе ожидаются «Фантомы» противника: истребители прикроют.":
    "Three villages in the orchards along the river: whoever holds them holds the valley. Both sides move out at the same time. The orchards hide infantry and grenadiers — armour should not go in without infantry. Enemy «Phantoms» are expected in the sky: fighters will cover you.",
  "Шурави идут в «зелёнку». Сады — наш дом: занимайте кишлаки, бейте из виноградников, жгите броню из «Карла Густава». «Кобры» и «Фантомы» поддержат с воздуха.":
    "The shuravi are coming into the greenzone. The orchards are our home: take the villages, strike from the vineyards, burn the armour with the «Carl Gustaf». «Cobras» and «Phantoms» will support you from the air.",
  "Аэродром в пустыне Регистан": "Airfield in the Registan desert", "Налёт на аэродром Регистан": "Raid on Registan Airfield",
  "Брошенный аэродром посреди пустыни — наёмники собираются сажать там свои «Фантомы». Захватите диспетчерскую вышку, старый кишлак и южный пост. Открытая местность: здесь решают танки и авиация, в небе будет жарко.":
    "An abandoned airfield in the middle of the desert — mercenaries plan to land their «Phantoms» there. Take the control tower, the old village and the southern post. Open ground: tanks and aircraft decide it here, and the sky will be hot.",
  "Аэродром нужен нашим друзьям-лётчикам. Возьмите вышку и кишлак, выбейте шурави с северного поста. «Вулканы» у ангаров — против их «грачей», «Фантомы» — против их истребителей.":
    "Our pilot friends need the airfield. Take the tower and the village, drive the shuravi from the northern post. «Vulcans» by the hangars against their «Rooks», «Phantoms» against their fighters.",
  "Крепость под снегами": "Fortress under the snow", "Орлиное гнездо": "Eagle's nest",
  "Высоко в горах Сафедкох старая крепость-кала на холме прикрывает долину, а за ней — кишлак, где банда держит склады. Возьмите крепость, затем кишлак. Склоны холма простреливаются: БМП с десантом, вертолёты бьют по стенам.":
    "High in the Safed Koh mountains an old qala fortress on a hill guards the valley, and behind it is the village where the band keeps its depots. Take the fortress, then the village. The hill slopes are under fire: BMPs with troops, helicopters hit the walls.",
  "Крепость наших предков стоит над долиной. Шурави придут с севера — встречайте их со стен. «Вулканы» и пулемёты M2 на холме, пусть ни один вертолёт не долетит.":
    "The fortress of our ancestors stands above the valley. The shuravi will come from the north — meet them from the walls. «Vulcans» and M2 machine guns on the hill: let no helicopter get through.",
  "Штурм Калабада": "Storming Kalabad", "Улицы Калабада": "Streets of Kalabad",
  "Городок Калабад: сотни дувалов, узкие улочки, крыши. Противник занял два квартала и рвётся в северный. Бой за каждый двор: пехота впереди, техника — за ней по главной улице, вертолёты по крышам.":
    "The town of Kalabad: hundreds of mud walls, narrow lanes, rooftops. The enemy holds two quarters and pushes into the northern one. A fight for every yard: infantry first, vehicles behind it on the main street, helicopters over the roofs.",
  "Калабад наш, но шурави уже на северной окраине. Держите кварталы, бейте из-за дувалов, жгите броню на узких улицах.": "Kalabad is ours, but the shuravi are already on the northern edge. Hold the quarters, strike from behind the walls, burn the armour in the narrow streets.",
  "Сады Ширин-Дары": "Orchards of Shirin-Dara",
  "Зелёная долина с быстрой рекой и садами на склонах. Два кишлака и старые развалины держит отряд «Сокол». Пехота в садах почти невидима — смотрите в оба, работайте парами.":
    "A green valley with a fast river and orchards on the slopes. The «Falcon» band holds two villages and the old ruins. Infantry in the orchards is almost invisible — keep your eyes open, work in pairs.",
  "Шурави идут в нашу долину. Сады и кусты — наше укрытие: ложись в траву, жди, бей в упор. Держите кишлаки и развалины.": "The shuravi are coming into our valley. Orchards and bushes are our cover: lie in the grass, wait, strike point-blank. Hold the villages and the ruins.",
  "Метель над Кафир-Калой": "Blizzard over Kafir-Kala",
  "Снегопад, низкие облака, видимость плохая. Противник засел в развалинах, кишлаке и южном посту. Авиация работает с трудом — основная надежда на броню и пехоту.":
    "Snowfall, low clouds, poor visibility. The enemy is dug in at the ruins, the village and the southern post. Aircraft struggle — rely on armour and infantry.",
  "Метель — наш союзник: вертолёты шурави слепы. Держите развалины и кишлак, отбейте их северный пост.": "The blizzard is our ally: the shuravi helicopters are blind. Hold the ruins and the village, take their northern post.",
  "Пальмы Чахар-Бурга": "Palms of Chahar-Burg",
  "Закат над оазисом: пальмовые рощи и три кишлака вдоль реки посреди песков. Обе стороны выходят одновременно. В роще легко затеряться — и легко нарваться на засаду.":
    "Sunset over the oasis: palm groves and three villages along a river in the sands. Both sides move out at the same time. It is easy to get lost in the grove — and easy to run into an ambush.",
  "Оазис — вода и жизнь для всей округи. Займите кишлаки, пока солнце не село.": "The oasis is water and life for the whole area. Take the villages before the sun goes down.",
  "Лесная засада": "Forest ambush",
  "Густой лес, туман и узкая дорога вдоль реки. Противник прячется в чаще — техника видит его в последний момент. Возьмите развалины в центре и дальний кишлак.":
    "Dense forest, fog and a narrow road along the river. The enemy hides in the thicket — vehicles see him at the last moment. Take the ruins in the centre and the far village.",
  "Лес укроет нас от вертолётов. Бейте колонну из чащи, держите развалины и кишлак.": "The forest will hide us from helicopters. Hit the column from the thicket, hold the ruins and the village.",
  "Окопы Сурх-Тепы": "Trenches of Surkh-Tepa",
  "Три линии окопов поперёк долины: брустверы, пулемётные гнёзда, блиндажи, колючая проволока. Наша линия — северная, их — южная. Возьмите среднюю линию, потом их окопы. Пригнитесь в траншее — бруствер укрывает целиком.":
    "Three lines of trenches across the valley: parapets, machine-gun nests, dugouts, barbed wire. Our line is the northern one, theirs the southern. Take the middle line, then their trenches. Crouch in the trench — the parapet covers you completely.",
  "Шурави окопались на севере, мы — на юге. Средняя линия ничья: кто её возьмёт, тот держит долину. Не высовывайтесь из траншей зря.": "The shuravi dug in in the north, we in the south. The middle line belongs to no one: whoever takes it holds the valley. Don't stick your head out of the trenches for nothing.",
  // radio chatter and shouts
  "Пошёл! Прыгай, прыгай!": "Go! Jump, jump!", "Берёза, я Сокол-два, наблюдаю движение в зелёнке, приём.": "Birch, this is Falcon-two, movement in the greenzone, over.", "Сокол-два, понял тебя, работай.": "Falcon-two, copy, go ahead.",
  "Коробочки выходят на рубеж, прикройте с высоты.": "The boxes are moving up, cover them from the high ground.", "Вертушки, отработайте по склону, левее кишлака.": "Choppers, hit the slope left of the village.", "Трёхсотый один, нужна эвакуация, приём.": "One wounded, need evac, over.",
  "Внимание всем! Дух с трубой на крыше!": "Attention all! Dukh with a tube on the roof!", "Броня, стоп! Впереди мины.": "Armour, stop! Mines ahead.", "Грач, повторите заход, цель на десять часов.": "Rook, repeat the run, target at ten o'clock.",
  "Связь проверка. Как слышите меня, приём.": "Radio check. How do you read me, over.", "Слышу хорошо, приём.": "Reading you loud and clear, over.", "Ястреб, я Берёза, огонь по дувалу, ориентир два.": "Hawk, this is Birch, fire on the wall, reference two.",
  "Патроны на исходе, подбросьте цинк.": "Running low on ammo, bring a crate.", "Работает ДШК с горки, подавить!": "DShK firing from the hill, suppress it!", "Высота наша, закрепляемся.": "The hill is ours, digging in.",
  "Внимание, ПЗРК в районе ущелья, вертушкам выше не подниматься.": "Attention, MANPADS near the gorge, choppers stay low.", "Понял, отходим за броню.": "Copy, falling back behind the armour.", "Двигаемся к точке, будем через пять минут.": "Moving to the point, there in five minutes.",
  "Берёза, я Гроза, вижу колонну, иду на сближение.": "Birch, this is Thunder, I see a column, closing in.", "Всем постам, усилить наблюдение.": "All posts, stay alert.", "Миномёт бьёт с юга, корректирую.": "Mortar firing from the south, correcting.",
  "Братья, шурави идут по дороге, готовьте засаду.": "Brothers, the shuravi are on the road, set the ambush.", "Держите кишлак, не отходить!": "Hold the village, no retreat!", "Вертолёт над ущельем, стреляйте «Стингером»!": "Helicopter over the gorge, fire the «Stinger»!",
  "Танк у арыка, нужен гранатомёт.": "Tank by the ditch, need a launcher.", "Патроны несут с перевала, ждите.": "Ammo is coming from the pass, wait.", "Отходим в сады, там не увидят.": "Fall back to the orchards, they won't see us there.",
  "Пулемёт на горку, быстро!": "Machine gun up the hill, quick!", "Самолёты! Всем в укрытие!": "Aircraft! Everyone take cover!", "Мы на позиции, ждём сигнала.": "We're in position, waiting for the signal.", "Двое ранены, уносим в пещеру.": "Two wounded, carrying them to the cave.",
  "Шурави высаживаются у реки!": "The shuravi are landing by the river!", "Держите дорогу, броня не должна пройти.": "Hold the road, the armour must not pass.", "Пошёл! Пошёл! Прыгай, прыгай!": "Go! Go! Jump, jump!", "Прыгай! Прыгай!": "Jump! Jump!",
  "Десант, на выход! Пошли, пошли!": "Troops, out! Go, go!", "Пошли, пошли! За мной!": "Go, go! Follow me!", "Пошёл!": "Go!", "Приехали! Открывай, к бою!": "We're here! Open up, into battle!",
  // weapons and sights
  "АК-74": "AK-74", "АКС-74У": "AKS-74U", "АКМ": "AKM", "АК-47": "AK-47", "РПК-74": "RPK-74", "ПКМ": "PKM", "СВД": "SVD", "«Бур» (Ли-Энфилд)": "«Bur» (Lee-Enfield)", "«Стрела-2М»": "«Strela-2M»", "ПЗРК «Стрела-2М»": "«Strela-2M» MANPADS",
  "Штатный": "Iron sights", "Коллиматор": "Red dot", "Коллиматор Aimpoint": "Aimpoint red dot", "ПСО-1 (4×)": "PSO-1 (4×)", "Оптика 4×": "4× scope", "ПОС 8× (снайперский)": "POS 8× (sniper)", "Leupold 8× (снайперский)": "Leupold 8× (sniper)",
  // aircraft and helicopter armament
  "НУРС С-5 ×40, ФАБ-250 ×4, Р-60 ×2": "S-5 rockets ×40, FAB-250 ×4, R-60 ×2", "НУРС С-8 ×40 (мощнее), Р-60 ×2": "S-8 rockets ×40 (stronger), R-60 ×2", "Тяжёлые НУРС С-24 ×8, Р-60 ×2": "Heavy S-24 rockets ×8, R-60 ×2",
  "ФАБ-500 ×8, Р-60 ×2": "FAB-500 ×8, R-60 ×2", "Кассетные РБК-500 ×6, Р-60 ×2": "RBK-500 cluster bombs ×6, R-60 ×2", "ОДАБ-500 объёмно-детонирующие ×4, НУРС ×20": "ODAB-500 thermobaric ×4, rockets ×20",
  "Х-25 ×4 (наводимые), НУРС ×20, Р-60 ×2": "Kh-25 ×4 (guided), rockets ×20, R-60 ×2", "Х-25 ×8 — охотник за техникой": "Kh-25 ×8 — vehicle hunter", "Пушки Н-37 и НР-23 — только ствол": "N-37 and NR-23 cannons — guns only",
  "НУРС С-5 ×16": "S-5 rockets ×16", "ФАБ-100 ×2, НУРС ×8": "FAB-100 ×2, rockets ×8", "Шесть пулемётов M3, AIM-9 ×2": "Six M3 machine guns, AIM-9 ×2", "НУРС HVAR ×16": "HVAR rockets ×16", "Бомбы M64 ×2, НУРС ×8": "M64 bombs ×2, rockets ×8",
  "Р-23 ×2, Р-60 ×2 — истребитель": "R-23 ×2, R-60 ×2 — fighter", "НУРС С-8 ×40": "S-8 rockets ×40", "ФАБ-500 ×2, Р-60 ×2": "FAB-500 ×2, R-60 ×2", "Р-40 ×4 — перехватчик": "R-40 ×4 — interceptor",
  "ФАБ-500 ×2 (МиГ-25РБ), Р-40 ×2": "FAB-500 ×2 (MiG-25RB), R-40 ×2", "AIM-54 «Феникс» ×6": "AIM-54 «Phoenix» ×6", "Р-60 ×4 — истребитель": "R-60 ×4 — fighter", "Р-60 ×6 — перехватчик": "R-60 ×6 — interceptor",
  "НУРС С-5 ×32, Р-60 ×2": "S-5 rockets ×32, R-60 ×2", "С-24 ×4, Р-60 ×2": "S-24 ×4, R-60 ×2", "ФАБ-250 ×4, Р-60 ×2": "FAB-250 ×4, R-60 ×2", "РБК-250 ×2, НУРС ×16": "RBK-250 ×2, rockets ×16", "НУРС С-5 ×64": "S-5 rockets ×64",
  "ПТУР «Штурм» ×8, НУРС ×32": "«Shturm» ATGM ×8, rockets ×32", "ПТУР «Штурм» ×16 — против брони": "«Shturm» ATGM ×16 — against armour", "ФАБ-250 ×4, НУРС ×32": "FAB-250 ×4, rockets ×32", "РБК-250 ×4, ПТУР ×4": "RBK-250 ×4, ATGM ×4",
  "Десант 10 чел., НУРС ×32": "10 troops, rockets ×32", "Десант 10 чел., ФАБ-100 ×4": "10 troops, FAB-100 ×4", "НУРС ×64, без десанта": "Rockets ×64, no troops", "С-8 ×40, ФАБ-250 ×2, без десанта": "S-8 ×40, FAB-250 ×2, no troops",
  "ФАБ-250 ×24": "FAB-250 ×24", "ФАБ-500 ×12": "FAB-500 ×12", "ФАБ-9000 ×1 — самая большая бомба": "FAB-9000 ×1 — the biggest bomb", "ФАБ-1500 ×4 — разносит всё": "FAB-1500 ×4 — levels everything", "Кассетные РБК-500 ×16": "RBK-500 cluster bombs ×16",
  "ОДАБ-500 ×10": "ODAB-500 ×10", "AIM-9 ×4, AIM-7 ×2 — истребитель": "AIM-9 ×4, AIM-7 ×2 — fighter", "НУРС Zuni ×24, AIM-9 ×2": "Zuni rockets ×24, AIM-9 ×2", "«Мейверик» ×4, AIM-9 ×2": "«Maverick» ×4, AIM-9 ×2",
  "Кассетные CBU ×4, AIM-9 ×2": "CBU cluster bombs ×4, AIM-9 ×2", "Mk-82 ×40 — ковёр": "Mk-82 ×40 — carpet", "Кассетные CBU ×24": "CBU cluster bombs ×24", "«Дейзи Каттер» ×1 — огромная бомба": "«Daisy Cutter» ×1 — a huge bomb",
  "Десант 30 чел. (парашютисты)": "30 troops (paratroopers)", "Mk-82 ×16 с рампы, без десанта": "Mk-82 ×16 off the ramp, no troops", "Гидра ×38, пушка": "Hydra ×38, cannon", "TOW ×8, Гидра ×14": "TOW ×8, Hydra ×14", "TOW ×16 — против брони": "TOW ×16 — against armour",
  "Десант 8 чел., НУРС ×14": "8 troops, rockets ×14", "НУРС ×38, без десанта": "Rockets ×38, no troops", "Десант 40 чел. (парашютисты)": "40 troops (paratroopers)", "ФАБ-500 ×24 с рампы, без десанта": "FAB-500 ×24 off the ramp, no troops",
  "Mk-84 ×24 с рампы, без десанта": "Mk-84 ×24 off the ramp, no troops", "ФАБ-250 ×16 с рампы, без десанта": "FAB-250 ×16 off the ramp, no troops",
  "НУРС С-13 ×20 (пробивают укрытия), Р-60 ×2": "S-13 rockets ×20 (bunker busters), R-60 ×2", "Сверхтяжёлые НУРС С-25 ×4, Р-60 ×2": "Super-heavy S-25 rockets ×4, R-60 ×2",
  "КАБ-500Кр ×4 (корректируемые), Р-60 ×2": "KAB-500Kr guided bombs ×4, R-60 ×2", "НУРС С-13 ×20": "S-13 rockets ×20", "КАБ-500Кр ×2, Р-60 ×2": "KAB-500Kr ×2, R-60 ×2", "С-13 ×10, Р-60 ×2": "S-13 ×10, R-60 ×2",
  "КАБ-1500 ×4 — точно в цель": "KAB-1500 ×4 — right on target", "Крылатые бомбы УПАБ-500 ×4 (планируют до 30 км, лазер), Р-60 ×2": "UPAB-500 winged bombs ×4 (glide up to 30 km, laser), R-60 ×2", "Крылатые бомбы УПАБ-500 ×2, Р-60 ×2": "UPAB-500 winged bombs ×2, R-60 ×2", "Крылатые бомбы УПАБ-1500 ×4 — сброс издалека": "UPAB-1500 winged bombs ×4 — drop from far away", "GBU-15 ×2 (крылатые, планирующие), AIM-9 ×2": "GBU-15 ×2 (winged glide bombs), AIM-9 ×2", "Крылатые ракеты Х-22 ×3 (G — пуск по прицелу)": "Kh-22 cruise missiles ×3 (G — launch at the crosshair)",
  "GBU-10 «Пейвуэй» ×2 (корректируемые), AIM-9 ×2": "GBU-10 «Paveway» guided bombs ×2, AIM-9 ×2", "Крылатые ракеты AGM-86 ×6 (G — пуск по прицелу)": "AGM-86 cruise missiles ×6 (G — launch at the crosshair)"
};
// any Russian text in English when English is on
const enText = s => GAME.lang === 'en' && typeof s === 'string' ? EN[s] ?? s : s;
