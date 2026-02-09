/**
 * VoiceVibe - Main Page
 * 
 * Core app flow: idle → recording → analyzing → feedback
 * Handles mic errors and short recording edge cases.
 */
'use client';

import { useState } from 'react';
import { useRecorder, RecordingResult } from '@/hooks/useRecorder';
import { analyzeRecording, FeedbackData } from '@/utils/audioAnalysis';
import { RecordButton } from '@/components/RecordButton';
import { VolumeIndicator } from '@/components/VolumeIndicator';
import { FeedbackPanel } from '@/components/FeedbackPanel';

// App states: idle (ready) → recording → analyzing → feedback (or too-short)
type AppState = 'idle' | 'recording' | 'analyzing' | 'feedback' | 'too-short';

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [previousScore, setPreviousScore] = useState<number | null>(null);

  const {
    isRecording,
    isPaused,
    currentVolume,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    error,
  } = useRecorder();

  const handleStart = async () => {
    try {
      await startRecording();
      setAppState('recording');
    } catch {
      // Error handled by useRecorder
    }
  };

  const handleStop = async () => {
    setAppState('analyzing');
    const result: RecordingResult = await stopRecording();
    
    // Check for short recording
    if (result.duration < 5) {
      setAppState('too-short');
      if (result.audioUrl) {
        URL.revokeObjectURL(result.audioUrl);
      }
      return;
    }
    
    // Analyze the recording
    const feedbackData = analyzeRecording(result);
    setFeedback(feedbackData);
    setAudioUrl(result.audioUrl);
    setAppState('feedback');
  };

  const handleReRecord = () => {
    // Save current score before clearing
    if (feedback) {
      setPreviousScore(feedback.overallScore);
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setFeedback(null);
    setAudioUrl(null);
    setAppState('idle');
  };

  return (
    <div className="min-h-screen bg-[#fafafa] flex flex-col">
      {/* Header */}
      <header className="py-4 px-4 text-center">
        <h1 className="text-lg font-semibold text-gray-800">
          VoiceVibe
        </h1>
      </header>

      {/* Main content - centered vertically and horizontally */}
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-[640px]">
          {/* Error message */}
          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm text-center">
              {error}
            </div>
          )}

          {/* Idle / Recording state */}
          {(appState === 'idle' || appState === 'recording') && (
            <div className="bg-white rounded-xl border border-gray-200 p-8">
              <div className="flex flex-col items-center gap-6">
                {/* Previous score indicator */}
                {appState === 'idle' && previousScore !== null && (
                  <p className="text-sm text-gray-500">
                    Last score: <span className="font-semibold text-blue-600">{previousScore}</span>
                  </p>
                )}

                {/* Instructions */}
                <div className="text-center">
                  {appState === 'idle' ? (
                    <>
                      <h2 className="text-2xl font-bold text-gray-900 mb-1">
                        {previousScore !== null ? 'Try again' : 'Ready to practice?'}
                      </h2>
                      <p className="text-gray-500 text-sm">
                        {previousScore !== null
                          ? 'Record again to improve your score.'
                          : 'Speak naturally. We\'ll analyze your delivery.'}
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-2xl font-bold text-gray-900 mb-1">
                        {isPaused ? 'Paused' : 'Recording'}
                      </h2>
                      <p className="text-gray-500 text-sm">
                        {isPaused
                          ? 'Resume or stop when ready.'
                          : 'Speak naturally. Stop when done.'}
                      </p>
                    </>
                  )}
                </div>

                {/* Volume indicator */}
                <VolumeIndicator
                  volume={currentVolume}
                  isRecording={isRecording}
                />

                {/* Record button */}
                <RecordButton
                  isRecording={isRecording}
                  isPaused={isPaused}
                  onStart={handleStart}
                  onStop={handleStop}
                  onPause={pauseRecording}
                  onResume={resumeRecording}
                />

                {/* Recording tips */}
                {appState === 'idle' && (
                  <div className="flex gap-6 mt-4 text-xs text-gray-400">
                    <span>Natural pace</span>
                    <span>•</span>
                    <span>Steady volume</span>
                    <span>•</span>
                    <span>Fewer fillers</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Analyzing state */}
          {appState === 'analyzing' && (
            <div className="bg-white rounded-xl border border-gray-200 p-12">
              <div className="flex flex-col items-center gap-4">
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-gray-500 text-sm">Analyzing...</p>
              </div>
            </div>
          )}

          {/* Too short recording */}
          {appState === 'too-short' && (
            <div className="bg-white rounded-xl border border-gray-200 p-8">
              <div className="flex flex-col items-center gap-4 text-center">
                <h2 className="text-xl font-bold text-gray-900">
                  Too short
                </h2>
                <p className="text-gray-500 text-sm">
                  Record at least 5 seconds for feedback.
                </p>
                <button
                  onClick={() => setAppState('idle')}
                  className="mt-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg font-medium transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Feedback state */}
          {appState === 'feedback' && feedback && (
            <FeedbackPanel
              feedback={feedback}
              audioUrl={audioUrl}
              onReRecord={handleReRecord}
            />
          )}
        </div>
      </main>
    </div>
  );
}
