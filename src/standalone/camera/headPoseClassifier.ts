import type { Direction } from '../../client/game/personas.ts';

/**
 * Head rotation in degrees. Adapters should normalize their model so positive
 * yaw means the player turned right and positive pitch means they looked down.
 */
export type HeadPose = Readonly<{
  yaw: number;
  pitch: number;
}>;

export type HeadPoseClassifierConfig = Readonly<{
  calibrationSamples: number;
  smoothingAlpha: number;
  yawEnterDegrees: number;
  yawExitDegrees: number;
  pitchEnterDegrees: number;
  pitchExitDegrees: number;
  axisDominanceRatio: number;
  dwellMs: number;
  noFaceResetMs: number;
}>;

export type HeadPoseClassifierStatus =
  | 'calibrating'
  | 'ready'
  | 'no-face';

export type HeadPoseUpdate = Readonly<{
  status: HeadPoseClassifierStatus;
  /** A stable direction emitted exactly once until the player returns neutral. */
  direction: Direction | null;
  /** Direction currently being considered during the dwell period. */
  candidate: Direction | null;
  /** Smoothed pose relative to the calibrated neutral pose. */
  relativePose: HeadPose | null;
  calibrationProgress: number;
}>;

export const DEFAULT_HEAD_POSE_CONFIG: HeadPoseClassifierConfig = {
  calibrationSamples: 12,
  smoothingAlpha: 0.35,
  yawEnterDegrees: 16,
  yawExitDegrees: 9,
  pitchEnterDegrees: 12,
  pitchExitDegrees: 7,
  axisDominanceRatio: 1.08,
  dwellMs: 120,
  noFaceResetMs: 450,
};

type DirectionListener = (direction: Direction) => void;

const isFinitePose = (pose: HeadPose): boolean =>
  Number.isFinite(pose.yaw) && Number.isFinite(pose.pitch);

/**
 * Converts timestamped head poses into discrete game directions.
 *
 * The class is deliberately independent of any camera or landmark library.
 * A MediaPipe (or other) adapter only needs to provide normalized yaw/pitch.
 */
export class HeadPoseDirectionClassifier {
  private readonly config: HeadPoseClassifierConfig;
  private readonly onDirection: DirectionListener | undefined;
  private calibrationPoses: HeadPose[] = [];
  private neutralPose: HeadPose | null = null;
  private smoothedPose: HeadPose | null = null;
  private candidate: Direction | null = null;
  private candidateSinceMs = 0;
  private latchedDirection: Direction | null = null;
  private noFaceSinceMs: number | null = null;
  private lastTimestampMs: number | null = null;

  constructor(
    config: Partial<HeadPoseClassifierConfig> = {},
    onDirection?: DirectionListener,
  ) {
    this.config = { ...DEFAULT_HEAD_POSE_CONFIG, ...config };
    this.onDirection = onDirection;
    this.validateConfig();
  }

  /** Begin a fresh neutral-pose calibration. */
  beginCalibration(): void {
    this.calibrationPoses = [];
    this.neutralPose = null;
    this.resetMotionState();
  }

  /**
   * Set a known neutral pose immediately. Useful for a guided calibration UI
   * and deterministic tests.
   */
  setNeutralPose(pose: HeadPose): void {
    if (!isFinitePose(pose)) throw new Error('Neutral pose must be finite.');
    this.neutralPose = { ...pose };
    this.calibrationPoses = [];
    this.resetMotionState();
  }

  isCalibrated(): boolean {
    return this.neutralPose !== null;
  }

  /**
   * Process one observation. Pass null when no face is detected. Timestamps
   * must be monotonic and should come from performance.now().
   */
  update(pose: HeadPose | null, timestampMs: number): HeadPoseUpdate {
    this.validateTimestamp(timestampMs);

    if (pose === null) return this.updateNoFace(timestampMs);
    if (!isFinitePose(pose)) throw new Error('Head pose must be finite.');

    this.noFaceSinceMs = null;

    if (this.neutralPose === null) {
      this.addCalibrationPose(pose);
      return this.snapshot('calibrating', null, null);
    }

    this.smoothedPose = this.smooth(pose);
    const relativePose = this.relativePose();

    if (this.latchedDirection !== null) {
      if (this.hasExited(this.latchedDirection, relativePose)) {
        this.latchedDirection = null;
        this.candidate = null;
      }
      return this.snapshot('ready', null, relativePose);
    }

    const nextCandidate = this.classify(relativePose);
    if (nextCandidate === null) {
      this.candidate = null;
      return this.snapshot('ready', null, relativePose);
    }

    if (this.candidate !== nextCandidate) {
      this.candidate = nextCandidate;
      this.candidateSinceMs = timestampMs;
      return this.snapshot('ready', null, relativePose);
    }

    if (timestampMs - this.candidateSinceMs < this.config.dwellMs) {
      return this.snapshot('ready', null, relativePose);
    }

    this.latchedDirection = nextCandidate;
    this.candidate = null;
    this.onDirection?.(nextCandidate);
    return this.snapshot('ready', nextCandidate, relativePose);
  }

  private addCalibrationPose(pose: HeadPose): void {
    this.calibrationPoses.push(pose);
    if (this.calibrationPoses.length < this.config.calibrationSamples) return;

    const totals = this.calibrationPoses.reduce(
      (sum, sample) => ({
        yaw: sum.yaw + sample.yaw,
        pitch: sum.pitch + sample.pitch,
      }),
      { yaw: 0, pitch: 0 },
    );
    this.neutralPose = {
      yaw: totals.yaw / this.calibrationPoses.length,
      pitch: totals.pitch / this.calibrationPoses.length,
    };
    this.calibrationPoses = [];
    this.smoothedPose = { ...this.neutralPose };
  }

  private updateNoFace(timestampMs: number): HeadPoseUpdate {
    this.noFaceSinceMs ??= timestampMs;
    // Dwell represents continuously observed intent, so even a brief tracking
    // gap must restart it. Smoothing and an emitted latch survive short gaps.
    this.candidate = null;
    if (timestampMs - this.noFaceSinceMs >= this.config.noFaceResetMs) {
      this.resetMotionState();
    }
    return this.snapshot('no-face', null, null);
  }

  private smooth(pose: HeadPose): HeadPose {
    if (this.smoothedPose === null) return { ...pose };
    const alpha = this.config.smoothingAlpha;
    return {
      yaw: this.smoothedPose.yaw + alpha * (pose.yaw - this.smoothedPose.yaw),
      pitch:
        this.smoothedPose.pitch + alpha * (pose.pitch - this.smoothedPose.pitch),
    };
  }

  private relativePose(): HeadPose {
    const pose = this.smoothedPose as HeadPose;
    const neutral = this.neutralPose as HeadPose;
    return {
      yaw: pose.yaw - neutral.yaw,
      pitch: pose.pitch - neutral.pitch,
    };
  }

  private classify(pose: HeadPose): Direction | null {
    const yawStrength = Math.abs(pose.yaw) / this.config.yawEnterDegrees;
    const pitchStrength =
      Math.abs(pose.pitch) / this.config.pitchEnterDegrees;

    if (yawStrength < 1 && pitchStrength < 1) return null;
    if (
      yawStrength >= 1 &&
      yawStrength >= pitchStrength * this.config.axisDominanceRatio
    ) {
      return pose.yaw > 0 ? 'right' : 'left';
    }
    if (
      pitchStrength >= 1 &&
      pitchStrength >= yawStrength * this.config.axisDominanceRatio
    ) {
      return pose.pitch > 0 ? 'down' : 'up';
    }
    return null;
  }

  private hasExited(direction: Direction, pose: HeadPose): boolean {
    switch (direction) {
      case 'left':
        return pose.yaw > -this.config.yawExitDegrees;
      case 'right':
        return pose.yaw < this.config.yawExitDegrees;
      case 'up':
        return pose.pitch > -this.config.pitchExitDegrees;
      case 'down':
        return pose.pitch < this.config.pitchExitDegrees;
    }
  }

  private resetMotionState(): void {
    this.smoothedPose = null;
    this.candidate = null;
    this.latchedDirection = null;
    this.noFaceSinceMs = null;
  }

  private snapshot(
    status: HeadPoseClassifierStatus,
    direction: Direction | null,
    relativePose: HeadPose | null,
  ): HeadPoseUpdate {
    return {
      status,
      direction,
      candidate: this.candidate,
      relativePose,
      calibrationProgress: this.neutralPose
        ? 1
        : this.calibrationPoses.length / this.config.calibrationSamples,
    };
  }

  private validateTimestamp(timestampMs: number): void {
    if (!Number.isFinite(timestampMs)) {
      throw new Error('Timestamp must be finite.');
    }
    if (this.lastTimestampMs !== null && timestampMs < this.lastTimestampMs) {
      throw new Error('Timestamps must be monotonic.');
    }
    this.lastTimestampMs = timestampMs;
  }

  private validateConfig(): void {
    const config = this.config;
    if (!Number.isInteger(config.calibrationSamples) || config.calibrationSamples < 1) {
      throw new Error('calibrationSamples must be a positive integer.');
    }
    if (config.smoothingAlpha <= 0 || config.smoothingAlpha > 1) {
      throw new Error('smoothingAlpha must be greater than 0 and at most 1.');
    }
    if (
      config.yawExitDegrees < 0 ||
      config.yawExitDegrees >= config.yawEnterDegrees ||
      config.pitchExitDegrees < 0 ||
      config.pitchExitDegrees >= config.pitchEnterDegrees
    ) {
      throw new Error('Exit thresholds must be non-negative and below enter thresholds.');
    }
    if (config.axisDominanceRatio < 1) {
      throw new Error('axisDominanceRatio must be at least 1.');
    }
    if (config.dwellMs < 0 || config.noFaceResetMs < 0) {
      throw new Error('Timing values must be non-negative.');
    }
  }
}

