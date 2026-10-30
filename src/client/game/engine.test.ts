import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { createGameEngine } from './engine';
import type { GameEngine } from './engine.ts';
import type { Direction } from './personas.ts';

type ScheduledTask = {
  at: number;
  callback: () => void;
  interval: number | null;
};

class FakeClock {
  now = 0;
  private nextId = 1;
  private readonly tasks = new Map<number, ScheduledTask>();

  readonly window = {
    setTimeout: (callback: () => void, delay = 0) =>
      this.schedule(callback, delay, null),
    clearTimeout: (id: number) => {
      this.tasks.delete(id);
    },
    setInterval: (callback: () => void, interval = 0) =>
      this.schedule(callback, interval, interval),
    clearInterval: (id: number) => {
      this.tasks.delete(id);
    },
  };

  reset() {
    this.now = 0;
    this.nextId = 1;
    this.tasks.clear();
  }

  advance(milliseconds: number) {
    const target = this.now + milliseconds;
    let next = this.nextTask();

    while (next && next.task.at <= target) {
      this.now = next.task.at;
      if (next.task.interval === null) {
        this.tasks.delete(next.id);
      } else {
        next.task.at += next.task.interval;
      }
      next.task.callback();
      next = this.nextTask();
    }

    this.now = target;
  }

  runUntil(predicate: () => boolean, maxSteps = 1_000) {
    let steps = 0;
    while (!predicate()) {
      const next = this.nextTask();
      assert.ok(next, 'expected another scheduled game-engine transition');
      this.advance(next.task.at - this.now);
      steps += 1;
      assert.ok(steps <= maxSteps, 'game engine did not reach the expected state');
    }
  }

  private schedule(callback: () => void, delay: number, interval: number | null) {
    const id = this.nextId;
    this.nextId += 1;
    this.tasks.set(id, {
      at: this.now + Math.max(0, delay),
      callback,
      interval,
    });
    return id;
  }

  private nextTask() {
    let selected: { id: number; task: ScheduledTask } | null = null;
    for (const [id, task] of this.tasks) {
      if (
        selected === null ||
        task.at < selected.task.at ||
        (task.at === selected.task.at && id < selected.id)
      ) {
        selected = { id, task };
      }
    }
    return selected;
  }
}

const clock = new FakeClock();
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const originalPerformanceNow = Object.getOwnPropertyDescriptor(performance, 'now');

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: clock.window,
});
Object.defineProperty(performance, 'now', {
  configurable: true,
  value: () => clock.now,
});

beforeEach(() => {
  clock.reset();
});

after(() => {
  if (originalWindow) {
    Object.defineProperty(globalThis, 'window', originalWindow);
  } else {
    Reflect.deleteProperty(globalThis, 'window');
  }
  if (originalPerformanceNow) {
    Object.defineProperty(performance, 'now', originalPerformanceNow);
  }
});

const startToReveal = (engine: GameEngine) => {
  engine.startRun();
  clock.runUntil(() => engine.state.phase === 'reveal');
  assert.ok(engine.state.pointDir);
};

const differentDirection = (direction: Direction): Direction =>
  direction === 'up' ? 'down' : 'up';

test('looking in the pointed direction is caught and costs one heart', () => {
  const engine = createGameEngine();
  startToReveal(engine);
  const pointed = engine.state.pointDir;
  assert.ok(pointed);

  engine.pressDir(pointed);

  assert.equal(engine.state.phase, 'resolve');
  assert.equal(engine.state.hearts, 2);
  assert.equal(engine.state.streak, 0);
  assert.equal(engine.state.score, 0);
  assert.equal(engine.state.float?.text, 'CAUGHT!');
  assert.equal(engine.state.float?.label, '');
  engine.dispose();
});

test('looking in a different direction records a dodge', () => {
  const engine = createGameEngine();
  startToReveal(engine);
  const pointed = engine.state.pointDir;
  assert.ok(pointed);

  engine.pressDir(differentDirection(pointed));

  assert.equal(engine.state.phase, 'resolve');
  assert.equal(engine.state.hearts, 3);
  assert.equal(engine.state.dodges, 1);
  assert.equal(engine.state.streak, 1);
  assert.equal(engine.state.score, 50);
  engine.dispose();
});

test('letting the reaction window expire counts as a frozen catch', () => {
  const engine = createGameEngine();
  startToReveal(engine);
  const pointed = engine.state.pointDir;

  clock.runUntil(() => engine.state.phase === 'resolve');

  assert.equal(engine.state.hearts, 2);
  assert.equal(engine.state.playerDir, pointed);
  assert.equal(engine.state.float?.text, 'CAUGHT!');
  assert.equal(engine.state.float?.label, 'FROZEN');
  assert.match(engine.state.line, /^You froze!/);
  engine.dispose();
});

test('reaction speed awards lightning, sharp, and base scoring tiers', () => {
  const cases = [
    { reactionMs: 0, score: 50, label: 'LIGHTNING!' },
    { reactionMs: 350, score: 25, label: 'SHARP!' },
    { reactionMs: 560, score: 10, label: '' },
  ];

  for (const expected of cases) {
    clock.reset();
    const engine = createGameEngine();
    startToReveal(engine);
    const pointed = engine.state.pointDir;
    assert.ok(pointed);
    clock.advance(expected.reactionMs);

    engine.pressDir(differentDirection(pointed));

    assert.equal(engine.state.score, expected.score);
    assert.equal(engine.state.float?.text, `+${expected.score}`);
    assert.equal(engine.state.float?.label, expected.label);
    engine.dispose();
  }
});

test('the roles flip to the player point turn after every five dodges', () => {
  const engine = createGameEngine();
  engine.startRun();

  for (let dodge = 1; dodge <= 5; dodge += 1) {
    clock.runUntil(() => engine.state.phase === 'reveal');
    const pointed = engine.state.pointDir;
    assert.ok(pointed);
    engine.pressDir(differentDirection(pointed));
    assert.equal(engine.state.dodges, dodge);
    assert.equal(engine.state.dodgesSinceFlip, dodge);
  }

  clock.runUntil(() => engine.state.phase === 'pointturn');
  assert.equal(engine.state.dodges, 5);
  assert.equal(engine.state.dodgesSinceFlip, 5);
  assert.equal(engine.state.line, 'Your turn — point a direction!');
  engine.dispose();
});
