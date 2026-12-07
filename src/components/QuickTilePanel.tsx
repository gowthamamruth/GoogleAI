import React, { useEffect, useRef, useState } from 'react';
import {
  BellOff,
  Bluetooth,
  Check,
  ChevronDown,
  Flashlight,
  GripVertical,
  Lock,
  Unlock,
  Vibrate,
  Wifi,
} from 'lucide-react';
import {
  AudioProfile,
  getSystemRingerMode,
  QuickTileSize,
} from '../types/profile';
import { triggerQuickSwitchVibration } from '../utils/audioPreview';
import { ProfileIcon } from './ProfileIcon';

interface QuickTilePanelProps {
  profiles: AudioProfile[];
  activeProfile: AudioProfile | null;
  tileSize: QuickTileSize;
  isShadeMode?: boolean;
  onSelectProfile: (profileId: string) => void;
  onChangeTileSize: (size: QuickTileSize) => void;
}

const TILE_SIZES: Array<{ id: QuickTileSize; label: string }> = [
  { id: 'tiny', label: 'Tiny' },
  { id: 'compact', label: 'Compact' },
  { id: 'wide', label: 'Wide' },
];

export const QuickTilePanel: React.FC<QuickTilePanelProps> = ({
  profiles,
  activeProfile,
  tileSize,
  isShadeMode = false,
  onSelectProfile,
  onChangeTileSize,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isPhoneLocked, setIsPhoneLocked] = useState(true);
  const [isVibrating, setIsVibrating] = useState(false);
  const [wifiOn, setWifiOn] = useState(true);
  const [bluetoothOn, setBluetoothOn] = useState(true);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const shadeInteractiveRef = useRef<HTMLDivElement>(null);

  const systemRingerMode = activeProfile
    ? getSystemRingerMode(activeProfile)
    : 'ring';

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        shadeInteractiveRef.current &&
        !shadeInteractiveRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [dropdownOpen]);

  const handleSelectFromDropdown = (profile: AudioProfile) => {
    onSelectProfile(profile.id);
    setDropdownOpen(false);

    // Trigger haptic vibration + visual buzz on profile switch
    triggerQuickSwitchVibration(profile.vibrationIntensity);
    setIsVibrating(true);
    window.setTimeout(() => setIsVibrating(false), 300);
  };

  const handleCycleTileSize = (e: React.MouseEvent) => {
    e.stopPropagation();
    const order: QuickTileSize[] = ['wide', 'compact', 'tiny'];
    const nextIdx = (order.indexOf(tileSize) + 1) % order.length;
    onChangeTileSize(order[nextIdx]);
  };

  const now = new Date();
  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const renderAudioProfileTile = () => {
    if (tileSize === 'tiny') {
      // Tiny shape: shows ONLY the currently selected profile's icon
      return (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            aria-label={
              activeProfile
                ? `Audio Profile: ${activeProfile.name}. Tap to switch`
                : 'Audio Profile. Tap to switch'
            }
            title={activeProfile ? activeProfile.name : 'Audio Profile'}
            className="w-16 h-16 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.97] text-white flex items-center justify-center transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#181B20]"
          >
            <span className={isVibrating ? 'animate-haptic inline-flex' : 'inline-flex'}>
              <ProfileIcon icon={activeProfile?.icon} className="w-6 h-6" />
            </span>
          </button>
        </div>
      );
    }

    if (tileSize === 'compact') {
      return (
        <div className="relative flex items-stretch col-span-1">
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            className="w-full min-h-[64px] pl-3.5 pr-8 py-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white flex items-center gap-2.5 transition-all cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#181B20]"
          >
            <span
              className={`w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0 ${
                isVibrating ? 'animate-haptic' : ''
              }`}
            >
              <ProfileIcon icon={activeProfile?.icon} className="w-[18px] h-[18px]" />
            </span>
            <span className="font-display text-xs font-semibold text-white truncate">
              {activeProfile ? activeProfile.name : 'Profile'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCycleTileSize}
            aria-label="Resize Audio Profile tile"
            title="Resize tile"
            className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-10 rounded-lg flex items-center justify-center text-blue-100/80 hover:text-white hover:bg-white/15 transition-colors cursor-ew-resize"
          >
            <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      );
    }

    // Wide (default) shape
    return (
      <div className="relative flex items-stretch col-span-2">
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-expanded={dropdownOpen}
          aria-haspopup="listbox"
          className="w-full min-h-[72px] pl-4 pr-11 py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white flex items-center justify-between gap-3 transition-all cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#181B20]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0 ${
                isVibrating ? 'animate-haptic' : ''
              }`}
            >
              <ProfileIcon icon={activeProfile?.icon} className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-blue-100 font-medium leading-tight">
                Audio Profile
              </div>
              <div className="font-display text-[15px] font-semibold text-white truncate mt-0.5">
                {activeProfile ? activeProfile.name : 'No Profile'}
              </div>
            </div>
          </div>

          <ChevronDown
            className={`w-5 h-5 text-blue-100 shrink-0 transition-transform duration-150 ${
              dropdownOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={handleCycleTileSize}
          aria-label="Resize Audio Profile tile"
          title="Resize tile"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-11 rounded-lg flex items-center justify-center text-blue-100/80 hover:text-white hover:bg-white/15 transition-colors cursor-ew-resize"
        >
          <GripVertical className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  };

  return (
    <div
      className={`rounded-2xl bg-[#181B20] text-white border border-[#2B303B] p-5 ${
        isShadeMode ? 'shadow-2xl max-w-md w-full mx-auto' : ''
      }`}
    >
      {/* Status bar: time, date, system Silent/Vibrate status icons, and Lock toggle */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#A3ABB8] mb-3.5 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono font-medium text-white tabular-nums whitespace-nowrap">
            {formattedTime}
          </span>
          <span aria-hidden="true" className="text-[#4B5563]">·</span>
          <span className="truncate">{formattedDate}</span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* System Status Bar Icons */}
          <div
            className="flex items-center gap-1.5 text-white"
            aria-label="System status icons"
          >
            {systemRingerMode === 'silent' && (
              <span title="Silent mode active">
                <BellOff className="w-3.5 h-3.5 text-white" aria-label="Silent mode" />
              </span>
            )}
            {systemRingerMode === 'vibrate' && (
              <span title="Vibrate mode active">
                <Vibrate className="w-3.5 h-3.5 text-white" aria-label="Vibrate mode" />
              </span>
            )}
            {bluetoothOn && (
              <Bluetooth className="w-3.5 h-3.5 text-[#A3ABB8]" aria-hidden="true" />
            )}
            {wifiOn && (
              <Wifi className="w-3.5 h-3.5 text-[#D4D9E2]" aria-hidden="true" />
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsPhoneLocked((prev) => !prev)}
            aria-pressed={isPhoneLocked}
            title={
              isPhoneLocked
                ? 'Phone is locked — quick tiles still work without unlocking'
                : 'Phone is unlocked'
            }
            className="min-h-[32px] px-2.5 rounded-lg bg-[#232831] hover:bg-[#2C323E] text-[#D4D9E2] flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {isPhoneLocked ? (
              <>
                <Lock className="w-3.5 h-3.5 text-[#93C5FD]" aria-hidden="true" />
                <span>Locked</span>
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5 text-[#A3ABB8]" aria-hidden="true" />
                <span>Unlocked</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tile Resize Control Row */}
      <div className="flex items-center justify-between gap-3 mb-4 px-0.5">
        <span className="text-[11px] text-[#8E96A4]">Tile size</span>
        <div
          role="group"
          aria-label="Quick tile size"
          className="flex items-center gap-1 p-0.5 rounded-lg bg-[#22262E]"
        >
          {TILE_SIZES.map((option) => {
            const active = tileSize === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChangeTileSize(option.id)}
                aria-pressed={active}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#343B48] text-white'
                    : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Settings Tiles Grid (dropdown anchored here for full width in all tile sizes) */}
      <div ref={shadeInteractiveRef} className="relative">
        {tileSize === 'tiny' ? (
          <div className="space-y-3">
            {/* Row with Tiny icon-only Audio Profile tile + companion toggles */}
            <div className="flex items-center gap-3">
              {renderAudioProfileTile()}

              <button
                type="button"
                onClick={() => setWifiOn((v) => !v)}
                aria-pressed={wifiOn}
                className={`flex-1 h-16 px-3.5 rounded-2xl flex items-center gap-3 transition-colors cursor-pointer text-left ${
                  wifiOn
                    ? 'bg-[#2B313D] text-white hover:bg-[#333A48]'
                    : 'bg-[#20242B] text-[#8E96A4] hover:bg-[#262B34]'
                }`}
              >
                <Wifi className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Wi-Fi</div>
                  <div className="text-[11px] text-[#9BA3B0] truncate">
                    {wifiOn ? 'Connected' : 'Off'}
                  </div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setBluetoothOn((v) => !v)}
                aria-pressed={bluetoothOn}
                className={`min-h-[64px] px-3.5 py-3 rounded-2xl flex items-center gap-3 transition-colors cursor-pointer text-left ${
                  bluetoothOn
                    ? 'bg-[#2B313D] text-white hover:bg-[#333A48]'
                    : 'bg-[#20242B] text-[#8E96A4] hover:bg-[#262B34]'
                }`}
              >
                <Bluetooth className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Bluetooth</div>
                  <div className="text-[11px] text-[#9BA3B0] truncate">
                    {bluetoothOn ? 'On' : 'Off'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFlashlightOn((v) => !v)}
                aria-pressed={flashlightOn}
                className={`min-h-[64px] px-3.5 py-3 rounded-2xl flex items-center gap-3 transition-colors cursor-pointer text-left ${
                  flashlightOn
                    ? 'bg-[#2B313D] text-white hover:bg-[#333A48]'
                    : 'bg-[#20242B] text-[#8E96A4] hover:bg-[#262B34]'
                }`}
              >
                <Flashlight className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Flashlight</div>
                  <div className="text-[11px] text-[#9BA3B0] truncate">
                    {flashlightOn ? 'On' : 'Off'}
                  </div>
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {renderAudioProfileTile()}

            <button
              type="button"
              onClick={() => setWifiOn((v) => !v)}
              aria-pressed={wifiOn}
              className={`min-h-[64px] px-3.5 py-3 rounded-2xl flex items-center gap-3 transition-colors cursor-pointer text-left ${
                wifiOn
                  ? 'bg-[#2B313D] text-white hover:bg-[#333A48]'
                  : 'bg-[#20242B] text-[#8E96A4] hover:bg-[#262B34]'
              }`}
            >
              <Wifi className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">Wi-Fi</div>
                <div className="text-[11px] text-[#9BA3B0] truncate">
                  {wifiOn ? 'Connected' : 'Off'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setBluetoothOn((v) => !v)}
              aria-pressed={bluetoothOn}
              className={`min-h-[64px] px-3.5 py-3 rounded-2xl flex items-center gap-3 transition-colors cursor-pointer text-left ${
                bluetoothOn
                  ? 'bg-[#2B313D] text-white hover:bg-[#333A48]'
                  : 'bg-[#20242B] text-[#8E96A4] hover:bg-[#262B34]'
              }`}
            >
              <Bluetooth className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">Bluetooth</div>
                <div className="text-[11px] text-[#9BA3B0] truncate">
                  {bluetoothOn ? 'On' : 'Off'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFlashlightOn((v) => !v)}
              aria-pressed={flashlightOn}
              className={`${
                tileSize === 'compact' ? 'col-span-1' : 'col-span-2'
              } min-h-[64px] px-3.5 py-3 rounded-2xl flex items-center gap-3 transition-colors cursor-pointer text-left ${
                flashlightOn
                  ? 'bg-[#2B313D] text-white hover:bg-[#333A48]'
                  : 'bg-[#20242B] text-[#8E96A4] hover:bg-[#262B34]'
              }`}
            >
              <Flashlight className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">Flashlight</div>
                <div className="text-[11px] text-[#9BA3B0] truncate">
                  {flashlightOn ? 'On' : 'Off'}
                </div>
              </div>
            </button>
          </div>
        )}

        {/* Simple Profile Selection Dropdown Popup (Always full shade width) */}
        {dropdownOpen && (
          <div
            role="listbox"
            aria-label="Select audio profile"
            className="absolute left-0 right-0 top-[76px] z-40 rounded-2xl bg-[#22262E] border border-[#343B48] shadow-2xl overflow-hidden"
          >
            <div className="max-h-64 overflow-y-auto divide-y divide-[#2C313C]">
              {profiles.map((profile) => {
                const selected = activeProfile?.id === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelectFromDropdown(profile)}
                    className={`w-full min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#2563EB]/20 text-white'
                        : 'text-[#E5E7EB] hover:bg-[#2B303A]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#2E3440] text-[#CBD2DC]'
                        }`}
                      >
                        <ProfileIcon icon={profile.icon} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-semibold truncate">
                        {profile.name}
                      </span>
                    </div>
                    {selected && (
                      <Check
                        className="w-4 h-4 text-[#60A5FA] shrink-0"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Concise helper caption */}
      <p className="mt-4 px-0.5 text-xs text-[#8E96A4] leading-relaxed">
        {isPhoneLocked
          ? 'Lock screen active — switch profiles, Wi-Fi, or Bluetooth directly without unlocking.'
          : 'Tap the Audio Profile tile to switch profiles with haptic feedback.'}
      </p>
    </div>
  );
};
