import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HeadPoseDirectionClassifier } from './headPoseClassifier';

const classifier = (
  onDirection?: (direction: 'up' | 'down' | 'left' | 'right') => void,
) =>
  new HeadPoseDirectionClassifier(
    {
      calibrationSamples: 2,
      smoothingAlpha: 1,
      dwellMs: 100,
      noFaceResetMs: 300,
    },
    onDirection,
  );

describe('HeadPoseDirectionClassifier', () => {
  it('averages calibration samples into a neutral pose', () => {
    const subject = classifier();

    assert.equal(subject.update({ yaw: 8, pitch: -4 }, 0).calibrationProgress, 0.5);
    assert.equal(subject.update({ yaw: 12, pitch: 0 }, 10).calibrationProgress, 1);
    const update = subject.update({ yaw: 26, pitch: -2 }, 20);

    assert.equal(update.status, 'ready');
    assert.deepEqual(update.relativePose, { yaw: 16, pitch: 0 });
    assert.equal(update.candidate, 'right');
  });

  it('requires a stable dwell before emitting a direction', () => {
    const emitted: string[] = [];
    const subject = classifier((direction) => emitted.push(direction));
    subject.setNeutralPose({ yaw: 0, pitch: 0 });

    assert.equal(subject.update({ yaw: -18, pitch: 0 }, 0).direction, null);
    assert.equal(subject.update({ yaw: -18, pitch: 0 }, 99).direction, null);
    assert.equal(subject.update({ yaw: -18, pitch: 0 }, 100).direction, 'left');
    assert.deepEqual(emitted, ['left']);
  });

  it('uses exit hysteresis and emits only once before neutral', () => {
    const emitted: string[] = [];
    const subject = classifier((direction) => emitted.push(direction));
    subject.setNeutralPose({ yaw: 0, pitch: 0 });

    subject.update({ yaw: 20, pitch: 0 }, 0);
    subject.update({ yaw: 20, pitch: 0 }, 100);
    subject.update({ yaw: 12, pitch: 0 }, 200);
    subject.update({ yaw: 20, pitch: 0 }, 300);
    assert.deepEqual(emitted, ['right']);

    subject.update({ yaw: 8, pitch: 0 }, 400);
    subject.update({ yaw: 20, pitch: 0 }, 500);
    subject.update({ yaw: 20, pitch: 0 }, 600);
    assert.deepEqual(emitted, ['right', 'right']);
  });

  it('maps pitch to up and down after calibration', () => {
    const subject = classifier();
    subject.setNeutralPose({ yaw: 3, pitch: 4 });

    subject.update({ yaw: 3, pitch: -10 }, 0);
    assert.equal(subject.update({ yaw: 3, pitch: -10 }, 100).direction, 'up');
    subject.update({ yaw: 3, pitch: 4 }, 200);
    subject.update({ yaw: 3, pitch: 18 }, 300);
    assert.equal(subject.update({ yaw: 3, pitch: 18 }, 400).direction, 'down');
  });

  it('rejects ambiguous diagonal poses', () => {
    const subject = classifier();
    subject.setNeutralPose({ yaw: 0, pitch: 0 });

    const update = subject.update({ yaw: 16, pitch: 12 }, 0);
    assert.equal(update.candidate, null);
    assert.equal(update.direction, null);
  });

  it('clears dwell and latch state after a sustained no-face interval', () => {
    const emitted: string[] = [];
    const subject = classifier((direction) => emitted.push(direction));
    subject.setNeutralPose({ yaw: 0, pitch: 0 });

    subject.update({ yaw: 20, pitch: 0 }, 0);
    subject.update(null, 10);
    subject.update(null, 310);
    subject.update({ yaw: 20, pitch: 0 }, 320);
    assert.equal(subject.update({ yaw: 20, pitch: 0 }, 419).direction, null);
    assert.equal(subject.update({ yaw: 20, pitch: 0 }, 420).direction, 'right');
    assert.deepEqual(emitted, ['right']);
  });

  it('requires dwell to restart after even a brief tracking gap', () => {
    const subject = classifier();
    subject.setNeutralPose({ yaw: 0, pitch: 0 });

    subject.update({ yaw: 20, pitch: 0 }, 0);
    subject.update(null, 90);
    subject.update({ yaw: 20, pitch: 0 }, 100);
    assert.equal(subject.update({ yaw: 20, pitch: 0 }, 199).direction, null);
    assert.equal(subject.update({ yaw: 20, pitch: 0 }, 200).direction, 'right');
  });

  it('smooths noisy samples before classification', () => {
    const subject = new HeadPoseDirectionClassifier({
      calibrationSamples: 1,
      smoothingAlpha: 0.25,
      dwellMs: 0,
    });
    subject.setNeutralPose({ yaw: 0, pitch: 0 });

    subject.update({ yaw: 0, pitch: 0 }, 0);
    const spike = subject.update({ yaw: 32, pitch: 0 }, 10);
    assert.equal(spike.relativePose?.yaw, 8);
    assert.equal(spike.candidate, null);
  });
});

