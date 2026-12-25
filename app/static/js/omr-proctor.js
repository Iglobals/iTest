/* ==========================================================================
   iTEST Client-Side AI Proctoring (MediaPipe Face Detection + Head-Turn + Flag Snapshot)
   Runs 100% locally in the browser (zero video upload, zero API cost).
   Logs reviewable metadata + optional single-frame JPEG on high flags only.
   ========================================================================== */
(function () {
  const cfg = window.__ITEST_PROCTOR__;
  if (!cfg || !cfg.enabled || !cfg.attemptId) return;

  const COOLDOWN_MS = 20000;
  const SCAN_INTERVAL_MS = 3000;
  const lastLogged = {};
  let absentStreak = 0;
  let lookAwayStreak = 0;
  let stream = null;
  let primaryVideo = null;
  let detector = null;
  let scanTimer = null;

  function timeStampNow() {
    return new Date().toTimeString().slice(0, 8);
  }

  function setStatus(label, state) {
    document.querySelectorAll('[data-proctor-label]').forEach(el => {
      el.textContent = label;
    });
    document.querySelectorAll('[data-proctor-dot]').forEach(dot => {
      dot.style.background = state === 'warn' ? 'var(--coral)' : 'var(--shade)';
    });
  }

  function captureSnapshotB64() {
    if (!primaryVideo || primaryVideo.readyState < 2) return '';
    try {
      const c = document.createElement('canvas');
      c.width = 240;
      c.height = 180;
      const ctx = c.getContext('2d');
      ctx.drawImage(primaryVideo, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.55);
      return dataUrl.length <= 32000 ? dataUrl : '';
    } catch (_) {
      return '';
    }
  }

  async function logEvent(eventType, severity, message, metadata, withSnapshot) {
    const now = Date.now();
    if (lastLogged[eventType] && (now - lastLogged[eventType]) < COOLDOWN_MS) return;
    lastLogged[eventType] = now;
    if (message && window.omrToast) window.omrToast(message, 'error');

    const payloadMeta = Object.assign({ client_time: timeStampNow() }, metadata || {});
    if (withSnapshot) {
      const snap = captureSnapshotB64();
      if (snap) payloadMeta.snapshot_b64 = snap;
    }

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
          metadata: payloadMeta
        })
      });
    } catch (_) {}
  }

  // 1. Tab-switch / window-leave detection
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const ts = timeStampNow();
      setStatus('Tab switch logged', 'warn');
      logEvent(
        'tab_switch',
        'warning',
        `You left the exam tab at ${ts}. It's been logged for review.`,
        { hidden_at: ts },
        false
      );
    }
  });

  function mountPreview(hostId) {
    const host = document.getElementById(hostId);
    if (!host || !stream) return null;
    const v = document.createElement('video');
    v.setAttribute('playsinline', 'true');
    v.muted = true;
    v.autoplay = true;
    v.srcObject = stream;
    v.style.cssText = 'width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block';
    host.innerHTML = '';
    host.appendChild(v);
    v.play().catch(() => {});
    return v;
  }

  // 2. Client-side camera + MediaPipe Face Detector (face count + head-turn keypoints)
  async function startCameraProctoring() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('Camera unavailable', 'warn');
      logEvent('camera_unavailable', 'info', '', { reason: 'no_getUserMedia' }, false);
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false
      });
    } catch (err) {
      setStatus('Camera blocked', 'warn');
      logEvent(
        'camera_denied',
        'warning',
        'Camera permission was declined. This has been noted for review.',
        { error: String(err && err.name || 'denied') },
        false
      );
      return;
    }

    const vDesk = mountPreview('proctorMiniCam');
    const vMob = mountPreview('proctorMiniCamMob');
    // Pick whichever video element is actually visible (or create hidden fallback)
    primaryVideo = (window.innerWidth < 1024 ? (vMob || vDesk) : (vDesk || vMob));
    if (!primaryVideo) {
      primaryVideo = document.createElement('video');
      primaryVideo.setAttribute('playsinline', 'true');
      primaryVideo.muted = true;
      primaryVideo.autoplay = true;
      primaryVideo.srcObject = stream;
      primaryVideo.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(primaryVideo);
      primaryVideo.play().catch(() => {});
    }
    setStatus('Camera active · Watching', 'ok');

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
      // Camera preview & tab-switch detection still run even if CDN is unreachable
    }
  }

  function isLookingAway(detection) {
    // BlazeFace keypoints: [0]=rightEye, [1]=leftEye, [2]=noseTip
    const kps = detection && detection.keypoints;
    if (!kps || kps.length < 3) return false;
    const rx = kps[0].x, lx = kps[1].x, nx = kps[2].x;
    const eyeSpan = Math.abs(lx - rx);
    if (eyeSpan < 0.02) return false;
    const minX = Math.min(rx, lx);
    const noseRatio = (nx - minX) / eyeSpan;
    // Centered face has noseRatio ~ 0.35..0.65; turned sharply left/right pushes it < 0.12 or > 0.88
    return noseRatio < 0.12 || noseRatio > 0.88;
  }

  function runFaceCheck() {
    if (!detector || !primaryVideo || primaryVideo.readyState < 2 || document.hidden) return;
    try {
      const res = detector.detectForVideo(primaryVideo, performance.now());
      const detections = (res && res.detections) || [];
      const count = detections.length;

      if (count === 0) {
        absentStreak += 1;
        lookAwayStreak = 0;
        setStatus('Face not visible', 'warn');
        if (absentStreak >= 2) {
          logEvent(
            'face_absent',
            'warning',
            'Your face was not visible in the camera. This has been noted for review.',
            { consecutive_misses: absentStreak },
            true
          );
          absentStreak = 0;
        }
      } else if (count > 1) {
        absentStreak = 0;
        lookAwayStreak = 0;
        setStatus(`${count} faces detected`, 'warn');
        logEvent(
          'multiple_faces',
          'high',
          'More than one face appeared in view. This has been noted for review.',
          { face_count: count },
          true
        );
      } else {
        absentStreak = 0;
        if (isLookingAway(detections[0])) {
          lookAwayStreak += 1;
          setStatus('Looking away', 'warn');
          if (lookAwayStreak >= 2) {
            logEvent(
              'looking_away',
              'warning',
              'You appeared to look away from the screen. This has been noted for review.',
              { consecutive_turns: lookAwayStreak },
              true
            );
            lookAwayStreak = 0;
          }
        } else {
          lookAwayStreak = 0;
          setStatus('Camera active · Face OK', 'ok');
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
