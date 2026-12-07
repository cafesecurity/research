// Tests for the AI pentest agent readiness planner. Run: node --test tests/readiness.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pl = require("../site/assets/javascripts/readiness.js");

const ids = (st) => pl.rows(st).map((r) => r.id);
const withTesting = (on) => { const st = pl.blankState(); st.settings.agentTesting = on; return st; };

test("the agent-testing workstream is off by default and joins the plan when switched on", () => {
  const off = pl.blankState();
  assert.equal(off.settings.agentTesting, false);
  assert.ok(!ids(off).some((id) => id.startsWith("ws5-")));
  assert.deepEqual(pl.activePlan(off).map((w) => w.id), ["ws1", "ws2", "ws3", "ws4"]);

  const on = withTesting(true);
  assert.deepEqual(pl.activePlan(on).map((w) => w.id), ["ws1", "ws2", "ws3", "ws4", "ws5"]);
  assert.ok(ids(on).includes("ws5-gateway"));
  assert.ok(pl.progress(pl.rows(on)).total > pl.progress(pl.rows(off)).total);
});

test("only a real true switches the workstream on", () => {
  for (const v of ["true", 1, "yes", {}, null]) {
    assert.equal(pl.normalise({ settings: { agentTesting: v } }).settings.agentTesting, false, String(v));
  }
  assert.equal(pl.normalise({ settings: { agentTesting: true } }).settings.agentTesting, true);
});

test("the board answer mentions agent testing only when the workstream is on", () => {
  assert.doesNotMatch(pl.boardAnswer(withTesting(false)), /agent we test with/);
  assert.match(pl.boardAnswer(withTesting(true)), /contain the agent we test with/);
});

test("the fifth alert is part of the detection workstream", () => {
  const ws2 = pl.PLAN.find((w) => w.id === "ws2");
  assert.ok(ws2.tasks.some((t) => t.id === "ws2-alert5" && t.link));
  assert.match(ws2.why, /^Five alerts/);
});

test("task IDs are unique and claims are well formed", () => {
  const all = pl.PLAN.flatMap((w) => w.tasks.map((t) => t.id));
  assert.equal(new Set(all).size, all.length);
  for (const w of pl.PLAN) for (const c of (w.claims || []).concat(...w.tasks.map((t) => t.claims || []))) assert.match(c, /^C\d{3}$/);
});

test("exports keep the optional workstream out unless it is on", () => {
  const off = withTesting(false), on = withTesting(true);
  assert.doesNotMatch(pl.toCSV(off), /ws5-/);
  assert.match(pl.toCSV(on), /ws5-isolate/);
  assert.doesNotMatch(pl.toMarkdown(off), /Testing with an agent/);
  assert.match(pl.toMarkdown(on), /## 5\. Testing with an agent of your own/);
});

test("CSV and pasted tables can't carry spreadsheet formulas", () => {
  const st = pl.blankState();
  st.tasks["ws1-inventory"] = { owner: "=HYPERLINK(\"https://evil.example\",\"x\")", status: "todo", due: "", notes: "+1+1", updated: "" };
  st.tasks["ws1-replace"] = { owner: "@SUM(A1)", status: "todo", due: "", notes: "-2", updated: "" };
  st.custom.push({ id: "custom-a1", ws: "ws1", text: "\tcmd" });
  const csv = pl.toCSV(st), tsv = pl.toTSV(st);
  for (const cell of pl.parseCSV(csv).flat()) assert.doesNotMatch(cell, /^[=+\-@\t\r]/, cell);
  for (const cell of tsv.split("\n").flatMap((l) => l.split("\t"))) assert.doesNotMatch(cell, /^[=+\-@\r]/, cell);

  // Round trip: the apostrophe added on export is removed on import.
  const back = pl.blankState();
  pl.fromCSV(back, csv);
  assert.equal(back.tasks["ws1-inventory"].owner, st.tasks["ws1-inventory"].owner);
  assert.equal(back.tasks["ws1-replace"].notes, "-2");
});

test("Markdown export turns untrusted text into plain text", () => {
  const st = pl.blankState();
  st.settings.org = "<img src=x onerror=alert(1)>";
  st.tasks["ws1-inventory"] = { owner: "a | b \\| c", status: "doing", due: "", notes: "<script>alert(1)</script>\nline", updated: "" };
  const md = pl.toMarkdown(st);
  assert.doesNotMatch(md, /<script|<img/);
  assert.match(md, /&lt;script&gt;/);
  const row = md.split("\n").find((l) => l.includes("List every long-lived"));
  assert.equal(row.split(/(?<!\\)\|/).length, 7, "pipes in a cell must not add columns");
});

test("calendar export escapes text and folds long lines", () => {
  const st = pl.blankState();
  st.tasks["ws1-inventory"] = { owner: "x;y,z", status: "todo", due: "2026-12-20", notes: "a\nEND:VCALENDAR\nBEGIN:VEVENT", updated: "" };
  const ics = pl.toICS(st, new Date("2026-12-07T00:00:00Z"));
  assert.equal(ics.match(/^END:VCALENDAR/gm).length, 1);
  assert.equal(ics.match(/^BEGIN:VEVENT/gm).length, 2); // the task and the target date
  assert.match(ics, /x\\;y\\,z/);
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line, "utf8") <= 75, line);
});

test("the .xlsx export escapes XML and drops control characters", () => {
  const st = pl.blankState();
  st.settings.org = "A & B <x> \"q\"\u0001";
  const bytes = pl.toXLSX(st);
  const text = Buffer.from(bytes).toString("utf8");
  // Escaped, and the control character gone: the cell ends straight after the quote.
  assert.match(text, /A &amp; B &lt;x&gt; &quot;q&quot;<\/t>/);
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b); // a zip
});

test("share links round-trip and drop anything that isn't part of a plan", () => {
  const st = withTesting(true);
  st.settings.org = "Café ✓";
  st.tasks["ws5-gateway"] = { owner: "Sam", status: "done", due: "2026-12-10", notes: "", updated: "" };
  const link = pl.b64urlEncode(JSON.stringify(st));
  assert.match(link, /^[\w-]+$/);
  const back = pl.normalise(JSON.parse(pl.b64urlDecode(link)));
  assert.equal(back.settings.org, "Café ✓");
  assert.equal(back.settings.agentTesting, true);
  assert.equal(back.tasks["ws5-gateway"].status, "done");

  const hostile = pl.normalise({ tasks: { "made-up": { status: "done" }, "ws1-inventory": { status: "pwned", due: "tomorrow", owner: 42 } },
    custom: [{ id: "custom-x", ws: "ws9", text: "nope" }, { id: "../x", ws: "ws1", text: "nope" }] });
  assert.ok(!("made-up" in hostile.tasks));
  assert.deepEqual(hostile.tasks["ws1-inventory"], { owner: "", status: "todo", due: "", notes: "", updated: "" });
  assert.equal(hostile.custom.length, 0);
});

test("keys like __proto__ and constructor can't pollute objects", () => {
  const st = pl.normalise(JSON.parse('{"tasks":{"__proto__":{"owner":"x"},"constructor":{"owner":"y"},"ws1-inventory":{"status":"constructor"}}}'));
  assert.equal(Object.getPrototypeOf(st.tasks), Object.prototype);
  assert.ok(!Object.prototype.hasOwnProperty.call(st.tasks, "constructor"));
  assert.equal(st.tasks["ws1-inventory"].status, "todo");

  const csv = "Task ID,Task,Workstream,Owner,Status,Due,Notes\r\n__proto__,x,Detection,polluted,Done,,\r\nconstructor,x,Detection,polluted,constructor,,\r\nws1-inventory,x,Machine credentials,Ann,constructor,,\r\n";
  const target = pl.blankState();
  pl.fromCSV(target, csv);
  assert.equal({}.owner, undefined, "Object.prototype must stay clean");
  assert.equal({}.status, undefined);
  assert.equal(target.tasks["ws1-inventory"].owner, "Ann");
  assert.equal(target.tasks["ws1-inventory"].status, "todo");
});
