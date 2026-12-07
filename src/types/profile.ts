export type ProfileIconId =
  | 'volume-mute'
  | 'volume-low'
  | 'volume-medium'
  | 'volume-high'
  | 'vibrate'
  | 'bell'
  | 'briefcase'
  | 'moon'
  | 'sun'
  | 'headphones'
  | 'car'
  | 'home'
  | 'dumbbell'
  | 'film'
  | 'gamepad';

export type QuickTileSize = 'tiny' | 'compact' | 'wide';

export type SystemRingerMode = 'ring' | 'vibrate' | 'silent';

export const MAX_VIBRATION_LEVEL = 5;

export interface ProfileIconOption {
  id: ProfileIconId;
  label: string;
}

export const PROFILE_ICON_OPTIONS: ProfileIconOption[] = [
  { id: 'volume-mute', label: 'Muted' },
  { id: 'volume-low', label: 'Low Volume' },
  { id: 'volume-medium', label: 'Medium Volume' },
  { id: 'volume-high', label: 'High Volume' },
  { id: 'vibrate', label: 'Vibration' },
  { id: 'bell', label: 'Ring Alert' },
  { id: 'briefcase', label: 'Work / Office' },
  { id: 'moon', label: 'Sleep / Night' },
  { id: 'sun', label: 'Outdoor' },
  { id: 'headphones', label: 'Focus / Media' },
  { id: 'car', label: 'Commute / Drive' },
  { id: 'home', label: 'Home' },
  { id: 'dumbbell', label: 'Gym / Workout' },
  { id: 'film', label: 'Cinema' },
  { id: 'gamepad', label: 'Gaming' },
];

export const DEFAULT_PROFILE_ICON: ProfileIconId = 'volume-medium';

export interface AudioProfile {
  id: string;
  name: string;
  icon: ProfileIconId;
  ringVolume: number; // 0..100 in steps of 10
  vibrationIntensity: number; // 0..5 matching System Ring vibration
  notificationVolume: number; // 0..100 in steps of 10
  mediaVolume: number; // 0..100 in steps of 10
  order: number;
  updatedAt: number;
}

export type ProfileFormData = Omit<AudioProfile, 'id' | 'order' | 'updatedAt'>;

export type AudioChannel = 'ring' | 'vibration' | 'notification' | 'media';

export const DEFAULT_PROFILES: AudioProfile[] = [
  {
    id: 'profile-normal',
    name: 'Standard',
    icon: 'volume-medium',
    ringVolume: 80,
    vibrationIntensity: 3,
    notificationVolume: 70,
    mediaVolume: 60,
    order: 0,
    updatedAt: 1733500000000,
  },
  {
    id: 'profile-office',
    name: 'Office Vibrate',
    icon: 'vibrate',
    ringVolume: 0,
    vibrationIntensity: 2,
    notificationVolume: 0,
    mediaVolume: 30,
    order: 1,
    updatedAt: 1733500001000,
  },
  {
    id: 'profile-night',
    name: 'Night Silent',
    icon: 'volume-mute',
    ringVolume: 0,
    vibrationIntensity: 0,
    notificationVolume: 0,
    mediaVolume: 10,
    order: 2,
    updatedAt: 1733500002000,
  },
  {
    id: 'profile-outdoor',
    name: 'Outdoor Loud',
    icon: 'volume-high',
    ringVolume: 100,
    vibrationIntensity: 5,
    notificationVolume: 90,
    mediaVolume: 80,
    order: 3,
    updatedAt: 1733500003000,
  },
];

export const PROFILE_PRESETS: Array<{ label: string; values: Omit<ProfileFormData, 'name'> }> = [
  {
    label: 'Meeting',
    values: {
      icon: 'vibrate',
      ringVolume: 0,
      vibrationIntensity: 2,
      notificationVolume: 0,
      mediaVolume: 0,
    },
  },
  {
    label: 'Commute',
    values: {
      icon: 'car',
      ringVolume: 90,
      vibrationIntensity: 4,
      notificationVolume: 80,
      mediaVolume: 80,
    },
  },
  {
    label: 'Focus',
    values: {
      icon: 'volume-low',
      ringVolume: 20,
      vibrationIntensity: 1,
      notificationVolume: 10,
      mediaVolume: 50,
    },
  },
  {
    label: 'Cinema',
    values: {
      icon: 'volume-mute',
      ringVolume: 0,
      vibrationIntensity: 0,
      notificationVolume: 0,
      mediaVolume: 0,
    },
  },
];

export function snapVolumeToTen(value: number): number {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return Math.round(clamped / 10) * 10;
}

export function normalizeVibrationLevel(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  // Migrate legacy 0-100 scale values into 0-5 Ring vibration scale
  if (value > MAX_VIBRATION_LEVEL) {
    return Math.max(1, Math.min(MAX_VIBRATION_LEVEL, Math.round((value / 100) * MAX_VIBRATION_LEVEL)));
  }
  return Math.max(0, Math.min(MAX_VIBRATION_LEVEL, Math.round(value)));
}

export function normalizeProfileIcon(value: unknown): ProfileIconId {
  if (value === 'volume') return 'volume-high';
  if (value === 'mute') return 'volume-mute';
  if (PROFILE_ICON_OPTIONS.some((opt) => opt.id === value)) {
    return value as ProfileIconId;
  }
  return DEFAULT_PROFILE_ICON;
}

export function getVibrationLabel(level: number): string {
  const normalized = normalizeVibrationLevel(level);
  switch (normalized) {
    case 0:
      return 'Off';
    case 1:
      return 'Light';
    case 2:
      return 'Low';
    case 3:
      return 'Medium';
    case 4:
      return 'Strong';
    case 5:
      return 'Max';
    default:
      return 'Off';
  }
}

export function getSystemRingerMode(
  profile: Pick<AudioProfile, 'ringVolume' | 'notificationVolume' | 'vibrationIntensity'>
): SystemRingerMode {
  if (profile.ringVolume === 0 && profile.notificationVolume === 0) {
    return profile.vibrationIntensity > 0 ? 'vibrate' : 'silent';
  }
  return 'ring';
}

export function getSystemRingerModeLabel(mode: SystemRingerMode): string {
  switch (mode) {
    case 'silent':
      return 'Silent';
    case 'vibrate':
      return 'Vibrate';
    case 'ring':
      return 'Ring';
  }
}

export function getProfileAcousticSummary(profile: AudioProfile): string {
  const mode = getSystemRingerMode(profile);
  if (mode === 'silent') return 'Silent';
  if (mode === 'vibrate') return 'Vibrate';
  if (profile.ringVolume <= 30) return 'Low Volume';
  if (profile.ringVolume >= 80) return 'High Volume';
  return 'Ring';
}
