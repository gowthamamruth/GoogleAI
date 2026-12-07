import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  BellOff,
  Music,
  Phone,
  Play,
  Plus,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileIcon } from './components/ProfileIcon';
import { ProfileListItem } from './components/ProfileListItem';
import { ProfileModal } from './components/ProfileModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { QuickTilePanel } from './components/QuickTilePanel';
import { SystemSettingsPanel } from './components/SystemSettingsPanel';
import {
  deleteProfileFromStorage,
  loadAppStateFromStorage,
  loadQuickTileSizePreference,
  saveActiveProfileIdPreference,
  saveProfilesOrderInStorage,
  saveQuickTileSizePreference,
  upsertProfileInStorage,
} from './storage/profileStorage';
import {
  AudioChannel,
  AudioProfile,
  getProfileAcousticSummary,
  getSystemRingerMode,
  getSystemRingerModeLabel,
  getVibrationLabel,
  MAX_VIBRATION_LEVEL,
  ProfileFormData,
  QuickTileSize,
} from './types/profile';
import { previewAudioChannel } from './utils/audioPreview';

type ViewMode = 'main' | 'shade' | 'settings';

export default function App() {
  const [profiles, setProfiles] = useState<AudioProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<ViewMode>('main');
  const [quickTileSize, setQuickTileSize] = useState<QuickTileSize>(() =>
    loadQuickTileSizePreference()
  );

  const [isReordering, setIsReordering] = useState<boolean>(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingProfile, setEditingProfile] = useState<AudioProfile | null>(null);
  const [buzzingActiveVib, setBuzzingActiveVib] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Populate profiles from local IndexedDB & preferences upon launch
  useEffect(() => {
    let isMounted = true;
    loadAppStateFromStorage()
      .then((state) => {
        if (!isMounted) return;
        setProfiles(state.profiles);
        setActiveProfileId(state.activeProfileId);
        setIsLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null,
    [profiles, activeProfileId]
  );

  const activeSystemMode = activeProfile
    ? getSystemRingerMode(activeProfile)
    : 'ring';

  const handleSelectProfile = (profileId: string) => {
    const target = profiles.find((p) => p.id === profileId);
    if (!target) return;
    setActiveProfileId(profileId);
    saveActiveProfileIdPreference(profileId);

    const mode = getSystemRingerMode(target);
    if (mode === 'silent') {
      setToastMessage(`${target.name} · System set to Silent`);
    } else if (mode === 'vibrate') {
      setToastMessage(`${target.name} · System set to Vibrate`);
    } else {
      setToastMessage(`Active profile: ${target.name}`);
    }
  };

  const handleChangeTileSize = (size: QuickTileSize) => {
    setQuickTileSize(size);
    saveQuickTileSizePreference(size);
  };

  const handleOpenCreateModal = () => {
    setEditingProfile(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (profile: AudioProfile) => {
    setEditingProfile(profile);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProfile(null);
  };

  const handleSaveProfile = async (data: ProfileFormData, existingId?: string) => {
    const now = Date.now();

    if (existingId) {
      const existing = profiles.find((p) => p.id === existingId);
      const updatedProfile: AudioProfile = {
        id: existingId,
        ...data,
        order: existing?.order ?? 0,
        updatedAt: now,
      };
      const nextProfiles = profiles.map((p) =>
        p.id === existingId ? updatedProfile : p
      );
      setProfiles(nextProfiles);
      await upsertProfileInStorage(updatedProfile, nextProfiles);
      setToastMessage(`Updated "${updatedProfile.name}"`);
    } else {
      const newProfile: AudioProfile = {
        id: `profile-${now}-${Math.random().toString(36).slice(2, 7)}`,
        ...data,
        order: profiles.length,
        updatedAt: now,
      };
      const nextProfiles = [...profiles, newProfile];
      setProfiles(nextProfiles);
      setActiveProfileId(newProfile.id);
      saveActiveProfileIdPreference(newProfile.id);
      await upsertProfileInStorage(newProfile, nextProfiles);
      setToastMessage(`Saved "${newProfile.name}"`);
    }

    handleCloseModal();
    if (viewMode === 'shade') {
      setViewMode('main');
    }
  };

  const handleUpdateActiveVibration = async (level: number) => {
    if (!activeProfile) return;
    const updatedProfile: AudioProfile = {
      ...activeProfile,
      vibrationIntensity: level,
      updatedAt: Date.now(),
    };
    const nextProfiles = profiles.map((p) =>
      p.id === activeProfile.id ? updatedProfile : p
    );
    setProfiles(nextProfiles);
    await upsertProfileInStorage(updatedProfile, nextProfiles);
  };

  const handleDeleteProfile = async (id: string) => {
    if (profiles.length <= 1) return;
    const target = profiles.find((p) => p.id === id);
    const remaining = profiles
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, order: idx }));
    setProfiles(remaining);

    if (activeProfileId === id) {
      const fallbackId = remaining[0]?.id ?? '';
      setActiveProfileId(fallbackId);
      saveActiveProfileIdPreference(fallbackId);
    }

    await deleteProfileFromStorage(id, remaining);
    handleCloseModal();
    if (target) {
      setToastMessage(`Deleted "${target.name}"`);
    }
  };

  const reorderProfilesAt = async (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= profiles.length ||
      toIndex >= profiles.length
    ) {
      return;
    }

    const updated = [...profiles];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    const normalizedOrder = updated.map((profile, idx) => ({
      ...profile,
      order: idx,
    }));

    setProfiles(normalizedOrder);
    await saveProfilesOrderInStorage(normalizedOrder);
  };

  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    void reorderProfilesAt(index, index - 1);
  };

  const handleMoveDown = (index: number) => {
    if (index >= profiles.length - 1) return;
    void reorderProfilesAt(index, index + 1);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (index: number) => {
    if (draggedIndex !== null && draggedIndex !== index) {
      void reorderProfilesAt(draggedIndex, index);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleTestActiveChannel = (channel: AudioChannel, level: number) => {
    previewAudioChannel(channel, level);
    if (channel === 'vibration' && level > 0) {
      setBuzzingActiveVib(true);
      window.setTimeout(() => setBuzzingActiveVib(false), 280);
    }
  };

  const activeChannels = activeProfile
    ? [
        {
          channel: 'ring' as AudioChannel,
          label: 'Ring',
          value: activeProfile.ringVolume,
          percent: activeProfile.ringVolume,
          display: activeProfile.ringVolume === 0 ? 'Muted' : `${activeProfile.ringVolume}%`,
          icon:
            activeProfile.ringVolume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#5C6470]" />
            ) : (
              <Phone className="w-4 h-4 text-[#111318]" />
            ),
        },
        {
          channel: 'vibration' as AudioChannel,
          label: 'Ring Vibration',
          value: activeProfile.vibrationIntensity,
          percent: Math.round(
            (activeProfile.vibrationIntensity / MAX_VIBRATION_LEVEL) * 100
          ),
          display:
            activeProfile.vibrationIntensity === 0
              ? 'Off (0/5)'
              : `${activeProfile.vibrationIntensity}/${MAX_VIBRATION_LEVEL} · ${getVibrationLabel(
                  activeProfile.vibrationIntensity
                )}`,
          icon: (
            <Vibrate
              className={`w-4 h-4 ${
                activeProfile.vibrationIntensity === 0
                  ? 'text-[#5C6470]'
                  : 'text-[#111318]'
              } ${buzzingActiveVib ? 'animate-haptic' : ''}`}
            />
          ),
        },
        {
          channel: 'notification' as AudioChannel,
          label: 'Notification',
          value: activeProfile.notificationVolume,
          percent: activeProfile.notificationVolume,
          display:
            activeProfile.notificationVolume === 0
              ? 'Muted'
              : `${activeProfile.notificationVolume}%`,
          icon:
            activeProfile.notificationVolume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#5C6470]" />
            ) : (
              <Bell className="w-4 h-4 text-[#111318]" />
            ),
        },
        {
          channel: 'media' as AudioChannel,
          label: 'Media',
          value: activeProfile.mediaVolume,
          percent: activeProfile.mediaVolume,
          display:
            activeProfile.mediaVolume === 0 ? 'Muted' : `${activeProfile.mediaVolume}%`,
          icon:
            activeProfile.mediaVolume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#5C6470]" />
            ) : (
              <Music className="w-4 h-4 text-[#111318]" />
            ),
        },
      ]
    : [];

  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F5F7] text-[#111318]">
      {/* Top Bar: Brand — Clean Single-Line Nav — Top-Right '+' Button */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setViewMode('main')}
            className="font-display text-lg font-bold tracking-tight text-[#111318] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md"
          >
            ToneDeck
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary views"
            className="flex items-center gap-4 sm:gap-6 text-sm font-medium overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setViewMode('main')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                viewMode === 'main'
                  ? 'text-[#111318] border-[#2563EB]'
                  : 'text-[#5C6470] border-transparent hover:text-[#111318]'
              }`}
            >
              Profiles
            </button>
            <button
              type="button"
              onClick={() => setViewMode('shade')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                viewMode === 'shade'
                  ? 'text-[#111318] border-[#2563EB]'
                  : 'text-[#5C6470] border-transparent hover:text-[#111318]'
              }`}
            >
              Quick Shade
            </button>
            <button
              type="button"
              onClick={() => setViewMode('settings')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                viewMode === 'settings'
                  ? 'text-[#111318] border-[#2563EB]'
                  : 'text-[#5C6470] border-transparent hover:text-[#111318]'
              }`}
            >
              System Settings
            </button>
          </nav>

          {/* Zone 3: Top-right corner '+' symbol button on main screen */}
          <div className="flex items-center justify-end min-w-[44px] sm:min-w-[128px] shrink-0">
            {viewMode === 'main' && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                aria-label="Create audio profile"
                title="Create audio profile"
                className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.97] text-white flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
              >
                <Plus className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
                <span className="hidden sm:inline text-sm font-semibold pr-1">
                  New Profile
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {viewMode === 'shade' ? (
        <main className="flex-1 bg-[#0F1216] text-white flex flex-col items-center justify-center px-4 py-10">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                System Quick Settings
              </h1>
              <p className="text-sm text-[#9BA3B0]">
                Select the Audio Profile tile below to switch between saved profiles.
              </p>
            </div>

            <QuickTilePanel
              profiles={profiles}
              activeProfile={activeProfile}
              tileSize={quickTileSize}
              isShadeMode
              onSelectProfile={handleSelectProfile}
              onChangeTileSize={handleChangeTileSize}
            />
          </div>
        </main>
      ) : viewMode === 'settings' ? (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <SystemSettingsPanel
            activeProfile={activeProfile}
            onUpdateActiveVibration={handleUpdateActiveVibration}
          />
        </main>
      ) : (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Primary Column: Active Profile Monitor + Horizontal Profile List */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              {/* Active Audio State Card */}
              <section
                aria-labelledby="active-profile-heading"
                className="bg-white rounded-2xl border border-[#E4E7EC] p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#ECEEF2]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {activeProfile && (
                      <div className="w-11 h-11 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                        <ProfileIcon icon={activeProfile.icon} className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#5C6470]">
                        Current Active Profile
                      </p>
                      <div className="flex items-baseline gap-3 mt-0.5 flex-wrap">
                        <h1
                          id="active-profile-heading"
                          className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#111318] truncate"
                        >
                          {isLoading
                            ? 'Loading profiles...'
                            : activeProfile?.name ?? 'No Profile Selected'}
                        </h1>
                        {activeProfile && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] whitespace-nowrap">
                            {activeSystemMode === 'silent' ? (
                              <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : activeSystemMode === 'vibrate' ? (
                              <Vibrate className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : null}
                            <span>
                              {getProfileAcousticSummary(activeProfile)} · System{' '}
                              {getSystemRingerModeLabel(activeSystemMode)}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {activeProfile && (
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(activeProfile)}
                      className="min-h-[44px] px-4 rounded-xl border border-[#E4E7EC] bg-[#F8F9FB] hover:bg-[#EFF2F6] text-xs font-semibold text-[#111318] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      Edit Levels
                    </button>
                  )}
                </div>

                {/* Live 4-channel level meters */}
                {isLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
                    {[1, 2, 3, 4].map((item) => (
                      <div
                        key={item}
                        className="h-24 rounded-xl bg-[#F4F5F7]"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                ) : activeProfile ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-5">
                    {activeChannels.map((item) => (
                      <div key={item.channel} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-medium text-[#111318]">
                            {item.icon}
                            <span>{item.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-medium text-[#5C6470] tabular-nums">
                              {item.display}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleTestActiveChannel(item.channel, item.value)
                              }
                              disabled={item.value === 0}
                              aria-label={`Preview ${item.label}`}
                              title={`Test ${item.label}`}
                              className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[#5C6470] hover:text-[#2563EB] hover:bg-[#EFF6FF] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Play className="w-3 h-3 fill-current" />
                            </button>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#2563EB] transition-[width] duration-200"
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pt-5 text-sm text-[#5C6470]">
                    Use the + button at the top right to create your first audio profile.
                  </p>
                )}

                {/* Link to inspect live synced System Settings */}
                {activeProfile && (
                  <div className="mt-5 pt-4 border-t border-[#ECEEF2] flex items-center justify-between gap-3 text-xs text-[#5C6470]">
                    <span>
                      Ring vibration synced to System Sound &amp; vibration settings
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode('settings')}
                      className="font-medium text-[#2563EB] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      View System Settings
                    </button>
                  </div>
                )}
              </section>

              {/* Saved Profiles Horizontal List */}
              <section aria-labelledby="saved-profiles-heading">
                <div className="flex items-center justify-between gap-4 mb-3 px-1">
                  <div className="flex items-baseline gap-2.5">
                    <h2
                      id="saved-profiles-heading"
                      className="font-display text-base font-semibold text-[#111318]"
                    >
                      Audio Profiles
                    </h2>
                    <span className="text-xs text-[#5C6470] font-mono tabular-nums">
                      {profiles.length}{' '}
                      {profiles.length === 1 ? 'profile' : 'profiles'}
                    </span>
                  </div>

                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setIsReordering((prev) => !prev)}
                      aria-pressed={isReordering}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isReordering
                          ? 'bg-[#111318] text-white'
                          : 'text-[#475467] hover:text-[#111318] hover:bg-[#E8ECF2]'
                      }`}
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isReordering ? 'Done' : 'Rearrange'}</span>
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-[#E4E7EC] overflow-hidden divide-y divide-[#ECEEF2]">
                  {isLoading ? (
                    <div className="p-6 text-sm text-[#5C6470]">
                      Loading saved profiles from local storage...
                    </div>
                  ) : profiles.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <Volume2 className="w-8 h-8 text-[#8E96A4] mx-auto" />
                      <p className="text-sm text-[#5C6470]">
                        No audio profiles saved yet.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenCreateModal}
                        className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                      >
                        Create Profile
                      </button>
                    </div>
                  ) : (
                    profiles.map((profile, index) => (
                      <ProfileListItem
                        key={profile.id}
                        profile={profile}
                        index={index}
                        totalCount={profiles.length}
                        isActive={activeProfile?.id === profile.id}
                        isReordering={isReordering}
                        isDragTarget={dragOverIndex === index}
                        onSelect={handleSelectProfile}
                        onEdit={handleOpenEditModal}
                        onMoveUp={handleMoveUp}
                        onMoveDown={handleMoveDown}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                      />
                    ))
                  )}
                </div>
              </section>
            </div>

            {/* Secondary Column: Live Quick Tile Companion */}
            <aside
              aria-labelledby="quick-tile-heading"
              className="lg:col-span-5 xl:col-span-4 space-y-3 lg:sticky lg:top-20"
            >
              <div className="flex items-baseline justify-between px-1">
                <h2
                  id="quick-tile-heading"
                  className="font-display text-base font-semibold text-[#111318]"
                >
                  Quick Tile Switcher
                </h2>
                <button
                  type="button"
                  onClick={() => setViewMode('shade')}
                  className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Full Shade
                </button>
              </div>

              <QuickTilePanel
                profiles={profiles}
                activeProfile={activeProfile}
                tileSize={quickTileSize}
                onSelectProfile={handleSelectProfile}
                onChangeTileSize={handleChangeTileSize}
              />

              <PWAInstallBanner />
            </aside>
          </div>
        </main>
      )}

      {/* Create / Edit Profile Window */}
      <ProfileModal
        isOpen={isModalOpen}
        editingProfile={editingProfile}
        canDelete={profiles.length > 1}
        onClose={handleCloseModal}
        onSave={handleSaveProfile}
        onDelete={handleDeleteProfile}
      />

      {/* Offline Connectivity Notice */}
      <OfflineIndicator />

      {/* Brief Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111318] text-white text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
