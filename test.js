const assert = require("assert");
const { tabulate, rank, parseCSV } = require("./tabulate.js");

// 8 real rounds, drop 2 lowest: kept 6 highest.
let t = tabulate([25, 26, 27, 28, 29, 30, 24, 23]);
assert.deepStrictEqual(t.dropped.sort(), [23, 24]);
assert.strictEqual(t.average, (25 + 26 + 27 + 28 + 29 + 30) / 6);

// One forfeit: imputed with average of the 7 played (not dropped unless lowest).
t = tabulate([30, 30, 30, 30, 30, 30, 20, null]);
assert.strictEqual(t.forfeits, 1);
assert.strictEqual(t.imputed, (180 + 20) / 7);
assert.ok(t.dropped.includes(20)); // the real low score is dropped
assert.strictEqual(t.dropped.length, 2);

// All forfeits do not crash.
assert.strictEqual(tabulate([null, null]).average, 0);

// Ranking and ties.
const rows = rank(parseCSV("name,school,r1,r2,r3,r4,r5,r6,r7,r8\nA,GB,28,28,28,28,28,28,20,20\nB,GB,28,28,28,28,28,28,20,20\nC,BE,29,29,29,29,29,29,10,F"));
assert.strictEqual(rows[0].name, "C");
assert.strictEqual(rows[1].place, 2);
assert.strictEqual(rows[2].place, 2);
assert.ok(rows[1].tied && rows[2].tied);
console.log("all tests passed");
