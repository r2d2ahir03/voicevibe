/**
 * RecordButton Component
 * 
 * Renders recording controls: start button (idle) or pause/stop buttons (recording).
 * Visual states: red circle = idle/stop, yellow = pause/resume.
 */
'use client';

interface RecordButtonProps {
  isRecording: boolean;
  isPaused: boolean;
  onStart: () => void;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  disabled?: boolean;
}

export function RecordButton({
  isRecording,
  isPaused,
  onStart,
  onStop,
  onPause,
  onResume,
  disabled = false,
}: RecordButtonProps) {
  if (!isRecording) {
    return (
      <button
        onClick={onStart}
        disabled={disabled}
        className="w-20 h-20 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 
                   flex items-center justify-center transition-colors"
        aria-label="Start recording"
      >
        <div className="w-6 h-6 rounded-full bg-white" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={isPaused ? onResume : onPause}
        className="w-12 h-12 rounded-full bg-gray-200 hover:bg-gray-300 
                   flex items-center justify-center transition-colors"
        aria-label={isPaused ? 'Resume recording' : 'Pause recording'}
      >
        {isPaused ? (
          <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        ) : (
          <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        )}
      </button>

      <button
        onClick={onStop}
        className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 
                   flex items-center justify-center transition-colors"
        aria-label="Stop recording"
      >
        <div className="w-6 h-6 rounded-sm bg-white" />
      </button>
    </div>
  );
}
