import React, { useEffect, useRef, useState } from 'react';
import { BellOff, Trash2, Vibrate, Volume2, X } from 'lucide-react';
import {
  AudioProfile,
  DEFAULT_PROFILE_ICON,
  getSystemRingerMode,
  getSystemRingerModeLabel,
  normalizeVibrationLevel,
  PROFILE_ICON_OPTIONS,
  PROFILE_PRESETS,
  ProfileFormData,
  snapVolumeToTen,
} from '../types/profile';
import { ProfileIcon } from './ProfileIcon';
import { VolumeSlider } from './VolumeSlider';

interface ProfileModalProps {
  isOpen: boolean;
  editingProfile: AudioProfile | null;
  canDelete: boolean;
  onClose: () => void;
  onSave: (data: ProfileFormData, existingId?: string) => void;
  onDelete?: (id: string) => void;
}

const DEFAULT_FORM: ProfileFormData = {
  name: '',
  icon: DEFAULT_PROFILE_ICON,
  ringVolume: 80,
  vibrationIntensity: 3,
  notificationVolume: 70,
  mediaVolume: 60,
};

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  editingProfile,
  canDelete,
  onClose,
  onSave,
  onDelete,
}) => {
  const [form, setForm] = useState<ProfileFormData>(DEFAULT_FORM);
  const [error, setError] = useState<string>('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const blurNameInput = () => {
    nameInputRef.current?.blur();
  };

  useEffect(() => {
    if (!isOpen) return;
    if (editingProfile) {
      setForm({
        name: editingProfile.name,
        icon: editingProfile.icon ?? DEFAULT_PROFILE_ICON,
        ringVolume: snapVolumeToTen(editingProfile.ringVolume),
        vibrationIntensity: normalizeVibrationLevel(editingProfile.vibrationIntensity),
        notificationVolume: snapVolumeToTen(editingProfile.notificationVolume),
        mediaVolume: snapVolumeToTen(editingProfile.mediaVolume),
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setError('');
  }, [isOpen, editingProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError('Enter a name for this audio profile.');
      nameInputRef.current?.focus();
      return;
    }
    onSave(
      {
        ...form,
        name: trimmedName,
        ringVolume: snapVolumeToTen(form.ringVolume),
        notificationVolume: snapVolumeToTen(form.notificationVolume),
        mediaVolume: snapVolumeToTen(form.mediaVolume),
        vibrationIntensity: normalizeVibrationLevel(form.vibrationIntensity),
      },
      editingProfile?.id
    );
  };

  const applyPreset = (preset: (typeof PROFILE_PRESETS)[number]) => {
    blurNameInput();
    setForm((prev) => ({
      ...prev,
      name: prev.name.trim() ? prev.name : preset.label,
      ...preset.values,
    }));
    setError('');
  };

  const selectedIconOption = PROFILE_ICON_OPTIONS.find((opt) => opt.id === form.icon);
  const resultingSystemMode = getSystemRingerMode(form);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111318]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#E4E7EC] max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Mobile grab affordance */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#D0D5DD]" />
        </div>

        {/* Window header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E4E7EC]">
          <div>
            <h2
              id="profile-modal-title"
              className="font-display text-lg font-semibold text-[#111318] tracking-tight"
            >
              {editingProfile ? 'Edit Audio Profile' : 'New Audio Profile'}
            </h2>
            <p className="text-xs text-[#5C6470] mt-0.5">
              Choose an icon, set volume steps (0–100) and Ring vibration (0–5).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile window"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#5C6470] hover:text-[#111318] hover:bg-[#F4F5F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto px-6 py-5 space-y-5">
            {/* Profile Name */}
            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-medium text-[#111318] mb-2"
              >
                Profile Name
              </label>
              <input
                ref={nameInputRef}
                id="profile-name"
                type="text"
                maxLength={32}
                placeholder="e.g. Office Quiet, Gym, Sleep"
                value={form.name}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, name: e.target.value }));
                  if (error) setError('');
                }}
                className={`w-full h-11 px-3.5 rounded-xl bg-[#F8F9FB] border text-sm text-[#111318] placeholder:text-[#8E96A4] transition-colors focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2563EB]/20 ${
                  error
                    ? 'border-red-500 focus:border-red-500'
                    : 'border-[#D8DDE6] focus:border-[#2563EB]'
                }`}
              />
              {error && (
                <p className="text-xs text-red-600 mt-1.5" role="alert">
                  {error}
                </p>
              )}

              {/* Quick starting templates */}
              {!editingProfile && (
                <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-[#5C6470] mr-1">Start from:</span>
                  {PROFILE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="px-2.5 py-1 text-xs font-medium text-[#374151] bg-[#F4F5F7] hover:bg-[#E8ECF2] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Profile Icon Picker */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="text-sm font-medium text-[#111318]">
                  Profile Icon
                </span>
                {selectedIconOption && (
                  <span className="text-xs text-[#5C6470]">
                    {selectedIconOption.label}
                  </span>
                )}
              </div>
              <div
                role="radiogroup"
                aria-label="Select profile icon"
                className="grid grid-cols-5 gap-2"
              >
                {PROFILE_ICON_OPTIONS.map((option) => {
                  const isSelected = form.icon === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={option.label}
                      title={option.label}
                      onClick={() => {
                        blurNameInput();
                        setForm((prev) => ({ ...prev, icon: option.id }));
                      }}
                      className={`min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                        isSelected
                          ? 'bg-[#2563EB] text-white shadow-sm'
                          : 'bg-[#F4F5F7] text-[#475467] hover:bg-[#E8ECF2] hover:text-[#111318]'
                      }`}
                    >
                      <ProfileIcon icon={option.id} className="w-5 h-5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live System Mode Preview */}
            <div className="flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] text-xs">
              <span className="text-[#5C6470]">System sound mode</span>
              <span className="flex items-center gap-1.5 font-semibold text-[#111318]">
                {resultingSystemMode === 'silent' ? (
                  <BellOff className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                ) : resultingSystemMode === 'vibrate' ? (
                  <Vibrate className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                )}
                <span>{getSystemRingerModeLabel(resultingSystemMode)}</span>
              </span>
            </div>

            {/* Four Core Audio Sliders */}
            <div
              onPointerDown={blurNameInput}
              className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]"
            >
              <VolumeSlider
                id="slider-ring-volume"
                channel="ring"
                label="Ring Volume"
                value={form.ringVolume}
                onChange={(ringVolume) => setForm((prev) => ({ ...prev, ringVolume }))}
              />
              <VolumeSlider
                id="slider-vibration-intensity"
                channel="vibration"
                label="Vibration Intensity"
                subtitle="Syncs with Settings › Sound & vibration › Ring vibration"
                value={form.vibrationIntensity}
                onChange={(vibrationIntensity) =>
                  setForm((prev) => ({ ...prev, vibrationIntensity }))
                }
              />
              <VolumeSlider
                id="slider-notification-volume"
                channel="notification"
                label="Notification Volume"
                value={form.notificationVolume}
                onChange={(notificationVolume) =>
                  setForm((prev) => ({ ...prev, notificationVolume }))
                }
              />
              <VolumeSlider
                id="slider-media-volume"
                channel="media"
                label="Media Volume"
                value={form.mediaVolume}
                onChange={(mediaVolume) => setForm((prev) => ({ ...prev, mediaVolume }))}
              />
            </div>
          </div>

          {/* Sticky footer actions */}
          <div className="px-6 py-4 bg-[#F8F9FB] border-t border-[#E4E7EC] flex items-center justify-between gap-3">
            {editingProfile && onDelete ? (
              <button
                type="button"
                disabled={!canDelete}
                onClick={() => onDelete(editingProfile.id)}
                title={canDelete ? 'Delete profile' : 'Keep at least one profile'}
                className="min-h-[44px] px-3.5 rounded-xl flex items-center gap-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[#475467] hover:text-[#111318] hover:bg-[#ECEEF2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
              >
                {editingProfile ? 'Save Changes' : 'Save Profile'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
