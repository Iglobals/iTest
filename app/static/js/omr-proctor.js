/* ==========================================================================
   iTEST Client-Side AI Proctoring (MediaPipe Face Detection + Tab-Switch Guard)
   Runs 100% locally in the browser (zero video upload, zero API cost).
   Logs reviewable metadata events only; never auto-disqualifies a student.
   ========================================================================== */
(function () {
  const cfg = window.__ITEST_PROCTOR__;
  if (!cfg || !cfg.enabled || !cfg.attemptId) return;

  const COOLDOWN_MS = 20000;
  const SCAN_INTERVAL_MS = 3000;
  const lastLogged = {};
  let absentStreak = 0;
  let stream = null;
  let videoEl = null;
  let detector = null;
  let scanTimer = null;

  function timeStampNow() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  function showNotice(msg) {
    if (window.omrToast) {
      window.omrToast(msg, 'error');
    }
  }

  async function logEvent(eventType, severity, message, metadata) {
    const now = Date.now();
    if (lastLogged[eventType] && (now - lastLogged[eventType]) < COOLDOWN_MS) return;
    lastLogged[eventType] = now;
    if (message) showNotice(message);
    try {
      await fetch('/api/sessions/' + encodeURIComponent(cfg.attemptId) + '/proctor/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': cfg.csrf || ''
        },
        body: JSON.stringify({
          event_type: eventType,
          severity: severity || 'warning',
          metadata: Object.assign({ client_time: timeStampNow() }, metadata || {})
        })
      });
    } catch (_) {}
  }

  // 1. Tab-switch / window-leave detection
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const ts = timeStampNow();
      logEvent(
        'tab_switch',
        'warning',
        `You left the exam tab at ${ts}. It's been logged for review.`,
        { hidden_at: ts }
      );
    }
  });

  // 2. Client-side camera + MediaPipe Face Detector
  async function startCameraProctoring() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      logEvent('camera_unavailable', 'info', '', { reason: 'no_getUserMedia' });
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false
      });
    } catch (err) {
      logEvent(
        'camera_denied',
        'warning',
        'Camera permission was declined. This has been noted for review.',
        { error: String(err && err.name || 'denied') }
      );
      return;
    }

    // Attach live mini preview to Monitoring pill if present, else hidden offscreen video
    const previewHost = document.getElementById('proctorMiniCam');
    videoEl = document.createElement('video');
    videoEl.setAttribute('playsinline', 'true');
    videoEl.muted = true;
    videoEl.autoplay = true;
    videoEl.srcObject = stream;
    if (previewHost) {
      previewHost.innerHTML = '';
      videoEl.style.cssText = 'width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block';
      previewHost.appendChild(videoEl);
    } else {
      videoEl.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(videoEl);
    }
    try { await videoEl.play(); } catch (_) {}

    // Load MediaPipe Vision FaceDetector (100% browser WASM, free, lightweight)
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      detector = await vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.55
      });
      scanTimer = setInterval(runFaceCheck, SCAN_INTERVAL_MS);
    } catch (_) {
      // If CDN is unreachable on offline/restricted network, tab-switch monitoring still runs cleanly
    }
  }

  function runFaceCheck() {
    if (!detector || !videoEl || videoEl.readyState < 2 || document.hidden) return;
    try {
      const res = detector.detectForVideo(videoEl, performance.now());
      const count = (res && res.detections) ? res.detections.length : 0;
      if (count === 0) {
        absentStreak += 1;
        if (absentStreak >= 2) {
          logEvent(
            'face_absent',
            'warning',
            'Your face was not visible in the camera. This has been noted for review.',
            { consecutive_misses: absentStreak }
          );
          absentStreak = 0;
        }
      } else {
        absentStreak = 0;
        if (count > 1) {
          logEvent(
            'multiple_faces',
            'high',
            'More than one face appeared in view. This has been noted for review.',
            { face_count: count }
          );
        }
      }
    } catch (_) {}
  }

  function stopProctoring() {
    if (scanTimer) clearInterval(scanTimer);
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
  }

  window.addEventListener('pagehide', stopProctoring);
  window.addEventListener('beforeunload', stopProctoring);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startCameraProctoring);
  } else {
    startCameraProctoring();
  }
})();
