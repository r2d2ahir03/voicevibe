/**
 * useRecorder Hook
 * 
 * Manages audio recording with real-time volume analysis.
 * Uses MediaRecorder for audio capture, Web Audio API for volume levels,
 * and SpeechRecognition (if available) for transcription.
 */
'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export interface RecordingResult {
  audioBlob: Blob | null;
  audioUrl: string | null;
  transcript: string;
  duration: number; // in seconds
  volumeLevels: number[]; // 0-100 values sampled during recording
}

interface UseRecorderReturn {
  isRecording: boolean;
  isPaused: boolean;
  currentVolume: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<RecordingResult>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  error: string | null;
}

export function useRecorder(): UseRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentVolume, setCurrentVolume] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(0);
  const volumeLevelsRef = useRef<number[]>([]);
  const transcriptRef = useRef<string>('');
  const animationFrameRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Continuously sample audio volume using requestAnimationFrame
  const analyzeAudio = useCallback(() => {
    if (!analyserRef.current || !audioContextRef.current) return;

    const analyser = analyserRef.current;
    const timeData = new Uint8Array(analyser.frequencyBinCount);

    const analyze = () => {
      if (!isRecording || isPaused) {
        animationFrameRef.current = requestAnimationFrame(analyze);
        return;
      }

      // Calculate average volume from frequency data (0-255 per bin → normalized to 0-100%)
      analyser.getByteFrequencyData(timeData);
      let sum = 0;
      for (let i = 0; i < timeData.length; i++) {
        sum += timeData[i];
      }
      const avgVolume = (sum / timeData.length / 255) * 100;
      setCurrentVolume(Math.round(avgVolume));
      volumeLevelsRef.current.push(avgVolume);

      animationFrameRef.current = requestAnimationFrame(analyze);
    };

    analyze();
  }, [isRecording, isPaused]);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      chunksRef.current = [];
      volumeLevelsRef.current = [];
      transcriptRef.current = '';

      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Set up MediaRecorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      // Set up Web Audio API for analysis
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Set up SpeechRecognition if available
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          let finalTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript + ' ';
            }
          }
          if (finalTranscript) {
            transcriptRef.current += finalTranscript;
          }
        };

        recognition.onerror = () => {
          // Speech recognition errors are non-fatal; transcript will be empty
        };

        recognitionRef.current = recognition;
        recognition.start();
      }

      // Start recording
      mediaRecorder.start(100); // Collect data every 100ms
      startTimeRef.current = Date.now();
      setIsRecording(true);
      setIsPaused(false);

    } catch (err) {
      let message = 'Failed to access microphone';
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError' || err.message.includes('Permission denied')) {
          message = 'Microphone access denied. Please allow microphone permission in your browser settings and refresh the page.';
        } else if (err.name === 'NotFoundError') {
          message = 'No microphone found. Please connect a microphone and try again.';
        } else {
          message = err.message;
        }
      }
      setError(message);
      throw err;
    }
  }, []);

  // Start analyzing when recording starts
  useEffect(() => {
    if (isRecording && !isPaused) {
      analyzeAudio();
    }
  }, [isRecording, isPaused, analyzeAudio]);

  const stopRecording = useCallback(async (): Promise<RecordingResult> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current) {
        resolve({
          audioBlob: null,
          audioUrl: null,
          transcript: '',
          duration: 0,
          volumeLevels: [],
        });
        return;
      }

      const mediaRecorder = mediaRecorderRef.current;
      const duration = (Date.now() - startTimeRef.current) / 1000;

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);

        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }

        // Stop speech recognition
        if (recognitionRef.current) {
          recognitionRef.current.stop();
        }

        // Stop animation frame
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }

        // Close audio context
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }

        setIsRecording(false);
        setIsPaused(false);
        setCurrentVolume(0);

        resolve({
          audioBlob,
          audioUrl,
          transcript: transcriptRef.current.trim(),
          duration,
          volumeLevels: [...volumeLevelsRef.current],
        });
      };

      mediaRecorder.stop();
    });
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsPaused(true);
    }
  }, [isRecording]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && isPaused) {
      mediaRecorderRef.current.resume();
      if (recognitionRef.current) {
        recognitionRef.current.start();
      }
      setIsPaused(false);
    }
  }, [isPaused]);

  return {
    isRecording,
    isPaused,
    currentVolume,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    error,
  };
}
