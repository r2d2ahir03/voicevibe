/**
 * FeedbackPanel Component
 * 
 * Displays analysis results after recording:
 * - Overall score (0-100)
 * - Audio playback
 * - Feedback list (max 3 actionable items)
 * - Quick stats (volume, pauses, fillers)
 * - Transcript (if available)
 */
'use client';

import { FeedbackData } from '@/utils/audioAnalysis';

interface FeedbackPanelProps {
  feedback: FeedbackData;
  audioUrl: string | null;
  onReRecord: () => void;
}

/**
 * Highlight numbers in feedback text by wrapping them in bold accent color
 */
function highlightNumbers(text: string): React.ReactNode {
  const parts = text.split(/(\d+\.?\d*%?|\d+ WPM)/g);
  
  return parts.map((part, i) => {
    if (/^\d+\.?\d*%?$/.test(part) || /^\d+ WPM$/.test(part)) {
      return (
        <span key={i} className="font-semibold text-blue-600">
          {part}
        </span>
      );
    }
    return part;
  });
}

export function FeedbackPanel({ feedback, audioUrl, onReRecord }: FeedbackPanelProps) {
  const feedbackItems = feedback.feedbackSummary || [];

  return (
    <div className="space-y-6">
      {/* Score section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
        <p className="text-4xl font-bold text-gray-900">{feedback.overallScore}</p>
        <p className="text-sm text-gray-400 mt-1">Score</p>
        <p className="text-xs text-gray-400 mt-2">
          {feedback.pace.available && <span className="text-blue-600 font-medium">{feedback.pace.wpm} WPM</span>}
          {feedback.pace.available && ' · '}
          {feedback.duration.formatted}
        </p>
      </div>

      {/* Playback */}
      {audioUrl && (
        <audio src={audioUrl} controls className="w-full" />
      )}

      {/* Speech recognition notice */}
      {!feedback.pace.available && (
        <p className="text-xs text-yellow-600 text-center">
          Speech recognition unavailable. WPM and filler detection disabled.
        </p>
      )}

      {/* Feedback section */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-4">
          Feedback
        </h3>
        <div className="space-y-3">
          {feedbackItems.slice(0, 3).map((item, index) => (
            <p key={index} className="text-sm text-gray-700 leading-relaxed">
              {highlightNumbers(item)}
            </p>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className={`grid gap-3 ${feedback.fillerWords.available ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
          <p className="text-lg font-semibold text-gray-900">{feedback.volume.average}<span className="text-sm text-gray-400">%</span></p>
          <p className="text-xs text-gray-400">Volume</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
          <p className="text-lg font-semibold text-gray-900">{feedback.silence.ratio}<span className="text-sm text-gray-400">%</span></p>
          <p className="text-xs text-gray-400">Pauses</p>
        </div>
        {feedback.fillerWords.available && (
          <div className="bg-white rounded-lg border border-gray-200 p-3 text-center">
            <p className="text-lg font-semibold text-gray-900">{feedback.fillerWords.count}</p>
            <p className="text-xs text-gray-400">Fillers</p>
          </div>
        )}
      </div>

      {/* Transcript */}
      {feedback.transcript && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
            Transcript
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed">{feedback.transcript}</p>
        </div>
      )}

      {/* Re-record button */}
      <div className="flex justify-center pt-2">
        <button
          onClick={onReRecord}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg font-medium transition-colors"
        >
          Record again
        </button>
      </div>
    </div>
  );
}
