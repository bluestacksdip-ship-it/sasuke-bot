'use strict';

// Automated tests for the pure helpers in bot.js.
// Run with: npm test   (uses Node's built-in test runner)
// These tests need no network, no Minecraft server and no
// Discord token — importing bot.js does not start the bots.

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  RecentKeys,
  normalizeDiscordContent,
  isPlayerlistMessage,
  parseDropCommand,
  userSlotToWindowSlot,
  nearestPlayerWithin,
  formatPlayerList,
  yawToFace,
  angularDifference,
  isLookingAt,
  parseMessagestrAsPlayerChat,
  startHealthServer,
} = require('./bot.js');

test('formatPlayerList uses the real names and count, in the required shape', () => {
  assert.equal(formatPlayerList(['Player1', 'Player2']), 'Server 2 online: Player1, Player2');
  assert.equal(formatPlayerList(['SASUKE_440']), 'Server 1 online: SASUKE_440');
  assert.equal(formatPlayerList([]), 'Server 0 online: ');
});

test('isPlayerlistMessage matches only the word Playerlist', () => {
  assert.equal(isPlayerlistMessage('Playerlist'), true);
  assert.equal(isPlayerlistMessage('  playerlist  '), true);
  assert.equal(isPlayerlistMessage('PLAYERLIST'), true);
  assert.equal(isPlayerlistMessage('Playerlist please'), false);
  assert.equal(isPlayerlistMessage('/playerlist'), false);
  assert.equal(isPlayerlistMessage('Hi'), false);
});

test('normalizeDiscordContent collapses newlines so one Discord message = one MC chat', () => {
  assert.equal(normalizeDiscordContent('Hi\nthere\r\nfriend'), 'Hi there friend');
  assert.equal(normalizeDiscordContent('  spaced   out  '), 'spaced out');
  assert.equal(normalizeDiscordContent(''), '');
  assert.equal(normalizeDiscordContent(null), '');
});

test('RecentKeys lets a key through once, then blocks duplicates inside the window', () => {
  const keys = new RecentKeys(3_000);
  assert.equal(keys.firstTime('abc', 1_000), true);
  assert.equal(keys.firstTime('abc', 2_000), false); // duplicate
  assert.equal(keys.firstTime('xyz', 2_000), true); // different key
  assert.equal(keys.firstTime('abc', 5_001), true); // window passed
});

test('yawToFace + isLookingAt: facing the bot counts, facing away does not', () => {
  const playerPos = { x: 0, y: 64, z: 0 };
  const botPos = { x: 3, y: 64, z: -4 };
  const facingBot = { position: playerPos, yaw: yawToFace(playerPos, botPos) };
  assert.equal(isLookingAt(facingBot, botPos), true);
  const facingAway = { position: playerPos, yaw: yawToFace(playerPos, botPos) + Math.PI };
  assert.equal(isLookingAt(facingAway, botPos), false);
  assert.equal(isLookingAt({ position: playerPos }, botPos), false); // no yaw known
});

test('angularDifference wraps around at 2*pi', () => {
  assert.ok(angularDifference(0.1, Math.PI * 2 - 0.1) < 0.21);
  assert.ok(Math.abs(angularDifference(0, Math.PI) - Math.PI) < 1e-9);
});

test('parseMessagestrAsPlayerChat accepts real chat formats', () => {
  const online = ['NAPA_EXTEND', 'Steve', 'SASUKE_440'];
  assert.deepEqual(
    parseMessagestrAsPlayerChat('<NAPA_EXTEND> ayyyhay', online, 'SASUKE_440'),
    { username: 'NAPA_EXTEND', message: 'ayyyhay' });
  assert.deepEqual(
    parseMessagestrAsPlayerChat('Steve: hello there', online, 'SASUKE_440'),
    { username: 'Steve', message: 'hello there' });
  assert.deepEqual(
    parseMessagestrAsPlayerChat('[VIP] Steve » ranked hello', online, 'SASUKE_440'),
    { username: 'Steve', message: 'ranked hello' });
});

test('userSlotToWindowSlot counts 1-36 from the bottom-left, going up', () => {
  // User's inventory photo: hotbar sword = 1, ender pearl = 8,
  // top-left ice = 28, top-right arrows = 36.
  assert.equal(userSlotToWindowSlot(1), 36); // hotbar left -> window 36
  assert.equal(userSlotToWindowSlot(8), 43); // ender pearl
  assert.equal(userSlotToWindowSlot(9), 44); // hotbar right
  assert.equal(userSlotToWindowSlot(10), 27); // row above hotbar, left
  assert.equal(userSlotToWindowSlot(18), 35);
  assert.equal(userSlotToWindowSlot(19), 18);
  assert.equal(userSlotToWindowSlot(28), 9); // top-left ice
  assert.equal(userSlotToWindowSlot(36), 17); // top-right
  assert.equal(userSlotToWindowSlot(0), null);
  assert.equal(userSlotToWindowSlot(37), null);
});

test('parseDropCommand: a slot number is required — bare Dropinv drops nothing', () => {
  assert.deepEqual(parseDropCommand('Dropinv'), { mode: 'invalid' });
  assert.deepEqual(parseDropCommand('  DROPINV '), { mode: 'invalid' });
});

test('parseDropCommand: with a user slot number it drops that one slot', () => {
  assert.deepEqual(parseDropCommand('Dropinv 1'), { mode: 'slot', userSlot: 1, windowSlot: 36 });
  assert.deepEqual(parseDropCommand('Dropinv 8'), { mode: 'slot', userSlot: 8, windowSlot: 43 });
  assert.deepEqual(parseDropCommand('dropinv 28'), { mode: 'slot', userSlot: 28, windowSlot: 9 });
  assert.deepEqual(parseDropCommand('Dropinv 36'), { mode: 'slot', userSlot: 36, windowSlot: 17 });
});

test('parseDropCommand: out-of-range slots and bad arguments are invalid, other text is not a drop command', () => {
  assert.deepEqual(parseDropCommand('Dropinv 0'), { mode: 'invalid' });
  assert.deepEqual(parseDropCommand('Dropinv 37'), { mode: 'invalid' });
  assert.deepEqual(parseDropCommand('Dropinv 45'), { mode: 'invalid' });
  assert.deepEqual(parseDropCommand('Dropinv abc'), { mode: 'invalid' });
  assert.deepEqual(parseDropCommand('Dropinv 8 please'), { mode: 'invalid' });
  assert.equal(parseDropCommand('Dropinventory please'), null);
  assert.equal(parseDropCommand('Hi'), null);
  assert.equal(parseDropCommand('Playerlist'), null);
});

test('nearestPlayerWithin picks the closest other player in range, nobody else', () => {
  const pos = (x, z) => ({
    x, y: 64, z,
    distanceTo(other) { return Math.hypot(this.x - other.x, this.z - other.z); },
  });
  const me = pos(0, 0);
  const entities = [
    { type: 'player', username: 'SASUKE_440', position: pos(0, 0) }, // the bot itself
    { type: 'player', username: 'FarPlayer', position: pos(20, 0) }, // out of range
    { type: 'player', username: 'NearPlayer', position: pos(3, 0) },
    { type: 'player', username: 'NearerPlayer', position: pos(1, 1) },
    { type: 'mob', username: 'Zombie', position: pos(1, 0) }, // not a player
  ];
  assert.equal(nearestPlayerWithin(me, entities, 6, 'SASUKE_440').username, 'NearerPlayer');
  assert.equal(nearestPlayerWithin(me, entities.slice(0, 2), 6, 'SASUKE_440'), null);
  assert.equal(nearestPlayerWithin(me, [], 6, 'SASUKE_440'), null);
  assert.equal(nearestPlayerWithin(null, entities, 6, 'SASUKE_440'), null);
});

test('parseMessagestrAsPlayerChat rejects system lines, strangers and the bot itself', () => {
  const online = ['Steve', 'SASUKE_440'];
  assert.equal(parseMessagestrAsPlayerChat('Steve joined the game', online, 'SASUKE_440'), null);
  assert.equal(parseMessagestrAsPlayerChat('Welcome to Havencraft!', online, 'SASUKE_440'), null);
  assert.equal(parseMessagestrAsPlayerChat('<Stranger> hi', online, 'SASUKE_440'), null);
  assert.equal(parseMessagestrAsPlayerChat('<SASUKE_440> my own words', online, 'SASUKE_440'), null);
});

test('startHealthServer answers 200 on its port (Render web-service check)', async () => {
  const server = startHealthServer(0); // 0 = any free port
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.match(body, /SASUKE_440 bot is running/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

const {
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
} = require('./bot.js');

test('v2.7.41 haven scan window closes 2027-01-03T18:00Z', () => {
  assert.equal(PASTE_JOB_EXPIRES_MS, Date.parse('2027-01-03T18:00:00.000Z'));
  assert.equal(pasteJobWindowOpen(PASTE_JOB_EXPIRES_MS - 1000), true);
  assert.equal(pasteJobWindowOpen(PASTE_JOB_EXPIRES_MS + 1000), false);
});

test('v11 paste commands cover the 45x16x45 site at the deepened origin', () => {
  assert.deepEqual(PASTE_ORIGIN, { x: 300, y: 23, z: 300 });
  assert.deepEqual(PASTE_SIZE, { x: 45, y: 16, z: 45 });
  const cmds = buildPasteCommands();
  assert.ok(cmds.length > 1500 && cmds.length < 7000, `got ${cmds.length}`);
  for (const cmd of cmds) {
    assert.ok(cmd.length <= 256, cmd);
    assert.match(cmd, /^\/(fill|setblock) \d+ \d+ \d+/);
    assert.ok(!cmd.includes('end_portal'), cmd);
  }
  // Fountain water + trading piston land at origin + local coords.
  assert.ok(cmds.some((c) => c.includes('minecraft:water'))); // centre pond
  assert.ok(cmds.some((c) => c.includes('303 24 303') && c.includes('minecraft:piston')), 'piston under villager cell');
  assert.ok(cmds.some((c) => c.includes('303 26 304') && c.includes('minecraft:lectern')), 'workstation at raised feet level');
  assert.equal(PASTE_SAMPLES.length, 54); // v25 north smelter samples replaced with clean-floor markers
  assert.equal(PASTE_AIR_SAMPLES.length, 17); // +v25 north smelter air
  assert.equal(PASTE_STAY_MS, 60 * 60 * 1000);
  assert.ok(!cmds.some((c) => c.includes('minecraft:lava')), 'v22 no lava farm');
  assert.equal(cmds.filter((c) => c.includes('minecraft:dispenser')).length, 0, 'v22 no dispensers');
  assert.ok(cmds.some((c) => c.includes('minecraft:polished_tuff')), 'v10 tuff floor');
  assert.ok(cmds.some((c) => c.includes('minecraft:spruce_shelf')), 'v10 shelf labels');
  assert.ok(!cmds.some((c) => c.includes('minecraft:end_rod')), 'no end rods v10');
  assert.ok(!cmds.some((c) => /nether_portal|nether_wart|soul_sand|blackstone|ender_chest|glowstone|magma_block|pointed_dripstone/.test(c)), 'no nether/end items v10');
  assert.ok(cmds.some((c) => c.includes('342 25 311') && c.includes('minecraft:hopper')), 'v25 east wall smelter input hopper only');
  assert.ok(cmds.some((c) => c.includes('328') && /furnace|smoker/.test(c)), 'v24 north smelter present (scan baseline)');
  assert.ok(cmds.some((c) => c.includes('326 23 331') && c.includes('minecraft:polished_tuff')), 'v22 SE empty floor');
  assert.ok(cmds.some((c) => c.includes('324 24 335') && c.includes('minecraft:red_carpet')), 'v22 carpet walkway');
  assert.ok(!cmds.some((c) => c.includes('minecraft:comparator')), 'v22 no chicken clock');
  assert.ok(!cmds.some((c) => c.includes('minecraft:iron_trapdoor')), 'v22 no sheep trapdoors');
  assert.ok(cmds.some((c) => c.includes('314 31 302 314 37 304') && c.includes('minecraft:spruce_planks')), 'v24 partition wall north to ceiling');
  assert.ok(cmds.some((c) => c.includes('330 31 301 330 36 301') && c.includes('minecraft:stripped_spruce_log')), 'v24 partition post north');
  assert.ok(!cmds.some((c) => c.includes('minecraft:spawner')), 'spawner display removed');
  assert.ok(!cmds.some((c) => c.includes('shulker_box')), 'no shulker boxes');
  assert.ok(cmds.some((c) => c.includes('312 23 334') && c.includes('minecraft:chest')), 'crop chest outside east');
  assert.ok(cmds.some((c) => c.includes('321 31 343') && c.includes('red_bed')), 'v18 bedroom south-middle');
  assert.ok(cmds.some((c) => c.includes('minecraft:oak_fence'))); // v13 old-schematic balcony railing
  assert.ok(cmds.some((c) => c.includes('339 31 339') && c.includes('minecraft:glass')), 'v18 SE aquarium glass');
  assert.ok(cmds.some((c) => c.includes('341 32 340') && c.includes('minecraft:water')), 'v18 SE aquarium water');
  assert.ok(cmds.some((c) => c.includes('302 31 320') && c.includes('minecraft:calcite')), 'v18 armor pedestal west');
  assert.ok(!cmds.some((c) => c.includes('317 32 302') && c.includes('spruce_planks')), 'v13 no invented partition');
  assert.ok(cmds.some((c) => c.includes('minecraft:trapped_chest')), 'his storage style');
  assert.equal(PASTE_WALL_SAMPLES.length, 8);
});

test('v5 site commands clear the deepened box first, then shell + tunnel', () => {
  const cmds = buildSiteCommands();
  assert.equal(cmds[0], '/fill 300 23 300 344 38 344 minecraft:air');
  assert.ok(cmds.some((c) => c.includes('299 22 299') && c.includes('deepslate_tiles'))); // floor-under y22
  assert.ok(cmds.some((c) => c.includes('299 39 299') && c.includes('deepslate_tiles'))); // ceiling y39
  assert.ok(cmds.some((c) => c.includes('deepslate_bricks')));
  // South tunnel at ground level y24-26, closed end z351, old tunnel sealed.
  assert.ok(cmds.some((c) => c === '/fill 320 24 346 324 26 350 minecraft:air'));
  assert.ok(cmds.some((c) => c.includes('319 23 351') && c.includes('deepslate_bricks')));
  assert.ok(cmds.some((c) => c === '/fill 320 31 346 324 33 350 minecraft:deepslate_bricks'));
  const shaft = buildShaftCommands(64);
  assert.ok(shaft.some((c) => c.includes('soul_sand')));
  assert.ok(shaft.some((c) => c.includes('minecraft:water')));
});

test('v5 fixup re-places pop-off blocks in dependency order', () => {
  const cmds = buildFixupCommands();
  assert.ok(cmds.length > 100, `got ${cmds.length}`);
  const firstIndex = (needle) => cmds.findIndex((c) => c.includes(needle));
  assert.ok(firstIndex('minecraft:chain') < firstIndex('lantern[hanging=true]'));
  assert.equal(firstIndex('minecraft:lava'), -1, 'v22 no lava fixup');
    assert.equal(firstIndex('minecraft:comparator'), -1, 'v22 no comparator fixup');
  assert.ok(firstIndex('minecraft:ladder') > firstIndex('redstone_wire'), 'ladders in fixup');
  assert.ok(firstIndex('minecraft:water') < firstIndex('seagrass'));
  assert.ok(firstIndex('lantern[hanging=true]') < firstIndex('minecraft:carrots'));
  assert.ok(cmds.some((c) => c.includes('redstone_wire')));
  assert.ok(cmds.some((c) => c.includes('minecraft:lever')));
  assert.ok(!cmds.some((c) => c.includes('nether_portal')), 'no portal fixup v10');
});

const {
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
} = require('./bot.js');

test('v2.7.41 haven scan: no Kingdom join, origin centred on bot, materials total', () => {
  assert.equal(KINGDOM_JOB_MODE, 'none');
  assert.deepEqual(havenScanOrigin({ x: 100.7, y: 64.2, z: -50.3 }), { x: 78, y: 64, z: -73 });
  assert.equal(BASE_MATERIALS_TOTAL, 12619);
  assert.equal(BASE_MATERIALS.length, 70);
  const m = new Map([['0,0,0', { name: 'stone' }], ['1,0,0', { name: 'minecraft:stone' }], ['2,0,0', { name: 'cave_air' }]]);
  const r = countScannedBlocks(m, { x: 3, y: 1, z: 2 });
  assert.equal(r.nonAir, 2); assert.equal(r.air, 1); assert.equal(r.unknown, 3);
  assert.deepEqual(r.counts, [['stone', 2]]);
  const { PASTE_STAY_UNTIL_MS } = require('./bot.js');
  assert.equal(new Date(PASTE_STAY_UNTIL_MS).toISOString(), '2026-12-30T03:00:00.000Z');
});

test('scan helpers: expected map expands v5 cuboids, diff finds manual edits only', () => {
  const expected = buildExpectedBlockMap();
  assert.ok(expected.size > 12000, `expected ${expected.size}`);
  assert.equal(expected.get('22,0,21'), 'water'); // fountain
  assert.equal(normalizeScanBlockName('minecraft:cave_air'), 'air');
  assert.equal(normalizeScanBlockName('bubble_column'), 'water');
  // Perfect v5 scan -> zero diffs.
  const scanned = new Map();
  for (let y = 0; y < 16; y += 1) for (let z = 0; z < 45; z += 1) for (let x = 0; x < 45; x += 1) {
    scanned.set(`${x},${y},${z}`, { name: expected.get(`${x},${y},${z}`) || 'air', props: {} });
  }
  assert.deepEqual(diffScanBlocks(scanned, expected), { diffs: [], unknown: 0 });
  // His manual storage edit + one unloaded cell.
  scanned.set('2,1,21', { name: 'barrel', props: { facing: 'up' } });
  scanned.delete('0,0,0');
  const { diffs, unknown } = diffScanBlocks(scanned, expected);
  assert.equal(unknown, 1);
  assert.equal(diffs.length, 1);
  assert.deepEqual(diffs[0].at, [2, 1, 21]);
  assert.equal(diffs[0].found, 'barrel');
  assert.equal(diffs[0].expected, 'trapped_chest');
  const nw = SCAN_REGIONS.find((r) => r.name === 'NW ground storage');
  const counts = countScanRegion(scanned, nw);
  assert.ok(counts.some(([n, c]) => n === 'trapped_chest' && c > 10));
  const { legend, layers } = buildScanMaps(scanned);
  assert.equal(layers.length, 16);
  assert.equal(layers[0].rows.length, 45);
  assert.ok(layers.every((l) => l.rows.every((r) => r.length === 45)));
  assert.ok(legend.length > 50);
  assert.equal(layers[0].rows[0][0], '?'); // unknown cell
});

test('v2.7.42 haven ceiling: first solid above, floor below, consensus', () => {
  assert.equal(KINGDOM_JOB_MODE, 'none'); // Haven only, no Kingdom join
  assert.equal(HAVEN_CEILING_MAX_Y, 120);
  assert.equal(HAVEN_FLOOR_MIN_Y, -64);
  assert.equal(HAVEN_CEILING_OFFSETS.length, 9);
  assert.deepEqual(HAVEN_CEILING_OFFSETS[0], [0, 0]);
  // Solid = full/partial block bounding box, not air/water/torch/carpet.
  assert.equal(isSolidScanBlock({ name: 'stone', boundingBox: 'block' }), true);
  assert.equal(isSolidScanBlock({ name: 'spruce_slab', boundingBox: 'block' }), true);
  assert.equal(isSolidScanBlock({ name: 'cave_air', boundingBox: 'empty' }), false);
  assert.equal(isSolidScanBlock({ name: 'water', boundingBox: 'empty' }), false);
  assert.equal(isSolidScanBlock({ name: 'torch', boundingBox: 'empty' }), false);
  assert.equal(isSolidScanBlock(null), false);
  // Column: floor stone y34, bot feet y35, air to y50, ceiling stone y51.
  const col = new Map();
  for (let y = -64; y <= 120; y += 1) col.set(y, { name: 'air', boundingBox: 'empty' });
  col.set(34, { name: 'minecraft:stone', boundingBox: 'block' });
  col.set(40, { name: 'lantern', boundingBox: 'block' }); // hanging lantern counts in its column
  col.set(51, { name: 'deepslate_tiles', boundingBox: 'block' });
  assert.deepEqual(findCeilingInColumn(col, 37), { y: 40, name: 'lantern', unknownAt: null });
  col.delete(40); col.set(40, { name: 'air', boundingBox: 'empty' });
  assert.deepEqual(findCeilingInColumn(col, 37), { y: 51, name: 'deepslate_tiles', unknownAt: null });
  assert.deepEqual(findFloorInColumn(col, 34), { y: 34, name: 'stone', unknownAt: null });
  // Unknown (unloaded) cell stops the search instead of guessing.
  col.delete(45);
  assert.deepEqual(findCeilingInColumn(col, 37), { y: null, name: null, unknownAt: 45 });
  // No ceiling up to y120.
  const open = new Map();
  for (let y = 37; y <= 120; y += 1) open.set(y, { name: 'air', boundingBox: 'empty' });
  assert.deepEqual(findCeilingInColumn(open, 37), { y: null, name: null, unknownAt: null });
  // Consensus ignores the one lantern column.
  const results = [51, 51, 51, 51, 40, 51, 51, 51, null].map((y) => ({ ceiling: { y } }));
  assert.deepEqual(summarizeCeilingColumns(results),
    { consensusY: 51, consensusCount: 7, columnsWithCeiling: 8, minY: 40, maxY: 51 });
  assert.deepEqual(summarizeCeilingColumns([{ ceiling: { y: null } }]),
    { consensusY: null, consensusCount: 0, columnsWithCeiling: 0, minY: null, maxY: null });
});
