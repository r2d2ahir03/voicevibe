/**
 * VolumeIndicator Component
 * 
 * Real-time volume meter displayed during recording.
 * Shows 20 bars colored by zone: green (0-30%), yellow (30-70%), red (70-100%).
 */
'use client';

interface VolumeIndicatorProps {
  volume: number; // 0-100
  isRecording: boolean;
}

export function VolumeIndicator({ volume, isRecording }: VolumeIndicatorProps) {
  if (!isRecording) return null;

  return (
    <div className="flex items-center gap-3 text-sm text-gray-500">
      <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className="h-full bg-blue-600 transition-all duration-75 rounded-full"
          style={{ width: `${Math.min(volume, 100)}%` }}
        />
      </div>
      <span className="font-mono text-xs w-8">{volume}%</span>
    </div>
  );
}
