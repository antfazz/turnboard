import React, { useState } from 'react';
import {
  Sparkles,
  Trash2,
  Dog,
  Utensils,
  Shirt,
  PackageOpen,
  Flower2,
  Brush,
} from 'lucide-react';
import { ChoreIconKey, ChoreTask, FamilyMember } from '../types';

export const CHORE_ICON_OPTIONS: { key: ChoreIconKey; label: string }[] = [
  { key: 'dishwasher', label: 'Dishwasher' },
  { key: 'trash', label: 'Bins & Trash' },
  { key: 'table', label: 'Table & Kitchen' },
  { key: 'pet', label: 'Pet Care' },
  { key: 'laundry', label: 'Laundry' },
  { key: 'tidy', label: 'Tidy Room' },
  { key: 'plants', label: 'Plants' },
  { key: 'broom', label: 'Sweep & Floor' },
];

export const CHORE_COLOR_OPTIONS: {
  key: ChoreTask['color'];
  label: string;
  bgSoft: string;
  text: string;
  border: string;
  button: string;
  bar: string;
}[] = [
  {
    key: 'blue',
    label: 'Cobalt Blue',
    bgSoft: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    button: 'bg-blue-600 hover:bg-blue-700 text-white',
    bar: 'bg-blue-500',
  },
  {
    key: 'emerald',
    label: 'Emerald',
    bgSoft: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    button: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    bar: 'bg-emerald-500',
  },
  {
    key: 'violet',
    label: 'Violet',
    bgSoft: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-200',
    button: 'bg-violet-600 hover:bg-violet-700 text-white',
    bar: 'bg-violet-500',
  },
  {
    key: 'amber',
    label: 'Amber',
    bgSoft: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    button: 'bg-amber-600 hover:bg-amber-700 text-white',
    bar: 'bg-amber-500',
  },
  {
    key: 'rose',
    label: 'Rose',
    bgSoft: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    button: 'bg-rose-600 hover:bg-rose-700 text-white',
    bar: 'bg-rose-500',
  },
  {
    key: 'teal',
    label: 'Teal',
    bgSoft: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    button: 'bg-teal-600 hover:bg-teal-700 text-white',
    bar: 'bg-teal-500',
  },
];

export function getChoreColorTheme(color?: ChoreTask['color']) {
  return CHORE_COLOR_OPTIONS.find((c) => c.key === color) ?? CHORE_COLOR_OPTIONS[0];
}

export const ChoreIcon: React.FC<{ icon: ChoreIconKey; className?: string }> = ({
  icon,
  className = 'w-6 h-6',
}) => {
  switch (icon) {
    case 'dishwasher':
      return <Sparkles className={className} />;
    case 'trash':
      return <Trash2 className={className} />;
    case 'pet':
      return <Dog className={className} />;
    case 'table':
      return <Utensils className={className} />;
    case 'laundry':
      return <Shirt className={className} />;
    case 'tidy':
      return <PackageOpen className={className} />;
    case 'plants':
      return <Flower2 className={className} />;
    case 'broom':
      return <Brush className={className} />;
  }
};

interface MemberAvatarProps {
  member?: FamilyMember | null;
  name?: string;
  photoUrl?: string;
  accentColor?: string;
  sizeClass?: string;
  textSizeClass?: string;
  ring?: boolean;
}

export const MemberAvatar: React.FC<MemberAvatarProps> = ({
  member,
  name,
  photoUrl,
  accentColor,
  sizeClass = 'w-12 h-12',
  textSizeClass = 'text-base',
  ring = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const displayName = member?.name ?? name ?? '?';
  const src = member?.photoDataUrl ?? photoUrl ?? '';
  const color = member?.accentColor ?? accentColor ?? '#2563EB';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const ringStyle = ring
    ? { boxShadow: `0 0 0 3px #ffffff, 0 0 0 5px ${color}` }
    : undefined;

  if (!src || imgError) {
    return (
      <div
        className={`${sizeClass} rounded-full flex items-center justify-center font-bold text-white shrink-0 select-none ${textSizeClass}`}
        style={{ backgroundColor: color, ...ringStyle }}
        aria-label={displayName}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 border-white shrink-0`}
      style={{ backgroundColor: color, ...ringStyle }}
    >
      <img
        src={src}
        alt={`${displayName} portrait`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};
