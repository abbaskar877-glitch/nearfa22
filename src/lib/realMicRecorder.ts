export type MicPermissionStatus =
  | "checking"
  | "granted"
  | "prompt"
  | "denied"
  | "unsupported";

export type MicFailureReason =
  | "denied"
  | "busy"
  | "no-device"
  | "unsupported";

export interface MicErrorInfo {
  status: MicPermissionStatus;
  reason: MicFailureReason;
  title: string;
  message: string;
  solution: string;
}

export interface RecordedAudioResult {
  blob: Blob;
  base64: string;
  mimeType: string;
  durationMs: number;
  peakLevel: number;
  speechRms: number;
  hasRealSpeech: boolean;
  objectUrl: string;
}

export function inferAudioMimeType(file: File): string {
  const raw = (file.type || "").split(";")[0].trim().toLowerCase();
  if (raw.startsWith("audio/")) return raw;
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".m4a") || name.endsWith(".mp4")) return "audio/mp4";
  if (name.endsWith(".mp3")) return "audio/mpeg";
  if (name.endsWith(".aac")) return "audio/aac";
  if (name.endsWith(".wav")) return "audio/wav";
  if (name.endsWith(".ogg") || name.endsWith(".opus")) return "audio/ogg";
  if (name.endsWith(".webm")) return "audio/webm";
  if (name.endsWith(".flac")) return "audio/flac";
  if (name.endsWith(".amr")) return "audio/amr";
  if (name.endsWith(".3gp") || name.endsWith(".3gpp")) return "audio/3gpp";
  return "audio/mp4";
}

interface AudioMetrics {
  peakAbs: number;
  speechRms: number;
  hasRealSpeech: boolean;
}

function analyzeAndTrimFloat32(
  rawSamples: Float32Array,
  sampleRate: number,
): { trimmed: Float32Array; metrics: AudioMetrics } {
  if (rawSamples.length === 0) {
    return {
      trimmed: rawSamples,
      metrics: { peakAbs: 0, speechRms: 0, hasRealSpeech: false },
    };
  }

  // Discard very first 45ms if recording > 350ms to remove tap-on-mic click transients
  const clickTrimSamples =
    rawSamples.length > Math.floor(sampleRate * 0.35) ? Math.floor(sampleRate * 0.045) : 0;
  const samples = clickTrimSamples > 0 ? rawSamples.subarray(clickTrimSamples) : rawSamples;

  const winSize = Math.max(128, Math.floor(sampleRate * 0.02)); // 20ms windows
  const numWins = Math.max(1, Math.floor(samples.length / winSize));
  const winRms = new Float32Array(numWins);
  let overallPeak = 0;

  for (let w = 0; w < numWins; w++) {
    const start = w * winSize;
    const end = w === numWins - 1 ? samples.length : start + winSize;
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      const v = samples[i];
      const abs = Math.abs(v);
      if (abs > overallPeak) overallPeak = abs;
      sumSq += v * v;
    }
    winRms[w] = Math.sqrt(sumSq / Math.max(1, end - start));
  }

  // Estimate quiet noise floor from lowest-energy 20% of windows (whisper-sensitive VAD)
  const sortedWin = Array.from(winRms).sort((a, b) => a - b);
  const floorIdx = Math.min(sortedWin.length - 1, Math.floor(sortedWin.length * 0.2));
  const noiseFloor = sortedWin[floorIdx] ?? 0;
  const activeThreshold = Math.max(0.0012, noiseFloor * 1.75);

  let firstActiveWin = -1;
  let lastActiveWin = -1;
  let activeSumSq = 0;
  let activeWinCount = 0;

  for (let w = 0; w < numWins; w++) {
    if (winRms[w] >= activeThreshold) {
      if (firstActiveWin === -1) firstActiveWin = w;
      lastActiveWin = w;
      activeSumSq += winRms[w] * winRms[w];
      activeWinCount++;
    }
  }

  const speechRms =
    activeWinCount > 0 ? Math.sqrt(activeSumSq / activeWinCount) : Math.min(overallPeak * 0.35, 0.0015);
  const hasRealSpeech =
    (activeWinCount >= 1 && speechRms >= 0.0012 && overallPeak >= 0.003) ||
    overallPeak >= 0.008;

  if (firstActiveWin === -1 || lastActiveWin === -1) {
    return {
      trimmed: samples,
      metrics: { peakAbs: overallPeak, speechRms, hasRealSpeech },
    };
  }

  // Keep 150ms padding before & after active speech so consonants/endings aren't clipped
  const padWins = Math.ceil(0.15 / 0.02);
  const startWin = Math.max(0, firstActiveWin - padWins);
  const endWin = Math.min(numWins - 1, lastActiveWin + padWins);
  const startSample = startWin * winSize;
  const endSample = endWin === numWins - 1 ? samples.length : Math.min(samples.length, (endWin + 1) * winSize);

  return {
    trimmed: samples.subarray(startSample, endSample),
    metrics: { peakAbs: overallPeak, speechRms, hasRealSpeech },
  };
}

function encodeWavFromFloat32(
  samples: Float32Array,
  sourceSampleRate: number,
): { blob: Blob; metrics: AudioMetrics } {
  const { trimmed, metrics } = analyzeAndTrimFloat32(samples, sourceSampleRate);
  const targetRate = 16000;
  let mono = trimmed;

  if (sourceSampleRate !== targetRate && sourceSampleRate > targetRate) {
    const ratio = sourceSampleRate / targetRate;
    const outLen = Math.max(1, Math.floor(trimmed.length / ratio));
    const downsampled = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(trimmed.length, Math.floor((i + 1) * ratio));
      let sum = 0;
      let count = 0;
      for (let j = start; j < end; j++) {
        sum += trimmed[j];
        count++;
      }
      downsampled[i] = count > 0 ? sum / count : 0;
    }
    mono = downsampled;
  }

  const effectiveRate = sourceSampleRate > targetRate ? targetRate : sourceSampleRate;
  let maxAbs = 0;
  for (let i = 0; i < mono.length; i++) {
    const abs = Math.abs(mono[i]);
    if (abs > maxAbs) maxAbs = abs;
  }

  // Clean adaptive gain lift up to 7.5x so even soft whispers become clear without clipping
  const gain =
    metrics.hasRealSpeech && maxAbs >= 0.003 && maxAbs < 0.78
      ? Math.min(7.5, 0.78 / maxAbs)
      : 1;

  const numSamples = mono.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, effectiveRate, true);
  view.setUint32(28, effectiveRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, mono[i] * gain));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return {
    blob: new Blob([buffer], { type: "audio/wav" }),
    metrics,
  };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("تعذر ترميز الصوت"));
    reader.readAsDataURL(blob);
  });
}

export async function queryBrowserMicPermission(): Promise<MicPermissionStatus | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return "unsupported";
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({
        name: "microphone" as PermissionName,
      });
      if (status.state === "granted") return "granted";
      if (status.state === "denied") return "denied";
      if (status.state === "prompt") return "prompt";
    }
  } catch {
    // Safari / Firefox may not support permissions.query("microphone")
  }
  return null;
}

export async function getGrantedMicDeviceLabel(): Promise<string> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
    return "";
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioIn = devices.find((d) => d.kind === "audioinput" && d.label.trim());
    return audioIn?.label.trim() || "";
  } catch {
    return "";
  }
}

export function describeMicError(err: unknown): MicErrorInfo {
  const errObj = err as { name?: string; message?: string } | undefined;
  const name = errObj?.name ?? "";
  const rawMsg = errObj?.message ?? "";

  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      status: "unsupported",
      reason: "no-device",
      title: "لا يوجد ميكروفون متصل",
      message: "لم يعثر الجهاز على ميكروفون متصل للتسجيل المباشر.",
      solution:
        "وصّل سماعة بميكروفون ثم اضغط «إعادة المحاولة»، أو استخدم خيار «المتابعة بالكتابة».",
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return {
      status: "denied",
      reason: "busy",
      title: "الميكروفون مشغول بتطبيق آخر",
      message: "يبدو أن تطبيقاً آخر (مثل مكالمة أو مسجل صوت) يستخدم الميكروفون حالياً.",
      solution:
        "أغلق التطبيقات الأخرى ثم اضغط «إعادة المحاولة»، أو تابع بالكتابة أدناه.",
    };
  }
  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  ) {
    return {
      status: "denied",
      reason: "denied",
      title: "تم رفض إذن الميكروفون",
      message: "رفض النظام أو مشغّل التطبيق فتح الميكروفون المباشر.",
      solution:
        "من إعدادات الهاتف ← التطبيقات ← الأذونات ← فعّل «الميكروفون» ثم اضغط «إعادة المحاولة»، أو تابع بالكتابة أدناه.",
    };
  }
  if (rawMsg === "getUserMedia unavailable" || rawMsg === "Navigator unavailable") {
    return {
      status: "unsupported",
      reason: "unsupported",
      title: "الميكروفون المباشر غير متاح هنا",
      message: "مشغّل التطبيق أو المتصفح الحالي لا يتيح الوصول المباشر للميكروفون.",
      solution: "يمكنك استخدام «المتابعة بالكتابة» أو «اسأل الذكاء» بالكتابة أدناه.",
    };
  }
  return {
    status: "denied",
    reason: "denied",
    title: "تعذر فتح الميكروفون",
    message: "لم نتمكن من فتح الميكروفون المباشر من المشغّل الحالي.",
    solution:
      "تأكد من منح صلاحية الميكروفون للتطبيق من إعدادات الهاتف ثم اضغط «إعادة المحاولة»، أو تابع بالكتابة أدناه.",
  };
}

function requestLegacyGetUserMedia(): Promise<MediaStream> {
  return new Promise((resolve, reject) => {
    const legacyNav = navigator as Navigator & {
      getUserMedia?: (
        c: MediaStreamConstraints,
        ok: (s: MediaStream) => void,
        err: (e: unknown) => void,
      ) => void;
      webkitGetUserMedia?: (
        c: MediaStreamConstraints,
        ok: (s: MediaStream) => void,
        err: (e: unknown) => void,
      ) => void;
    };
    const fn = legacyNav.getUserMedia || legacyNav.webkitGetUserMedia;
    if (!fn) {
      reject(new Error("getUserMedia unavailable"));
      return;
    }
    fn.call(navigator, { audio: true }, resolve, reject);
  });
}

async function acquireAudioStreamWithFallback(): Promise<MediaStream> {
  if (typeof navigator === "undefined") {
    throw new Error("Navigator unavailable");
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return await requestLegacyGetUserMedia();
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
  } catch (err) {
    const name = (err as { name?: string })?.name ?? "";
    if (
      name === "NotAllowedError" ||
      name === "PermissionDeniedError" ||
      name === "NotFoundError" ||
      name === "DevicesNotFoundError"
    ) {
      throw err;
    }
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err2) {
      const name2 = (err2 as { name?: string })?.name ?? "";
      if (
        name2 === "NotAllowedError" ||
        name2 === "PermissionDeniedError" ||
        name2 === "NotFoundError" ||
        name2 === "DevicesNotFoundError"
      ) {
        throw err2;
      }
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        return await requestLegacyGetUserMedia();
      }
    }
  }
}

async function trySpeechRecognitionProbe(speechLocale: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const SR =
    (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
  if (!SR) return false;

  return await new Promise<boolean>((resolve) => {
    let settled = false;
    try {
      const rec = new SR() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onstart: (() => void) | null;
        onerror: ((ev?: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        abort: () => void;
      };
      rec.lang = speechLocale || "en-US";
      rec.continuous = false;
      rec.interimResults = false;
      rec.onstart = () => {
        if (!settled) {
          settled = true;
          try {
            rec.abort();
          } catch {
            // ignore
          }
          resolve(true);
        }
      };
      rec.onerror = () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };
      rec.onend = () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };
      rec.start();
      window.setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            rec.abort();
          } catch {
            // ignore
          }
          resolve(false);
        }
      }, 1500);
    } catch {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }
  });
}

export async function probeMicrophoneAccess(speechLocale = "en-US"): Promise<{
  ok: boolean;
  status: MicPermissionStatus;
  deviceLabel: string;
  mode?: "media" | "speech";
  quickRejected?: boolean;
  errorInfo?: MicErrorInfo;
  errorMessage?: string;
}> {
  if (typeof navigator === "undefined") {
    const info = describeMicError(new Error("Navigator unavailable"));
    return {
      ok: false,
      status: info.status,
      deviceLabel: "",
      errorInfo: info,
      errorMessage: info.message,
    };
  }

  // IMPORTANT: Call getUserMedia synchronously as the FIRST action inside the user tap gesture.
  const AudioCtx =
    typeof window !== "undefined"
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;
  let audioCtx: AudioContext | null = null;
  if (AudioCtx) {
    try {
      audioCtx = new AudioCtx();
    } catch {
      audioCtx = null;
    }
  }

  const startedAt = Date.now();
  try {
    const stream = await acquireAudioStreamWithFallback();
    const track = stream.getAudioTracks()[0];
    const deviceLabel = track?.label?.trim() || "ميكروفون الجهاز";
    stream.getTracks().forEach((t) => t.stop());

    if (audioCtx) {
      if (audioCtx.state === "suspended") {
        void audioCtx.resume().catch(() => {});
      }
      if (audioCtx.state !== "closed") {
        void audioCtx.close().catch(() => {});
      }
    }

    return {
      ok: true,
      status: "granted",
      deviceLabel,
      mode: "media",
    };
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close().catch(() => {});
    }

    // In URL-to-APK Android WebViews where WebRTC getUserMedia isn't bridged,
    // native SpeechRecognition often works directly via Android's mic service.
    const speechOk = await trySpeechRecognitionProbe(speechLocale);
    if (speechOk) {
      return {
        ok: true,
        status: "granted",
        deviceLabel: "ميكروفون الجهاز (التعرّف الصوتي)",
        mode: "speech",
      };
    }

    const info = describeMicError(err);
    return {
      ok: false,
      status: info.status,
      deviceLabel: "",
      quickRejected: elapsedMs < 180 && info.reason === "denied",
      errorInfo: info,
      errorMessage: info.message,
    };
  }
}

function pickFallbackMime(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "";
  }
  const list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const m of list) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return "";
}

export interface ActiveMicRecorder {
  deviceLabel: string;
  stop: () => Promise<RecordedAudioResult>;
  cancel: () => void;
}

export async function startRealMicRecorder(
  onLevels: (bars: number[], rms: number) => void,
): Promise<ActiveMicRecorder> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  let audioCtx: AudioContext | null = null;
  if (AudioCtx) {
    try {
      audioCtx = new AudioCtx();
    } catch {
      audioCtx = null;
    }
  }

  let stream: MediaStream;
  try {
    stream = await acquireAudioStreamWithFallback();
  } catch (err) {
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close().catch(() => {});
    }
    throw err;
  }

  const track = stream.getAudioTracks()[0];
  const deviceLabel = track?.label?.trim() || "ميكروفون الجهاز";
  const startedAt = Date.now();

  let analyser: AnalyserNode | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let processorNode: ScriptProcessorNode | null = null;
  let silentGain: GainNode | null = null;
  const pcmChunks: Float32Array[] = [];
  let sourceSampleRate = 48000;
  let peakLevel = 0;
  let pcmPeak = 0;
  let rafId = 0;
  let closed = false;

  let pcmSampleCount = 0;

  let mediaRecorder: MediaRecorder | null = null;
  const mrChunks: Blob[] = [];
  const mrMime = pickFallbackMime();
  try {
    mediaRecorder = mrMime
      ? new MediaRecorder(stream, { mimeType: mrMime })
      : new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) mrChunks.push(ev.data);
    };
    mediaRecorder.start(200);
  } catch {
    mediaRecorder = null;
  }

  if (audioCtx) {
    try {
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      sourceSampleRate = audioCtx.sampleRate;
      sourceNode = audioCtx.createMediaStreamSource(stream);

      // Gentle broadcast voice pre-amp + dynamics compressor so soft/whispered words are crystal clear
      const preampGain = audioCtx.createGain();
      preampGain.gain.value = 1.9;
      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -36;
      compressor.knee.value = 24;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.14;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.4;

      processorNode = audioCtx.createScriptProcessor(2048, 1, 1);
      processorNode.onaudioprocess = (ev) => {
        if (closed) return;
        const input = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        pcmChunks.push(copy);
        pcmSampleCount += copy.length;

        let sumSq = 0;
        let maxAbs = 0;
        for (let i = 0; i < input.length; i++) {
          const v = input[i];
          const abs = Math.abs(v);
          if (abs > maxAbs) maxAbs = abs;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / input.length);
        if (rms > peakLevel) peakLevel = rms;
        if (maxAbs > pcmPeak) pcmPeak = maxAbs;
      };

      silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;

      sourceNode.connect(preampGain);
      preampGain.connect(compressor);
      compressor.connect(analyser);
      compressor.connect(processorNode);
      processorNode.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);
      const barCount = 14;

      const tickMeter = () => {
        if (closed || !analyser) return;
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        if (rms > peakLevel) peakLevel = rms;

        const bars: number[] = [];
        const usableBins = Math.min(freqData.length, 42);
        const step = Math.max(1, Math.floor(usableBins / barCount));
        for (let b = 0; b < barCount; b++) {
          const start = b * step;
          let avg = 0;
          for (let j = 0; j < step && start + j < freqData.length; j++) {
            avg += freqData[start + j];
          }
          avg /= step * 255;
          // Logarithmic curve so quiet whispers visibly animate the waveform
          const boosted = avg > 0.008 ? Math.pow(avg, 0.65) * 1.65 : avg * 2.5;
          bars.push(Math.min(1, Math.max(0.06, boosted)));
        }

        onLevels(bars, rms);
        rafId = requestAnimationFrame(tickMeter);
      };
      rafId = requestAnimationFrame(tickMeter);
    } catch {
      // AudioContext unavailable; MediaRecorder handles capture
    }
  }

  const cleanupResources = () => {
    closed = true;
    if (rafId) cancelAnimationFrame(rafId);
    try {
      processorNode?.disconnect();
      analyser?.disconnect();
      sourceNode?.disconnect();
      silentGain?.disconnect();
    } catch {
      // ignore
    }
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close().catch(() => {});
    }
    stream.getTracks().forEach((t) => t.stop());
  };

  return {
    deviceLabel,
    cancel: () => {
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        try {
          mediaRecorder.stop();
        } catch {
          // ignore
        }
      }
      cleanupResources();
    },
    stop: async () => {
      const durationMs = Math.max(0, Date.now() - startedAt);
      let mrBlob: Blob | null = null;
      const usedMrMime = (mediaRecorder?.mimeType || mrMime || "audio/webm").split(";")[0].trim();

      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mrBlob = await new Promise<Blob>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve(new Blob(mrChunks, { type: usedMrMime }));
          };
          const timeoutId = window.setTimeout(finish, 850);
          mediaRecorder!.onstop = () => {
            window.clearTimeout(timeoutId);
            finish();
          };
          try {
            if (typeof mediaRecorder!.requestData === "function") {
              try {
                mediaRecorder!.requestData();
              } catch {
                // ignore
              }
            }
            mediaRecorder!.stop();
          } catch {
            window.clearTimeout(timeoutId);
            finish();
          }
        });
      }

      cleanupResources();

      let finalBlob: Blob;
      let finalMime = "audio/wav";
      let effectivePeak = peakLevel;
      let speechRms = peakLevel * 0.45;
      let hasRealSpeech = false;

      const expectedMinSamples = Math.max(
        1600,
        Math.floor((durationMs / 1000) * sourceSampleRate * 0.35),
      );
      const pcmComplete = pcmChunks.length > 0 && pcmSampleCount >= expectedMinSamples;
      const canUsePcm =
        pcmComplete && (pcmPeak >= 0.002 || !mrBlob || mrBlob.size <= 400);

      if (canUsePcm) {
        let totalLen = 0;
        for (const chunk of pcmChunks) totalLen += chunk.length;
        const merged = new Float32Array(totalLen);
        let offset = 0;
        for (const chunk of pcmChunks) {
          merged.set(chunk, offset);
          offset += chunk.length;
        }
        const wavRes = encodeWavFromFloat32(merged, sourceSampleRate);
        finalBlob = wavRes.blob;
        effectivePeak = Math.max(peakLevel, wavRes.metrics.peakAbs);
        speechRms = wavRes.metrics.speechRms;
        hasRealSpeech = wavRes.metrics.hasRealSpeech;
      } else if (mrBlob && mrBlob.size > 0) {
        let decodedWav: { blob: Blob; metrics: AudioMetrics } | null = null;
        if (AudioCtx) {
          let decodeCtx: AudioContext | null = null;
          try {
            decodeCtx = new AudioCtx();
            const arr = await mrBlob.arrayBuffer();
            const decoded = await decodeCtx.decodeAudioData(arr);
            const ch0 = decoded.getChannelData(0);
            decodedWav = encodeWavFromFloat32(ch0, decoded.sampleRate);
          } catch {
            decodedWav = null;
          } finally {
            if (decodeCtx && decodeCtx.state !== "closed") {
              void decodeCtx.close().catch(() => {});
            }
          }
        }

        if (decodedWav) {
          finalBlob = decodedWav.blob;
          finalMime = "audio/wav";
          effectivePeak = Math.max(peakLevel, decodedWav.metrics.peakAbs);
          speechRms = decodedWav.metrics.speechRms;
          hasRealSpeech = decodedWav.metrics.hasRealSpeech;
        } else {
          finalBlob = mrBlob;
          finalMime = (mrBlob.type || usedMrMime || "audio/webm").split(";")[0].trim() || "audio/webm";
          effectivePeak = Math.max(peakLevel, mrBlob.size > 1200 ? 0.025 : 0.004);
          speechRms = Math.max(peakLevel * 0.5, mrBlob.size > 1200 ? 0.012 : 0.002);
          hasRealSpeech = mrBlob.size > 1200;
        }
      } else {
        throw new Error("لم يتم التقاط بيانات صوتية من الميكروفون.");
      }

      const base64 = await blobToBase64(finalBlob);
      const objectUrl = URL.createObjectURL(finalBlob);

      return {
        blob: finalBlob,
        base64,
        mimeType: finalMime,
        durationMs,
        peakLevel: effectivePeak,
        speechRms,
        hasRealSpeech,
        objectUrl,
      };
    },
  };
}
