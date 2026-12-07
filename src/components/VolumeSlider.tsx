import React, { useState } from 'react';
import { Bell, Music, Phone, Play, Vibrate, VolumeX } from 'lucide-react';
import {
  AudioChannel,
  getVibrationLabel,
  MAX_VIBRATION_LEVEL,
} from '../types/profile';
import { previewAudioChannel } from '../utils/audioPreview';

interface VolumeSliderProps {
  id: string;
  channel: AudioChannel;
  label: string;
  subtitle?: string;
  value: number;
  onChange: (value: number) => void;
}

export const VolumeSlider: React.FC<VolumeSliderProps> = ({
  id,
  channel,
  label,
  subtitle,
  value,
  onChange,
}) => {
  const [isBuzzing, setIsBuzzing] = useState(false);

  const isVibration = channel === 'vibration';
  const min = 0;
  const max = isVibration ? MAX_VIBRATION_LEVEL : 100;
  const step = isVibration ? 1 : 10;
  const percentFill = (value / max) * 100;
  const tickCount = isVibration ? MAX_VIBRATION_LEVEL + 1 : 11;

  const handlePreview = () => {
    previewAudioChannel(channel, value);
    if (isVibration && value > 0) {
      setIsBuzzing(true);
      window.setTimeout(() => setIsBuzzing(false), 280);
    }
  };

  const renderChannelIcon = () => {
    if (value === 0 && !isVibration) {
      return <VolumeX className="w-[18px] h-[18px] text-[#5C6470]" aria-hidden="true" />;
    }
    switch (channel) {
      case 'ring':
        return <Phone className="w-[18px] h-[18px] text-[#111318]" aria-hidden="true" />;
      case 'vibration':
        return (
          <Vibrate
            className={`w-[18px] h-[18px] ${
              value === 0 ? 'text-[#5C6470]' : 'text-[#111318]'
            } ${isBuzzing ? 'animate-haptic' : ''}`}
            aria-hidden="true"
          />
        );
      case 'notification':
        return <Bell className="w-[18px] h-[18px] text-[#111318]" aria-hidden="true" />;
      case 'media':
        return <Music className="w-[18px] h-[18px] text-[#111318]" aria-hidden="true" />;
    }
  };

  const formattedReading = isVibration
    ? value === 0
      ? 'Off (0/5)'
      : `${value}/${MAX_VIBRATION_LEVEL} · ${getVibrationLabel(value)}`
    : value === 0
    ? 'Muted (0%)'
    : `${value}%`;

  const dismissTextKeyboard = () => {
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLInputElement &&
      document.activeElement.type !== 'range'
    ) {
      document.activeElement.blur();
    }
  };

  return (
    <div className="py-3" onPointerDown={dismissTextKeyboard}>
      <div className="flex items-center justify-between gap-3 mb-1">
        <label
          htmlFor={id}
          className="flex items-center gap-2.5 text-sm font-medium text-[#111318] cursor-pointer min-w-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#F4F5F7] flex items-center justify-center shrink-0">
            {renderChannelIcon()}
          </span>
          <span className="min-w-0">
            <span className="block leading-tight">{label}</span>
            {subtitle && (
              <span className="block text-[11px] font-normal text-[#6B7280] mt-0.5 truncate">
                {subtitle}
              </span>
            )}
          </span>
        </label>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-xs font-medium text-[#5C6470] tabular-nums whitespace-nowrap">
            {formattedReading}
          </span>
          <button
            type="button"
            onClick={handlePreview}
            disabled={value === 0}
            aria-label={`Test ${label}`}
            title={value === 0 ? `${label} is off` : `Test ${label}`}
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#5C6470] hover:text-[#2563EB] hover:bg-[#EFF6FF] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#5C6470] transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
          </button>
        </div>
      </div>

      <div className="relative flex items-center h-11">
        {/* Background track with proportional fill */}
        <div
          className="absolute inset-x-0 h-2 rounded-full bg-[#E4E7EC] pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-[#2563EB] transition-[width] duration-75"
            style={{ width: `${percentFill}%` }}
          />
        </div>

        {/* Discrete step notches (10-step ticks for volumes, 0-5 notches for Ring vibration) */}
        <div
          className="absolute inset-x-2.5 flex items-center justify-between pointer-events-none"
          aria-hidden="true"
        >
          {Array.from({ length: tickCount }).map((_, idx) => {
            const notchValue = idx * step;
            const isFilled = notchValue <= value;
            return (
              <span
                key={idx}
                className={`rounded-full ${
                  isVibration ? 'w-1.5 h-1.5' : 'w-1 h-1'
                } ${isFilled ? 'bg-white/80' : 'bg-[#B6BFC9]'}`}
              />
            );
          })}
        </div>

        {/* Native accessible discrete range slider */}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onTouchStart={dismissTextKeyboard}
          onMouseDown={dismissTextKeyboard}
          onChange={(e) => {
            dismissTextKeyboard();
            onChange(Number(e.target.value));
          }}
          className="audio-slider relative z-10"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={formattedReading}
        />
      </div>

      {/* Scale labels under vibration slider matching Android Ring vibration notches */}
      {isVibration && (
        <div
          className="flex items-center justify-between px-1 -mt-1 text-[10px] font-mono text-[#7C8596] tabular-nums"
          aria-hidden="true"
        >
          <span>Off</span>
          <span>1</span>
          <span>2</span>
          <span>3</span>
          <span>4</span>
          <span>Max</span>
        </div>
      )}
    </div>
  );
};
