import { useCallback, useEffect, useRef, useState } from 'react';

export function useMicBlow({ onBlow }) {
  const [isListening, setIsListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [error, setError] = useState('');

  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const blowFramesRef = useRef(0);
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
    blowFramesRef.current = 0;
    setIsListening(false);
    setMicLevel(0);
  }, []);

  const startListening = useCallback(async () => {
    setError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone not supported in this browser. Use "Tap to blow" instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setIsListening(true);

      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        // Focus on lower-mid frequencies where breath/wind energy sits
        let sum = 0;
        const binCount = Math.min(28, dataArray.length);
        for (let i = 0; i < binCount; i++) {
          sum += dataArray[i];
        }
        const avg = sum / binCount;
        const normalized = Math.min(100, Math.round((avg / 140) * 100));
        setMicLevel(normalized);

        if (normalized >= 48) {
          blowFramesRef.current += 1;
        } else {
          blowFramesRef.current = Math.max(0, blowFramesRef.current - 1);
        }

        if (blowFramesRef.current >= 10) {
          stopListening();
          onBlowRef.current?.();
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopListening();
      setError('Mic access was denied or unavailable. Use "Tap to blow" below!');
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
