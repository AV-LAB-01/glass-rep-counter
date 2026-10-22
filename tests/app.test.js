// Glass Rep Counter — pure-logic tests (node --test).
// Run from the app dir: node --test tests/app.test.js
const assert = require('assert');
const test = require('node:test');
const RC = require('../app.js');

test('module exports expected surface', () => {
  assert.ok(RC, 'RepCounter module loaded');
  assert.ok(RC.DEFAULTS, 'DEFAULTS present');
  assert.strictEqual(typeof RC.createWorkout, 'function');
  assert.strictEqual(typeof RC.formatTime, 'function');
  assert.strictEqual(typeof RC.repCue, 'function');
  assert.strictEqual(typeof RC.restStartText, 'function');
  assert.strictEqual(typeof RC.setEndText, 'function');
});

test('DEFAULTS has sensible rest + exercise set', () => {
  assert.strictEqual(RC.DEFAULTS.restSeconds, 60);
  assert.strictEqual(RC.DEFAULTS.speakInterval, 5);
  assert.deepStrictEqual(RC.DEFAULTS.exercises, ['Push-ups', 'Squats', 'Sit-ups', 'Pull-ups', 'Lunges', 'Burpees']);
});

test('formatTime formats seconds and minutes', () => {
  assert.strictEqual(RC.formatTime(0), '00');
  assert.strictEqual(RC.formatTime(5), '05');
  assert.strictEqual(RC.formatTime(59), '59');
  assert.strictEqual(RC.formatTime(60), '01:00');
  assert.strictEqual(RC.formatTime(90), '01:30');
  assert.strictEqual(RC.formatTime(125), '02:05');
  assert.strictEqual(RC.formatTime(-4), '00');
  assert.strictEqual(RC.formatTime(59.7), '59');
});

test('repCue announces every interval and not in between', () => {
  assert.strictEqual(RC.repCue(1, 5), null);
  assert.strictEqual(RC.repCue(5, 5), '5 reps');
  assert.strictEqual(RC.repCue(10, 5), '10 reps');
  assert.strictEqual(RC.repCue(12, 5), null);
  assert.strictEqual(RC.repCue(0, 5), null);
  assert.strictEqual(RC.repCue(5, 0), null); // no interval -> no cue
});

test('rest + set cue text is generated', () => {
  assert.strictEqual(RC.restStartText(60), 'Rest 60 seconds. Next set after 60.');
  assert.strictEqual(RC.restEndText(), 'Rest over. Next set.');
  assert.strictEqual(RC.setEndText(2, 12, 23), 'Set 2 complete. 12 reps. 23 total.');
  assert.strictEqual(RC.restTickText(45, 15), '45 seconds left');
  assert.strictEqual(RC.restTickText(44, 15), null);
  assert.strictEqual(RC.restTickText(0, 15), null);
});

test('createWorkout initial state', () => {
  const w = RC.createWorkout();
  assert.strictEqual(w.status, 'idle');
  assert.strictEqual(w.set, 1);
  assert.strictEqual(w.reps, 0);
  assert.strictEqual(w.total, 0);
  assert.strictEqual(w.exercise, 'Push-ups');
  assert.strictEqual(w.phase, 'counting');
  assert.strictEqual(w.history.length, 0);
  assert.strictEqual(w.restSeconds, 60);
});

test('addRep counts reps and total; no cue under interval', () => {
  const w = RC.createWorkout();
  w.start();
  let r = w.addRep(); assert.deepStrictEqual(r, { cue: null, reps: 1 });
  r = w.addRep(); assert.deepStrictEqual(r, { cue: null, reps: 2 });
  r = w.addRep(); assert.deepStrictEqual(r, { cue: null, reps: 3 });
  r = w.addRep(); assert.deepStrictEqual(r, { cue: null, reps: 4 });
  r = w.addRep(); assert.strictEqual(r.cue, '5 reps');
  assert.strictEqual(w.reps, 5);
  assert.strictEqual(w.total, 5);
});

test('addRep is a no-op during rest', () => {
  const w = RC.createWorkout();
  w.start();
  w.completeSet();
  assert.strictEqual(w.phase, 'resting');
  const r = w.addRep();
  assert.strictEqual(r.cue, null);
  assert.strictEqual(w.reps, 0);
});

test('subRep decrements without going negative', () => {
  const w = RC.createWorkout();
  w.start();
  assert.strictEqual(w.subRep().reps, 0); // already 0
  w.addRep(); w.addRep(); w.addRep();
  assert.strictEqual(w.reps, 3); assert.strictEqual(w.total, 3);
  w.subRep();
  assert.strictEqual(w.reps, 2); assert.strictEqual(w.total, 2);
  w.subRep(); w.subRep(); w.subRep(); // floor at 0
  assert.strictEqual(w.reps, 0); assert.strictEqual(w.total, 0);
});

test('completeSet logs history and starts rest', () => {
  const w = RC.createWorkout();
  w.start();
  for (let i = 0; i < 7; i++) w.addRep();
  assert.strictEqual(w.total, 7);
  const r = w.completeSet();
  assert.strictEqual(r.setEndCue, 'Set 1 complete. 7 reps. 7 total.');
  assert.strictEqual(r.restStartCue, 'Rest 60 seconds. Next set after 60.');
  assert.strictEqual(w.phase, 'resting');
  assert.strictEqual(w.restElapsed, 0);
  assert.strictEqual(w.history.length, 1);
  assert.deepStrictEqual(w.history[0], { set: 1, reps: 7, total: 7, exercise: 'Push-ups', ts: w.history[0].ts });
});

test('setRestElapsed + currentRest reports progress and completion at boundary', () => {
  const w = RC.createWorkout({ restSeconds: 30 });
  w.start();
  for (let i = 0; i < 3; i++) w.addRep();
  w.completeSet();
  let rest = w.currentRest();
  assert.strictEqual(rest.total, 30);
  assert.strictEqual(rest.remaining, 30);
  assert.strictEqual(rest.fraction, 0);
  assert.strictEqual(rest.complete, false);

  w.setRestElapsed(12);
  rest = w.currentRest();
  assert.strictEqual(rest.remaining, 18);
  assert.strictEqual(Math.abs(rest.fraction - 12 / 30) < 1e-9, true);
  assert.strictEqual(rest.complete, false);

  // exactly at the boundary -> complete
  w.setRestElapsed(30);
  rest = w.currentRest();
  assert.strictEqual(rest.remaining, 0);
  assert.strictEqual(rest.complete, true);
});

test('advanceToNextSet rolls set, clears reps, back to counting', () => {
  const w = RC.createWorkout({ restSeconds: 10 });
  w.start();
  w.addRep(); w.addRep(); w.completeSet();
  assert.strictEqual(w.phase, 'resting');
  assert.strictEqual(w.set, 1);
  w.setRestElapsed(10); // rest complete
  const before = w.set;
  w.advanceToNextSet();
  assert.strictEqual(w.set, before + 1);
  assert.strictEqual(w.reps, 0);
  assert.strictEqual(w.phase, 'counting');
  assert.strictEqual(w.restElapsed, 0);
});

test('skipRest jumps to next set without waiting', () => {
  const w = RC.createWorkout();
  w.start();
  w.completeSet();
  assert.strictEqual(w.phase, 'resting');
  assert.strictEqual(w.set, 1);
  w.setRestElapsed(5); // partway through rest
  w.skipRest();
  assert.strictEqual(w.phase, 'counting');
  assert.strictEqual(w.set, 2);
  assert.strictEqual(w.reps, 0);
});

test('history accumulates and clearHistory drops it', () => {
  const w = RC.createWorkout();
  w.start();
  w.addRep(); w.completeSet();                 // set 1 done -> resting
  w.skipRest();                                 // advance to set 2
  w.addRep(); w.addRep(); w.completeSet();      // set 2 done
  assert.strictEqual(w.history.length, 2);
  assert.strictEqual(w.history[0].set, 1);
  assert.strictEqual(w.history[1].set, 2);
  assert.strictEqual(w.history[1].reps, 2);
  w.clearHistory();
  assert.strictEqual(w.history.length, 0);
});

test('reset starts a new session but retains history', () => {
  const w = RC.createWorkout();
  w.start();
  w.addRep(); w.addRep(); w.completeSet();
  assert.strictEqual(w.history.length, 1);
  w.reset();
  assert.strictEqual(w.status, 'idle');
  assert.strictEqual(w.set, 1);
  assert.strictEqual(w.reps, 0);
  assert.strictEqual(w.total, 0);
  assert.strictEqual(w.phase, 'counting');
  // history survives a reset (it is cross-session)
  assert.strictEqual(w.history.length, 1);
  w.clearHistory();
  assert.strictEqual(w.history.length, 0);
});

test('configure updates exercise and rest seconds', () => {
  const w = RC.createWorkout();
  w.configure({ exercise: 'Squats', restSeconds: 90 });
  assert.strictEqual(w.exercise, 'Squats');
  assert.strictEqual(w.restSeconds, 90);
  // invalid exercise name is ignored
  w.configure({ exercise: 'Nope' });
  assert.strictEqual(w.exercise, 'Squats');
  // rest below floor is clamped to 5
  w.configure({ restSeconds: 2 });
  assert.strictEqual(w.restSeconds, 5);
});

test('toJSON / fromJSON round-trips state and history', () => {
  const w = RC.createWorkout({ restSeconds: 45 });
  w.start();
  w.configure({ exercise: 'Burpees' });
  w.addRep(); w.addRep(); w.addRep();
  w.completeSet();
  const snapshot = w.toJSON();

  const w2 = RC.createWorkout();
  w2.fromJSON(snapshot);
  assert.strictEqual(w2.exercise, 'Burpees');
  assert.strictEqual(w2.total, 3);
  assert.strictEqual(w2.history.length, 1);
  assert.strictEqual(w2.history[0].set, 1);
  assert.strictEqual(w2.history[0].reps, 3);
  assert.deepStrictEqual(w2.toJSON(), snapshot);
});

test('fromJSON with null is a no-op', () => {
  const w = RC.createWorkout();
  w.start(); w.addRep();
  assert.doesNotThrow(() => w.fromJSON(null));
  assert.strictEqual(w.reps, 1);
});

test('privacy note is non-medical', () => {
  assert.ok(typeof RC.PRIVACY_NOTE === 'string');
  assert.ok(/not a medical device/i.test(RC.PRIVACY_NOTE));
});


test('duplicate completeSet during rest does not log the set twice', () => {
  const w = RC.createWorkout();
  w.addRep(); w.completeSet(); w.setRestElapsed(10);
  assert.equal(w.completeSet(), null);
  assert.equal(w.history.length, 1);
  assert.equal(w.restElapsed, 10);
  assert.equal(w.status, 'active');
});

test('stored counts and configuration reject invalid numbers', () => {
  const w = RC.createWorkout({ restSeconds: -20, speakInterval: Infinity });
  assert.equal(w.restSeconds, 5);
  assert.equal(w.cfg.speakInterval, 5);
  w.fromJSON({ set: -1, reps: 3.8, total: -4, restElapsed: -5, restSeconds: Infinity, status: 'unknown' });
  assert.equal(w.set, 1);
  assert.equal(w.reps, 3);
  assert.equal(w.total, 3);
  assert.equal(w.restElapsed, 0);
  assert.equal(w.restSeconds, 5);
  assert.equal(w.status, 'idle');
  assert.equal(RC.formatTime(Infinity), '00');
});
