import type { Matrix } from '@mediapipe/tasks-vision';
import type { HeadPose } from './headPoseClassifier';

const TO_DEGREES = 180 / Math.PI;

/** Extracts yaw and pitch from MediaPipe's column-major 4x4 face matrix. */
export const matrixToHeadPose = (matrix: Matrix): HeadPose | null => {
  if (matrix.rows !== 4 || matrix.columns !== 4 || matrix.data.length !== 16) {
    return null;
  }
  const m = matrix.data;
  const yaw = Math.atan2(m[8]!, m[10]!) * TO_DEGREES;
  const pitch = Math.atan2(-m[9]!, Math.hypot(m[8]!, m[10]!)) * TO_DEGREES;
  if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return null;
  return { yaw, pitch };
};
