import React from 'react';
import {
  BellRing,
  Briefcase,
  Car,
  Dumbbell,
  Film,
  Gamepad2,
  Headphones,
  Home,
  Moon,
  Sun,
  Vibrate,
  Volume,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_PROFILE_ICON, ProfileIconId } from '../types/profile';

interface ProfileIconProps {
  icon?: ProfileIconId;
  className?: string;
}

export const ProfileIcon: React.FC<ProfileIconProps> = ({
  icon = DEFAULT_PROFILE_ICON,
  className = 'w-5 h-5',
}) => {
  switch (icon) {
    case 'volume-mute':
      return <VolumeX className={className} aria-hidden="true" />;
    case 'volume-low':
      return <Volume className={className} aria-hidden="true" />;
    case 'volume-medium':
      return <Volume1 className={className} aria-hidden="true" />;
    case 'volume-high':
      return <Volume2 className={className} aria-hidden="true" />;
    case 'vibrate':
      return <Vibrate className={className} aria-hidden="true" />;
    case 'bell':
      return <BellRing className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'headphones':
      return <Headphones className={className} aria-hidden="true" />;
    case 'car':
      return <Car className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'dumbbell':
      return <Dumbbell className={className} aria-hidden="true" />;
    case 'film':
      return <Film className={className} aria-hidden="true" />;
    case 'gamepad':
      return <Gamepad2 className={className} aria-hidden="true" />;
    default:
      return <Volume1 className={className} aria-hidden="true" />;
  }
};
