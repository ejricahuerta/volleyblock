import assert from "node:assert/strict";
import { generateFridayDates } from "./league";

const fridays = generateFridayDates("2026-09-18", "2026-12-11");

assert.equal(fridays[0], "2026-09-18");
assert.equal(fridays.at(-1), "2026-12-11");
assert.ok(fridays.every((date) => new Date(`${date}T00:00:00Z`).getUTCDay() === 5));
assert.equal(fridays.length, 13);

console.log(`ok · ${fridays.length} Fridays`);
