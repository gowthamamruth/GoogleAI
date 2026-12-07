import React from 'react';
import {
  Bell,
  BellOff,
  ChevronRight,
  Music,
  Phone,
  Vibrate,
  Volume2,
  Wifi,
} from 'lucide-react';
import {
  AudioProfile,
  getSystemRingerMode,
  getSystemRingerModeLabel,
  getVibrationLabel,
  MAX_VIBRATION_LEVEL,
} from '../types/profile';
import { ProfileIcon } from './ProfileIcon';
import { VolumeSlider } from './VolumeSlider';

interface SystemSettingsPanelProps {
  activeProfile: AudioProfile | null;
  onUpdateActiveVibration: (level: number) => void;
}

export const SystemSettingsPanel: React.FC<SystemSettingsPanelProps> = ({
  activeProfile,
  onUpdateActiveVibration,
}) => {
  const ringerMode = activeProfile ? getSystemRingerMode(activeProfile) : 'ring';
  const now = new Date();
  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const modes = [
    {
      id: 'ring' as const,
      label: 'Ring',
      description: 'Ring or notification audio active',
      icon: Volume2,
    },
    {
      id: 'vibrate' as const,
      label: 'Vibrate',
      description: 'Ring & notification muted, vibration active',
      icon: Vibrate,
    },
    {
      id: 'silent' as const,
      label: 'Silent',
      description: 'Ring, notification & vibration all off',
      icon: BellOff,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Live Phone Status Bar Preview */}
      <div className="rounded-2xl bg-[#181B20] text-white border border-[#2B303B] px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-mono font-medium tabular-nums">{formattedTime}</span>
          <span aria-hidden="true" className="text-[#4B5563]">·</span>
          <span className="text-[#9BA3B0]">Status bar</span>
        </div>

        <div className="flex items-center gap-3 text-white">
          {ringerMode === 'silent' && (
            <span
              className="flex items-center gap-1.5 text-xs text-blue-200"
              title="Silent icon shown in system status bar"
            >
              <BellOff className="w-4 h-4 text-white" aria-label="Silent mode active" />
              <span className="hidden sm:inline">Silent</span>
            </span>
          )}
          {ringerMode === 'vibrate' && (
            <span
              className="flex items-center gap-1.5 text-xs text-blue-200"
              title="Vibration icon shown in system status bar"
            >
              <Vibrate className="w-4 h-4 text-white" aria-label="Vibrate mode active" />
              <span className="hidden sm:inline">Vibrate</span>
            </span>
          )}
          {ringerMode === 'ring' && (
            <span className="text-xs text-[#9BA3B0]">Ring active</span>
          )}
          <Wifi className="w-4 h-4 text-[#D4D9E2]" aria-hidden="true" />
        </div>
      </div>

      {/* Android Settings Navigation Path Header */}
      <div className="bg-white rounded-2xl border border-[#E4E7EC] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#ECEEF2]">
          <nav
            aria-label="System settings path"
            className="flex items-center gap-1.5 text-xs text-[#5C6470] flex-wrap"
          >
            <span>Settings</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
            <span>Sound &amp; vibration</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
            <span className="font-medium text-[#111318]">Vibration &amp; haptics</span>
          </nav>

          <div className="mt-2.5 flex items-center justify-between gap-4 flex-wrap">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111318]">
              Sound &amp; vibration
            </h1>

            {activeProfile && (
              <div className="flex items-center gap-2 text-xs text-[#5C6470]">
                <span>Synced from ToneDeck:</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#111318]">
                  <ProfileIcon icon={activeProfile.icon} className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{activeProfile.name}</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Section 1: System Sound Profile (Ring / Vibrate / Silent) */}
        <div className="px-6 py-5 border-b border-[#ECEEF2]">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="font-display text-sm font-semibold text-[#111318]">
              System Sound Profile
            </h2>
            <span className="text-xs font-medium text-[#2563EB]">
              {getSystemRingerModeLabel(ringerMode)} active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {modes.map((mode) => {
              const Icon = mode.icon;
              const isSelected = ringerMode === mode.id;
              return (
                <div
                  key={mode.id}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-[#F0F5FF] border-[#2563EB]'
                      : 'bg-[#F8F9FB] border-[#ECEEF2]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-white text-[#5C6470] border border-[#E4E7EC]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        isSelected ? 'text-[#111318]' : 'text-[#475467]'
                      }`}
                    >
                      {mode.label}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6470] mt-2 leading-relaxed">
                    {mode.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Vibration & haptics -> Ring vibration (0-5 Synced Slider) */}
        <div className="px-6 py-5 border-b border-[#ECEEF2]">
          <div className="mb-1">
            <p className="text-xs font-medium text-[#2563EB]">
              Vibration &amp; haptics
            </p>
            <h2 className="font-display text-base font-semibold text-[#111318] mt-0.5">
              Ring vibration
            </h2>
          </div>

          {activeProfile ? (
            <VolumeSlider
              id="system-ring-vibration"
              channel="vibration"
              label="Ring vibration"
              subtitle={`Matches "${activeProfile.name}" vibration intensity (${
                activeProfile.vibrationIntensity === 0
                  ? 'Off'
                  : `${activeProfile.vibrationIntensity}/${MAX_VIBRATION_LEVEL} · ${getVibrationLabel(
                      activeProfile.vibrationIntensity
                    )}`
              })`}
              value={activeProfile.vibrationIntensity}
              onChange={onUpdateActiveVibration}
            />
          ) : (
            <p className="text-sm text-[#5C6470] py-2">No active profile selected.</p>
          )}
        </div>

        {/* Section 3: Synced System Volumes (Steps of 10) */}
        {activeProfile && (
          <div className="px-6 py-5">
            <h2 className="font-display text-sm font-semibold text-[#111318] mb-4">
              System Volume Levels
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {[
                { label: 'Ring volume', value: activeProfile.ringVolume, icon: Phone },
                {
                  label: 'Notification volume',
                  value: activeProfile.notificationVolume,
                  icon: Bell,
                },
                { label: 'Media volume', value: activeProfile.mediaVolume, icon: Music },
              ].map((vol) => {
                const Icon = vol.icon;
                return (
                  <div key={vol.label} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-[#111318]">
                        <Icon className="w-3.5 h-3.5 text-[#5C6470]" aria-hidden="true" />
                        <span>{vol.label}</span>
                      </span>
                      <span className="font-mono font-medium text-[#5C6470] tabular-nums">
                        {vol.value}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-[width] duration-150"
                        style={{ width: `${vol.value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
