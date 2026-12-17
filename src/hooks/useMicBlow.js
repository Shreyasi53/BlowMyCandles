import { useCallback, useEffect, useRef, useState } from 'react';

export function useMicBlow({ onBlow }) {
  const [isListening, setIsListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [error, setError] = useState('');

  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const blowChargeRef = useRef(0);
  const onBlowRef = useRef(onBlow);

  useEffect(() => {
    onBlowRef.current = onBlow;
  }, [onBlow]);

  const stopListening = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    blowChargeRef.current = 0;
    setIsListening(false);
    setMicLevel(0);
  }, []);

  const startListening = useCallback(async () => {
    setError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone not supported here. Click the candles instead!');
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        // Fallback for browsers/devices that reject raw audio constraints
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);

      const isMobile =
        typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
      const noiseMargin = isMobile ? 14 : 6;
      const rmsFloor = isMobile ? 0.045 : 0.015;
      const noiseScale = isMobile ? 55 : 34;
      const rmsScale = isMobile ? 0.1 : 0.05;
      const triggerLevel = isMobile ? 48 : 30;
      const chargeStep = isMobile ? 3.5 : 4.5;

      // Skip first 15 frames (~250ms) for mic hardware pop/AGC to settle,
      // then calibrate ambient room noise over the next 20 frames (~330ms)
      let baseline = 0;
      let frameCount = 0;
      const WARMUP_FRAMES = 15;
      const CALIB_FRAMES = 20;
      blowChargeRef.current = 0;
      setIsListening(true);

      const tick = () => {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        // Low-frequency wind/breath rumble (bins 1..8)
        let lowSum = 0;
        for (let i = 1; i <= 8; i++) {
          lowSum += freqData[i];
        }
        const lowAvg = lowSum / 8;

        // Time-domain RMS volume
        let sqSum = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sqSum += v * v;
        }
        const rms = Math.sqrt(sqSum / timeData.length);

        frameCount += 1;
        if (frameCount <= WARMUP_FRAMES) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        if (frameCount <= WARMUP_FRAMES + CALIB_FRAMES) {
          const idx = frameCount - WARMUP_FRAMES - 1;
          baseline = (baseline * idx + lowAvg) / (idx + 1);
          rafRef.current = requestAnimationFrame(tick);
          return;
        }

        const aboveNoise = Math.max(0, lowAvg - baseline * 1.35 - noiseMargin);
        const rmsAbove = Math.max(0, rms - rmsFloor);
        const combinedLevel = Math.min(
          100,
          Math.round(Math.max((aboveNoise / noiseScale) * 100, (rmsAbove / rmsScale) * 100))
        );
        setMicLevel(combinedLevel);

        // Require sustained blow above the noise floor
        if (combinedLevel >= triggerLevel) {
          blowChargeRef.current += chargeStep;
        } else {
          blowChargeRef.current = Math.max(0, blowChargeRef.current - 6);
        }

        if (blowChargeRef.current >= 100) {
          stopListening();
          onBlowRef.current?.();
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopListening();
      setError('Mic access was denied. Click the candles to blow them out!');
    }
  }, [stopListening]);

  useEffect(() => stopListening, [stopListening]);

  return {
    isListening,
    micLevel,
    error,
    startListening,
    stopListening,
  };
}
