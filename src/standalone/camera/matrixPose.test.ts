import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Matrix } from '@mediapipe/tasks-vision';
import { matrixToHeadPose } from './matrixPose';

const rotationMatrix = (yawDegrees = 0, pitchDegrees = 0): Matrix => {
  const yaw = yawDegrees * Math.PI / 180;
  const pitch = pitchDegrees * Math.PI / 180;
  return {
    rows: 4,
    columns: 4,
    data: [
      1, 0, 0, 0,
      0, 1, 0, 0,
      Math.sin(yaw), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch), 0,
      0, 0, 0, 1,
    ],
  };
};

describe('matrixToHeadPose', () => {
  it('maps an identity face transform to neutral', () => {
    assert.deepEqual(matrixToHeadPose(rotationMatrix()), { yaw: 0, pitch: 0 });
  });

  it('extracts signed yaw and pitch in degrees', () => {
    const pose = matrixToHeadPose(rotationMatrix(30, 20));
    assert.ok(pose);
    assert.ok(Math.abs(pose.yaw - 31.6) < 0.2);
    assert.ok(Math.abs(pose.pitch - 20) < 0.5);
  });

  it('rejects malformed matrices', () => {
    assert.equal(matrixToHeadPose({ rows: 3, columns: 3, data: [] }), null);
  });
});
