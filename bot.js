'use strict';

// Dual-server AFK / greeting bot + Discord bridge — SASUKE_440
// v2.7.0: one process, one Discord login, TWO Minecraft
// connections — HavenCraft (mc.havencraft.pro:2566) and the
// user's own server, Mrdevil1x Kingdom
// (mrdevil1x-kingdom.mcsh.gg:25565). Each server has its own
// Discord channel; a channel's messages go ONLY to its own
// server, and each server's chat forwards ONLY to its channel.
// v2.7.0: auto-sleep — when night falls the bot sleeps on its
// own in a nearby bed (the HavenCraft bed 1 block away) and
// wakes at dawn; anti-AFK crouch/look/greet pause while asleep.
// v2.7.1: sleep diagnostics — every attempt logs the bed's
// distance and the hostile mobs the bot can see nearby, so a
// failed sleep can be told apart from a monster problem.
// v2.7.2: longer sleep wait — mineflayer gives up after 3s,
// but a laggy server may answer the bed click later, so a
// "bot is not sleeping" failure now waits up to 8s for the
// late answer; plus wake logging, so a wake-up mid-night
// names the mobs nearby at that moment (the 02:26 HavenCraft
// wake-up left no trace of why).
// v2.7.3: hunger diagnostics — the bot slept twice on
// HavenCraft (06:43, 06:51) and woke ~5s later with no mobs
// nearby, and never slept on Kingdom; the bot never eats, so
// starvation damage is the prime suspect. Every sleep attempt
// and wake-up now also logs health/food/saturation, so the
// next night proves or kills the hunger theory in one line.
// Also clears mineflayer's dangling 'sleep' listeners after a
// failed attempt (MaxListenersExceededWarning on Kingdom).
// v2.7.5: low view distance — Render's 5 GB/month bandwidth ran
// out on 2026-11-21 and suspended the bot until the Dec 1 reset.
// The bot was asking for the default 'far' view distance (12
// chunks), so both servers sent it a 12-chunk radius of chunk
// data — the main bandwidth cost. It now asks for 2 chunks
// (32 blocks): everything it does (bed 1.6 blocks, greet 6,
// sleep/mob scan 10) fits inside that, so nothing it does
// changes, but the servers send far fewer chunks.
// v2.7.6: MCServerHost ad filter — Kingdom's free host
// broadcasts "Hosted by MCServerHost.com | Free Minecraft
// Hosting." every 15 minutes; the bot now treats it as noise
// and never forwards it to Discord.
// v2.7.7: HavenCraft's address is now mc.hvnbd.net (the old
// mc.havencraft.pro DNS died in December 2026), and Kingdom is
// OFF by default at the user's request so the single remaining
// connection uses roughly half the Render bandwidth. Set
// MC_KINGDOM_ENABLED=true in Render to bring Kingdom back.
// v2.7.8: HavenCraft is now Paper 26.3. That version kicks a
// client that sends a second movement packet before a
// client_tick_end packet, and mineflayer 4.39.0 never sends
// tick_end. Append tick_end after every movement packet, as
// vanilla clients do, so the bot is not kicked ~2s after spawn.
// v2.7.9: Kingdom keepalive visits. MCServerHost suspends a
// free server after 5 days without activity and deletes it
// after 7, so while Kingdom is otherwise off the bot briefly
// joins it every 3.5 days (about 20 seconds), resetting the
// activity clock, then leaves again. HavenCraft stays the
// always-on connection; no manual panel work is needed.
// v2.7.42: HAVEN ceiling count (user 2026-12-31 'ceiling
// ekhon jeta ase oita e thakbe niche namabo' / 'oita ami
// jani na tomi count koro'): HavenCraft ONLY, NO Kingdom
// join (KINGDOM_JOB_MODE='none'). On spawn, read-only scan
// of the vertical column above the bot + 8 nearby columns
// (offsets 0/+/-4) up to y120: first solid ceiling block
// Y + type per column, consensus ceiling Y, and first
// solid floor block below the bot. Logs HavenCeiling
// lines + Discord summary. No block changes, no TP.
// v2.7.41: HAVEN scan (user 2026-12-31 'kingdom e na haven a e'): Sasuke stays on HavenCraft, NO Kingdom join (KINGDOM_JOB_MODE='none', keepalive cadence scheduled normally). Read-only scan of 45x45x16 box centred on bot's Haven spawn/current position (origin logged), counts existing non-air blocks to clear per type + base schematic materials needed (kingdom-base-current, embedded), logs + Discord summary, no block changes, Haven watchdog unchanged. v2.7.40: LEAVE Kingdom (user 2026-12-30: no more Kingdom work, schematic file made, bot leaves; join once, announce done, leave, keepalive/Haven watchdog restored, no paste/scan). v2.7.39: SCAN his manual 1st-floor arrangement (user 2026-12-30 02:50 Dhaka 'eibar dekho 1st floor ta kivabe sajaisi'): read-only whole 45x16x45 box origin 300,23,300, diff vs v24 paste-data grouped by area/block, maps/props/entities logged, NO block changes, stay Kingdom till 2026-12-30 09:00 Dhaka after scan, reconnect during stay no re-scan. v2.7.38: v25 north smelter removed paste (north smelting khop row x28-34 z8-10 furnaces/input/fuel/output chests/hoppers REMOVED entirely, clean tuff floor; smelter ONLY east wall strip x41-43 z11-17; user ei smalter abar eikhane kn; rest v24; stay Kingdom till 2026-12-30 09:00 Dhaka). v2.7.37: v24 full-height upper partitions paste (spruce-plank walls y8-13 to ceiling y14 on all 8 sketch-room boundaries, stripped-spruce posts, doorway carpet y8/air y9 + lintel y10-13; user silihg porjonto wall; rest v23; stay Kingdom till 2026-12-30 09:00 Dhaka). v2.7.36: v23 upper room partitions paste (clear LOW partitions on all 8 sketch-room boundaries: spruce fence y8-9 + trapdoor cap y10 + stripped-spruce posts, wall->balcony, doorway gaps on carpet lines, open top, NOT full walls - rooms read as rooms; rest v22 no sheep/chicken farms, wall smelter; stay Kingdom till 2026-12-30 09:00 Dhaka). v2.7.35: v22 SE farms removed paste (ALL 4 sheep farms + chicken farm REMOVED - user will build himself; SE clean empty tuff floor x24-42 z28-42, carpet walkway z35-36 kept, no dispensers/hoppers/lava farm remnants, east south storage kept; rest v21 wall smelter/sketch upper/trading/crop/storage; stay Kingdom till 2026-12-30 09:00 Dhaka). v2.7.34: v21 east-wall smelter paste (smelter row on EAST WALL side empty strip x41-43 z11-17, 7 furnaces facing west, input chest y3, fuel chest x41 y2, output hopper -> chest x43 y0 flush wall; centre stays clean open; rest v20). v2.7.33: v20 centre-clean paste (centre double-chest island south smelter row x28-34 z14-16 REMOVED - user storage is west trapped-chest wall, centre row is not storage; floating wood partitions removed, clean open floor/carpet east of pond; smelting north row kept inside khop output z10; bed fix kept). v2.7.32: v19 clean-storage paste (floating slabs/shelves in storage surround removed, lanterns hung under balcony y6, south bedroom bed facing south head z43/foot z42 - v18 facing north popped 321,31,343; beds re-placed foot-then-head as last fixup). v2.7.31: v18 sketch paste (upper EXACTLY hand sketch ring: NW sugarcane, north-middle enchant, NE* reserved empty, east brewing, SE small sealed aquarium, south-middle bedroom, SW nether reserved empty no nether items, west armor display; balcony walkway+railing; ground v17 unchanged; stay Kingdom tonight till 2026-12-30 09:00 Dhaka). v2.7.30: v17 FINAL paste (demo frames exact; cane sand row x42 y7 supported by spruce planks y6 - v16 cane 342,31,333 popped because sand fell; stray stair cane removed; physics audit cane/sand/carpet/crop; cane replanted again as last fixup pass). v2.7.29: v16 paste (west long aquarium x1-4 z12-32 REMOVED; two small sealed aquarium window tanks 4 wide x 3 tall flanking enchanting table, water x2-5/x11-14 z1 y8-10 glass front/caps/roof; freed west upper = tidy storage khop x1-3 z13-30 + clean balcony walkway; rest v15). v2.7.28: v15 paste (v14: 2 more LOW sheep farms behind C/D top y5 replacing pig/cow pens, total 4 units; v15: ALL 4 sheep outputs hopper-connected to ONE collection chest local 32,0,35 middle walkway; 16 lava buckets to load). v2.7.27: v13 paste (upper floor REDONE exactly his old Underground_base schematic zones: oak-fence balcony ring, bedroom centre north, NW library/enchanting, NE kitchen, west sealed long aquarium, east brewing stands only + wart space reserved, SE sugar cane, south treasure/armor, SW storage/beehives; invented partitions/shelf labels/beams removed; ground v12 unchanged). v2.7.26: v12 paste (aquarium tanks sealed glass - NW window water flooded floor via open side ends x5/x8, now glass caps+roof; SW tank glass roof; upper sugar-cane water removed; all-water containment audit 0 leaks; south empty filled: pig pen x24-30 + cow pen x32-38 z36-41 fence/gate/hay/water-cauldron trough, east storage compartments shelf labels, seating/cooking corner; rest v11). v2.7.25: v11 paste (sheep farms compact 6x4x6 video size, gap between units, freed SE open; rest v10). v2.7.24: v10 paste (user 20:03-20:06 Dhaka: nether/end
// items bad - off in Haven, keep reserved space; 2nd floor
// demo-faithful; follow videos exactly, do not invent).
// ALL nether/end removed (portal/obsidian/wart/soul sand/
// nether brick/blackstone/end rods/ender chests/glowstone/
// magma/dripstone lava cauldrons), spaces RESERVED EMPTY:
// NE khop, dripstone corner, lift shafts with ladders.
// Upper redo: open balcony walkway, tidy khops behind,
// bedroom centre, enchanting between aquarium windows,
// clutter y8-12 966->632. Sheep separator checkerboard
// trapdoors (v9 chains popped), farms video-exact stone-
// brick/glass, dust under stone slab band. STAY Kingdom
// tonight until 2026-12-30 09:00 Dhaka absolute.
// v2.7.23: v9 whole-base restyle paste (user chose
// 'ei style-e puro base bodlao' 2026-12-29 19:44 Dhaka):
// Blockson 2-tier + Lomby compact hub + Jozzah storage
// palette throughout (polished tuff/tuff floors, calcite,
// stripped oak, spruce trapdoor trim, red carpet paths,
// spruce shelf-labelled compartments, end rods, redstone
// lamps). Functional systems unchanged in place (LaZ1en
// hall, crop+outside chest, 2 sheep + 1 chicken, his
// trapped-chest storage untouched, nether khop, bedroom
// centre, balcony/khops, pond, lifts). Added Lomby
// utilities: hopper super smelter both rows (input top
// chest, fuel side chest, output flush floor chest),
// east sugar cane row x43 z19-24, dripstone lava
// cauldrons x41-42 z16 (lava enclosed, fixup lava then
// tips). STAY Kingdom tonight until 2026-12-30 09:00
// Dhaka absolute, preserved across redeploy.
// v2.7.22: v8 paste — SE animal lanes replaced (user
// 2026-12-29 19:11-19:13 Dhaka: "replace sheep farm",
// "add 2 of this and one this") with TWO Build Buddies
// auto food farms (youtube.com/shorts/do09CKAvO90) for
// SHEEP (x27-32 + x33-38, z28-34: chain layer, babies
// drop, 4 lava dispensers each fired by button+redstone
// ring, iron-trapdoor hoppers, 4 front chests, side
// ladders) + ONE Triloms auto chicken farm
// (youtu.be/cC76WQtm3aM, x40-43 z29-32: chest/hopper/
// slab, lava source over slab placed by fixup, egg
// dispenser, comparator/repeater clock, hopper breeder).
// inventory) — user loads 1 lava bucket into each of 8.
// Everything else = v7 unchanged. STAY Kingdom tonight
// until 2026-12-30 09:00 Dhaka absolute (preserved).
// v2.7.21: v7 paste — trading hall replaced with LaZ1en
// Farms design (youtu.be/ve1hLb5qez0, user confirmed
// 2026-12-29 18:41 Dhaka): villager stands ON regular
// piston (cell z3, base y1), lever ON raises to trading
// height (feet y3, workstation z4 y3, face trapdoor y4),
// lever OFF drops him to feet y2 where the zombie corridor
// behind (z2) reaches him for conversion; cure + raise.
// Pitch-2 adaptation (video pitch ~3 x20 = 60 > 45 wall):
// 1-wide divider walls, cells x3,5,...,41, 4 zombie
// sections of 5. Everything else = v6 final unchanged
// (his storage, nether khop, bedroom centre). STAY
// Kingdom tonight until 2026-12-30 09:00 Dhaka absolute
// (PASTE_STAY_UNTIL_MS, preserved across this redeploy).
// v2.7.20: v6 FINAL paste (scan incorporated). Warm wooden
// style, bedroom centre, his trapped-chest storage completed
// INSIDE his marked footprint x1-9 z13-25 only, Nether khop
// NE ground (portal + wart on soul sand). After paste STAY
// IN KINGDOM TONIGHT until 2026-12-30 09:00 Dhaka (03:00Z)
// per user "bot ajke rater jonno ekhane rekhe dao, kalke
// Haven e niye jeo"; reconnect if dropped, leave once,
// keepalive restored. Haven watchdog unchanged (server
// reportedly not open yet; reconnects when up, not forced).
// v2.7.19: one-time Kingdom SCAN visit (user 2026-12-29
// 18:29 Dhaka: "first enter Kingdom, see I made a new storage
// room, follow that storage room... two parts done, rest
// pending"). READ-ONLY: join Kingdom once, tour quadrants,
// scan the whole 45x16x45 base box at 300,23,300, log
// per-layer ASCII maps + block counts + diff vs the v5
// paste-data (his manual storage work shows up as diffs) +
// storage-block properties + nearby entities, leave once,
// keepalive restored, HavenCraft untouched, NO TP to
// Mrdevil1x, NO block changes (only self TP/gamemode and
// command-feedback toggle, restored after). The v6 paste
// must NOT run until his storage style is incorporated.
// KINGDOM_JOB_MODE below selects scan vs paste; flip to
// 'paste' (with final v6 paste-data + samples) only then.
// Also fixes the v5 stay bug: a successful paste now enters
// the 60-min stay instead of leaving immediately.
// v2.7.18: one-time v5 edit-batch paste job (user feedback
// 2026-12-29 ~16:48-17:02 Dhaka after inspecting v4: far fewer
// pillars, far fewer lanterns — "etto lantern keno vai :)" —
// crop-farm chest outside toward entrance, upper balcony walkway
// in front with "khop khop" alcoves behind (bedroom, aquarium,
// enchanting, armor, brewing, cooking, treasure/storage), ground
// floor khop partitions too, treasure alcove proper sorted
// stacks, spawner display removed entirely, clean/minimal like
// his old build, semi-open alcoves contents visible, tidy ~half
// fill). Whole interior repaste at 300,23,300, verify with
// schematic-true samples (v4 failed 2 samples: carpet had
// overwritten the railing fence sample; stair carpet sample
// replaced with landing floor), then STAY in Kingdom 60 min,
// leave once, keepalive restored, HavenCraft untouched. Paste
// visit supersedes any pending keepalive retry (startup runs
// paste first; keepalive start is guarded by pasteVisit).
// Window ends 2027-01-01 00:00 Dhaka; after that inert.
// v2.7.17: one-time v4 OPEN redesign paste job (user feedback
// 2026-12-29 ~16:42-16:44 Dhaka after inspecting v3: upper floor
// boxy room-by-room, want his old schematic's open balcony
// "khola mela, sobkichu dekha jabe"; no box-box anywhere, lava
// farm removed/NE left empty, animal farm glass like video, no
// darkness/mob spawns). Whole interior repaste at same site
// 300,23,300: clear + shell verify, paste v4 (open balcony ring
// x9-35/z9-35 opening, no divider walls either floor, pillars
// only, stair landing on ring, dense lighting verified min
// light 8), fixup, verify. Then per his "server leave dio na,
// kichukhon rekhe dao": bot STAYS in Kingdom 60 minutes for
// further edits (reconnecting if dropped), leaves ONCE, Kingdom
// off again, keepalive restored. HavenCraft untouched. Restart
// inside window recognises v5 markers (balcony fence, animal
// glass, NE empty) and skips paste but still does the stay.
// Window ends 2027-01-01 00:00 Dhaka; after that inert.
// v2.7.16: one-time v3 underground base paste job (user
// authorized DIRECT paste 2026-12-29 ~16:10 Dhaka: "hoye gele
// tumi sorasori build paste kore diba"; he waits in Kingdom,
// inspects inside afterwards, then reports changes). Same site
// as the Royal Stone paste but deepened: NW corner floor
// 300,23,300, interior y23-38 (45x16x45, two floors), existing
// ceiling y39 reused, floor-under y22. Build: 20-villager
// trading hall with zombie corridor north, storage, smelting,
// villager crop farm, chicken/sheep/pig farm, atrium fountain
// (NO end portal), water lifts, full upper floor. Same safety
// order as v2.7.15: chunk-load tour, NO TP to Mrdevil1x (warn +
// wait up to 5 min while he is inside the clear box, abort if
// he stays), clear + shell FIRST and verify air/wall samples,
// then paste, fixup pass (hanging lanterns, water/lava refill,
// dripstone, aquarium plants, crop replant, redstone/lever/
// button/sign re-place), verify v3 samples, restore feedback +
// survival, disconnect Kingdom, HavenCraft untouched. A restart
// inside the window recognises the finished v3 base from its
// samples (fountain water + trading piston etc.) and skips.
// Window ends 2027-01-01 00:00 Dhaka; after that inert.
// v2.7.15: same 45x45 redo, but NO teleporting Mrdevil1x
// (he is already at the site himself and said no TP needed);
// instead the bot checks his position and waits/warns while
// he stands inside the clear box. v2.7.14: forced redo at the SAME site, corrected size
// 45x45 (user corrections 2026-12-29 15:15-15:18 Dhaka: the
// first paste landed without the area being cleared first —
// clear/shell commands were sent before chunks had loaded,
// so they failed while later paste commands succeeded; and
// the size is 45x45, not 44x44). This version tours the
// quadrants to load chunks, TPs Mrdevil1x to a safe viewing
// spot outside the clear box, clears + shells FIRST and
// verifies air/wall samples before pasting, then pastes the
// 45x45 build, verifies build+air+wall samples, TPs him
// inside. Supersedes the v2.7.12 fixup job entirely.
// v2.7.12: paste fixup — the first paste verified 6/8 samples
// exactly; the water lift correctly read as bubble_column and
// the carrots had popped off in the dark (crops need light).
// A restart now recognises the mostly-pasted base, adds
// lanterns over the carrot farm, replants, retries the
// surface-shaft ground check with a longer chunk wait, and
// re-verifies instead of re-pasting everything.
// v2.7.11: one-time Royal Stone paste job (user-authorized
// 2026-12-29). Within a short hardcoded window the bot makes
// ONE temporary Kingdom visit (HavenCraft stays connected),
// clears a separate underground 44x44 site far from spawn and
// the user's claim, builds a shell around it, pastes the
// Royal Stone base from paste-data.json with throttled fill
// commands, verifies sample blocks, reports to the Kingdom
// Discord channel, then disconnects Kingdom again. After the
// window it never runs again; if a restart re-runs it inside
// the window, sample blocks prove the base is already there
// and the paste is skipped.
// v2.7.10: HavenCraft watchdog — check every minute that the
// Haven connection is alive; if it left, hung while connecting,
// or stopped receiving packets, reconnect automatically. The
// Kingdom visit was also shortened to ~20 seconds to save
// Render bandwidth.
//
// Secrets are read ONLY from environment variables (the host's
// environment settings in production — e.g. Render Environment
// variables; originally GitHub Actions Secrets). Nothing secret
// is written in this file,
// and neither the AuthMe login command nor the Discord token is
// ever printed to the logs:
//   MC_LOGIN_CMD               full AuthMe login command (HavenCraft)
//   MC_KINGDOM_LOGIN_CMD      full AuthMe command (Kingdom; first a
//                              /register command, then a /login one)
//   DISCORD_TOKEN              Discord bot token
//   DISCORD_CHANNEL_ID         HavenCraft Discord channel
//   DISCORD_CHANNEL_ID_KINGDOM Kingdom Discord channel
//   MC_KINGDOM_ENABLED        optional; only "true" enables Kingdom
//   MC_KINGDOM_KEEPALIVE      optional; "false" stops 3.5-day visits
//   DISCORD_AUTHORIZED_USER_ID the Discord user allowed to control it
//   DISCORD_AUTHORIZED_USER_ID_2 (optional) a second account that may also control it

const http = require('http');
const mineflayer = require('mineflayer');

let Discord = null;
try {
  Discord = require('discord.js');
} catch {
  // discord.js not installed — the Minecraft bot still runs, the
  // Discord bridge simply stays disabled (a warning is logged).
  Discord = null;
}

// ---------------------------------------------------------------- config

// Leave MC_VERSION unset so mineflayer negotiates the version
// with the server automatically. Set it only if the server
// requires one exact version string.
const VERSION = process.env.MC_VERSION || false;
// (Host/port/username/login command now live per server in
// getServerConfig() below — the old single-server constants
// were removed when the second connection was added.)

const DISCORD_TOKEN = (process.env.DISCORD_TOKEN || '').trim();
const DISCORD_CHANNEL_ID = (process.env.DISCORD_CHANNEL_ID || '').trim();
const DISCORD_AUTHORIZED_USER_ID = (process.env.DISCORD_AUTHORIZED_USER_ID || '').trim();
// Optional second controller account (e.g. the user's main
// Discord account next to the dedicated control account).
// Both accounts may control the bot, and mention pings go to
// both, so a callout is seen on whichever account is in hand.
const DISCORD_AUTHORIZED_USER_ID_2 = (process.env.DISCORD_AUTHORIZED_USER_ID_2 || '').trim();
const DISCORD_AUTHORIZED_USER_IDS = [DISCORD_AUTHORIZED_USER_ID, DISCORD_AUTHORIZED_USER_ID_2].filter(Boolean);
const DISCORD_CONFIGURED = Boolean(DISCORD_TOKEN && DISCORD_CHANNEL_ID && DISCORD_AUTHORIZED_USER_ID);

// --- Second server: Mrdevil1x Kingdom (user's own Paper 1.21.11
// server, online-mode=false, AuthMe 6.0.1). Same bot username.
// Its Discord channel is a SEPARATE env var. Since v2.7.7 the
// Kingdom connection is off unless MC_KINGDOM_ENABLED=true, so
// the process runs HavenCraft-only by default.
const KINGDOM_HOST = 'mrdevil1x-kingdom.mcsh.gg';
const KINGDOM_PORT = 25565;

// Pure description of both servers for a given env object, so
// the routing / fallback rules are unit-testable without any
// network. `warnings` lists every missing-env problem the
// caller should log once at startup (never spammed per spawn).
// Kingdom is enabled only when MC_KINGDOM_ENABLED=true AND its
// Discord channel is set. It is off by default (v2.7.7, user's
// request) to save Render bandwidth; without a channel its chat
// would also have nowhere to go and no Discord command could
// reach it, so HavenCraft-only is the safe fallback. A missing
// Kingdom login command does NOT disable Kingdom once enabled:
// the bot still joins and stays connected, it just cannot log
// in with AuthMe (see createBot).
function getServerConfig(env = process.env) {
  const havencraftChannelId = String(env.DISCORD_CHANNEL_ID || '').trim();
  const kingdomChannelId = String(env.DISCORD_CHANNEL_ID_KINGDOM || '').trim();
  const kingdomLoginCmd = String(env.MC_KINGDOM_LOGIN_CMD || '').trim();
  const kingdomRequested = String(env.MC_KINGDOM_ENABLED || '').trim().toLowerCase() === 'true';
  const kingdomKeepaliveRequested = String(env.MC_KINGDOM_KEEPALIVE || '').trim().toLowerCase() !== 'false';
  const warnings = [];
  let kingdomEnabled = kingdomRequested;
  if (!kingdomRequested) {
    warnings.push(kingdomKeepaliveRequested
      ? 'Kingdom is off by default — running HavenCraft-only, with brief Kingdom keepalive visits every 3.5 days. Set MC_KINGDOM_ENABLED=true in Render to enable the second server full-time.'
      : 'Kingdom is off by default and keepalive visits are disabled — running HavenCraft-only. Set MC_KINGDOM_ENABLED=true in Render to enable the second server.');
  } else if (!kingdomChannelId) {
    kingdomEnabled = false;
    warnings.push('DISCORD_CHANNEL_ID_KINGDOM is not set — running HavenCraft-only. Set it to the Kingdom Discord channel ID to enable the second server.');
  } else if (kingdomChannelId === havencraftChannelId) {
    kingdomEnabled = false;
    warnings.push('DISCORD_CHANNEL_ID_KINGDOM is the same as DISCORD_CHANNEL_ID — the two servers would share one channel, so Kingdom is disabled. Give Kingdom its own channel.');
  }
  if (kingdomEnabled && !kingdomLoginCmd) {
    warnings.push('MC_KINGDOM_LOGIN_CMD is not set — the Kingdom bot will join but cannot log in with AuthMe. Set it (first a /register command, then a /login command) in Render.');
  }
  return {
    havencraft: {
      key: 'havencraft',
      label: 'HavenCraft',
      host: String(env.MC_HOST || 'mc.hvnbd.net'),
      port: parseInt(env.MC_PORT || '2566', 10),
      username: String(env.MC_USERNAME || 'SASUKE_440'),
      loginCmd: String(env.MC_LOGIN_CMD || '').trim(),
      channelId: havencraftChannelId,
    },
    kingdom: {
      key: 'kingdom',
      label: 'Kingdom',
      host: KINGDOM_HOST,
      port: KINGDOM_PORT,
      username: 'SASUKE_440',
      loginCmd: kingdomLoginCmd,
      channelId: kingdomChannelId,
    },
    kingdomEnabled,
    // Brief 3.5-day visits only make sense while Kingdom is not
    // already connected full-time.
    kingdomKeepaliveEnabled: !kingdomEnabled && kingdomKeepaliveRequested,
    warnings,
  };
}

// Which server does a Discord channel belong to? Returns the
// server's key ('havencraft' | 'kingdom'), or null for any other
// channel (messages there are ignored).
function resolveServerForChannel(channelId, config = getServerConfig()) {
  if (!channelId) return null;
  if (channelId === config.havencraft.channelId) return 'havencraft';
  if (config.kingdomEnabled && channelId === config.kingdom.channelId) return 'kingdom';
  return null;
}

const SERVER_CONFIG = getServerConfig();

const RECONNECT_AFTER_DISCONNECT_MS = 15_000; // was online, dropped
const RETRY_WHEN_SERVER_DOWN_MS = 120_000; // could not connect at all
const RANDOM_LOOK_EVERY_MS = 30_000;
const DOUBLE_CROUCH_EVERY_MS = 120_000;
const PLAYER_SCAN_EVERY_MS = 1_000;
const SLEEP_CHECK_EVERY_MS = 30_000; // look for a bed to sleep in
const SLEEP_BED_MAX_DISTANCE = 5; // bed search radius (bed is 1 block away on HavenCraft)
const SLEEP_RETRY_COOLDOWN_MS = 120_000; // after a failed sleep (monsters, occupied bed), wait before retrying
const SLEEP_WAIT_MS = 8_000; // v2.7.2: total time to wait for the server to put the bot to sleep (mineflayer's own limit is 3s)
const BOT_VIEW_DISTANCE = 2; // v2.7.5: chunks the bot asks the server for (mineflayer default is 'far' = 12) — 2 is enough for everything it does (bed/greet/sleep all within 10 blocks) and cuts the chunk traffic that used up Render's 5 GB
const GREET_RANGE_BLOCKS = 6;
const GREET_COOLDOWN_MS = 60_000;
const WATCH_GREET_AFTER_MS = 60_000; // still + watching continuously
const STILL_MAX_MOVE_BLOCKS = 0.25; // movement below this = standing still
const LOOK_TOLERANCE_RAD = 0.55; // ~31 degrees counts as "looking at the bot"
const MC_CHAT_MAX_LENGTH = 256; // Minecraft chat/command hard limit
const DISCORD_LOGIN_RETRY_MS = 60_000;

// Kingdom keepalive visits (v2.7.9): MCServerHost suspends a
// free server after 5 days without activity and deletes it
// after 7. A fixed 3.5-day cadence leaves a wide safety margin.
// The anchor is the first scheduled visit (2026-12-26 03:20
// Dhaka); every later visit is exactly 84 hours after the
// previous slot, regardless of restarts or deploys.
const KINGDOM_KEEPALIVE_INTERVAL_MS = 3.5 * 24 * 60 * 60 * 1000;
const KINGDOM_KEEPALIVE_ANCHOR_MS = Date.parse('2026-12-25T21:20:00.000Z');
const KINGDOM_KEEPALIVE_CATCHUP_DELAY_MS = 2 * 60 * 1000; // startup after a slot: visit soon
const KINGDOM_KEEPALIVE_STAY_MS = 20 * 1000; // stay ~20s total: spawn + AuthMe login, then leave
const KINGDOM_KEEPALIVE_WINDOW_MS = 30 * 60 * 1000; // keep retrying a sleeping server this long
const KINGDOM_KEEPALIVE_RETRY_MS = 6 * 60 * 60 * 1000; // failed visit: try again in 6 hours

// Next fixed keepalive slot strictly after `nowMs`.
function nextKingdomKeepaliveSlotMs(nowMs = Date.now()) {
  if (nowMs < KINGDOM_KEEPALIVE_ANCHOR_MS) return KINGDOM_KEEPALIVE_ANCHOR_MS;
  const slotsPassed = Math.floor((nowMs - KINGDOM_KEEPALIVE_ANCHOR_MS) / KINGDOM_KEEPALIVE_INTERVAL_MS);
  return KINGDOM_KEEPALIVE_ANCHOR_MS + (slotsPassed + 1) * KINGDOM_KEEPALIVE_INTERVAL_MS;
}

// Delay before the first visit after process startup. Before
// the anchor, wait for the anchor. After it, a slot may have
// been missed while Render was down (or a visit may already
// have happened before a restart — an extra one-minute visit
// is harmless), so catch up in 2 minutes rather than risk
// crossing the host's 5-day suspension line.
function kingdomKeepaliveStartupDelayMs(nowMs = Date.now()) {
  if (nowMs < KINGDOM_KEEPALIVE_ANCHOR_MS) return KINGDOM_KEEPALIVE_ANCHOR_MS - nowMs;
  return KINGDOM_KEEPALIVE_CATCHUP_DELAY_MS;
}

// HavenCraft watchdog (v2.7.10): Haven is the always-on home.
// Normal disconnects already reconnect (15s, or 2 min when the
// server is down), but a connection once hung silently with no
// disconnect event and never retried. Check every minute and
// force a reconnect when the connection is missing, stuck
// connecting, or has received no packets for a while.
const HAVEN_WATCHDOG_EVERY_MS = 60 * 1000;
const HAVEN_CONNECT_TIMEOUT_MS = 3 * 60 * 1000;
const HAVEN_PACKET_STALE_MS = 5 * 60 * 1000;

function havenWatchdogAction(conn, nowMs = Date.now()) {
  if (!conn) return null;
  if (!conn.bot) return conn.reconnectScheduled ? null : 'start';
  if (!conn.spawnedAt) {
    return nowMs - (conn.connectStartedAt || nowMs) > HAVEN_CONNECT_TIMEOUT_MS
      ? 'restart-connecting'
      : null;
  }
  return nowMs - (conn.lastPacketAt || conn.spawnedAt) > HAVEN_PACKET_STALE_MS
    ? 'restart-stale'
    : null;
}

// ------------------------------------------------ v6 base paste
// One-time job, see the v2.7.18 header note. The window ends
// 2027-01-01 00:00 Dhaka; after that this code is inert.
const PASTE_JOB_EXPIRES_MS = Date.parse('2027-01-03T18:00:00.000Z'); // v2.7.42 haven-ceiling window
const PASTE_ORIGIN = { x: 300, y: 23, z: 300 }; // NW corner, floor level (deepened site)
const PASTE_SIZE = { x: 45, y: 16, z: 45 };
const PASTE_VISIT_WINDOW_MS = 30 * 60 * 1000; // retry a sleeping Kingdom this long
const PASTE_MAX_ATTEMPTS = 3;
const PASTE_COMMANDS_PER_SECOND = 10;
const PASTE_START_DELAY_MS = 30 * 1000; // let HavenCraft connect first
const PASTE_STAY_UNTIL_MS = Date.parse('2026-12-30T03:00:00.000Z'); // 09:00 Dhaka, stay tonight
const PASTE_STAY_MS = 60 * 60 * 1000; // legacy export
// v2.7.19: which one-time Kingdom job runs at startup.
// 'scan' = read-only scan of his manual storage work (now).
// 'paste' = the paste job below (only after the v6 storage
// design incorporates the scan; paste-data.json must then be
// the final v6 data and PASTE_SAMPLES v6-true).
const KINGDOM_JOB_MODE = 'none'; // v2.7.42: NO Kingdom join; ceiling scan runs on HavenCraft above the bot

let PASTE_DATA = null;
try {
  PASTE_DATA = require('./paste-data.json');
} catch {
  PASTE_DATA = null; // paste job disabled, everything else unaffected
}

function pasteJobWindowOpen(nowMs = Date.now()) {
  return Boolean(PASTE_DATA) && nowMs < PASTE_JOB_EXPIRES_MS;
}

// Absolute /fill (or /setblock) commands for every cuboid in
// paste-data.json, in the data file's y-ascending order so
// support blocks land before the blocks that need them.
function buildPasteCommands(data = PASTE_DATA, origin = PASTE_ORIGIN) {
  if (!data || !Array.isArray(data.cuboids)) return [];
  return data.cuboids.map(([x, y, z, x2, y2, z2, block]) => {
    const a = `${origin.x + x} ${origin.y + y} ${origin.z + z}`;
    if (x === x2 && y === y2 && z === z2) return `/setblock ${a} ${block}`;
    return `/fill ${a} ${origin.x + x2} ${origin.y + y2} ${origin.z + z2} ${block}`;
  });
}

// Clear the deepened underground site and build its shell:
// interior 300-344, 23-38, 300-344 cleared to air (this also
// removes the Royal Stone build above and the stone below it),
// floor-under y22, ceiling y39 (existing, re-laid), deepslate
// walls x299/345 and z299/345, and a short south entrance
// tunnel at ground level (local y1-3, world y24-26) with a
// closed end. The old Royal Stone tunnel space above it
// (y31-33, z346-350) is sealed solid so no hollow pocket or
// second entrance remains; no surface shaft (water above).
function buildSiteCommands(origin = PASTE_ORIGIN, size = PASTE_SIZE) {
  const x0 = origin.x, y0 = origin.y, z0 = origin.z;
  const x1 = x0 + size.x - 1, y1 = y0 + size.y - 1, z1 = z0 + size.z - 1;
  const cmds = [
    `/fill ${x0} ${y0} ${z0} ${x1} ${y1} ${z1} minecraft:air`,
    `/fill ${x0 - 1} ${y0 - 1} ${z0 - 1} ${x1 + 1} ${y0 - 1} ${z1 + 1} minecraft:deepslate_tiles`,
    `/fill ${x0 - 1} ${y1 + 1} ${z0 - 1} ${x1 + 1} ${y1 + 1} ${z1 + 1} minecraft:deepslate_tiles`,
    `/fill ${x0 - 1} ${y0} ${z0 - 1} ${x1 + 1} ${y1} ${z0 - 1} minecraft:deepslate_bricks`,
    `/fill ${x0 - 1} ${y0} ${z1 + 1} ${x1 + 1} ${y1} ${z1 + 1} minecraft:deepslate_bricks`,
    `/fill ${x0 - 1} ${y0} ${z0} ${x0 - 1} ${y1} ${z1} minecraft:deepslate_bricks`,
    `/fill ${x1 + 1} ${y0} ${z0} ${x1 + 1} ${y1} ${z1} minecraft:deepslate_bricks`,
    // South entrance at ground level: opening, tunnel, shell, closed end.
    `/fill ${x0 + 20} ${y0 + 1} ${z1 + 1} ${x0 + 24} ${y0 + 3} ${z1 + 1} minecraft:air`,
    `/fill ${x0 + 20} ${y0 + 1} ${z1 + 2} ${x0 + 24} ${y0 + 3} ${z1 + 6} minecraft:air`,
    `/fill ${x0 + 20} ${y0} ${z1 + 2} ${x0 + 24} ${y0} ${z1 + 6} minecraft:stone_bricks`,
    `/fill ${x0 + 20} ${y0 + 4} ${z1 + 2} ${x0 + 24} ${y0 + 4} ${z1 + 6} minecraft:deepslate_bricks`,
    `/fill ${x0 + 19} ${y0 + 1} ${z1 + 2} ${x0 + 19} ${y0 + 3} ${z1 + 6} minecraft:deepslate_bricks`,
    `/fill ${x0 + 25} ${y0 + 1} ${z1 + 2} ${x0 + 25} ${y0 + 3} ${z1 + 6} minecraft:deepslate_bricks`,
    `/fill ${x0 + 19} ${y0} ${z1 + 7} ${x0 + 25} ${y0 + 4} ${z1 + 7} minecraft:deepslate_bricks`,
    // Seal the old Royal Stone tunnel interior above (world y31-33).
    `/fill ${x0 + 20} ${y0 + 8} ${z1 + 2} ${x0 + 24} ${y0 + 10} ${z1 + 6} minecraft:deepslate_bricks`,
  ];
  return cmds;
}

// Surface shaft above the entrance tunnel end (local x 22-23,
// z 48-49), so the user can drop in and bubble up without OP.
// NOT used by the v3 job (water above the site); kept for tests
// and possible future use only.
function buildShaftCommands(surfaceY, origin = PASTE_ORIGIN) {
  const x = origin.x + 22, z = origin.z + 48;
  return [
    `/fill ${x} ${origin.y + 1} ${z} ${x + 1} ${surfaceY + 1} ${z + 1} minecraft:air`,
    `/setblock ${x} ${origin.y} ${z} minecraft:soul_sand`,
    `/fill ${x} ${origin.y + 1} ${z} ${x} ${surfaceY + 1} ${z} minecraft:water`,
  ];
}

// Fixup pass after the main paste, re-placing from the paste
// data every block that can pop off or flow away when placed by
// /fill before its support/neighbours exist:
//   chains, then hanging lanterns (support above lands later in
//   y-ascending order); water/lava sources refilled (flow may
//   have drained through not-yet-placed glass/walls); pointed
//   dripstone (needs the lava above it); aquarium plants/corals
//   (need water around them); farmland + crops replanted (crops
//   pop off in the dark before lanterns/glowstone land); and
//   redstone dust, comparator/repeater clock, ladders,
//   trapdoors, levers, buttons and wall signs (need their
//   support block, which may land after them in the same layer).
// Order matters: lanterns before crops, lava before dripstone,
// water before aquarium plants.
function buildFixupCommands(data = PASTE_DATA, origin = PASTE_ORIGIN) {
  const cmds = [];
  if (!data || !Array.isArray(data.cuboids)) return cmds;
  const passes = [
    (b) => b === 'minecraft:chain',
    (b) => b === 'minecraft:lantern[hanging=true]',
    (b) => b.startsWith('minecraft:water') || b.startsWith('minecraft:lava'),
    (b) => /^minecraft:(seagrass|tall_seagrass|sea_pickle|fire_coral|tube_coral|horn_coral|brain_coral)/.test(b),
    (b) => b.startsWith('minecraft:farmland'),
    (b) => /^minecraft:(carrots|potatoes|wheat|sugar_cane)/.test(b),
    (b) => b.startsWith('minecraft:redstone_wire'),
    (b) => b.startsWith('minecraft:comparator') || b.startsWith('minecraft:repeater'),
    (b) => b.startsWith('minecraft:ladder') || b.includes('trapdoor'),
    (b) => b.startsWith('minecraft:lever') || b.startsWith('minecraft:stone_button')
      || b.startsWith('minecraft:oak_wall_sign'),
    (b) => b.startsWith('minecraft:spruce_shelf')
      || b.startsWith('minecraft:red_carpet'),
    (b) => b.startsWith('minecraft:sugar_cane'), // v17 final replant after all neighbours settle
    (b) => b.includes('_bed[') && b.includes('part=foot'), // v19 beds last, foot first
    (b) => b.includes('_bed[') && b.includes('part=head'),
  ];
  for (const match of passes) {
    for (const [x, y, z, x2, y2, z2, block] of data.cuboids) {
      if (!match(block)) continue;
      cmds.push(`/fill ${origin.x + x} ${origin.y + y} ${origin.z + z} ${origin.x + x2} ${origin.y + y2} ${origin.z + z2} ${block}`);
    }
  }
  return cmds;
}


// ------------------------------------------------ v2.7.19 scan helpers
// Pure + unit-tested. Scanned map: Map "x,y,z" (local coords)
// -> { name, props }. Expected map: Map "x,y,z" -> block name
// expanded from paste-data cuboids (the v5 build as pasted).
function normalizeScanBlockName(name) {
  if (!name) return 'unknown';
  const n = String(name).replace(/^minecraft:/, '');
  if (n === 'cave_air' || n === 'void_air') return 'air';
  if (n === 'bubble_column') return 'water';
  return n;
}

function buildExpectedBlockMap(data = PASTE_DATA) {
  const map = new Map();
  if (!data || !Array.isArray(data.cuboids)) return map;
  for (const [x, y, z, x2, y2, z2, block] of data.cuboids) {
    const name = normalizeScanBlockName(String(block).split('[')[0]);
    for (let xx = x; xx <= x2; xx += 1) {
      for (let yy = y; yy <= y2; yy += 1) {
        for (let zz = z; zz <= z2; zz += 1) map.set(`${xx},${yy},${zz}`, name);
      }
    }
  }
  return map;
}

// Every cell where the live base differs from the v5 paste.
// His manual edits (the new storage room, 2 parts done) are
// exactly these diffs. Unknown (unloaded chunk) cells are
// counted separately, never reported as diffs.
function diffScanBlocks(scanned, expected, size = PASTE_SIZE) {
  const diffs = [];
  let unknown = 0;
  for (let y = 0; y < size.y; y += 1) {
    for (let z = 0; z < size.z; z += 1) {
      for (let x = 0; x < size.x; x += 1) {
        const key = `${x},${y},${z}`;
        const cell = scanned.get(key);
        const found = cell ? normalizeScanBlockName(cell.name) : 'unknown';
        if (found === 'unknown') { unknown += 1; continue; }
        const want = expected.get(key) || 'air';
        if (found !== want) {
          diffs.push({ at: [x, y, z], found, expected: want, props: (cell && cell.props) || {} });
        }
      }
    }
  }
  return { diffs, unknown };
}

const SCAN_REGIONS = [
  { name: 'NW ground storage', x0: 0, x1: 17, y0: 0, y1: 6, z0: 7, z1: 19 },
  { name: 'W upper storage', x0: 0, x1: 8, y0: 7, y1: 13, z0: 12, z1: 32 },
  { name: 'NE wardrobe storage', x0: 27, x1: 40, y0: 7, y1: 13, z0: 0, z1: 7 },
  { name: 'SE treasure storage', x0: 34, x1: 44, y0: 7, y1: 13, z0: 36, z1: 44 },
  { name: 'NW quadrant', x0: 0, x1: 22, y0: 0, y1: 15, z0: 0, z1: 22 },
  { name: 'NE quadrant', x0: 23, x1: 44, y0: 0, y1: 15, z0: 0, z1: 22 },
  { name: 'SW quadrant', x0: 0, x1: 22, y0: 0, y1: 15, z0: 23, z1: 44 },
  { name: 'SE quadrant', x0: 23, x1: 44, y0: 0, y1: 15, z0: 23, z1: 44 },
  { name: 'ground floor', x0: 0, x1: 44, y0: 0, y1: 6, z0: 0, z1: 44 },
  { name: 'upper floor', x0: 0, x1: 44, y0: 7, y1: 15, z0: 0, z1: 44 },
];

function countScanRegion(scanned, region) {
  const counts = new Map();
  for (let y = region.y0; y <= region.y1; y += 1) {
    for (let z = region.z0; z <= region.z1; z += 1) {
      for (let x = region.x0; x <= region.x1; x += 1) {
        const cell = scanned.get(`${x},${y},${z}`);
        const name = cell ? normalizeScanBlockName(cell.name) : 'unknown';
        if (name !== 'air') counts.set(name, (counts.get(name) || 0) + 1);
      }
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}


// v2.7.41 Haven scan: base schematic materials needed
// (kingdom-base-current-45x45, scan export 2026-12-30,
// full box incl. below-floor hoppers, entities excluded).
const BASE_MATERIALS = [
  ['tuff_bricks', 2791],
  ['spruce_planks', 2716],
  ['polished_tuff', 2029],
  ['oak_planks', 1063],
  ['stone_bricks', 666],
  ['stripped_oak_log', 440],
  ['trapped_chest', 298],
  ['calcite', 237],
  ['mossy_stone_bricks', 228],
  ['hopper', 175],
  ['farmland', 157],
  ['red_carpet', 141],
  ['stripped_spruce_log', 138],
  ['oak_fence', 110],
  ['barrel', 107],
  ['glass', 98],
  ['sea_lantern', 95],
  ['polished_tuff_slab', 95],
  ['lantern', 90],
  ['chest', 85],
  ['wheat', 75],
  ['redstone_wire', 72],
  ['water', 62],
  ['spruce_slab', 60],
  ['spruce_trapdoor', 56],
  ['light_gray_stained_glass', 48],
  ['carrots', 41],
  ['potatoes', 41],
  ['spruce_stairs', 38],
  ['ladder', 38],
  ['spruce_log', 35],
  ['sugar_cane', 30],
  ['bookshelf', 26],
  ['piston', 20],
  ['lever', 20],
  ['piston_head', 20],
  ['sand', 19],
  ['dispenser', 16],
  ['iron_chain', 16],
  ['blast_furnace', 11],
  ['furnace', 10],
  ['redstone_lamp', 10],
  ['redstone_block', 10],
  ['smoker', 8],
  ['lectern', 8],
  ['brewing_stand', 7],
  ['spruce_fence_gate', 6],
  ['fletching_table', 5],
  ['chiseled_bookshelf', 5],
  ['lily_pad', 4],
  ['oak_button', 4],
  ['spruce_shelf', 4],
  ['cauldron', 4],
  ['red_bed', 4],
  ['tube_coral_block', 3],
  ['composter', 3],
  ['beehive', 3],
  ['iron_door', 2],
  ['rail', 2],
  ['stone_button', 2],
  ['oak_trapdoor', 2],
  ['potted_flowering_azalea_bush', 2],
  ['smithing_table', 1],
  ['grindstone', 1],
  ['enchanting_table', 1],
  ['anvil', 1],
  ['fire_coral', 1],
  ['seagrass', 1],
  ['tube_coral', 1],
  ['sea_pickle', 1],
];
const BASE_MATERIALS_TOTAL = BASE_MATERIALS.reduce((a, [, c]) => a + c, 0);

// 45x45x16 box centred on the bot (x/z), anchored at feet y.
function havenScanOrigin(pos) {
  return {
    x: Math.floor(pos.x) - 22,
    y: Math.floor(pos.y),
    z: Math.floor(pos.z) - 22,
  };
}

// Count a scanned Map ("x,y,z" -> {name}) into totals.
function countScannedBlocks(scanned, size = PASTE_SIZE) {
  const counts = new Map();
  let air = 0; let unknown = 0; let nonAir = 0;
  for (let y = 0; y < size.y; y += 1) {
    for (let z = 0; z < size.z; z += 1) {
      for (let x = 0; x < size.x; x += 1) {
        const cell = scanned.get(`${x},${y},${z}`);
        const name = cell ? normalizeScanBlockName(cell.name) : 'unknown';
        if (name === 'unknown') unknown += 1;
        else if (name === 'air') air += 1;
        else { nonAir += 1; counts.set(name, (counts.get(name) || 0) + 1); }
      }
    }
  }
  return { nonAir, air, unknown, counts: [...counts.entries()].sort((a, b) => b[1] - a[1]) };
}


// v2.7.42 Haven ceiling/floor column scan helpers.
// Pure + unit-tested. Column: Map y -> { name, boundingBox }
// (boundingBox from mineflayer/prismarine-block: 'block' for
// solid-ish blocks incl. slabs/fences, 'empty' for torches,
// carpet, plants...). Missing key = unloaded/unknown cell.
const HAVEN_CEILING_MAX_Y = 120;
const HAVEN_FLOOR_MIN_Y = -64;
const HAVEN_CEILING_OFFSETS = [
  [0, 0], [4, 0], [-4, 0], [0, 4], [0, -4],
  [4, 4], [-4, -4], [4, -4], [-4, 4],
];

function isSolidScanBlock(cell) {
  if (!cell) return false;
  const name = normalizeScanBlockName(cell.name);
  if (name === 'air' || name === 'water' || name === 'lava' || name === 'unknown') return false;
  if (cell.boundingBox) return cell.boundingBox === 'block';
  return true;
}

// First solid block at/above startY, up to maxY. Stops at
// the first unknown (unloaded) cell instead of guessing
// past it: { y, name } | { y: null, unknownAt } | { y: null }.
function findCeilingInColumn(column, startY, maxY = HAVEN_CEILING_MAX_Y) {
  for (let y = startY; y <= maxY; y += 1) {
    const cell = column.get(y);
    if (!cell) return { y: null, name: null, unknownAt: y };
    if (isSolidScanBlock(cell)) return { y, name: normalizeScanBlockName(cell.name), unknownAt: null };
  }
  return { y: null, name: null, unknownAt: null };
}

// First solid block at/below startY, down to minY.
function findFloorInColumn(column, startY, minY = HAVEN_FLOOR_MIN_Y) {
  for (let y = startY; y >= minY; y -= 1) {
    const cell = column.get(y);
    if (!cell) return { y: null, name: null, unknownAt: y };
    if (isSolidScanBlock(cell)) return { y, name: normalizeScanBlockName(cell.name), unknownAt: null };
  }
  return { y: null, name: null, unknownAt: null };
}

// Consensus ceiling Y across columns: the most common
// ceiling Y (ties -> lowest Y), plus range. A hanging
// lantern in one column won't move the consensus.
function summarizeCeilingColumns(results) {
  const ys = results.map((r) => r.ceiling && r.ceiling.y).filter((y) => y !== null && y !== undefined);
  if (!ys.length) return { consensusY: null, consensusCount: 0, columnsWithCeiling: 0, minY: null, maxY: null };
  const counts = new Map();
  for (const y of ys) counts.set(y, (counts.get(y) || 0) + 1);
  let consensusY = null; let consensusCount = 0;
  for (const [y, c] of [...counts.entries()].sort((a, b) => a[0] - b[0])) {
    if (c > consensusCount) { consensusY = y; consensusCount = c; }
  }
  return {
    consensusY,
    consensusCount,
    columnsWithCeiling: ys.length,
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

// Per-layer ASCII maps of the whole box (rows = z0..z44,
// chars = x0..x44) with a global legend, so the full build
// can be reconstructed from the logs alone.
function buildScanMaps(scanned, size = PASTE_SIZE) {
  const palette = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=<>@^~';
  const legend = new Map(); // name -> char
  const charFor = (name) => {
    if (name === 'air') return '.';
    if (name === 'unknown') return '?';
    if (!legend.has(name)) legend.set(name, palette[legend.size % palette.length]);
    return legend.get(name);
  };
  const layers = [];
  for (let y = 0; y < size.y; y += 1) {
    const rows = [];
    for (let z = 0; z < size.z; z += 1) {
      let row = '';
      for (let x = 0; x < size.x; x += 1) {
        const cell = scanned.get(`${x},${y},${z}`);
        row += charFor(cell ? normalizeScanBlockName(cell.name) : 'unknown');
      }
      rows.push(row);
    }
    layers.push({ y, rows });
  }
  return { legend: [...legend.entries()].map(([name, ch]) => [ch, name]), layers };
}

// Sample blocks that prove the v9 paste landed (local coords,
// each verified against the v9 schematic). Tuff floor +
// redstone lamp + end rod + spruce shelf + super smelter +
// dripstone are v9-specific: the v8 build at this site
// cannot false-positive them, so a restart inside the
// window can safely skip a finished paste.
const PASTE_SAMPLES = [
  { name: 'fountain water', at: [22, 0, 21], block: 'water' },
  { name: 'fountain lantern', at: [22, 3, 22], block: 'lantern' },
  { name: 'trading lectern', at: [3, 3, 4], block: 'lectern' },
  { name: 'trading piston under villager', at: [3, 1, 3], block: 'piston' },
  { name: 'trading back panel', at: [3, 3, 2], block: 'spruce_trapdoor' },
  { name: 'trading face trapdoor', at: [3, 4, 4], block: 'spruce_trapdoor' },
  { name: 'trading last workstation', at: [41, 3, 4], block: 'smoker' },
  { name: 'trading lever', at: [3, 1, 6], block: 'lever' },
  { name: 'carrot farm', at: [3, 1, 28], block: 'carrots' },
  { name: 'v19 NW cane', at: [4, 9, 1], block: 'sugar_cane' },
  { name: 'v19 enchanting table', at: [22, 8, 3], block: 'enchanting_table' },
  { name: 'v19 armor pedestal', at: [2, 8, 20], block: 'calcite' },
  { name: 'balcony fence', at: [8, 8, 15], block: 'oak_fence' },
  { name: 'stair landing floor', at: [20, 7, 8], block: 'spruce_planks' },
    { name: 'crop chest outside', at: [12, 0, 34], block: 'chest' },
  { name: 'v19 SE aquarium glass', at: [39, 9, 41], block: 'glass' },
  { name: 'ground partition', at: [18, 2, 10], block: 'spruce_planks' },
  { name: 'reserved lift shaft', at: [26, 4, 42], block: 'ladder' },
  { name: 'storage trapped chest', at: [2, 3, 21], block: 'trapped_chest' },
  { name: 'v19 storage lantern hung', at: [5, 6, 15], block: 'lantern' },
  { name: 'v20 centre floor clean', at: [31, 0, 14], block: 'polished_tuff' },
  { name: 'v20 pond east carpet', at: [31, 1, 22], block: 'red_carpet' },
  { name: 'v19 bedroom bed south-middle', at: [21, 8, 43], block: 'red_bed' },
  { name: 'v19 NE reserved marker', at: [38, 12, 3], block: 'lantern' },
  { name: 'v10 lift ladder', at: [18, 4, 42], block: 'ladder' },
  { name: 'v10 tuff floor', at: [15, 0, 15], block: 'tuff_bricks' },
  { name: 'v10 redstone lamp', at: [14, 14, 14], block: 'redstone_lamp' },
  { name: 'v10 reserved NE floor', at: [39, 0, 11], block: 'polished_tuff' },
  { name: 'v19 brewing stand', at: [42, 8, 21], block: 'brewing_stand' },
  { name: 'v10 carpet path', at: [22, 1, 30], block: 'red_carpet' },
  { name: 'v25 north smelter floor clean', at: [31, 0, 9], block: 'polished_tuff' },
  { name: 'v25 north smelter floor grout', at: [30, 0, 10], block: 'tuff_bricks' },
  { name: 'v19 SE aquarium water', at: [40, 9, 42], block: 'water' },
  { name: 'v19 enchant bookshelf', at: [22, 8, 1], block: 'bookshelf' },
  { name: 'v19 walkway carpet', at: [22, 8, 6], block: 'red_carpet' },
  { name: 'v19 SE aquarium glass roof', at: [41, 11, 41], block: 'glass' },
  { name: 'v19 armor shelf', at: [1, 8, 20], block: 'spruce_shelf' },
  { name: 'v19 SW nether reserved marker', at: [6, 12, 40], block: 'lantern' },
  { name: 'v19 NW cane water', at: [4, 8, 2], block: 'water' },
  { name: 'v19 bedroom barrel', at: [20, 8, 43], block: 'barrel' },
  { name: 'v12 south storage chest', at: [43, 1, 38], block: 'chest' },
  { name: 'v21 east wall furnace', at: [42, 1, 11], block: 'furnace' },
  { name: 'v21 east wall output chest flush', at: [43, 0, 14], block: 'chest' },
  { name: 'v21 east wall input chest', at: [42, 3, 17], block: 'chest' },
  { name: 'v22 SE empty floor sheep A', at: [28, 0, 31], block: 'polished_tuff' },
  { name: 'v22 SE empty floor chicken', at: [41, 0, 31], block: 'polished_tuff' },
  { name: 'v22 SE carpet walkway', at: [32, 1, 35], block: 'red_carpet' },
  { name: 'v22 SE empty floor low sheep', at: [28, 0, 39], block: 'polished_tuff' },
  { name: 'v24 partition wall north', at: [14, 12, 3], block: 'spruce_planks' },
  { name: 'v24 partition top north', at: [14, 13, 3], block: 'spruce_planks' },
  { name: 'v24 partition post north', at: [30, 13, 1], block: 'stripped_spruce_log' },
  { name: 'v24 partition wall east', at: [41, 12, 14], block: 'spruce_planks' },
  { name: 'v24 partition lintel south', at: [30, 11, 38], block: 'spruce_planks' },
  { name: 'v24 partition wall west', at: [3, 12, 30], block: 'spruce_planks' },
];

// Interior spots where the schematic has air — after a proper
// clear these must be air, and they stay air after the paste.
const PASTE_AIR_SAMPLES = [
  { name: 'zombie corridor air', at: [8, 2, 2], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'trading cell air', at: [3, 3, 3], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'atrium air', at: [22, 5, 22], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'storage air', at: [12, 4, 13], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'smelting air', at: [31, 4, 13], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'crop farm air', at: [5, 4, 29], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v22 SE sheep air', at: [29, 5, 31], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v19 NE reserved air', at: [38, 9, 3], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'reserved NE khop air', at: [39, 3, 11], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'balcony opening air', at: [15, 7, 20], block: 'air', accept: ['air', 'cave_air', 'chain'] },
  { name: 'v19 SW nether reserved air', at: [6, 9, 40], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v19 west walkway air', at: [6, 9, 20], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v20 centre island air', at: [31, 2, 15], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v22 chicken farm air', at: [41, 3, 31], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v22 low sheep air', at: [29, 3, 39], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v24 partition doorway air', at: [14, 9, 6], block: 'air', accept: ['air', 'cave_air'] },
  { name: 'v25 north smelter air', at: [31, 2, 9], block: 'air', accept: ['air', 'cave_air'] },
];

// Shell samples (world coords): walls on all four sides,
// ceiling, floor under the base, tunnel closed end, and the
// sealed old tunnel above the new entrance.
const PASTE_WALL_SAMPLES = [
  { name: 'north wall', worldAt: [322, 30, 299], block: 'deepslate_bricks' },
  { name: 'south wall', worldAt: [310, 30, 345], block: 'deepslate_bricks' },
  { name: 'west wall', worldAt: [299, 30, 322], block: 'deepslate_bricks' },
  { name: 'east wall', worldAt: [345, 30, 322], block: 'deepslate_bricks' },
  { name: 'ceiling', worldAt: [322, 39, 322], block: 'deepslate_tiles' },
  { name: 'floor under', worldAt: [322, 22, 322], block: 'deepslate_tiles' },
  { name: 'tunnel closed end', worldAt: [322, 25, 351], block: 'deepslate_bricks' },
  { name: 'old tunnel sealed', worldAt: [322, 32, 348], block: 'deepslate_bricks' },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

// ------------------------------------------------------- pure helpers
// (exported at the bottom so bot.test.js can verify them)

class RecentKeys {
  constructor(windowMs, maxEntries = 500) {
    this.windowMs = windowMs;
    this.maxEntries = maxEntries;
    this.seen = new Map(); // key -> timestamp
  }

  // Returns true the first time a key is seen inside the window,
  // false for a duplicate. Callers forward only on `true`.
  firstTime(key, now = Date.now()) {
    for (const [k, t] of this.seen) {
      if (now - t > this.windowMs) this.seen.delete(k);
    }
    if (this.seen.has(key)) return false;
    this.seen.set(key, now);
    if (this.seen.size > this.maxEntries) {
      this.seen.delete(this.seen.keys().next().value);
    }
    return true;
  }
}

function normalizeDiscordContent(content) {
  // One Discord line must become at most one Minecraft chat:
  // collapse runs of whitespace into single spaces.
  return String(content || '').replace(/\s+/g, ' ').trim();
}

// The user often pastes several commands as ONE Discord message
// with line breaks ("dropinv 7\n/shard withdraw 500\n...").
// Each line is its own command/chat, processed in order —
// without this split the whole block used to collapse into one
// garbled chat line and nothing in it worked.
const MAX_BRIDGE_LINES = 10;

function splitBridgeLines(content) {
  return String(content || '')
    .split('\n')
    .map((line) => normalizeDiscordContent(line))
    .filter(Boolean)
    .slice(0, MAX_BRIDGE_LINES);
}

function isPlayerlistMessage(content) {
  return normalizeDiscordContent(content).toLowerCase() === 'playerlist';
}

// The user's own slot numbering for the Dropinv command, chosen
// by the user: counting starts at the BOTTOM-LEFT of the screen
// (the hotbar's leftmost slot is 1) and goes up row by row:
//   user  1-9   = hotbar        (window 36-44)
//   user 10-18  = bag row above hotbar (window 27-35)
//   user 19-27  = next bag row  (window 18-26)
//   user 28-36  = top bag row   (window  9-17)
const USER_ROW_WINDOW_STARTS = [36, 27, 18, 9];

function userSlotToWindowSlot(userSlot) {
  if (!Number.isInteger(userSlot) || userSlot < 1 || userSlot > 36) return null;
  const row = Math.floor((userSlot - 1) / 9); // 0 = hotbar (bottom)
  const col = (userSlot - 1) % 9;
  return USER_ROW_WINDOW_STARTS[row] + col;
}

// Parses the custom Discord command for dropping inventory items.
// There is deliberately NO drop-everything mode (the user said
// they do not want one) — a slot number is always required:
//   "Dropinv 8"    -> { mode: 'slot', userSlot: 8, windowSlot: 43 }
//   "Dropinv"      -> { mode: 'invalid' } (number missing)
//   "Dropinv xyz"  -> { mode: 'invalid' } (starts like the command)
//   anything else  -> null (not a drop command)
function parseDropCommand(content) {
  const text = normalizeDiscordContent(content);
  const mSlot = text.match(/^dropinv\s+(\d{1,2})$/i);
  if (mSlot) {
    const userSlot = parseInt(mSlot[1], 10);
    const windowSlot = userSlotToWindowSlot(userSlot);
    if (windowSlot !== null) return { mode: 'slot', userSlot, windowSlot };
    return { mode: 'invalid' };
  }
  if (/^dropinv(\s|$)/i.test(text)) return { mode: 'invalid' };
  return null;
}

// Labelled per server so the two player lists can never be
// confused ("HavenCraft 5 online: ..." / "Kingdom 3 online:
// ..."). With no label the original "Server N online: ..."
// shape is kept, so old tests and old habits still hold.
function formatPlayerList(usernames, label = 'Server') {
  const names = Array.isArray(usernames) ? usernames : [];
  return `${label} ${names.length} online: ${names.join(', ')}`;
}

// --- Auto-sleep (v2.7.0) -------------------------------------
// When night falls the bot sleeps on its own in a nearby bed
// and wakes at dawn. The night window mirrors mineflayer's
// own rule in its bed plugin (timeOfDay 12541..23458), plus
// thunderstorms, when sleeping is allowed even in daytime.
function isBedBlock(block) {
  return Boolean(block && typeof block.name === 'string' && block.name.endsWith('_bed'));
}

function canSleepNow(timeOfDay, isRaining, thunderState) {
  if (typeof timeOfDay !== 'number') return false;
  const thunderstorm = Boolean(isRaining) && Number(thunderState) > 0;
  return thunderstorm || (timeOfDay >= 12541 && timeOfDay <= 23458);
}

function findNearestBed(activeBot, maxDistance = SLEEP_BED_MAX_DISTANCE) {
  if (!activeBot || typeof activeBot.findBlock !== 'function') return null;
  return activeBot.findBlock({ matching: isBedBlock, maxDistance }) || null;
}

// Sleep diagnostics (v2.7.1): the hostile mobs the bot itself
// can see within a radius, with their positions. The server
// counts mobs the bot cannot see (e.g. above the bed, outside
// the bot's view), so this line tells a monster problem apart
// from a permission problem: no mobs listed here + a failed
// sleep = the server is refusing the click, not a monster.
const SLEEP_DIAGNOSTIC_RADIUS = 10;

function findHostileMobsNearby(activeBot, maxDistance = SLEEP_DIAGNOSTIC_RADIUS) {
  if (!activeBot || !activeBot.entity || !activeBot.entities) return [];
  const myPos = activeBot.entity.position;
  return Object.values(activeBot.entities)
    .filter((e) => e && e.kind === 'Hostile mobs' && e.position && myPos.distanceTo(e.position) <= maxDistance)
    .map((e) => {
      const p = e.position.floored();
      return `${e.name || 'mob'} @ ${p.x},${p.y},${p.z}`;
    });
}

// Hunger diagnostics (v2.7.3): mineflayer keeps bot.health,
// bot.food and bot.foodSaturation (each 0-20) from the
// server's health packets. The bot never eats, so at food 0
// it takes starvation damage — damage wakes a sleeping
// player, which matches waking ~5s after falling asleep with
// no mobs nearby. Missing numbers (bot not spawned yet, old
// test fakes) report as 'unknown' instead of crashing.
function describeVitals(activeBot) {
  if (!activeBot) return 'health/food unknown';
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const health = num(activeBot.health);
  const food = num(activeBot.food);
  const saturation = num(activeBot.foodSaturation);
  if (health === null && food === null && saturation === null) return 'health/food unknown';
  const fmt = (v) => (v === null ? '?' : String(v));
  return `health ${fmt(health)}/20, food ${fmt(food)}/20, saturation ${fmt(saturation)}`;
}

// Sleep with a longer wait (v2.7.2): mineflayer's sleep() does
// all the pre-checks (night, bed, occupied, too far, monsters
// it can see) and clicks the bed, but it gives up after only
// 3s ("bot is not sleeping"). A laggy server may answer the
// click later than that — the bot still falls asleep, just
// after mineflayer stopped waiting. So on that one error only,
// keep waiting (up to timeoutMs from the click) for the bot's
// own 'sleep' event; any other error (monsters, occupied bed,
// too far) fails at once, as before.
async function sleepWithLongerWait(activeBot, bed, timeoutMs = SLEEP_WAIT_MS) {
  let timer = null;
  let onSleep = null;
  const slept = new Promise((resolve) => {
    onSleep = () => {
      if (timer) clearTimeout(timer);
      resolve(true);
    };
    timer = setTimeout(() => {
      if (typeof activeBot.removeListener === 'function') activeBot.removeListener('sleep', onSleep);
      resolve(false);
    }, timeoutMs);
    activeBot.once('sleep', onSleep);
  });
  try {
    await activeBot.sleep(bed);
    return;
  } catch (err) {
    if (err && err.message === 'bot is not sleeping' && (await slept)) return;
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    if (onSleep && typeof activeBot.removeListener === 'function') activeBot.removeListener('sleep', onSleep);
    // v2.7.3: mineflayer's own sleep() leaves its 'sleep' listener
    // behind when it times out, so failed attempts pile listeners
    // up (MaxListenersExceededWarning — seen on Kingdom, which
    // never sleeps). Clear them all here: the only 'sleep'
    // listeners in this codebase are mineflayer's wait and the
    // one above, both already done by now.
    if (typeof activeBot.removeAllListeners === 'function') activeBot.removeAllListeners('sleep');
  }
}

// One sleep attempt per check: silent when it is day, when
// the bot is already asleep, or when no bed is nearby (e.g.
// Kingdom, where no bed sits next to the bot). A failed
// attempt (monsters nearby, bed occupied, too far) logs once
// and then waits out the retry cooldown instead of spamming.
async function tryAutoSleep(conn, activeBot) {
  if (!activeBot || !activeBot.entity || activeBot.isSleeping || conn.sleeping) return;
  const timeOfDay = activeBot.time && activeBot.time.timeOfDay;
  if (!canSleepNow(timeOfDay, activeBot.isRaining, activeBot.thunderState)) return;
  if (Date.now() - conn.lastSleepAttemptAt < SLEEP_RETRY_COOLDOWN_MS) return;
  let bed = null;
  try {
    bed = findNearestBed(activeBot, SLEEP_BED_MAX_DISTANCE);
  } catch {
    return; // chunks not ready yet — try again on the next check
  }
  if (!bed) return;
  conn.lastSleepAttemptAt = Date.now();
  conn.sleeping = true;
  // Diagnostic (v2.7.1): what the bot sees right before the
  // click — bed distance, game time, and the hostile mobs in
  // range. The server may still refuse for a mob the bot cannot
  // see, but this line shows whether the bot itself sees one.
  try {
    const bedPos = bed.position.floored();
    const dist = activeBot.entity.position.distanceTo(bed.position).toFixed(1);
    const hostiles = findHostileMobsNearby(activeBot, SLEEP_DIAGNOSTIC_RADIUS);
    log(`[${conn.label}] Sleep attempt: timeOfDay=${timeOfDay}, bed at ${bedPos.x},${bedPos.y},${bedPos.z} (${dist} blocks), hostile mobs within ${SLEEP_DIAGNOSTIC_RADIUS} blocks: ${hostiles.length ? hostiles.join('; ') : 'none'}, ${describeVitals(activeBot)}.`);
  } catch {}
  try {
    await sleepWithLongerWait(activeBot, bed, conn.sleepWaitMs || SLEEP_WAIT_MS);
    log(`[${conn.label}] Sleeping in a nearby bed for the night.`);
  } catch (err) {
    log(`[${conn.label}] Could not sleep:`, err && err.message ? err.message : err);
  } finally {
    conn.sleeping = false;
  }
}

// Yaw (radians, mineflayer convention) an entity at `fromPos`
// would need in order to face `toPos` horizontally.
function yawToFace(fromPos, toPos) {
  return Math.atan2(-(toPos.x - fromPos.x), -(toPos.z - fromPos.z));
}

function angularDifference(a, b) {
  let diff = (a - b) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

// Fallback parser for servers whose chat format mineflayer's
// built-in 'chat' pattern does not recognise. It only accepts a
// message when a KNOWN online player's name appears near the
// start of the string, followed by a chat separator — so system
// lines like "Steve joined the game" are never forwarded.
// Returns { username, message } or null.
function parseMessagestrAsPlayerChat(text, onlineUsernames, selfUsername) {
  if (!text || !Array.isArray(onlineUsernames)) return null;
  const str = String(text);
  for (const username of onlineUsernames) {
    if (!username || username === selfUsername) continue;
    const idx = str.indexOf(username);
    if (idx < 0 || idx > 32) continue;
    const before = idx === 0 ? '' : str[idx - 1];
    if (before && /[A-Za-z0-9_]/.test(before)) continue;
    const rest = str.slice(idx + username.length);
    // A real chat separator is required — a bare space is not
    // enough, which is what keeps "Steve joined the game" out.
    // An optional rank tag in brackets may sit between the name
    // and the separator ("MOD Name [✦] » text") — this server
    // renders ranked chat exactly like that.
    const m = rest.match(/^\s*(?:\[[^\]]{0,24}\]\s*)?[»>:~-]\s+(\S[\s\S]*)$/) ||
      rest.match(/^>\s+(\S[\s\S]*)$/);
    if (m) return { username, message: m[1].trim() };
  }
  return null;
}

function isLookingAt(entity, targetPos) {
  if (!entity || !entity.position || typeof entity.yaw !== 'number' || !targetPos) return false;
  const needed = yawToFace(entity.position, targetPos);
  return angularDifference(entity.yaw, needed) <= LOOK_TOLERANCE_RAD;
}

// Server (system) lines: the user wants everything the server
// shows the bot to appear in Discord — plugin notices (Vote,
// AuctionHouse, Combat, Teleport, Shards...), command results,
// and even messages sent from the server console. So system
// lines are forwarded raw, minus a small noise/safety list:
// join/leave lines, and anything carrying a /login or /register
// command (AuthMe prompts — and a hard safety rule: a line with
// a login command in it must never be mirrored anywhere).
const SERVER_LINE_NOISE = [
  /joined the game/i,
  /left the game/i,
  /\/(login|register)\b/i,
  // Other players' AFK announcements ("• X is now AFK.") —
  // ambient server events the user does not want mirrored.
  /\bis now AFK\b/i,
  /\bis no longer AFK\b/i,
  // Advancement / goal announcements for other players.
  /\bhas made the advancement\b/i,
  /\bhas reached the goal\b/i,
  /\bhas completed the challenge\b/i,
  /\bhas earned the achievement\b/i,
  // v2.7.6: MCServerHost free-plan ad — the Kingdom server
  // broadcasts "Hosted by MCServerHost.com | Free Minecraft
  // Hosting." every 15 minutes and the bot used to forward
  // every copy to Discord (the #sasuke_bot_panel_dh spam on
  // 2026-12-01). The ad itself cannot be switched off on the
  // free plan; the bot just stops mirroring it.
  /hosted by mcserverhost/i,
];

// Death messages ("X was slain by Y", "X was smashed by Z",
// "X died", ...). The user's rule (2026-10-18): who killed
// whom is none of his concern — EXCEPT when the victim is
// the bot itself; that one line comes through.
const DEATH_LINE_PATTERNS = [
  /\bwas slain by\b/i,
  /\bwas (smashed|crushed|obliterated|destroyed|murdered|annihilated|vaporized|fireballed|skewered|pummeled) by\b/i,
  /\bwas killed by\b/i,
  /\bwas shot by\b/i,
  /\bwas blown up\b/i,
  /\bwas impaled\b/i,
  /\bwas squashed\b/i,
  /\btried to swim in lava\b/i,
  /\bhit the ground too hard\b/i,
  /\bfell (out of the world|from a high place)\b/i,
  /\b(drowned|burned to death|went up in flames|starved to death|suffocated|withered away|froze to death|died)\b/i,
];

function isDeathMessage(str) {
  return DEATH_LINE_PATTERNS.some((re) => re.test(str));
}

// Death messages begin with the victim's name, so the bot's
// own death is the line that starts with the bot's username.
function isOwnDeathMessage(str, selfUsername) {
  if (!selfUsername) return false;
  const esc = selfUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${esc}\\b`).test(str);
}

// Categories the user explicitly does NOT want mirrored to
// Discord (confirmed 2026-10-17): Vote, AuctionHouse (AH) and
// Combat plugin lines, in any of their sender shapes
// ("<Vote> ...", "Vote » ...", "[AH] ...").
const EXCLUDED_NOTICE_SENDERS = new Set(['vote', 'ah', 'auctionhouse', 'auction house', 'combat']);

function noticeSenderOf(str) {
  const m = str.match(/^<([^<>]{1,40})>/) ||
    str.match(/^\[([^\[\]]{1,40})\]/) ||
    str.match(/^([A-Za-z][A-Za-z ]{0,30})\s*»/);
  return m ? m[1].trim().toLowerCase() : null;
}

function isExcludedCategoryLine(str) {
  const sender = noticeSenderOf(str);
  return sender !== null && EXCLUDED_NOTICE_SENDERS.has(sender);
}

function shouldForwardRawLine(text, selfUsername) {
  if (!text) return false;
  const str = String(text).trim();
  if (!str) return false;
  if (SERVER_LINE_NOISE.some((re) => re.test(str))) return false;
  if (isExcludedCategoryLine(str)) return false;
  // The server echo of the bot's OWN outgoing whisper
  // ("[me -> Player] hi"): the bridge already knows what it
  // sent, so mirroring the echo back is pure noise — and it
  // used to arrive twice, in two different shapes.
  if (/^\[me\s*->/i.test(str)) return false;
  // Death messages: only the bot's own death comes through.
  if (isDeathMessage(str)) return isOwnDeathMessage(str, selfUsername);
  if (selfUsername) {
    // The bot's own spoken lines never bounce back (loop guard):
    // "<SASUKE_440> ...", "[SASUKE_440] ...", "SASUKE_440 » ...".
    const esc = selfUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`^[<\\[\\(]?\\s*${esc}\\b`).test(str)) return false;
  }
  return true;
}

// This server's plugins also deliver their lines as chat-style
// text with an angle-bracket sender: "<Teleport> Teleport
// request sent to MOD X.", "<Shards> Withdrew 500 Shards...",
// "<Combat> You were attacked by X!". The old deployment
// forwarded those to Discord verbatim (the user has screenshots
// from 2026-10-09); on the current protocol they arrive as
// system-position messages instead of 'chat' events, so they
// are recognised and forwarded here. Returns the full line to
// forward, or null. The bot's own bracketed lines are skipped.
function parseAngleBracketNotice(text, selfUsername) {
  if (!text) return null;
  const str = String(text).trim();
  const m = str.match(/^<([^<>]{1,40})>\s+(\S[\s\S]*)$/);
  if (!m) return null;
  if (selfUsername && m[1] === selfUsername) return null;
  // "<me> ..." is the echo of the bot's own outgoing whisper.
  if (m[1].trim().toLowerCase() === 'me') return null;
  if (EXCLUDED_NOTICE_SENDERS.has(m[1].trim().toLowerCase())) return null;
  if (SERVER_LINE_NOISE.some((re) => re.test(str))) return null;
  return str;
}

// Plugin lines reach the bot in two shapes for the SAME
// event: "Shards » Your Balance: ..." and "<Shards> Your
// Balance: ...". Normalising the single-word "»" form into
// the bracket form makes both copies the identical string,
// so the duplicate guard in sendToDiscord keeps exactly one
// — in the "<Name> text" shape the user prefers. Multi-word
// prefixes (ranked player chat, "MOD Name [✦] » ...") are
// left untouched.
function normalizePluginLine(text) {
  const str = String(text).trim();
  const m = str.match(/^([A-Za-z][A-Za-z0-9_]{0,30}) » ([\s\S]*)$/);
  if (!m) return str;
  return `<${m[1]}> ${m[2]}`;
}

// True when a chat text says the bot's name (whole word, any
// case). Used to ping the user in Discord so a message aimed at
// the bot is not missed.
function mentionsBotName(text, selfUsername) {
  if (!text || !selfUsername) return false;
  const esc = selfUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9_])${esc}([^A-Za-z0-9_]|$)`, 'i').test(String(text));
}

// Appends a Discord user mention (the ping) to a forwarded line.
function appendMention(text, userId) {
  return userId ? `${text} <@${userId}>` : text;
}

// Appends pings for every authorized account at once.
function appendMentionsToAll(text, userIds) {
  const ids = (userIds || []).filter(Boolean);
  return ids.length ? `${text} ${ids.map((id) => `<@${id}>`).join(' ')}` : text;
}

function appendAllMentions(text) {
  return appendMentionsToAll(text, DISCORD_AUTHORIZED_USER_IDS);
}

// True when a Discord user id is one of the authorized
// controller accounts (either of them).
function isAuthorizedUser(userId, userIds) {
  return Array.isArray(userIds) && userIds.includes(userId);
}

// Whispers sent TO the bot, in the shapes this server family
// uses: "[Name -> me] text" (Essentials-style) and the vanilla
// "Name whispers to you: text". Returns { username, message }.
function parseWhisperToBot(text, onlineUsernames) {
  if (!text) return null;
  const str = String(text).trim();
  const m = str.match(/^\[([A-Za-z0-9_]{1,16}) -> me\]\s+(\S[\s\S]*)$/) ||
    str.match(/^([A-Za-z0-9_]{1,16}) whispers to you:\s+(\S[\s\S]*)$/i);
  if (!m) return null;
  if (Array.isArray(onlineUsernames) && onlineUsernames.length > 0 && !onlineUsernames.includes(m[1])) return null;
  return { username: m[1], message: m[2].trim() };
}

// ------------------------------------------------------------ state
// Everything a Minecraft connection needs lives on its own
// connection object, so the two servers never share timers,
// greet cooldowns, watch state, or a drop operation. The
// Discord side is shared (one login), but each connection
// resolves its own channel.

function makeConnection(def) {
  return {
    ...def,
    bot: null, // current Minecraft bot instance (null while reconnecting)
    timers: [],
    reconnectTimer: null,
    reconnectScheduled: false,
    crouching: false,
    lastGreetedAt: new Map(), // username -> last greet timestamp
    // username -> { inside, anchorPos, stillSince, lookingSince }
    playerWatchState: new Map(),
    dropping: false, // one drop operation at a time, per server
    loginWarningLogged: false,
    lastSleepAttemptAt: 0, // last auto-sleep attempt (failed ones wait out the cooldown)
    sleeping: false, // an auto-sleep attempt is in progress right now
    keepaliveVisit: false, // brief Kingdom activity-reset visit in progress
    keepaliveSpawned: false, // the visit reached spawn (activity reset)
    keepaliveDeadline: 0, // stop retrying a sleeping Kingdom after this
    intentionalLeave: false, // leaving a keepalive visit on purpose
    pasteVisit: false, // one-time Kingdom job visit in progress (scan or paste)
    visitKind: null, // 'scan' (v2.7.19 read-only) or 'paste'
    pasteDeadline: 0, // stop retrying a sleeping Kingdom after this
    pasteAttempts: 0, // paste runs started this process
    pasteRunning: false, // the paste command loop is running
    pasteDone: false, // v5 paste finished, in the 60-min stay
    pasteStayUntil: 0, // leave Kingdom once at this time
    visitLeaveTimer: null,
    connectStartedAt: 0, // Haven watchdog: current connect attempt began
    spawnedAt: 0, // Haven watchdog: current bot spawned (0 = not yet)
    lastPacketAt: 0, // Haven watchdog: last packet received
  };
}

const HAVENCRAFT = makeConnection(SERVER_CONFIG.havencraft);
const KINGDOM = makeConnection(SERVER_CONFIG.kingdom);
const CONNECTIONS = [HAVENCRAFT, KINGDOM];
let kingdomKeepaliveTimer = null;

let discordClient = null;
const discordChannels = new Map(); // channelId -> fetched Discord channel
let discordReady = false;
let discordLastReadyAt = 0; // last time the gateway reported ready
let discordClientCreatedAt = 0; // when the current client was created
let discordWatchdogStarted = false;
const discordInboundProcessed = new RecentKeys(10 * 60_000, 500); // by message id
const discordOutboundSent = new RecentKeys(3_000, 200); // by exact text

// --------------------------------------------------- Minecraft side

function addTimer(conn, fn, ms) {
  const t = setInterval(fn, ms);
  conn.timers.push(t);
  return t;
}

function clearTimers(conn) {
  for (const t of conn.timers) clearInterval(t);
  conn.timers = [];
}

async function doubleCrouch(conn, activeBot) {
  if (conn.crouching || !activeBot || !activeBot.entity || activeBot.isSleeping) return;
  conn.crouching = true;
  try {
    for (let i = 0; i < 2; i++) {
      activeBot.setControlState('sneak', true);
      await sleep(350);
      activeBot.setControlState('sneak', false);
      await sleep(250);
    }
  } catch {
    // Bot disconnected mid-crouch — the reconnect handler takes over.
  } finally {
    conn.crouching = false;
    try { activeBot.setControlState('sneak', false); } catch {}
  }
}

function randomLook(activeBot) {
  if (!activeBot.entity || activeBot.isSleeping) return;
  const yaw = Math.random() * Math.PI * 2 - Math.PI;
  const pitch = Math.random() * 0.8 - 0.4; // -0.4 .. +0.4 rad
  activeBot.look(yaw, pitch, true).catch(() => {});
}

async function lookAndCrouch(conn, activeBot, player) {
  try {
    const height = typeof player.height === 'number' ? player.height : 1.62;
    await activeBot.lookAt(player.position.offset(0, height, 0), true);
  } catch {}
  await doubleCrouch(conn, activeBot);
}

// Preserved behaviour, refined by the current spec:
//  - a player ENTERING the 6-block range is greeted once
//    (look + double-crouch), at most once per minute per player;
//  - a player who then stands still and keeps watching the bot
//    for a full minute is greeted again (look + double-crouch),
//    and that minute starts over after each such greeting.
async function scanNearbyPlayers(conn, activeBot) {
  if (!activeBot.entity || conn.crouching || activeBot.isSleeping) return;
  const now = Date.now();
  const myPos = activeBot.entity.position;

  const nearby = Object.values(activeBot.entities)
    .filter((e) =>
      e &&
      e.type === 'player' &&
      e.username &&
      e.username !== activeBot.username &&
      e.position &&
      myPos.distanceTo(e.position) <= GREET_RANGE_BLOCKS)
    .sort((a, b) => myPos.distanceTo(a.position) - myPos.distanceTo(b.position));

  const nearbyNames = new Set(nearby.map((p) => p.username));

  // Forget players who left the range, so coming back in counts
  // as a fresh entry (still subject to the 1-minute cooldown).
  for (const name of Array.from(conn.playerWatchState.keys())) {
    if (!nearbyNames.has(name)) conn.playerWatchState.delete(name);
  }

  for (const player of nearby) {
    let state = conn.playerWatchState.get(player.username);

    if (!state) {
      // Fresh entry into range.
      state = {
        anchorPos: player.position.clone(),
        stillSince: now,
        lookingSince: isLookingAt(player, myPos) ? now : null,
      };
      conn.playerWatchState.set(player.username, state);

      const last = conn.lastGreetedAt.get(player.username) || 0;
      if (now - last >= GREET_COOLDOWN_MS) {
        conn.lastGreetedAt.set(player.username, now);
        log(`[${conn.label}] Player nearby: ${player.username} — greeting`);
        await lookAndCrouch(conn, activeBot, player);
      }
      continue;
    }

    // Track standing still: any real move restarts the anchor.
    if (player.position.distanceTo(state.anchorPos) > STILL_MAX_MOVE_BLOCKS) {
      state.anchorPos = player.position.clone();
      state.stillSince = now;
    }

    // Track watching continuously.
    if (isLookingAt(player, myPos)) {
      if (state.lookingSince === null) state.lookingSince = now;
    } else {
      state.lookingSince = null;
    }

    const watchedFor = state.lookingSince === null
      ? 0
      : Math.min(now - state.stillSince, now - state.lookingSince);

    if (watchedFor >= WATCH_GREET_AFTER_MS) {
      state.stillSince = now;
      state.lookingSince = now;
      conn.lastGreetedAt.set(player.username, now);
      log(`[${conn.label}] Player watching for 1 minute: ${player.username} — greeting`);
      await lookAndCrouch(conn, activeBot, player);
      break; // one greeting per scan
    }
  }
}

function scheduleReconnect(conn, wasSpawned) {
  // Paste visit: retry inside the visit window (a sleeping
  // Kingdom, or a mid-paste disconnect — the re-run checks
  // sample blocks first and skips work already done).
  if (conn.pasteVisit) {
    clearTimers(conn);
    conn.playerWatchState.clear();
    if ((conn.pasteStayUntil && Date.now() < conn.pasteStayUntil)
        || (Date.now() < conn.pasteDeadline && conn.pasteAttempts < PASTE_MAX_ATTEMPTS)) {
      if (conn.reconnectScheduled) return;
      conn.reconnectScheduled = true;
      log(`[${conn.label}] ${conn.visitKind === 'scan' ? 'Scan' : 'Paste'} visit: reconnecting in ${Math.round(RETRY_WHEN_SERVER_DOWN_MS / 1000)}s to continue the job...`);
      conn.reconnectTimer = setTimeout(() => {
        conn.reconnectScheduled = false;
        if (conn.pasteVisit) createBot(conn);
      }, RETRY_WHEN_SERVER_DOWN_MS);
      return;
    }
    finishPasteVisit(conn, false);
    return;
  }
  // Keepalive visit: a disconnect before spawn usually means
  // Kingdom was asleep and is now waking — retry inside the
  // visit window. A disconnect after spawn means the join was
  // recorded, so the visit has done its job.
  if (conn.keepaliveVisit) {
    clearTimers(conn);
    conn.playerWatchState.clear();
    if (!wasSpawned && Date.now() < conn.keepaliveDeadline) {
      if (conn.reconnectScheduled) return;
      conn.reconnectScheduled = true;
      log(`[${conn.label}] Keepalive visit: server not awake yet, retrying in ${Math.round(RETRY_WHEN_SERVER_DOWN_MS / 1000)}s...`);
      conn.reconnectTimer = setTimeout(() => {
        conn.reconnectScheduled = false;
        if (conn.keepaliveVisit) createBot(conn);
      }, RETRY_WHEN_SERVER_DOWN_MS);
      return;
    }
    finishKingdomKeepaliveVisit(conn, wasSpawned);
    return;
  }
  if (conn.reconnectScheduled) return;
  conn.reconnectScheduled = true;
  clearTimers(conn);
  conn.playerWatchState.clear();

  const delay = wasSpawned ? RECONNECT_AFTER_DISCONNECT_MS : RETRY_WHEN_SERVER_DOWN_MS;
  log(`[${conn.label}] Reconnecting in ${Math.round(delay / 1000)}s...`);
  conn.reconnectTimer = setTimeout(() => {
    conn.reconnectScheduled = false;
    createBot(conn);
  }, delay);
}

// ------------------------------------------------ Kingdom keepalive
// Brief visits every 3.5 days while Kingdom is otherwise off,
// so MCServerHost never reaches its 5-day suspension / 7-day
// deletion lines. HavenCraft is untouched by all of this.

function scheduleKingdomKeepalive(delayMs, reason) {
  if (!SERVER_CONFIG.kingdomKeepaliveEnabled) return;
  if (kingdomKeepaliveTimer) clearTimeout(kingdomKeepaliveTimer);
  const at = new Date(Date.now() + delayMs).toISOString();
  log(`[Kingdom] Keepalive visit scheduled (${reason}) at ${at}.`);
  kingdomKeepaliveTimer = setTimeout(() => {
    kingdomKeepaliveTimer = null;
    startKingdomKeepaliveVisit();
  }, delayMs);
}

function scheduleKingdomKeepaliveStartup() {
  scheduleKingdomKeepalive(kingdomKeepaliveStartupDelayMs(), 'startup');
}

function startKingdomKeepaliveVisit() {
  if (!SERVER_CONFIG.kingdomKeepaliveEnabled) return false;
  // Paste visit supersedes any pending keepalive retry: never
  // double-join Kingdom while a paste visit/stay is in progress.
  if (KINGDOM.bot || KINGDOM.keepaliveVisit || KINGDOM.pasteVisit) return false;
  KINGDOM.keepaliveVisit = true;
  KINGDOM.keepaliveSpawned = false;
  KINGDOM.intentionalLeave = false;
  KINGDOM.keepaliveDeadline = Date.now() + KINGDOM_KEEPALIVE_WINDOW_MS;
  log('[Kingdom] Keepalive visit starting — joining briefly to reset the host activity clock.');
  createBot(KINGDOM);
  return true;
}

function finishKingdomKeepaliveVisit(conn, success) {
  if (conn.visitLeaveTimer) clearTimeout(conn.visitLeaveTimer);
  conn.visitLeaveTimer = null;
  conn.keepaliveVisit = false;
  conn.keepaliveSpawned = false;
  conn.intentionalLeave = false;
  conn.keepaliveDeadline = 0;
  clearTimers(conn);
  conn.playerWatchState.clear();
  if (success) {
    log('[Kingdom] Keepalive visit complete — activity clock reset, leaving Kingdom off again.');
    scheduleKingdomKeepalive(nextKingdomKeepaliveSlotMs() - Date.now(), 'next 3.5-day slot');
  } else {
    log('[Kingdom] Keepalive visit FAILED to join — will retry in 6 hours.');
    scheduleKingdomKeepalive(KINGDOM_KEEPALIVE_RETRY_MS, 'retry after failed visit');
  }
}

function leaveKingdomKeepaliveVisit(conn, activeBot) {
  if (conn.bot !== activeBot || !conn.keepaliveVisit) return;
  conn.intentionalLeave = true;
  log('[Kingdom] Keepalive visit: leaving now.');
  try {
    activeBot.quit('Kingdom keepalive visit complete');
  } catch {
    // Fall through to the fallback below.
  }
  // If the 'end' event never arrives, finish anyway so the
  // schedule cannot stall; the end handler ignores a bot that
  // was only ever a keepalive visitor.
  conn.visitLeaveTimer = setTimeout(() => {
    if (conn.keepaliveVisit) {
      if (conn.bot === activeBot) conn.bot = null;
      finishKingdomKeepaliveVisit(conn, true);
    }
  }, 10_000);
}

// ------------------------------------------------ v6 base paste job
// Temporary Kingdom visit that deepens/clears the underground
// site, pastes the v5 base, verifies it, reports to Discord,
// stays 60 min for edits, then leaves once. HavenCraft is never touched by any of this.

function startScanVisit() {
  if (!pasteJobWindowOpen()) return false;
  if (KINGDOM.bot || KINGDOM.pasteVisit || KINGDOM.keepaliveVisit) return false;
  KINGDOM.pasteVisit = true;
  KINGDOM.visitKind = 'scan';
  KINGDOM.intentionalLeave = false;
  KINGDOM.pasteDeadline = Date.now() + PASTE_VISIT_WINDOW_MS;
  log('[Kingdom] Scan visit starting — temporary READ-ONLY join to scan his new storage room (no block changes).');
  createBot(KINGDOM);
  return true;
}

function startPasteVisit() {
  if (!pasteJobWindowOpen()) return false;
  if (KINGDOM.bot || KINGDOM.pasteVisit || KINGDOM.keepaliveVisit) return false;
  KINGDOM.pasteVisit = true;
  KINGDOM.visitKind = 'paste';
  KINGDOM.intentionalLeave = false;
  KINGDOM.pasteDeadline = Date.now() + PASTE_VISIT_WINDOW_MS;
  log('[Kingdom] Paste visit starting — temporary join to paste the v6 warm-wood underground base.');
  createBot(KINGDOM);
  return true;
}

function startLeaveVisit() {
  if (!pasteJobWindowOpen()) return false;
  if (KINGDOM.bot || KINGDOM.pasteVisit || KINGDOM.keepaliveVisit) return false;
  KINGDOM.pasteVisit = true;
  KINGDOM.visitKind = 'leave';
  KINGDOM.intentionalLeave = false;
  KINGDOM.pasteDeadline = Date.now() + PASTE_VISIT_WINDOW_MS;
  log('[Kingdom] Leave visit starting — schematic exported, no more Kingdom work, announce done then leave.');
  createBot(KINGDOM);
  return true;
}

async function runLeaveJob(conn, activeBot) {
  if (conn.pasteRunning) return;
  conn.pasteRunning = true;
  log('[Kingdom] Leave: schematic file done, leaving Kingdom. Keepalive/Haven watchdog restored after.');
  try { activeBot.chat('Mrdevil, build er schematic file hoye gese. Ami Kingdom theke ber hoye jacchi, Haven-e thakbo.'); } catch {}
  await new Promise((r) => setTimeout(r, 5000));
  leavePasteVisit(conn, activeBot, true);
}

function finishPasteVisit(conn, success) {
  const kind = conn.visitKind || 'paste';
  conn.pasteVisit = false;
  conn.visitKind = null;
  conn.intentionalLeave = false;
  conn.pasteDeadline = 0;
  conn.pasteRunning = false;
  conn.pasteDone = false;
  conn.pasteStayUntil = 0;
  if (conn.visitLeaveTimer) clearTimeout(conn.visitLeaveTimer);
  conn.visitLeaveTimer = null;
  clearTimers(conn);
  conn.playerWatchState.clear();
  if (success) {
    log(`[Kingdom] ${kind === 'leave' ? 'Leave' : kind === 'scan' ? 'Scan' : 'Paste'} visit complete — leaving Kingdom off again, HavenCraft untouched.`);
    // The visit reset the host activity clock; keep the normal
    // 3.5-day cadence but skip a slot that is almost due.
    let delay = nextKingdomKeepaliveSlotMs() - Date.now();
    if (delay < 60 * 60 * 1000) delay += KINGDOM_KEEPALIVE_INTERVAL_MS;
    scheduleKingdomKeepalive(delay, `next 3.5-day slot after ${kind} visit`);
  } else {
    log(`[Kingdom] ${kind === 'leave' ? 'Leave' : kind === 'scan' ? 'Scan' : 'Paste'} visit FAILED — Kingdom left off, keepalive schedule restored.`);
    scheduleKingdomKeepalive(KINGDOM_KEEPALIVE_RETRY_MS, `retry after failed ${kind} visit`);
  }
}

function leavePasteVisit(conn, activeBot, success) {
  if (conn.bot !== activeBot || !conn.pasteVisit) return;
  conn.intentionalLeave = true;
  conn.__pasteSuccess = success;
  log(`[Kingdom] ${conn.visitKind === 'leave' ? 'Leave' : conn.visitKind === 'scan' ? 'Scan' : 'Paste'} visit: leaving now.`);
  try {
    activeBot.quit(conn.visitKind === 'leave' ? 'schematic done, leaving Kingdom' : conn.visitKind === 'scan' ? 'storage scan visit complete' : 'v6 base paste visit complete');
  } catch {
    // Fall through to the fallback below.
  }
  conn.visitLeaveTimer = setTimeout(() => {
    if (conn.pasteVisit) {
      if (conn.bot === activeBot) conn.bot = null;
      finishPasteVisit(conn, success);
    }
  }, 10_000);
}

// After a successful paste (or idempotent skip) stay connected
// to Kingdom for PASTE_STAY_MS so Mrdevil can inspect/edit
// without repeated join/leave, then leave once. Capped by the
// job window expiry so restarts cannot extend it forever.
function enterPasteStay(conn, activeBot) {
  conn.pasteDone = true;
  conn.pasteStayUntil = Math.min(PASTE_STAY_UNTIL_MS, PASTE_JOB_EXPIRES_MS);
  conn.pasteDeadline = conn.pasteStayUntil;
  const mins = Math.max(1, Math.round((conn.pasteStayUntil - Date.now()) / 60000));
  log(`[Kingdom] Stay: staying in Kingdom tonight ~${mins} min, leaving once at ${new Date(conn.pasteStayUntil).toISOString()} (09:00 Dhaka).`);
  if (conn.bot === activeBot && activeBot.entity) {
    activeBot.chat('Mrdevil, ami ajke raat Kingdom-ei thakbo, kalke shokal 9tay Haven-e chole jabo.');
  }
  if (conn.visitLeaveTimer) clearTimeout(conn.visitLeaveTimer);
  conn.visitLeaveTimer = setTimeout(() => {
    if (conn.pasteVisit && conn.bot) leavePasteVisit(conn, conn.bot, true);
    else if (conn.pasteVisit) finishPasteVisit(conn, true);
  }, Math.max(0, conn.pasteStayUntil - Date.now()));
}

function samplePasteBlocks(activeBot, samples = PASTE_SAMPLES) {
  const pos = activeBot.entity.position;
  return samples.map((sample) => {
    const wx = sample.worldAt ? sample.worldAt[0] : PASTE_ORIGIN.x + sample.at[0];
    const wy = sample.worldAt ? sample.worldAt[1] : PASTE_ORIGIN.y + sample.at[1];
    const wz = sample.worldAt ? sample.worldAt[2] : PASTE_ORIGIN.z + sample.at[2];
    let found = null;
    try {
      const block = activeBot.blockAt(pos.offset(wx + 0.5 - pos.x, wy + 0.5 - pos.y, wz + 0.5 - pos.z));
      found = block ? block.name : null;
    } catch {
      found = null;
    }
    const accept = sample.accept || [sample.block];
    return { ...sample, world: [wx, wy, wz], found, ok: accept.includes(found) };
  });
}


// v2.7.19 READ-ONLY scan: tour the quadrants (self TP only,
// never TP Mrdevil1x), read every block in the 45x16x45 box,
// log maps/counts/diff-vs-v5/properties/entities, leave once.
// No /fill, /setblock or any block change is ever sent.
async function runScanJob(conn, activeBot) {
  if (conn.pasteRunning) return;
  conn.pasteRunning = true;
  conn.pasteAttempts += 1;
  const alive = () => conn.bot === activeBot && Boolean(activeBot.entity);
  const say = (cmd) => { if (alive()) activeBot.chat(cmd); };
  const scanned = new Map();
  const readCell = (x, y, z) => {
    const pos = activeBot.entity.position;
    const wx = PASTE_ORIGIN.x + x, wy = PASTE_ORIGIN.y + y, wz = PASTE_ORIGIN.z + z;
    try {
      const block = activeBot.blockAt(pos.offset(wx + 0.5 - pos.x, wy + 0.5 - pos.y, wz + 0.5 - pos.z));
      if (!block) return false;
      let props = {};
      try { props = typeof block.getProperties === 'function' ? block.getProperties() : {}; } catch { props = {}; }
      scanned.set(`${x},${y},${z}`, { name: block.name, props });
      return true;
    } catch {
      return false;
    }
  };
  try {
    log(`[Kingdom] Scan job attempt ${conn.pasteAttempts}: waiting for AuthMe login to settle...`);
    await sleep(4_000);
    if (!alive()) return;
    say('/gamerule minecraft:send_command_feedback false');
    say(`/gamemode creative ${conn.username}`);
    await sleep(1_000);
    try { activeBot.creative.startFlying(); } catch {}
    say('Mrdevil, 1st floor ta scan kore dekhchi — kichu change korbo na, sudhu dekhbo.');
    const vp = activeBot.players && activeBot.players.Mrdevil1x && activeBot.players.Mrdevil1x.entity
      ? activeBot.players.Mrdevil1x.entity.position : null;
    log(`[Kingdom] Scan: BEGIN box origin ${PASTE_ORIGIN.x},${PASTE_ORIGIN.y},${PASTE_ORIGIN.z} size 45x16x45. Mrdevil1x ${vp ? `at ${vp.x.toFixed(1)}, ${vp.y.toFixed(1)}, ${vp.z.toFixed(1)}` : 'offline/unknown'}.`);
    // Quadrant tour: view distance is 2 chunks, so read each
    // quadrant while standing over it, then retry unknowns
    // from the centre.
    const quadrants = [
      { name: 'NW', tx: 311, tz: 311, x0: 0, x1: 22, z0: 0, z1: 22 },
      { name: 'NE', tx: 334, tz: 311, x0: 23, x1: 44, z0: 0, z1: 22 },
      { name: 'SW', tx: 311, tz: 334, x0: 0, x1: 22, z0: 23, z1: 44 },
      { name: 'SE', tx: 334, tz: 334, x0: 23, x1: 44, z0: 23, z1: 44 },
    ];
    for (const q of quadrants) {
      say(`/tp ${conn.username} ${q.tx} ${PASTE_ORIGIN.y + 6} ${q.tz}`);
      await sleep(3_000);
      if (!alive()) return;
      let read = 0;
      for (let y = 0; y < PASTE_SIZE.y; y += 1) {
        for (let z = q.z0; z <= q.z1; z += 1) {
          for (let x = q.x0; x <= q.x1; x += 1) if (readCell(x, y, z)) read += 1;
        }
      }
      log(`[Kingdom] Scan: quadrant ${q.name} read ${read} cells (total ${scanned.size}/32400).`);
    }
    if (scanned.size < 32400) {
      say(`/tp ${conn.username} ${PASTE_ORIGIN.x + 22} ${PASTE_ORIGIN.y + 6} ${PASTE_ORIGIN.z + 22}`);
      await sleep(3_000);
      if (!alive()) return;
      for (let y = 0; y < PASTE_SIZE.y; y += 1) {
        for (let z = 0; z < PASTE_SIZE.z; z += 1) {
          for (let x = 0; x < PASTE_SIZE.x; x += 1) {
            if (!scanned.has(`${x},${y},${z}`)) readCell(x, y, z);
          }
        }
      }
      log(`[Kingdom] Scan: after centre retry read ${scanned.size}/32400 cells.`);
    }
    // Entities inside/near the box (paintings, armor stands,
    // item frames, villagers he may have placed).
    const ents = Object.values(activeBot.entities || {})
      .filter((e) => e && e.position
        && e.position.x >= 299 && e.position.x <= 346
        && e.position.z >= 299 && e.position.z <= 346
        && e.position.y >= 22 && e.position.y <= 40
        && e.username !== conn.username)
      .map((e) => `${e.name || e.type || 'entity'}@${e.position.x.toFixed(1)},${e.position.y.toFixed(1)},${e.position.z.toFixed(1)}`);
    log(`[Kingdom] Scan: entities in box (${ents.length}): ${ents.join(' ') || 'none'}.`);
    // Counts per region.
    for (const region of SCAN_REGIONS) {
      const counts = countScanRegion(scanned, region);
      log(`[Kingdom] Scan counts [${region.name}]: ${counts.map(([n, c]) => `${n}=${c}`).join(' ')}`);
    }
    // Diff vs v24 paste: his manual 1st-floor arrangement.
    const expected = buildExpectedBlockMap();
    const { diffs, unknown } = diffScanBlocks(scanned, expected);
    log(`[Kingdom] Scan diff vs v24: ${diffs.length} changed cells, ${unknown} unknown cells.`);
    const byRegion = SCAN_REGIONS.map((region) => {
      const n = diffs.filter((d) => d.at[0] >= region.x0 && d.at[0] <= region.x1
        && d.at[1] >= region.y0 && d.at[1] <= region.y1
        && d.at[2] >= region.z0 && d.at[2] <= region.z1).length;
      return `${region.name}=${n}`;
    });
    log(`[Kingdom] Scan diff by region: ${byRegion.join(' ')}`);
    const groups = new Map();
    for (const d of diffs) {
      const key = `${d.expected}->${d.found}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    }
    for (const [key, cells] of [...groups.entries()].sort((a, b) => b[1].length - a[1].length)) {
      log(`[Kingdom] Scan diff group ${key}: ${cells.length} cells`);
      for (let i = 0; i < cells.length; i += 25) {
        log(`[Kingdom] Scan diff ${key} @ ${cells.slice(i, i + 25).map((d) => d.at.join(',')).join(' ')}`);
      }
    }
    // Properties of diff cells + every storage block, so the
    // storage layout (facing etc.) can be rebuilt faithfully.
    const propCells = [];
    const seenProp = new Set();
    const addProp = (x, y, z, cell) => {
      const key = `${x},${y},${z}`;
      if (seenProp.has(key)) return;
      seenProp.add(key);
      const props = Object.entries(cell.props || {}).map(([k, v]) => `${k}=${v}`).join(',');
      propCells.push(`${key}:${normalizeScanBlockName(cell.name)}${props ? `[${props}]` : ''}`);
    };
    for (const d of diffs) addProp(d.at[0], d.at[1], d.at[2], { name: d.found, props: d.props });
    for (const [key, cell] of scanned) {
      if (/^(chest|trapped_chest|barrel|ender_chest|shulker_box|.*_shulker_box)$/.test(normalizeScanBlockName(cell.name))) {
        const [x, y, z] = key.split(',').map(Number);
        addProp(x, y, z, cell);
      }
    }
    log(`[Kingdom] Scan props: ${propCells.length} cells (diff + storage blocks, local coords)`);
    for (let i = 0; i < propCells.length; i += 15) {
      log(`[Kingdom] Scan props @ ${propCells.slice(i, i + 15).join(' ')}`);
    }
    // Full per-layer maps.
    const { legend, layers } = buildScanMaps(scanned);
    log(`[Kingdom] Scan legend: . =air ? =unknown ${legend.map(([ch, n]) => `${ch}=${n}`).join(' ')}`);
    for (const layer of layers) {
      log(`[Kingdom] Scan map y=${layer.y} (world y=${PASTE_ORIGIN.y + layer.y}), rows z=0..44, chars x=0..44:`);
      layer.rows.forEach((row, z) => log(`[Kingdom] Scan map y=${layer.y} z=${String(z).padStart(2, '0')} ${row}`));
    }
    log(`[Kingdom] Scan: END diff=${diffs.length} unknown=${unknown} entities=${ents.length}. No blocks changed.`);
    say('Mrdevil, scan sesh — 1st floor ta dekhe nilam.');
    await sendToDiscord(conn,
      `1st-floor scan complete (read-only, no blocks changed). Base box 300,23,300: ` +
      `${diffs.length} cells differ from the v24 paste (his manual 1st-floor arrangement), ${unknown} unknown, ` +
      `${ents.length} entities in box. Full maps/counts/diff in Render logs (grep "Scan:").`);
    say('/gamerule minecraft:send_command_feedback true');
    say(`/gamemode survival ${conn.username}`);
    await sleep(500);
    if (unknown === 0) enterPasteStay(conn, activeBot); else leavePasteVisit(conn, activeBot, false);
  } catch (err) {
    log('[Kingdom] Scan job error:', err && err.message ? err.message : err);
    if (alive()) {
      try { say('/gamerule minecraft:send_command_feedback true'); } catch {}
      try { say(`/gamemode survival ${conn.username}`); } catch {}
      leavePasteVisit(conn, activeBot, false);
    }
  } finally {
    conn.pasteRunning = false;
  }
}


// v2.7.41 HAVEN read-only scan: bot stays on HavenCraft.
// Scans 45x45x16 centred on bot position at scan start,
// logs existing blocks to clear + schematic materials.
// No TP, no gamemode change, no block changes.
async function runHavenScanJob(conn, activeBot) {
  if (conn.havenScanRunning || conn.havenScanDone) return;
  conn.havenScanRunning = true;
  const alive = () => conn.bot === activeBot && Boolean(activeBot.entity);
  try {
    await sleep(4_000); // AuthMe login settle
    if (!alive()) return;
    const pos = activeBot.entity.position;
    const origin = havenScanOrigin(pos);
    log(`[HavenCraft] HavenScan: BEGIN bot at ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}; box origin ${origin.x},${origin.y},${origin.z} size 45x16x45 (x ${origin.x}..${origin.x + 44}, y ${origin.y}..${origin.y + 15}, z ${origin.z}..${origin.z + 44}). Read-only, no block changes.`);
    try { activeBot.chat('Mrdevil, ekhane scan kore block count korchi — kichu change korbo na.'); } catch {}
    const scanned = new Map();
    for (let y = 0; y < PASTE_SIZE.y; y += 1) {
      for (let z = 0; z < PASTE_SIZE.z; z += 1) {
        for (let x = 0; x < PASTE_SIZE.x; x += 1) {
          const wx = origin.x + x, wy = origin.y + y, wz = origin.z + z;
          try {
            const block = activeBot.blockAt(pos.offset(wx + 0.5 - pos.x, wy + 0.5 - pos.y, wz + 0.5 - pos.z));
            if (block) scanned.set(`${x},${y},${z}`, { name: block.name, props: {} });
          } catch {}
        }
      }
    }
    const { nonAir, air, unknown, counts } = countScannedBlocks(scanned);
    log(`[HavenCraft] HavenScan existing: non-air to clear=${nonAir} air=${air} unknown(unloaded)=${unknown} types=${counts.length} of 32400 cells.`);
    for (let i = 0; i < counts.length; i += 20) {
      log(`[HavenCraft] HavenScan existing counts: ${counts.slice(i, i + 20).map(([n, c]) => `${n}=${c}`).join(' ')}`);
    }
    log(`[HavenCraft] HavenScan schematic needed: total=${BASE_MATERIALS_TOTAL} blocks, ${BASE_MATERIALS.length} types (kingdom-base-current-45x45).`);
    for (let i = 0; i < BASE_MATERIALS.length; i += 20) {
      log(`[HavenCraft] HavenScan schematic counts: ${BASE_MATERIALS.slice(i, i + 20).map(([n, c]) => `${n}=${c}`).join(' ')}`);
    }
    log(`[HavenCraft] HavenScan: END origin ${origin.x},${origin.y},${origin.z} clear=${nonAir} needed=${BASE_MATERIALS_TOTAL} unknown=${unknown}. No blocks changed, bot stays on HavenCraft.`);
    try { activeBot.chat(`Mrdevil, scan sesh. Ekhane clear korte hobe ${nonAir} block, base banate lagbe ${BASE_MATERIALS_TOTAL} block.`); } catch {}
    await sendToDiscord(conn,
      `Haven build-area scan complete (read-only, no blocks changed, bot stays on HavenCraft). ` +
      `Bot at ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}; box origin ${origin.x},${origin.y},${origin.z} 45x16x45. ` +
      `Existing non-air to clear: ${nonAir} (air ${air}, unknown/unloaded ${unknown}). ` +
      `Base schematic needed: ${BASE_MATERIALS_TOTAL} blocks / ${BASE_MATERIALS.length} types. ` +
      `Per-type counts in Render logs (grep "HavenScan").`);
    conn.havenScanDone = true;
  } catch (err) {
    log('[HavenCraft] HavenScan error:', err && err.message ? err.message : err);
  } finally {
    conn.havenScanRunning = false;
  }
}


// v2.7.42 HAVEN ceiling count: bot stays on HavenCraft.
// Read-only vertical scan above the bot (+ nearby columns)
// to y120 for the existing ceiling Y/type, floor below.
// No TP, no gamemode change, no block changes.
async function runHavenCeilingJob(conn, activeBot) {
  if (conn.havenCeilingRunning || conn.havenCeilingDone) return;
  conn.havenCeilingRunning = true;
  const alive = () => conn.bot === activeBot && Boolean(activeBot.entity);
  try {
    await sleep(4_000); // AuthMe login settle
    if (!alive()) return;
    const pos = activeBot.entity.position;
    const bx = Math.floor(pos.x); const feetY = Math.floor(pos.y); const bz = Math.floor(pos.z);
    log(`[HavenCraft] HavenCeiling: BEGIN bot at ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)} (feet block ${bx},${feetY},${bz}); scanning ${HAVEN_CEILING_OFFSETS.length} columns up to y${HAVEN_CEILING_MAX_Y}, floor down to y${HAVEN_FLOOR_MIN_Y}. Read-only, no block changes.`);
    try { activeBot.chat('Mrdevil, mathar uporer ceiling ta count korchi — kichu change korbo na.'); } catch {}
    const results = [];
    for (const [dx, dz] of HAVEN_CEILING_OFFSETS) {
      const wx = bx + dx; const wz = bz + dz;
      const column = new Map();
      for (let wy = HAVEN_FLOOR_MIN_Y; wy <= HAVEN_CEILING_MAX_Y; wy += 1) {
        try {
          const block = activeBot.blockAt(pos.offset(wx + 0.5 - pos.x, wy + 0.5 - pos.y, wz + 0.5 - pos.z));
          if (block) column.set(wy, { name: block.name, boundingBox: block.boundingBox });
        } catch {}
      }
      const ceiling = findCeilingInColumn(column, feetY + 2);
      const floor = findFloorInColumn(column, feetY - 1);
      results.push({ dx, dz, x: wx, z: wz, ceiling, floor });
      const ceilText = ceiling.y !== null
        ? `ceiling y=${ceiling.y} block=${ceiling.name} headroom=${ceiling.y - feetY}`
        : `ceiling none up to y${HAVEN_CEILING_MAX_Y}${ceiling.unknownAt !== null ? ` unknownAt y=${ceiling.unknownAt}` : ''}`;
      const floorText = floor.y !== null
        ? `floor y=${floor.y} block=${floor.name} drop=${feetY - floor.y - 1}`
        : `floor none down to y${HAVEN_FLOOR_MIN_Y}${floor.unknownAt !== null ? ` unknownAt y=${floor.unknownAt}` : ''}`;
      log(`[HavenCraft] HavenCeiling column x=${wx} z=${wz} offset=${dx},${dz}${dx === 0 && dz === 0 ? ' (bot column)' : ''}: ${ceilText}; ${floorText}.`);
    }
    const centre = results[0];
    const summary = summarizeCeilingColumns(results);
    log(`[HavenCraft] HavenCeiling summary: bot feet y=${feetY}; centre ceiling y=${centre.ceiling.y} block=${centre.ceiling.name}; consensus ceiling y=${summary.consensusY} (${summary.consensusCount}/${results.length} columns, range ${summary.minY}..${summary.maxY}); centre floor y=${centre.floor.y} block=${centre.floor.name}.`);
    log(`[HavenCraft] HavenCeiling: END bot=${bx},${feetY},${bz} centreCeilingY=${centre.ceiling.y} centreCeilingBlock=${centre.ceiling.name} consensusCeilingY=${summary.consensusY} consensusCount=${summary.consensusCount}/${results.length} centreFloorY=${centre.floor.y} centreFloorBlock=${centre.floor.name}. No blocks changed, bot stays on HavenCraft.`);
    try {
      activeBot.chat(centre.ceiling.y !== null
        ? `Mrdevil, ceiling count sesh. Mathar upore ceiling y${centre.ceiling.y} (${centre.ceiling.name}), niche floor y${centre.floor.y} (${centre.floor.name}).`
        : `Mrdevil, ceiling count sesh. Upre y${HAVEN_CEILING_MAX_Y} porjonto ceiling pai nai, niche floor y${centre.floor.y} (${centre.floor.name}).`);
    } catch {}
    await sendToDiscord(conn,
      `Haven ceiling count complete (read-only, no blocks changed, bot stays on HavenCraft). ` +
      `Bot at ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)} (feet y${feetY}). ` +
      `Centre column ceiling: y${centre.ceiling.y} (${centre.ceiling.name}); ` +
      `consensus ceiling y${summary.consensusY} (${summary.consensusCount}/${results.length} columns, range ${summary.minY}..${summary.maxY}). ` +
      `Centre floor: y${centre.floor.y} (${centre.floor.name}). ` +
      `Per-column detail in Render logs (grep "HavenCeiling").`);
    conn.havenCeilingDone = true;
  } catch (err) {
    log('[HavenCraft] HavenCeiling error:', err && err.message ? err.message : err);
  } finally {
    conn.havenCeilingRunning = false;
  }
}

async function runPasteJob(conn, activeBot) {
  if (conn.pasteRunning) return;
  conn.pasteRunning = true;
  conn.pasteAttempts += 1;
  const alive = () => conn.bot === activeBot && Boolean(activeBot.entity);
  const say = (cmd) => { if (alive()) activeBot.chat(cmd); };
  try {
    log(`[Kingdom] Paste job attempt ${conn.pasteAttempts}: waiting for AuthMe login to settle...`);
    await sleep(4_000);
    if (!alive()) return;
    // Command feedback off so 1,000+ fill results never flood
    // chat/Discord (forwarding of system lines is also paused
    // for the whole paste visit in the messagestr handler).
    say('/gamerule minecraft:send_command_feedback false');
    say(`/gamemode creative ${conn.username}`);
    await sleep(1_000);
    try { activeBot.creative.startFlying(); } catch {}
    const cx = PASTE_ORIGIN.x + 22;
    const cz = PASTE_ORIGIN.z + 22;
    say(`/tp ${conn.username} ${cx} ${PASTE_ORIGIN.y + 6} ${cz}`);
    await sleep(4_000); // chunks around the site load
    if (!alive()) return;
    const pos = activeBot.entity.position;
    log(`[Kingdom] Paste job: bot at ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)} (site centre ${cx}, ${PASTE_ORIGIN.y + 6}, ${cz}).`);

    const before = samplePasteBlocks(activeBot);
    log(`[Kingdom] Paste job: samples before paste: ${before.map((x) => `${x.name}=${x.found}`).join(', ')}.`);
    // Load chunks across the whole site first — the first
    // attempt's clear/shell failed because chunks were not
    // loaded yet when those commands were sent.
    for (const [qx, qz] of [[311, 311], [334, 311], [311, 334], [334, 334], [cx, cz]]) {
      say(`/tp ${conn.username} ${qx} ${PASTE_ORIGIN.y + 6} ${qz}`);
      await sleep(2_500);
      if (!alive()) return;
    }
    const chunkCheck = samplePasteBlocks(activeBot, PASTE_AIR_SAMPLES);
    log(`[Kingdom] Paste v25: chunk check ${chunkCheck.map((x) => `${x.name}=${x.found}`).join(', ')}.`);

    // Idempotency: a restart inside the window after a finished
    // paste must not clear the new base. Fountain water +
    // trading piston are v3-specific (Royal Stone cannot match
    // them); if those and nearly all samples already pass, the
    // base is done — report and leave without clearing.
    const already = samplePasteBlocks(activeBot);
    const alreadyOk = already.filter((x) => x.ok).length;
    const v11MarkersOk = already.filter((x) => ['v25 north smelter floor clean', 'v25 north smelter floor grout', 'v24 partition wall north', 'v24 partition top north', 'v24 partition post north', 'v22 SE empty floor sheep A', 'v22 SE carpet walkway', 'v19 bedroom bed south-middle', 'v19 SE aquarium water', 'v22 SE empty floor chicken'].includes(x.name))
      .every((x) => x.ok);
    log(`[Kingdom] Paste v25: samples after chunk tour ${alreadyOk}/${already.length} OK, v25 markers ${v11MarkersOk ? 'present' : 'absent'}.`);
    if (v11MarkersOk && alreadyOk >= already.length - 2) {
      log('[Kingdom] Paste v25: base already pasted — skipping clear/paste, doing stay.');
      say('Mrdevil, paste agei sesh hoye gese — south tunnel diye dhuke dekho.');
      await sendToDiscord(conn,
        `v9 underground base already pasted at ${PASTE_ORIGIN.x}, ${PASTE_ORIGIN.y}, ${PASTE_ORIGIN.z} ` +
        `(samples ${alreadyOk}/${already.length} OK) — clear/paste skipped on restart.`);
      say('/gamerule minecraft:send_command_feedback true');
      say(`/gamemode survival ${conn.username}`);
      await sleep(500);
      enterPasteStay(conn, activeBot);
      return;
    }

    // Mrdevil1x is already at the site and asked for NO TP.
    // Never run clear fills while he stands inside the box:
    // check his position, warn in chat, wait up to 5 minutes
    // (checking every 15s) for him to step outside, then abort.
    const viewerPos = () => {
      const v = activeBot.players && activeBot.players.Mrdevil1x;
      return v && v.entity && v.entity.position ? v.entity.position : null;
    };
    const insideBox = (pos) => pos && pos.x >= 299 && pos.x <= 345 && pos.z >= 299 && pos.z <= 345 && pos.y >= 21 && pos.y <= 40;
    log(`[Kingdom] Paste v25: Mrdevil1x online: ${Boolean(viewerPos())}, position ${viewerPos() ? `${viewerPos().x.toFixed(1)}, ${viewerPos().y.toFixed(1)}, ${viewerPos().z.toFixed(1)}` : 'unknown'}.`);
    for (let waited = 0; insideBox(viewerPos()) && waited < 300; waited += 15) {
      say('Mrdevil, clear shuru korbo — box er baire shore daro please, TP dibo na.');
      log('[Kingdom] Paste v25: Mrdevil1x inside clear box, waiting for him to step out...');
      await sleep(15_000);
      if (!alive()) return;
    }
    if (insideBox(viewerPos())) {
      log('[Kingdom] Paste v25: Mrdevil1x still inside box after 5 min — aborting clear for safety.');
      say('Mrdevil, tumi box er vitore acho bole clear shuru korlam na — baire gele abar try hobe.');
      await sendToDiscord(conn, 'v8 base paste paused: Mrdevil1x still inside the clear box after 5 min, clear NOT run. Site 300,23,300.');
      say('/gamerule minecraft:send_command_feedback true');
      say(`/gamemode survival ${conn.username}`);
      await sleep(500);
      leavePasteVisit(conn, activeBot, false);
      return;
    }
    say('Mrdevil, jaygata clear kore kholamela notun base paste korchi — box er baire theke dekho, sesh hole ami Kingdom-e thakbo.');

    const sendThrottled = async (commands, label) => {
      log(`[Kingdom] Paste v25: ${label} — sending ${commands.length} commands at ${PASTE_COMMANDS_PER_SECOND}/s...`);
      for (let i = 0; i < commands.length; i += PASTE_COMMANDS_PER_SECOND) {
        if (!alive()) return false;
        for (const cmd of commands.slice(i, i + PASTE_COMMANDS_PER_SECOND)) say(cmd);
        if (i % 200 === 0) log(`[Kingdom] Paste v25: ${label} ${Math.min(i + PASTE_COMMANDS_PER_SECOND, commands.length)}/${commands.length}.`);
        await sleep(1_000);
      }
      await sleep(3_000);
      return alive();
    };

    // Phase A: clear the whole interior FIRST, build the full
    // shell, and prove it with air + wall samples before any
    // paste command runs. Repeat once if samples fail.
    let shellOk = false;
    for (let attempt = 1; attempt <= 2 && !shellOk; attempt += 1) {
      if (!await sendThrottled(buildSiteCommands(), `clear+shell attempt ${attempt}`)) return;
      const air = samplePasteBlocks(activeBot, PASTE_AIR_SAMPLES);
      const walls = samplePasteBlocks(activeBot, PASTE_WALL_SAMPLES);
      for (const x of [...air, ...walls]) {
        log(`[Kingdom] Clear verify: ${x.name} at ${x.world.join(',')} = ${x.found} (want ${x.block}) ${x.ok ? 'OK' : 'MISMATCH'}.`);
      }
      shellOk = [...air, ...walls].every((x) => x.ok);
      log(`[Kingdom] Paste v25: clear+shell attempt ${attempt} ${shellOk ? 'VERIFIED' : 'not verified yet'}.`);
    }
    if (!shellOk) {
      await sendToDiscord(conn, 'v8 base paste stopped: clear+shell samples did not pass, paste NOT run over the mess. Site 300,23,300.');
      say('/gamerule minecraft:send_command_feedback true');
      say(`/gamemode survival ${conn.username}`);
      await sleep(500);
      leavePasteVisit(conn, activeBot, false);
      return;
    }

    // Phase B: paste the build inside the verified shell,
    // then the fixup pass (lanterns, fluids, crops, redstone).
    if (!await sendThrottled([...buildPasteCommands(), ...buildFixupCommands()], 'paste')) return;
    if (!alive()) return;

    const after = [
      ...samplePasteBlocks(activeBot),
      ...samplePasteBlocks(activeBot, PASTE_AIR_SAMPLES),
      ...samplePasteBlocks(activeBot, PASTE_WALL_SAMPLES),
    ];
    for (const x of after) {
      log(`[Kingdom] Paste verify: ${x.name} at ${x.world.join(',')} = ${x.found} (want ${x.block}) ${x.ok ? 'OK' : 'MISMATCH'}.`);
    }
    const okCount = after.filter((x) => x.ok).length;
    const success = okCount === after.length;
    // No TP (his instruction): just tell him it is done; he is
    // already at the site and can walk in through the tunnel.
    {
      const vp = viewerPos();
      log(`[Kingdom] Paste v25: done, no TP sent. Mrdevil1x position ${vp ? `${vp.x.toFixed(1)}, ${vp.y.toFixed(1)}, ${vp.z.toFixed(1)}` : 'unknown/offline'}.`);
      say('Mrdevil, paste sesh — south tunnel diye dhuko, vitore ghure dekho.');
    }
    await sendToDiscord(conn,
      `v8 underground base paste ${success ? 'complete' : 'finished with problems'} (deepened site, clear + walls + ceiling first). ` +
      `NW corner floor ${PASTE_ORIGIN.x}, ${PASTE_ORIGIN.y}, ${PASTE_ORIGIN.z}; centre fountain ${cx}, ${PASTE_ORIGIN.y + 1}, ${cz}; ` +
      `trading hall north wall, south entrance tunnel at z=${PASTE_ORIGIN.z + 45} ground level, no surface shaft (water above). ` +
      `Verify ${okCount}/${after.length} sample blocks OK.`);
    say('/gamerule minecraft:send_command_feedback true');
    say(`/gamemode survival ${conn.username}`);
    await sleep(500);
    // v2.7.19 fix: success enters the 60-min stay (v5 left at
    // once because this called leavePasteVisit unconditionally).
    if (success) enterPasteStay(conn, activeBot);
    else leavePasteVisit(conn, activeBot, success);
  } catch (err) {
    log('[Kingdom] Paste job error:', err && err.message ? err.message : err);
    if (alive()) {
      try { say('/gamerule minecraft:send_command_feedback true'); } catch {}
      try { say(`/gamemode survival ${conn.username}`); } catch {}
      leavePasteVisit(conn, activeBot, false);
    }
  } finally {
    conn.pasteRunning = false;
  }
}

// HavenCraft watchdog runner: every minute, make sure the
// always-on Haven connection exists and is receiving packets.
function checkHavenWatchdog() {
  const action = havenWatchdogAction(HAVENCRAFT);
  if (!action) return;
  if (action === 'start') {
    log('[HavenCraft] Watchdog: no connection and no reconnect pending — connecting now.');
    createBot(HAVENCRAFT);
    return;
  }
  const staleBot = HAVENCRAFT.bot;
  const wasSpawned = Boolean(HAVENCRAFT.spawnedAt);
  log(`[HavenCraft] Watchdog: connection ${action === 'restart-connecting' ? 'stuck connecting' : 'stopped receiving packets'} — forcing reconnect.`);
  if (staleBot) staleBot.__sasukeWatchdogRestarted = true;
  HAVENCRAFT.bot = null;
  HAVENCRAFT.spawnedAt = 0;
  clearTimers(HAVENCRAFT);
  HAVENCRAFT.playerWatchState.clear();
  try {
    if (staleBot) staleBot.quit('HavenCraft watchdog reconnect');
  } catch {
    // The scheduled reconnect below is what matters.
  }
  scheduleReconnect(HAVENCRAFT, wasSpawned);
}

function startHavenWatchdog() {
  setInterval(checkHavenWatchdog, HAVEN_WATCHDOG_EVERY_MS);
  log('[HavenCraft] Watchdog on — checking the connection every minute.');
}

// Finds the nearest other player within `range` blocks of
// `myPos` from a list of entities (pure — unit tested).
// Returns the entity, or null when nobody is that close.
function nearestPlayerWithin(myPos, entities, range, selfUsername) {
  if (!myPos || !Array.isArray(entities)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const e of entities) {
    if (!e || e.type !== 'player' || !e.username || e.username === selfUsername || !e.position) continue;
    const d = myPos.distanceTo(e.position);
    if (d <= range && d < bestDist) {
      best = e;
      bestDist = d;
    }
  }
  return best;
}

// Drops inventory items for the Dropinv command. Returns a
// human-readable result string for the Discord reply, with the
// real counts/names read from the live inventory — or null when
// the bot is not in the game.
async function dropInventory(conn, dropCmd) {
  const bot = conn.bot;
  if (!bot || !bot.entity || !bot.inventory) return null;
  if (conn.dropping) return 'A drop is already in progress — wait for it to finish.';
  conn.dropping = true;
  try {
    const item = bot.inventory.slots[dropCmd.windowSlot];
    if (!item) return `Slot ${dropCmd.userSlot} is empty — nothing to drop.`;
    const label = `${item.displayName || item.name} x${item.count}`;

    // If a player is standing nearby (within 6 blocks), face
    // them first: a tossed item flies in the direction the bot
    // is looking, so it lands towards that player. Aim a little
    // low (mid-body) so the item does not sail over their head.
    let facedName = null;
    const nearby = nearestPlayerWithin(
      bot.entity.position,
      Object.values(bot.entities || {}),
      GREET_RANGE_BLOCKS,
      bot.username);
    if (nearby) {
      try {
        await bot.lookAt(nearby.position.offset(0, 1.0, 0), true);
        await sleep(250); // let the server register the new facing
        facedName = nearby.username;
      } catch {}
    }

    await bot.tossStack(item);
    log(`[${conn.label}] Dropinv: dropped user slot ${dropCmd.userSlot} (window ${dropCmd.windowSlot}, ${label})${facedName ? ` towards ${facedName}` : ''}.`);
    return facedName
      ? `Dropped slot ${dropCmd.userSlot}: ${label} (towards ${facedName}).`
      : `Dropped slot ${dropCmd.userSlot}: ${label}.`;
  } finally {
    conn.dropping = false;
  }
}

function getOnlinePlayerNames(conn = HAVENCRAFT) {
  const bot = conn && conn.bot;
  if (!bot || !bot.players) return null;
  return Object.keys(bot.players);
}

// Minecraft 26.3 reset: the server allows only one position
// packet per client tick and clears that allowance only when it
// receives client_tick_end. Mineflayer 4.39.0 does not send
// tick_end, so HavenCraft (Paper 26.3) reset the socket a couple
// of seconds after spawn. Wrap the protocol client's write so
// every movement packet is followed by tick_end, mirroring a
// vanilla client. Protocols older than 1.21.2 do not define the
// packet; that write is best-effort and failures are ignored.
const MOVEMENT_PACKETS = new Set(['position', 'position_look', 'look', 'flying']);
function installTickEndWorkaround(bot) {
  const client = bot && bot._client;
  if (!client || typeof client.write !== 'function' || client.__sasukeTickEndInstalled) return false;
  const originalWrite = client.write.bind(client);
  client.write = (name, packet) => {
    const result = originalWrite(name, packet);
    if (MOVEMENT_PACKETS.has(name)) {
      try {
        originalWrite('tick_end', {});
      } catch {
        // Older protocol without tick_end — nothing to append.
      }
    }
    return result;
  };
  client.__sasukeTickEndInstalled = true;
  return true;
}

function createBot(conn) {
  if (!conn.loginCmd && !conn.loginWarningLogged) {
    conn.loginWarningLogged = true;
    log(`WARNING [${conn.label}]: ${conn.key === 'kingdom' ? 'MC_KINGDOM_LOGIN_CMD' : 'MC_LOGIN_CMD'} is not set. The bot will join but cannot log in with AuthMe.`);
  }

  log(`[${conn.label}] Connecting to ${conn.host}:${conn.port} as ${conn.username} (offline mode)...`);
  let spawned = false;
  const activeBot = mineflayer.createBot({
    host: conn.host,
    port: conn.port,
    username: conn.username,
    auth: 'offline',
    version: VERSION,
    viewDistance: BOT_VIEW_DISTANCE,
    hideErrors: false,
  });
  conn.bot = activeBot;
  conn.connectStartedAt = Date.now();
  conn.spawnedAt = 0;
  conn.lastPacketAt = conn.connectStartedAt;
  if (conn.keepaliveVisit) activeBot.__sasukeKeepaliveVisit = true;
  if (conn.pasteVisit) activeBot.__sasukePasteVisit = true;
  installTickEndWorkaround(activeBot);
  if (activeBot._client && typeof activeBot._client.on === 'function') {
    activeBot._client.on('packet', () => {
      if (conn.bot === activeBot) conn.lastPacketAt = Date.now();
    });
  }

  // Minecraft chat -> Discord, exact format: "<PlayerName> Message"
  // The bot's own messages are never forwarded. That also breaks
  // the feedback loop: everything the bridge sends into Minecraft
  // is said by the bot account itself, so it can never bounce back.
  activeBot.on('chat', (username, message) => {
    if (!username || username === activeBot.username) return;
    if (!message) return;
    // Vote / AH / Combat lines can also surface as pseudo-chat
    // with the plugin name as the "sender" — never forwarded.
    if (EXCLUDED_NOTICE_SENDERS.has(String(username).trim().toLowerCase())) return;
    // If the player said the bot's name, ping the user in
    // Discord so the message is not missed.
    const line = `<${username}> ${message}`;
    void sendToDiscord(conn, mentionsBotName(message, activeBot.username)
      ? appendAllMentions(line)
      : line);
  });

  // Private messages (whispers) to the bot are forwarded like
  // normal chat, always with a ping for the user.
  activeBot.on('whisper', (username, message) => {
    if (!username || username === activeBot.username || !message) return;
    void sendToDiscord(conn, appendAllMentions(`<${username}> ${message}`));
  });

  // Signed player chat (the 1.19+ 'playerChat' event) — same
  // forwarding as 'chat'. If both events fire for one message,
  // the duplicate guard in sendToDiscord keeps it to one copy.
  activeBot.on('playerChat', (data) => {
    if (!data) return;
    const message = data.plainMessage != null ? String(data.plainMessage) : '';
    if (!message) return;
    let username = data.senderName ? String(data.senderName) : null;
    if (!username && data.sender && activeBot.players) {
      const found = Object.values(activeBot.players).find((p) => p && p.uuid === data.sender);
      if (found) username = found.username;
    }
    if (!username || username === activeBot.username) return;
    if (EXCLUDED_NOTICE_SENDERS.has(username.trim().toLowerCase())) return;
    const line = `<${username}> ${message}`;
    void sendToDiscord(conn, mentionsBotName(message, activeBot.username)
      ? appendAllMentions(line)
      : line);
  });

  // Fallback for custom chat formats the 'chat' pattern misses.
  // Only player-chat packets reach this handler (position 'chat');
  // sendToDiscord de-duplicates, so a message the 'chat' event
  // already forwarded is never sent twice.
  activeBot.on('messagestr', (text, position) => {
    // Whisper lines the 'whisper' event may miss (custom chat
    // formats) — forwarded like normal chat, with a ping.
    if (position === 'chat' || position === 'system') {
      const names0 = activeBot.players ? Object.keys(activeBot.players) : [];
      const whisper = parseWhisperToBot(text, names0);
      if (whisper && whisper.username !== activeBot.username) {
        void sendToDiscord(conn, appendAllMentions(`<${whisper.username}> ${whisper.message}`));
        return;
      }
    }
    if (position === 'chat') {
      const names = activeBot.players ? Object.keys(activeBot.players) : [];
      const parsed = parseMessagestrAsPlayerChat(text, names, activeBot.username);
      if (parsed) {
        const line = `<${parsed.username}> ${parsed.message}`;
        void sendToDiscord(conn, mentionsBotName(parsed.message, activeBot.username)
          ? appendAllMentions(line)
          : line);
        return;
      }
      // Plugin lines in "<Teleport> ...", "<Shards> ..." form —
      // the way this server delivered them to the old deployment.
      // (The formatted text matches what the 'chat' event would
      // have sent, so the duplicate guard keeps it to one copy.)
      const notice = parseAngleBracketNotice(text, activeBot.username);
      if (notice) {
        void sendToDiscord(conn, notice);
        return;
      }
      // Unrecognised chat shapes: if the line names the bot,
      // never let it pass silently — forward it raw with the
      // ping, so a message aimed at the bot is not missed.
      const rawChat = String(text).trim();
      if (rawChat && mentionsBotName(rawChat, activeBot.username)) {
        void sendToDiscord(conn, appendAllMentions(rawChat));
      }
      return;
    }
    // System lines: plugin notices (Vote, AuctionHouse, Combat,
    // Teleport, Shards...), command results, console messages —
    // forwarded raw, minus join/leave and AuthMe noise.
    if (position === 'system') {
      // Paste visit: 1,000+ fill results must never flood Discord.
      if (conn.pasteVisit) return;
      if (shouldForwardRawLine(text, activeBot.username)) {
        // One canonical shape per event ("<Shards> ..." rather
        // than "Shards » ...") so the twin copy is recognised
        // as a duplicate. A line naming the bot also carries
        // the ping.
        const rawLine = normalizePluginLine(text);
        void sendToDiscord(conn, mentionsBotName(rawLine, activeBot.username)
          ? appendAllMentions(rawLine)
          : rawLine);
      }
    }
  });

  activeBot.once('spawn', async () => {
    spawned = true;
    conn.spawnedAt = Date.now();
    conn.lastPacketAt = conn.spawnedAt;
    if (conn.keepaliveVisit) conn.keepaliveSpawned = true;
    log(`[${conn.label}] Spawned in server.`);

    // AuthMe login a few seconds after spawn, so the server
    // is ready to accept the command.
    await sleep(3_000);
    // Kingdom's first command is a /register one, later a /login
    // one — either way the value comes from the env var and is
    // never logged; if it is missing the bot simply stays
    // connected without logging in (warned once at startup).
    if (conn.loginCmd && conn.bot === activeBot) {
      try {
        activeBot.chat(conn.loginCmd); // value comes from the Secret, never logged
        log(`[${conn.label}] AuthMe login command sent.`);
      } catch (err) {
        log(`[${conn.label}] Could not send login command:`, err.message);
      }
    }

    // v2.7.42: Haven ceiling count once per process.
    if (conn === HAVENCRAFT && pasteJobWindowOpen() && conn.bot === activeBot) {
      void runHavenCeilingJob(conn, activeBot);
    }

    // One-time job visit: scan (read-only) or paste, no AFK timers.
    if (conn.pasteVisit) {
      if (conn.visitKind === 'leave') {
        if (conn.bot === activeBot) void runLeaveJob(conn, activeBot);
      } else if (conn.visitKind === 'scan') {
        if (conn.bot === activeBot) void runScanJob(conn, activeBot);
      } else if (conn.pasteDone && conn.pasteStayUntil > Date.now()) {
        log('[Kingdom] Stay: reconnected during stay — staying, no re-scan/re-paste.');
        enterPasteStay(conn, activeBot);
      } else if (conn.bot === activeBot) {
        void runPasteJob(conn, activeBot);
      }
      return;
    }

    // Keepalive visit: no anti-AFK/greet/sleep timers — stay
    // about 20 seconds in total, then leave Kingdom off again.
    if (conn.keepaliveVisit) {
      if (conn.bot === activeBot) {
        conn.visitLeaveTimer = setTimeout(
          () => leaveKingdomKeepaliveVisit(conn, activeBot),
          Math.max(0, KINGDOM_KEEPALIVE_STAY_MS - 3_000),
        );
      }
      return;
    }

    addTimer(conn, () => randomLook(activeBot), RANDOM_LOOK_EVERY_MS);
    addTimer(conn, () => { doubleCrouch(conn, activeBot); }, DOUBLE_CROUCH_EVERY_MS);
    addTimer(conn, () => { scanNearbyPlayers(conn, activeBot); }, PLAYER_SCAN_EVERY_MS);
    addTimer(conn, () => { tryAutoSleep(conn, activeBot); }, SLEEP_CHECK_EVERY_MS);
  });

  activeBot.on('kicked', (reason) => {
    log(`[${conn.label}] Kicked:`, typeof reason === 'string' ? reason : JSON.stringify(reason));
  });

  activeBot.on('error', (err) => {
    log(`[${conn.label}] Minecraft error:`, err && err.message ? err.message : err);
  });

  // v2.7.2: log every wake-up with the mobs nearby at that
  // moment — the bot once slept at 02:26 and woke before
  // 02:29 with no trace of why, so the next wake-up should
  // name its cause (a mob that hit it, or nothing at all).
  activeBot.on('wake', () => {
    const hostiles = findHostileMobsNearby(activeBot, SLEEP_DIAGNOSTIC_RADIUS);
    log(`[${conn.label}] Woke up. Hostile mobs within ${SLEEP_DIAGNOSTIC_RADIUS} blocks: ${hostiles.length ? hostiles.join('; ') : 'none'}. ${describeVitals(activeBot)}.`);
  });

  activeBot.once('end', (reason) => {
    log(`[${conn.label}] Disconnected:`, reason || 'connection ended');
    const wasSpawned = spawned;
    if (conn.bot === activeBot) conn.bot = null;
    // Intentional paste leave: finish the visit, never
    // reconnect Kingdom full-time.
    if (conn.intentionalLeave && conn.pasteVisit) {
      if (conn.visitLeaveTimer) clearTimeout(conn.visitLeaveTimer);
      conn.visitLeaveTimer = null;
      finishPasteVisit(conn, Boolean(conn.__pasteSuccess));
      return;
    }
    if (activeBot.__sasukePasteVisit && !conn.pasteVisit) return;
    // Intentional keepalive leave: finish the visit, never
    // reconnect Kingdom full-time.
    if (conn.intentionalLeave && conn.keepaliveVisit) {
      finishKingdomKeepaliveVisit(conn, true);
      return;
    }
    // A keepalive bot whose visit already finished (fallback
    // timer) must not fall into the normal reconnect path.
    if (activeBot.__sasukeKeepaliveVisit && !conn.keepaliveVisit) return;
    // A bot the Haven watchdog already replaced must not
    // schedule a second reconnect when its end event arrives.
    if (activeBot.__sasukeWatchdogRestarted && conn.bot !== activeBot) return;
    scheduleReconnect(conn, wasSpawned);
  });
}

// ------------------------------------------------------ Discord side

async function resolveDiscordChannel(channelId) {
  if (!discordClient || !channelId) return null;
  const cached = discordChannels.get(channelId);
  if (cached) return cached;
  try {
    const ch = await discordClient.channels.fetch(channelId);
    if (ch && ch.isTextBased()) {
      discordChannels.set(channelId, ch);
      return ch;
    }
  } catch (err) {
    log('Discord: could not fetch the configured channel:', err.message);
  }
  return null;
}

// Outbound: a connection's lines go ONLY to that connection's
// own channel (conn.channelId). The duplicate guard is keyed
// per server, so the same line on both servers is still sent
// to both channels — only a true repeat on one server is cut.
async function sendToDiscord(conn, text) {
  if (!DISCORD_CONFIGURED || !discordReady) return false;
  if (!conn || !conn.channelId) return false;
  if (!discordOutboundSent.firstTime(`${conn.key}:${text}`)) return false;
  const channel = await resolveDiscordChannel(conn.channelId);
  if (!channel) return false;
  try {
    await channel.send(text);
    return true;
  } catch (err) {
    log(`[${conn.label}] Discord: send failed:`, err.message);
    discordChannels.delete(conn.channelId); // re-fetch on the next attempt
    return false;
  }
}

async function handleDiscordMessage(message) {
  // Loop / duplicate protection, in order:
  //  - never react to any bot (including this Discord bot itself)
  //  - never process the same Discord message twice
  //  - only the two configured channels, each routed to its
  //    own server (a message in any other channel is ignored)
  //  - only an authorized user may control either bot
  if (!message || !message.author || message.author.bot) return;
  if (!discordInboundProcessed.firstTime(message.id)) return;
  const serverKey = resolveServerForChannel(message.channelId);
  if (!serverKey) return;
  if (!isAuthorizedUser(message.author.id, DISCORD_AUTHORIZED_USER_IDS)) return;
  const conn = serverKey === 'kingdom' ? KINGDOM : HAVENCRAFT;

  const lines = splitBridgeLines(message.content);
  if (lines.length === 0) return; // e.g. image-only message

  for (const line of lines) {
    await processBridgeLine(message, line, conn);
  }
}

async function processBridgeLine(message, content, conn) {
  // "Playerlist" is answered in Discord and never sent to Minecraft.
  // The reply is labelled with this server's name.
  if (isPlayerlistMessage(content)) {
    const names = getOnlinePlayerNames(conn);
    try {
      if (!names) {
        await message.reply('Bot is not connected to Minecraft right now — it reconnects automatically, try again in a moment.');
      } else {
        await message.reply(formatPlayerList(names, conn.label));
      }
    } catch (err) {
      log('Discord: Playerlist reply failed:', err.message);
    }
    return;
  }

  // "Dropinv" / "Dropinv <slot>" is handled by the bot itself
  // and never sent into Minecraft chat.
  const dropCmd = parseDropCommand(content);
  if (dropCmd) {
    try {
      if (dropCmd.mode === 'invalid') {
        await message.reply('Usage: `Dropinv <number>` drops one slot — a number is required, e.g. `Dropinv 8`. Slots count 1-36 from the bottom-left: hotbar 1-9, then the rows above it 10-18, 19-27, 28-36.');
      } else {
        const result = await dropInventory(conn, dropCmd);
        await message.reply(result === null
          ? 'Bot is not connected to Minecraft right now — it reconnects automatically, try again in a moment.'
          : result);
      }
    } catch (err) {
      log('Discord: Dropinv failed:', err.message);
      try { await message.reply('Dropping failed — the bot may have just disconnected.'); } catch {}
    }
    return;
  }

  const bot = conn.bot;
  if (!bot || !bot.entity) {
    try {
      await message.reply('Bot is not connected to Minecraft right now — it reconnects automatically, try again in a moment.');
    } catch {}
    return;
  }

  if (content.length > MC_CHAT_MAX_LENGTH) {
    try {
      await message.reply(`That is too long for Minecraft chat (max ${MC_CHAT_MAX_LENGTH} characters) — nothing was sent.`);
    } catch {}
    return;
  }

  try {
    // One mechanism covers both cases in Minecraft:
    //  - text starting with "/" is executed by the server as a
    //    command (/rtp, /tp Name, /spawn, /home, /msg Name Hi)
    //  - anything else ("Hi") is spoken as normal chat.
    // The content itself is never logged: it could be a command
    // carrying something private.
    bot.chat(content);
    log(`Discord -> Minecraft: forwarded one ${content.startsWith('/') ? 'command' : 'chat message'} (${content.length} chars).`);
    try { await message.react('✅'); } catch {} // ack is optional
  } catch (err) {
    log('Discord -> Minecraft: send failed:', err.message);
    try {
      await message.reply('Could not send that to Minecraft — the bot may have just disconnected.');
    } catch {}
  }
}

async function loginDiscord() {
  if (!discordClient) return;
  // Length only — the token value itself is never logged. A real
  // bot token is ~70 characters; a much shorter/longer value in
  // the log means the wrong thing was pasted into the secret.
  log(`Discord: attempting login (token length ${DISCORD_TOKEN.length})...`);
  let settled = false;
  const watchdog = setTimeout(() => {
    if (!settled) {
      log('Discord: login still pending after 45s — the connection to Discord may be blocked or very slow from this host.');
    }
  }, 45_000);
  watchdog.unref?.();
  try {
    await discordClient.login(DISCORD_TOKEN); // token from Secret, never logged
    settled = true;
    clearTimeout(watchdog);
    log('Discord: login accepted, waiting for the gateway ready event...');
  } catch (err) {
    settled = true;
    clearTimeout(watchdog);
    // Most likely an invalid token or a network problem.
    // Keep the Minecraft bot alive and try Discord again later.
    log('Discord: login failed, will retry:', err.message);
    setTimeout(() => { void loginDiscord(); }, DISCORD_LOGIN_RETRY_MS).unref?.();
  }
}

// If the gateway connection dies and discord.js's own reconnect
// never becomes ready again (seen live: hours of "reconnecting..."
// after one drop, while Discord throttled this host's IP), tear
// the client down and log in fresh instead of waiting forever.
const DISCORD_STUCK_LIMIT_MS = 10 * 60_000; // 10 minutes not-ready

async function restartDiscordClient(reason) {
  log(`Discord: ${reason} — restarting the Discord client for a fresh login...`);
  const old = discordClient;
  discordClient = null;
  discordChannels.clear();
  discordReady = false;
  discordLastReadyAt = 0;
  if (old) {
    try { await old.destroy(); } catch { /* already dead */ }
  }
  startDiscord();
}

function startDiscordWatchdog() {
  if (discordWatchdogStarted) return;
  discordWatchdogStarted = true;
  setInterval(() => {
    if (!DISCORD_CONFIGURED || !discordClient || discordReady) return;
    const since = Math.max(discordLastReadyAt, discordClientCreatedAt);
    if (since && Date.now() - since > DISCORD_STUCK_LIMIT_MS) {
      void restartDiscordClient('connection stuck (not ready for over 10 minutes)');
    }
  }, 60_000).unref?.();
}

function startDiscord() {
  if (!Discord) {
    log('Discord: discord.js is not installed — bridge disabled, Minecraft bot continues.');
    return;
  }
  if (!DISCORD_CONFIGURED) {
    const missing = [
      !DISCORD_TOKEN && 'DISCORD_TOKEN',
      !DISCORD_CHANNEL_ID && 'DISCORD_CHANNEL_ID',
      !DISCORD_AUTHORIZED_USER_ID && 'DISCORD_AUTHORIZED_USER_ID',
    ].filter(Boolean);
    log(`Discord: bridge disabled — missing secret(s): ${missing.join(', ')}. Minecraft bot continues.`);
    return;
  }
  discordClientCreatedAt = Date.now();
  startDiscordWatchdog();

  discordClient = new Discord.Client({
    intents: [
      Discord.GatewayIntentBits.Guilds,
      Discord.GatewayIntentBits.GuildMessages,
      Discord.GatewayIntentBits.MessageContent, // privileged, enable in the Developer Portal
    ],
  });

  // Events.ClientReady resolves to the correct event name for
  // the installed discord.js version ('clientReady' in current v14).
  discordClient.once(Discord.Events.ClientReady, async () => {
    discordReady = true;
    discordLastReadyAt = Date.now();
    log(`Discord: logged in as ${discordClient.user.tag}. Bridge channels resolving...`);
    const haven = await resolveDiscordChannel(DISCORD_CHANNEL_ID);
    let kingdom = null;
    if (SERVER_CONFIG.kingdomEnabled) {
      kingdom = await resolveDiscordChannel(SERVER_CONFIG.kingdom.channelId);
    }
    log(haven
      ? `Discord: bridge ready (HavenCraft channel${kingdom ? ' + Kingdom channel' : ', Kingdom channel will be retried on first use'}).`
      : 'Discord: bridge ready, channels will be retried on first use.');
  });

  discordClient.on('messageCreate', (message) => {
    void handleDiscordMessage(message);
  });

  discordClient.on('error', (err) => log('Discord client error:', err.message));
  discordClient.on('shardError', (err, id) => log(`Discord: shard ${id} error:`, err.message));
  discordClient.on('warn', (info) => log('Discord warning:', String(info)));
  // discord.js reconnects shards automatically; we only observe.
  // (The watchdog below steps in when automatic reconnect gets
  // stuck, e.g. the gateway session dies on a throttled host IP
  // and "reconnecting..." loops forever without ever readying.)
  discordClient.on('shardDisconnect', (event, id) => {
    discordReady = false;
    log(`Discord: shard ${id} disconnected (code ${event.code}). Reconnect is automatic.`);
  });
  discordClient.on('shardReconnecting', (id) => log(`Discord: shard ${id} reconnecting...`));
  discordClient.on('shardReady', (id) => {
    discordReady = true;
    discordLastReadyAt = Date.now();
    log(`Discord: shard ${id} ready.`);
  });

  // One-line connectivity probe, so a silent login hang can be
  // told apart from a bad token: discord.com's gateway endpoint
  // needs no auth and the result reveals nothing secret.
  void (async () => {
    try {
      const res = await fetch('https://discord.com/api/v10/gateway', {
        signal: AbortSignal.timeout(10_000),
      });
      log(`Discord: API reachable (HTTP ${res.status}).`);
    } catch (err) {
      log('Discord: API NOT reachable from this host:', err.message);
    }
  })();

  void loginDiscord();
}

// ------------------------------------------------------------- main

// Tiny health-check web server. Hosts like Render's free Web
// Service plan expect the app to listen on a web port (the PORT
// environment variable); without it the service is treated as
// broken, and with it an uptime pinger can keep the service
// awake. It serves one plain line and exposes no bot controls
// and no secrets. Returns the server (used by tests).
function startHealthServer(port) {
  const listenPort = port === undefined
    ? parseInt(process.env.PORT || '10000', 10)
    : port;
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('SASUKE_440 bot is running.\n');
  });
  server.on('error', (err) => log('Health server error:', err.message));
  server.listen(listenPort, () => {
    log(`Health server listening on port ${listenPort}.`);
  });
  return server;
}

function main() {
  process.on('SIGINT', () => process.exit(0));
  process.on('SIGTERM', () => process.exit(0));
  // Missing-env warnings, logged ONCE at startup (never per
  // spawn/reconnect): a missing Kingdom channel means
  // HavenCraft-only; a missing Kingdom login command means the
  // Kingdom bot joins but cannot log in with AuthMe.
  for (const warning of SERVER_CONFIG.warnings) {
    log(`WARNING: ${warning}`);
  }
  startHealthServer();
  createBot(HAVENCRAFT);
  startHavenWatchdog();
  if (SERVER_CONFIG.kingdomEnabled) {
    createBot(KINGDOM);
  } else if (SERVER_CONFIG.kingdomKeepaliveEnabled && pasteJobWindowOpen() && KINGDOM_JOB_MODE !== 'none') {
    const startJob = KINGDOM_JOB_MODE === 'leave' ? startLeaveVisit : KINGDOM_JOB_MODE === 'scan' ? startScanVisit : startPasteVisit;
    log(`Kingdom connection disabled — HavenCraft-only mode. One-time ${KINGDOM_JOB_MODE} visit in 30s, then Kingdom off again.`);
    setTimeout(() => { if (!startJob()) scheduleKingdomKeepaliveStartup(); }, PASTE_START_DELAY_MS);
  } else if (SERVER_CONFIG.kingdomKeepaliveEnabled && KINGDOM_JOB_MODE === 'none' && pasteJobWindowOpen()) {
    // v2.7.42 haven ceiling: NO Kingdom join this run (not
    // even keepalive catch-up); next normal 3.5-day slot only.
    log('Kingdom connection disabled — HavenCraft-only mode, haven ceiling count on Haven, no Kingdom join; keepalive at next 3.5-day slot.');
    scheduleKingdomKeepalive(nextKingdomKeepaliveSlotMs() - Date.now(), 'next 3.5-day slot (haven ceiling run)');
  } else if (SERVER_CONFIG.kingdomKeepaliveEnabled) {
    log('Kingdom connection disabled — HavenCraft-only mode, with 3.5-day keepalive visits.');
    scheduleKingdomKeepaliveStartup();
  } else {
    log('Kingdom connection disabled — HavenCraft-only mode.');
  }
  startDiscord();
}

if (require.main === module) {
  main();
}

module.exports = {
  RecentKeys,
  normalizeDiscordContent,
  splitBridgeLines,
  isPlayerlistMessage,
  parseDropCommand,
  userSlotToWindowSlot,
  nearestPlayerWithin,
  formatPlayerList,
  yawToFace,
  angularDifference,
  isLookingAt,
  parseMessagestrAsPlayerChat,
  shouldForwardRawLine,
  isDeathMessage,
  isOwnDeathMessage,
  parseAngleBracketNotice,
  normalizePluginLine,
  mentionsBotName,
  appendMention,
  appendMentionsToAll,
  isAuthorizedUser,
  parseWhisperToBot,
  getOnlinePlayerNames,
  installTickEndWorkaround,
  getServerConfig,
  resolveServerForChannel,
  startHealthServer,
  isBedBlock,
  canSleepNow,
  findNearestBed,
  findHostileMobsNearby,
  describeVitals,
  sleepWithLongerWait,
  tryAutoSleep,
  BOT_VIEW_DISTANCE,
  KINGDOM_KEEPALIVE_INTERVAL_MS,
  KINGDOM_KEEPALIVE_ANCHOR_MS,
  KINGDOM_KEEPALIVE_STAY_MS,
  nextKingdomKeepaliveSlotMs,
  kingdomKeepaliveStartupDelayMs,
  havenWatchdogAction,
  pasteJobWindowOpen,
  buildPasteCommands,
  buildSiteCommands,
  buildShaftCommands,
  buildFixupCommands,
  PASTE_ORIGIN,
  PASTE_SIZE,
  PASTE_SAMPLES,
  PASTE_AIR_SAMPLES,
  PASTE_WALL_SAMPLES,
  PASTE_JOB_EXPIRES_MS,
  PASTE_STAY_MS,
  PASTE_STAY_UNTIL_MS,
  KINGDOM_JOB_MODE,
  normalizeScanBlockName,
  buildExpectedBlockMap,
  diffScanBlocks,
  countScanRegion,
  countScannedBlocks,
  havenScanOrigin,
  HAVEN_CEILING_MAX_Y,
  HAVEN_FLOOR_MIN_Y,
  HAVEN_CEILING_OFFSETS,
  isSolidScanBlock,
  findCeilingInColumn,
  findFloorInColumn,
  summarizeCeilingColumns,
  BASE_MATERIALS,
  BASE_MATERIALS_TOTAL,
  buildScanMaps,
  SCAN_REGIONS,
};
