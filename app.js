/**
 * Glass Rep Counter — core workout logic (counter, sets, rest timer, TTS cues,
 * set history).
 *
 * Pure module: no DOM, no timers, no Web Speech, no storage mutation at this
 * layer. Safe to `require('./app.js')` from Node tests. In the browser the
 * API is exposed on `window.RepCounter` (UMD). The DOM layer owns time/IO;
 * this module owns deterministic state + cue text.
 *
 * Wellness/fitness — NOT a medical device.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RepCounter = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = {
    restSeconds: 60,          // rest between sets
    speakInterval: 5,         // speak rep count every N reps during a set
    restTickInterval: 15,     // speak remaining rest every N seconds
    exercises: ['Push-ups', 'Squats', 'Sit-ups', 'Pull-ups', 'Lunges', 'Burpees'],
    storageKey: 'rep-counter-v2'
  };

  var PRIVACY_NOTE = 'Not a medical device. General wellness estimates only; not medical advice. No mic/camera in V1; no data leaves your device.';

  function nonNegative(value, fallback) {
    var n = Number(value);
    return Number.isFinite(n) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(n))) : fallback;
  }

  // --- Formatting ---------------------------------------------------------
  function formatTime(sec) {
    var n = nonNegative(sec, 0);
    var m = Math.floor(n / 60);
    var s = n % 60;
    if (m > 0) return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    return String(s).padStart(2, '0');
  }

  // --- TTS cue text (pure: given counts, return the string to speak or null)
  function repCue(n, interval) {
    if (!interval || interval <= 0) return null;
    n = n | 0; interval = interval | 0;
    if (n > 0 && n % interval === 0) return n + ' reps';
    return null;
  }

  function setEndText(set, reps, total) {
    return 'Set ' + (set | 0) + ' complete. ' + (reps | 0) + ' reps. ' + (total | 0) + ' total.';
  }

  function restStartText(sec) {
    sec = sec | 0;
    return 'Rest ' + sec + ' seconds. Next set after ' + sec + '.';
  }

  function restTickText(secsLeft, interval) {
    if (!interval || interval <= 0) return null;
    secsLeft = Math.floor(Number(secsLeft) || 0);
    if (secsLeft > 0 && secsLeft % interval === 0) return secsLeft + ' seconds left';
    return null;
  }

  function restEndText() {
    return 'Rest over. Next set.';
  }

  function repZeroText() {
    return 'Zero';
  }

  // --- History model (pure) -----------------------------------------------
  function normalizeHistory(raw) {
    var out = [];
    if (!raw || !Array.isArray(raw)) return out;
    for (var i = 0; i < raw.length; i++) {
      var e = raw[i];
      if (!e) continue;
      out.push({
        set: Number(e.set) || 0,
        reps: Number(e.reps) || 0,
        total: Number(e.total) || 0,
        exercise: e.exercise || '—',
        ts: Number(e.ts) || 0
      });
    }
    return out;
  }

  function appendHistory(history, entry) {
    return history.concat([{
      set: Number(entry.set) || 0,
      reps: Number(entry.reps) || 0,
      total: Number(entry.total) || 0,
      exercise: entry.exercise || '—',
      ts: Number(entry.ts) || Date.now()
    }]);
  }

  function clearHistory() { return []; }

  // --- Workout state machine ----------------------------------------------
  function createWorkout(opts) {
    opts = opts || {};
    var cfg = {
      restSeconds: Math.max(5, nonNegative(opts.restSeconds, DEFAULTS.restSeconds)),
      speakInterval: Math.max(1, nonNegative(opts.speakInterval, DEFAULTS.speakInterval)),
      restTickInterval: Math.max(1, nonNegative(opts.restTickInterval, DEFAULTS.restTickInterval)),
      exercises: Array.isArray(opts.exercises) && opts.exercises.length ? opts.exercises.slice() : DEFAULTS.exercises.slice()
    };

    var state = {
      set: 1,
      reps: 0,
      total: 0,
      exercise: cfg.exercises[0],
      phase: 'counting',   // 'counting' | 'resting'
      status: 'idle',      // 'idle' | 'active' | 'complete'
      restElapsed: 0,
      history: []
    };

    var api = {
      cfg: cfg,
      get set() { return state.set; },
      get reps() { return state.reps; },
      get total() { return state.total; },
      get exercise() { return state.exercise; },
      get phase() { return state.phase; },
      get status() { return state.status; },
      get restElapsed() { return state.restElapsed; },
      get restSeconds() { return cfg.restSeconds; },
      get history() { return state.history; },

      configure: function (o) {
        if (o && o.exercise && cfg.exercises.indexOf(o.exercise) >= 0) state.exercise = o.exercise;
        if (o && typeof o.restSeconds === 'number') cfg.restSeconds = Math.max(5, nonNegative(o.restSeconds, cfg.restSeconds));
        if (o && typeof o.speakInterval === 'number') cfg.speakInterval = Math.max(1, nonNegative(o.speakInterval, cfg.speakInterval));
        if (o && typeof o.restTickInterval === 'number') cfg.restTickInterval = Math.max(1, nonNegative(o.restTickInterval, cfg.restTickInterval));
        return api;
      },

      start: function () {
        if (state.status === 'complete') return api;
        state.status = 'active';
        if (state.phase !== 'counting' && state.phase !== 'resting') state.phase = 'counting';
        return api;
      },

      addRep: function () {
        if (state.phase !== 'counting') return { cue: null, reps: state.reps };
        state.reps++;
        state.total++;
        var cue = repCue(state.reps, cfg.speakInterval);
        return { cue: cue, reps: state.reps };
      },

      subRep: function () {
        if (state.phase !== 'counting') return { reps: state.reps };
        if (state.reps > 0) { state.reps--; state.total = Math.max(0, state.total - 1); }
        return { reps: state.reps };
      },

      // Tap NEXT SET while counting: end the set, log it, begin rest.
      completeSet: function () {
        if (state.phase !== 'counting') return null;
        state.status = 'active';
        var entry = {
          set: state.set, reps: state.reps, total: state.total,
          exercise: state.exercise, ts: Date.now()
        };
        state.history = appendHistory(state.history, entry);
        state.phase = 'resting';
        state.restElapsed = 0;
        return {
          setEndCue: setEndText(state.set, state.reps, state.total),
          restStartCue: restStartText(cfg.restSeconds),
          entry: entry
        };
      },

      // Drive the rest countdown with absolute elapsed seconds since rest began.
      setRestElapsed: function (elapsed) {
        if (state.phase !== 'resting') return null;
        state.restElapsed = nonNegative(elapsed, 0);
        return api.currentRest();
      },

      // Called once rest is complete to roll into the next set.
      advanceToNextSet: function () {
        if (state.phase !== 'resting') return api;
        state.set = state.set + 1;
        state.reps = 0;
        state.phase = 'counting';
        state.restElapsed = 0;
        return api;
      },

      // Tap NEXT SET while resting: skip rest, jump to next set.
      skipRest: function () {
        if (state.phase !== 'resting') return api;
        state.set = state.set + 1;
        state.reps = 0;
        state.phase = 'counting';
        state.restElapsed = 0;
        return api;
      },

      reset: function () {
        state.set = 1;
        state.reps = 0;
        state.total = 0;
        state.exercise = cfg.exercises[0];
        state.phase = 'counting';
        state.status = 'idle';
        state.restElapsed = 0;
        // New session: history is retained across sessions; use clearHistory() to wipe it.
        return api;
      },

      clearHistory: function () {
        state.history = [];
        return api;
      },

      // --- read-only derived views ---
      currentRest: function () {
        if (state.phase !== 'resting') return null;
        var rem = Math.max(0, cfg.restSeconds - state.restElapsed);
        var frac = cfg.restSeconds ? state.restElapsed / cfg.restSeconds : 0;
        if (frac > 1) frac = 1;
        return {
          remaining: rem,
          total: cfg.restSeconds,
          fraction: frac,
          complete: rem <= 0
        };
      },

      // --- persistence helpers (DOM layer reads/writes storage) ---
      toJSON: function () {
        return {
          set: state.set, reps: state.reps, total: state.total,
          exercise: state.exercise, phase: state.phase, status: state.status,
          restElapsed: state.restElapsed,
          restSeconds: cfg.restSeconds, speakInterval: cfg.speakInterval,
          restTickInterval: cfg.restTickInterval,
          history: state.history
        };
      },

      fromJSON: function (obj) {
        if (!obj) return api;
        state.set = Math.max(1, nonNegative(obj.set, 1));
        state.reps = nonNegative(obj.reps, 0);
        state.total = Math.max(state.reps, nonNegative(obj.total, state.reps));
        if (obj.exercise && cfg.exercises.indexOf(obj.exercise) >= 0) state.exercise = obj.exercise;
        state.phase = obj.phase === 'resting' ? 'resting' : 'counting';
        state.status = obj.status === 'active' || state.phase === 'resting' ? 'active' : 'idle';
        state.restElapsed = nonNegative(obj.restElapsed, 0);
        if (typeof obj.restSeconds === 'number') cfg.restSeconds = Math.max(5, nonNegative(obj.restSeconds, cfg.restSeconds));
        if (typeof obj.speakInterval === 'number') cfg.speakInterval = Math.max(1, nonNegative(obj.speakInterval, cfg.speakInterval));
        if (typeof obj.restTickInterval === 'number') cfg.restTickInterval = Math.max(1, nonNegative(obj.restTickInterval, cfg.restTickInterval));
        state.history = normalizeHistory(obj.history);
        return api;
      }
    };

    return api;
  }

  return {
    DEFAULTS: DEFAULTS,
    PRIVACY_NOTE: PRIVACY_NOTE,
    formatTime: formatTime,
    repCue: repCue,
    setEndText: setEndText,
    restStartText: restStartText,
    restTickText: restTickText,
    restEndText: restEndText,
    repZeroText: repZeroText,
    normalizeHistory: normalizeHistory,
    appendHistory: appendHistory,
    clearHistory: clearHistory,
    createWorkout: createWorkout
  };
});
