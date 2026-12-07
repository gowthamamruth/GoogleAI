import React from 'react';
import { ChevronDown, ChevronUp, GripVertical, Pencil } from 'lucide-react';
import {
  AudioProfile,
  getProfileAcousticSummary,
  MAX_VIBRATION_LEVEL,
} from '../types/profile';
import { ProfileIcon } from './ProfileIcon';

interface ProfileListItemProps {
  profile: AudioProfile;
  index: number;
  totalCount: number;
  isActive: boolean;
  isReordering: boolean;
  isDragTarget: boolean;
  onSelect: (profileId: string) => void;
  onEdit: (profile: AudioProfile) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
}

export const ProfileListItem: React.FC<ProfileListItemProps> = ({
  profile,
  index,
  totalCount,
  isActive,
  isReordering,
  isDragTarget,
  onSelect,
  onEdit,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) => {
  const acousticSummary = getProfileAcousticSummary(profile);
  const vibrationPercent = Math.round(
    (profile.vibrationIntensity / MAX_VIBRATION_LEVEL) * 100
  );

  const channels = [
    { key: 'R', label: 'Ring', value: profile.ringVolume },
    { key: 'V', label: 'Ring Vibration', value: vibrationPercent },
    { key: 'N', label: 'Notif', value: profile.notificationVolume },
    { key: 'M', label: 'Media', value: profile.mediaVolume },
  ];

  return (
    <div
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
      onDragEnd={onDragEnd}
      className={`group flex items-center justify-between gap-3 px-4 sm:px-5 py-4 transition-colors duration-150 ${
        isDragTarget
          ? 'bg-[#E6EEFF] ring-2 ring-inset ring-[#2563EB]'
          : isActive
          ? 'bg-[#F0F5FF]'
          : 'bg-white hover:bg-[#FAFBFD]'
      }`}
    >
      {/* Subtle drag handle affordance */}
      <div
        className="flex items-center justify-center text-[#A0A8B6] group-hover:text-[#5C6470] cursor-grab active:cursor-grabbing shrink-0 -ml-1"
        title="Drag to rearrange"
        aria-hidden="true"
      >
        <GripVertical className="w-4 h-4" />
      </div>

      {/* Full-row clickable activation area */}
      <button
        type="button"
        onClick={() => onSelect(profile.id)}
        aria-pressed={isActive}
        className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
      >
        {/* User-selected custom profile icon */}
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            isActive
              ? 'bg-[#2563EB] text-white'
              : 'bg-[#F4F5F7] text-[#475467] group-hover:bg-[#E9ECF2]'
          }`}
        >
          <ProfileIcon icon={profile.icon} className="w-5 h-5" />
        </div>

        {/* Horizontal profile title and inline unboxed level metrics */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5">
            <span
              className={`font-display text-[15px] font-semibold truncate ${
                isActive ? 'text-[#111318]' : 'text-[#1F242D]'
              }`}
            >
              {profile.name}
            </span>
            {isActive ? (
              <span className="text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0">
                Active · {acousticSummary}
              </span>
            ) : (
              <span className="text-xs text-[#6B7280] whitespace-nowrap shrink-0">
                {acousticSummary}
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center gap-2 text-xs text-[#5C6470] font-mono tabular-nums overflow-x-auto no-scrollbar">
            <span className="whitespace-nowrap">Ring {profile.ringVolume}%</span>
            <span aria-hidden="true" className="text-[#CBD2DC]">·</span>
            <span className="whitespace-nowrap">
              Vib {profile.vibrationIntensity === 0 ? 'Off' : `${profile.vibrationIntensity}/5`}
            </span>
            <span aria-hidden="true" className="text-[#CBD2DC]">·</span>
            <span className="whitespace-nowrap">Notif {profile.notificationVolume}%</span>
            <span aria-hidden="true" className="text-[#CBD2DC]">·</span>
            <span className="whitespace-nowrap">Media {profile.mediaVolume}%</span>
          </div>
        </div>

        {/* Compact horizontal 4-bar acoustic visualizer */}
        {!isReordering && (
          <div
            className="hidden sm:flex items-end gap-1 h-7 px-2 shrink-0"
            aria-hidden="true"
          >
            {channels.map((ch) => (
              <div
                key={ch.key}
                className="w-1.5 h-full rounded-full bg-[#E4E7EC] flex items-end overflow-hidden"
                title={`${ch.label}`}
              >
                <div
                  className={`w-full rounded-full transition-all duration-150 ${
                    isActive ? 'bg-[#2563EB]' : 'bg-[#7A8494]'
                  }`}
                  style={{ height: `${Math.max(ch.value, ch.value > 0 ? 14 : 0)}%` }}
                />
              </div>
            ))}
          </div>
        )}
      </button>

      {/* Right actions: Move Up / Down when rearranging, or Pencil edit button */}
      {isReordering ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMoveUp(index)}
            aria-label={`Move ${profile.name} up`}
            title="Move up"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#374151] hover:bg-[#E8ECF2] disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={index === totalCount - 1}
            onClick={() => onMoveDown(index)}
            aria-label={`Move ${profile.name} down`}
            title="Move down"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#374151] hover:bg-[#E8ECF2] disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(profile);
          }}
          aria-label={`Edit ${profile.name} profile`}
          title={`Edit ${profile.name}`}
          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#5C6470] hover:text-[#111318] hover:bg-[#E8ECF2] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <Pencil className="w-[18px] h-[18px]" />
        </button>
      )}
    </div>
  );
};
