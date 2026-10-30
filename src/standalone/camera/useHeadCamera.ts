import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { Direction } from '../../client/game/personas';
import {
  HeadPoseDirectionClassifier,
  type HeadPoseUpdate,
} from './headPoseClassifier';
import { matrixToHeadPose } from './matrixPose';

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'loading'
  | 'calibrating'
  | 'ready'
  | 'no-face'
  | 'error';

export type HeadCameraState = {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  message: string;
  progress: number;
  pose: HeadPoseUpdate['relativePose'];
  lastDirection: Direction | null;
  recalibrate: () => void;
};

const messageFor = (status: CameraStatus) => {
  switch (status) {
    case 'idle': return 'Camera is off.';
    case 'requesting': return 'Allow camera access to play with head turns.';
    case 'loading': return 'Loading private on-device tracking…';
    case 'calibrating': return 'Face forward and hold still.';
    case 'ready': return 'Ready — turn left, right, up, or down.';
    case 'no-face': return 'Move back into the camera frame.';
    case 'error': return 'Camera unavailable. Controls still work.';
  }
};

export const useHeadCamera = (
  active: boolean,
  onDirection: (direction: Direction) => void,
): HeadCameraState => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [pose, setPose] = useState<HeadPoseUpdate['relativePose']>(null);
  const [lastDirection, setLastDirection] = useState<Direction | null>(null);
  const [calibrationKey, setCalibrationKey] = useState(0);
  const directionRef = useRef(onDirection);

  useEffect(() => {
    directionRef.current = onDirection;
  }, [onDirection]);

  const recalibrate = useCallback(() => {
    setLastDirection(null);
    setCalibrationKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (!active) {
      return;
    }

    let cancelled = false;
    let frameHandle = 0;
    let fallbackHandle = 0;
    let stream: MediaStream | null = null;
    let landmarker: Awaited<ReturnType<typeof createHeadLandmarker>> | null = null;
    const classifier = new HeadPoseDirectionClassifier({}, (direction) => {
      setLastDirection(direction);
      directionRef.current(direction);
    });

    const stop = () => {
      cancelled = true;
      if (frameHandle && videoRef.current?.cancelVideoFrameCallback) {
        videoRef.current.cancelVideoFrameCallback(frameHandle);
      }
      if (fallbackHandle) cancelAnimationFrame(fallbackHandle);
      stream?.getTracks().forEach((track) => track.stop());
      landmarker?.close();
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera API unavailable');
        setStatus('requesting');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (cancelled) return stop();
        const video = videoRef.current;
        if (!video) throw new Error('Camera preview unavailable');
        video.srcObject = stream;
        await video.play();
        setStatus('loading');
        landmarker = await createHeadLandmarker();
        if (cancelled) return stop();
        classifier.beginCalibration();
        let previousInference = 0;

        const infer = (timestamp: number) => {
          if (cancelled || !landmarker || document.hidden) return;
          if (timestamp - previousInference < 55) return;
          previousInference = timestamp;
          const result = landmarker.detectForVideo(video, timestamp);
          const matrix = result.facialTransformationMatrixes[0];
          const update = classifier.update(matrix ? matrixToHeadPose(matrix) : null, timestamp);
          setProgress(update.calibrationProgress);
          setPose(update.relativePose);
          setStatus(
            update.status === 'calibrating'
              ? 'calibrating'
              : update.status === 'no-face'
                ? 'no-face'
                : 'ready',
          );
        };

        if (video.requestVideoFrameCallback) {
          const onFrame: VideoFrameRequestCallback = (now) => {
            infer(now);
            if (!cancelled) frameHandle = video.requestVideoFrameCallback(onFrame);
          };
          frameHandle = video.requestVideoFrameCallback(onFrame);
        } else {
          const onFrame = (now: number) => {
            infer(now);
            if (!cancelled) fallbackHandle = requestAnimationFrame(onFrame);
          };
          fallbackHandle = requestAnimationFrame(onFrame);
        }
      } catch (error) {
        console.warn('Head camera unavailable', error);
        if (!cancelled) setStatus('error');
        stream?.getTracks().forEach((track) => track.stop());
      }
    };

    void start();
    return stop;
  }, [active, calibrationKey]);

  return {
    videoRef,
    status: active ? status : 'idle',
    message: messageFor(active ? status : 'idle'),
    progress: active ? progress : 0,
    pose: active ? pose : null,
    lastDirection: active ? lastDirection : null,
    recalibrate,
  };
};

export const createHeadLandmarker = async () => {
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const base = new URL(import.meta.env.BASE_URL, window.location.href);
  const vision = await FilesetResolver.forVisionTasks(new URL('mediapipe/', base).href);
  const options = {
    baseOptions: {
      modelAssetPath: new URL('models/face_landmarker.task', base).href,
      delegate: 'GPU' as const,
    },
    runningMode: 'VIDEO' as const,
    numFaces: 1,
    minFaceDetectionConfidence: 0.55,
    minFacePresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
    outputFacialTransformationMatrixes: true,
  };
  try {
    return await FaceLandmarker.createFromOptions(vision, options);
  } catch {
    return FaceLandmarker.createFromOptions(vision, {
      ...options,
      baseOptions: { ...options.baseOptions, delegate: 'CPU' as const },
    });
  }
};
