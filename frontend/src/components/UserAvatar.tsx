'use client';

import Image from 'next/image';
import type { User } from '@/lib/types';

interface UserAvatarProps {
  user: User | null;
  size?: number;
  className?: string;
  /** Show a ring around the avatar — useful in the sidebar */
  ring?: boolean;
}

/**
 * Reusable user avatar with a 3-tier fallback chain:
 *  1. Custom avatar_url (Cloudinary)
 *  2. github_avatar (GitHub OAuth profile picture)
 *  3. Letter initial gradient circle
 */
export function UserAvatar({ user, size = 44, className = '', ring = false }: UserAvatarProps) {
  const imageUrl = user?.avatar_url || user?.github_avatar || null;

  // Derive a display letter from name, github username, or email
  const letter = (
    user?.display_name?.[0] ||
    user?.github_username?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  const ringClass = ring ? 'ring-2 ring-primary-main/40 ring-offset-2 ring-offset-zinc-900' : '';
  const sizeStyle = { width: size, height: size, minWidth: size, minHeight: size };

  if (imageUrl) {
    return (
      <div
        style={sizeStyle}
        className={`relative shrink-0 overflow-hidden rounded-full ${ringClass} ${className}`}
      >
        <Image
          src={imageUrl}
          alt={user?.display_name || user?.github_username || 'User avatar'}
          fill
          sizes={`${size}px`}
          className="object-cover"
          priority
        />
      </div>
    );
  }

  // Gradient fallback with letter initial
  return (
    <div
      style={sizeStyle}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-main to-violet-600 shadow-lg shadow-primary-main/20 ${ringClass} ${className}`}
    >
      <span
        style={{ fontSize: size * 0.4 }}
        className="font-bold text-white leading-none select-none"
      >
        {letter}
      </span>
    </div>
  );
}
