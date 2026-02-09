/**
 * Audio Analysis Utilities
 * 
 * Calculates voice metrics from recording data:
 * - Pace (WPM) with creator-optimized targets (140-150 WPM)
 * - Volume levels and consistency
 * - Silence/pause ratio
 * - Filler word detection
 * - Overall score (0-100)
 * 
 * All feedback is rule-based with specific numbers, no AI-generated text.
 */
import { RecordingResult } from '@/hooks/useRecorder';

// Common filler words to detect
const FILLER_WORDS = [
  'um', 'uh', 'er', 'ah', 'like', 'you know', 'basically',
  'actually', 'literally', 'right', 'so', 'well', 'i mean',
  'kind of', 'sort of', 'anyway', 'honestly'
];

// Creator-optimized pace targets
const IDEAL_WPM_MIN = 140;
const IDEAL_WPM_MAX = 150;
const WPM_TOLERANCE = 20;

// Silence detection threshold (volume below this % = silence)
const SILENCE_THRESHOLD = 10;

// Silence ratio thresholds
const SILENCE_LOW = 15;  // <15% = rushing
const SILENCE_HIGH = 35; // >35% = too many pauses

export interface FeedbackData {
  duration: {
    value: number;
    formatted: string;
  };
  pace: {
    wpm: number;
    rating: 'slow' | 'good' | 'fast' | 'unavailable';
    tip: string;
    available: boolean;
  };
  volume: {
    average: number;
    consistency: number;
    rating: 'quiet' | 'good' | 'loud';
    tip: string;
  };
  silence: {
    ratio: number;
    rating: 'rushing' | 'balanced' | 'too-many-pauses';
    tip: string;
  };
  fillerWords: {
    count: number;
    words: { word: string; count: number }[];
    rating: 'none' | 'few' | 'many' | 'unavailable';
    tip: string;
    available: boolean;
  };
  transcript: string;
  overallScore: number;
  feedbackSummary: string[];
}

// ============================================
// METRIC CALCULATION FUNCTIONS
// ============================================

/**
 * Format duration as human-readable string
 */
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

/**
 * Calculate normalized consistency score (0-100)
 * 
 * Uses coefficient of variation (CV = stdDev/mean) for stable results.
 * Lower CV means more consistent volume → higher score.
 * Ignores silent samples to avoid skewing the metric.
 */
function calculateConsistency(values: number[]): number {
  if (values.length < 2) return 100;
  
  // Filter out silence (below threshold) for consistency calc
  const nonSilentValues = values.filter(v => v >= SILENCE_THRESHOLD);
  if (nonSilentValues.length < 2) return 100;
  
  const mean = nonSilentValues.reduce((a, b) => a + b, 0) / nonSilentValues.length;
  if (mean === 0) return 100;
  
  // Coefficient of variation: stdDev / mean (0 = perfectly consistent)
  const squaredDiffs = nonSilentValues.map(v => Math.pow(v - mean, 2));
  const stdDev = Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / nonSilentValues.length);
  const cv = stdDev / mean;
  
  // Convert CV to 0-100 score: CV of 0 → 100%, CV of 0.5+ → ~50%
  return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
}

/**
 * Calculate silence ratio as percentage of samples below threshold
 */
function calculateSilenceRatio(volumeLevels: number[]): number {
  if (volumeLevels.length === 0) return 0;
  const silentSamples = volumeLevels.filter(v => v < SILENCE_THRESHOLD).length;
  return Math.round((silentSamples / volumeLevels.length) * 100);
}

/**
 * Count filler words in transcript
 */
function countFillerWords(transcript: string): { word: string; count: number }[] {
  const lowerTranscript = transcript.toLowerCase();
  const results: { word: string; count: number }[] = [];

  for (const filler of FILLER_WORDS) {
    const regex = new RegExp(`\\b${filler}\\b`, 'gi');
    const matches = lowerTranscript.match(regex);
    if (matches && matches.length > 0) {
      results.push({ word: filler, count: matches.length });
    }
  }

  return results.sort((a, b) => b.count - a.count);
}

/**
 * Count words in transcript
 */
function countWords(transcript: string): number {
  if (!transcript.trim()) return 0;
  return transcript.trim().split(/\s+/).length;
}

// ============================================
// FEEDBACK GENERATION FUNCTIONS
// ============================================

/**
 * Generate pace feedback with creator-focused targets (140-150 WPM)
 */
function generatePaceFeedback(wpm: number, hasTranscript: boolean): {
  rating: 'slow' | 'good' | 'fast' | 'unavailable';
  tip: string;
  available: boolean;
} {
  if (!hasTranscript || wpm === 0) {
    return {
      rating: 'unavailable',
      tip: 'Speech recognition unavailable in this browser.',
      available: false,
    };
  }

  if (wpm >= IDEAL_WPM_MIN && wpm <= IDEAL_WPM_MAX) {
    return {
      rating: 'good',
      tip: `${wpm} WPM is in the ideal range (140-150 WPM).`,
      available: true,
    };
  }

  if (wpm < IDEAL_WPM_MIN - WPM_TOLERANCE) {
    const diff = IDEAL_WPM_MIN - wpm;
    return {
      rating: 'slow',
      tip: `${wpm} WPM is too slow. Increase by ${diff} WPM to reach 140-150 range.`,
      available: true,
    };
  }

  if (wpm < IDEAL_WPM_MIN) {
    const diff = IDEAL_WPM_MIN - wpm;
    return {
      rating: 'slow',
      tip: `${wpm} WPM is slightly slow. Add ${diff} WPM to hit 140-150 range.`,
      available: true,
    };
  }

  if (wpm > IDEAL_WPM_MAX + WPM_TOLERANCE) {
    const diff = wpm - IDEAL_WPM_MAX;
    return {
      rating: 'fast',
      tip: `${wpm} WPM is too fast. Reduce by ${diff} WPM to reach 140-150 range.`,
      available: true,
    };
  }

  const diff = wpm - IDEAL_WPM_MAX;
  return {
    rating: 'fast',
    tip: `${wpm} WPM is slightly fast. Slow down by ${diff} WPM for 140-150 range.`,
    available: true,
  };
}

/**
 * Generate volume feedback with specific numbers and actions
 */
function generateVolumeFeedback(average: number, consistency: number): {
  rating: 'quiet' | 'good' | 'loud';
  tip: string;
} {
  if (average < 20) {
    return {
      rating: 'quiet',
      tip: `Volume ${average}% is too low. Increase to 40-60% for clarity.`,
    };
  }

  if (average > 80) {
    return {
      rating: 'loud',
      tip: `Volume ${average}% risks distortion. Reduce to 40-60% range.`,
    };
  }

  if (consistency < 50) {
    return {
      rating: 'good',
      tip: `Volume consistency ${consistency}% is low. Keep level steady above 70%.`,
    };
  }

  if (consistency < 70) {
    return {
      rating: 'good',
      tip: `Consistency ${consistency}%. Aim for 70%+ for professional delivery.`,
    };
  }

  return {
    rating: 'good',
    tip: `Volume ${average}% with ${consistency}% consistency. Solid levels.`,
  };
}

/**
 * Generate silence/pause feedback based on ratio thresholds
 */
function generateSilenceFeedback(silenceRatio: number): {
  rating: 'rushing' | 'balanced' | 'too-many-pauses';
  tip: string;
} {
  if (silenceRatio < SILENCE_LOW) {
    return {
      rating: 'rushing',
      tip: `${silenceRatio}% pause time is low. Add brief pauses between ideas (target: 15-35%).`,
    };
  }

  if (silenceRatio > SILENCE_HIGH) {
    return {
      rating: 'too-many-pauses',
      tip: `${silenceRatio}% pause time is high. Reduce dead air to under 35%.`,
    };
  }

  return {
    rating: 'balanced',
    tip: `${silenceRatio}% pause time is balanced (15-35% range).`,
  };
}

/**
 * Generate filler words feedback with specific action
 */
function generateFillerFeedback(
  count: number,
  rate: number,
  words: { word: string; count: number }[],
  hasTranscript: boolean
): {
  rating: 'none' | 'few' | 'many' | 'unavailable';
  tip: string;
  available: boolean;
} {
  if (!hasTranscript) {
    return {
      rating: 'unavailable',
      tip: 'Filler word detection requires speech recognition.',
      available: false,
    };
  }

  if (count === 0) {
    return {
      rating: 'none',
      tip: '0 filler words detected.',
      available: true,
    };
  }

  const topFiller = words[0];

  if (rate > 5) {
    return {
      rating: 'many',
      tip: `${count} filler words (${rate.toFixed(1)}/min). Replace "${topFiller.word}" with a pause.`,
      available: true,
    };
  }

  return {
    rating: 'few',
    tip: `${count} filler words (${rate.toFixed(1)}/min). Under 5/min threshold.`,
    available: true,
  };
}

/**
 * Calculate overall score (0-100)
 * 
 * Deterministic point allocation:
 * - Base: 50 points
 * - Pace: +20 (good), +10 (slightly off), +0 (far off)
 * - Volume: +10 (good), -5 (quiet/loud)
 * - Consistency: +10 (≥70%), +5 (50-70%), +0 (<50%)
 * - Silence: +10 (balanced), -5 (rushing/too-many)
 * - Fillers: +10 (none), +5 (few), -5 (many)
 */
function calculateScore(
  paceRating: string,
  volumeRating: string,
  volumeConsistency: number,
  silenceRating: string,
  fillerRating: string
): number {
  let score = 50; // Base score

  // Pace: +20 good, +10 slightly off, +0 far off
  if (paceRating === 'good') {
    score += 20;
  } else {
    score += 10;
  }

  // Volume level: +10 good, -5 quiet/loud
  if (volumeRating === 'good') {
    score += 10;
  } else {
    score -= 5;
  }

  // Volume consistency: +10 for 70%+, +5 for 50-70%, +0 for <50%
  if (volumeConsistency >= 70) {
    score += 10;
  } else if (volumeConsistency >= 50) {
    score += 5;
  }

  // Silence: +10 balanced, -5 rushing/too-many
  if (silenceRating === 'balanced') {
    score += 10;
  } else {
    score -= 5;
  }

  // Fillers: +10 none, +5 few, -5 many
  if (fillerRating === 'none') {
    score += 10;
  } else if (fillerRating === 'few') {
    score += 5;
  } else {
    score -= 5;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Generate limited feedback summary (3-4 points max)
 * Includes: pacing, biggest issue, positive reinforcement
 */
function generateFeedbackSummary(
  pace: { rating: string; tip: string },
  volume: { rating: string; consistency: number; tip: string },
  silence: { rating: string; tip: string },
  fillers: { rating: string; count: number; tip: string }
): string[] {
  const summary: string[] = [];

  // 1. Always include pacing feedback
  summary.push(pace.tip);

  // 2. Collect issues with priority scores
  const issues: { priority: number; tip: string }[] = [];

  if (volume.rating !== 'good') {
    issues.push({ priority: 3, tip: volume.tip });
  } else if (volume.consistency < 70) {
    issues.push({ priority: 2, tip: volume.tip });
  }

  if (silence.rating !== 'balanced') {
    issues.push({ priority: 2, tip: silence.tip });
  }

  if (fillers.rating === 'many') {
    issues.push({ priority: 3, tip: fillers.tip });
  } else if (fillers.rating === 'few' && fillers.count > 2) {
    issues.push({ priority: 1, tip: fillers.tip });
  }

  // Add biggest issue
  issues.sort((a, b) => b.priority - a.priority);
  if (issues.length > 0) {
    summary.push(issues[0].tip);
  }

  // 3. Add positive reinforcement
  if (pace.rating === 'good') {
    summary.push('Pacing is on point for creator content.');
  } else if (volume.rating === 'good' && volume.consistency >= 70) {
    summary.push('Volume level and consistency are solid.');
  } else if (silence.rating === 'balanced') {
    summary.push('Good use of pauses between ideas.');
  } else if (fillers.rating === 'none') {
    summary.push('Clean delivery with no filler words.');
  } else {
    summary.push('Keep practicing for more consistent delivery.');
  }

  // 4. Add second issue if room (max 4 total)
  if (issues.length > 1 && summary.length < 4) {
    summary.push(issues[1].tip);
  }

  return summary.slice(0, 4);
}

// ============================================
// MAIN ANALYSIS FUNCTION
// ============================================

export function analyzeRecording(result: RecordingResult): FeedbackData {
  const { transcript, duration, volumeLevels } = result;

  // Duration
  const durationData = {
    value: duration,
    formatted: formatDuration(duration),
  };

  // Pace calculation
  const wordCount = countWords(transcript);
  const wpm = duration > 0 ? Math.round((wordCount / duration) * 60) : 0;
  const paceFeedback = generatePaceFeedback(wpm, transcript.length > 0);

  // Volume analysis
  const avgVolume = volumeLevels.length > 0
    ? Math.round(volumeLevels.reduce((a, b) => a + b, 0) / volumeLevels.length)
    : 0;
  const volumeConsistency = calculateConsistency(volumeLevels);
  const volumeFeedback = generateVolumeFeedback(avgVolume, volumeConsistency);

  // Silence analysis
  const silenceRatio = calculateSilenceRatio(volumeLevels);
  const silenceFeedback = generateSilenceFeedback(silenceRatio);

  // Filler words analysis
  const hasTranscript = transcript.trim().length > 0;
  const fillerWordCounts = countFillerWords(transcript);
  const totalFillers = fillerWordCounts.reduce((sum, f) => sum + f.count, 0);
  const fillerRate = duration > 0 ? totalFillers / (duration / 60) : 0;
  const fillerFeedback = generateFillerFeedback(totalFillers, fillerRate, fillerWordCounts, hasTranscript);

  // Overall score
  const overallScore = calculateScore(
    paceFeedback.rating,
    volumeFeedback.rating,
    volumeConsistency,
    silenceFeedback.rating,
    fillerFeedback.rating
  );

  // Generate limited feedback summary
  const feedbackSummary = generateFeedbackSummary(
    paceFeedback,
    { ...volumeFeedback, consistency: volumeConsistency },
    silenceFeedback,
    { ...fillerFeedback, count: totalFillers }
  );

  return {
    duration: durationData,
    pace: { wpm, rating: paceFeedback.rating, tip: paceFeedback.tip, available: paceFeedback.available },
    volume: {
      average: avgVolume,
      consistency: volumeConsistency,
      rating: volumeFeedback.rating,
      tip: volumeFeedback.tip,
    },
    silence: {
      ratio: silenceRatio,
      rating: silenceFeedback.rating,
      tip: silenceFeedback.tip,
    },
    fillerWords: {
      count: totalFillers,
      words: fillerWordCounts,
      rating: fillerFeedback.rating,
      tip: fillerFeedback.tip,
      available: fillerFeedback.available,
    },
    transcript,
    overallScore,
    feedbackSummary,
  };
}
