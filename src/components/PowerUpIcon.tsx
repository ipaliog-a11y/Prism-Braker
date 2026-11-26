import React from 'react';
import type { PowerUpType } from '../game/types';

interface PowerUpIconProps {
  type: PowerUpType;
  className?: string;
}

/**
 * Custom crisp geometric SVG iconography for each Prism Breaker power-up.
 * Designed to communicate power-up identity visually without verbose labels.
 */
export const PowerUpIcon: React.FC<PowerUpIconProps> = ({ type, className = 'w-4 h-4' }) => {
  switch (type) {
    case 'LASER':
      // Twin upward plasma beams + emitter rails
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M6.5 15V4.5M13.5 15V4.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M4.5 6.5L6.5 3.5L8.5 6.5M11.5 6.5L13.5 3.5L15.5 6.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="3.5" y="15.5" width="13" height="2.4" rx="1.2" fill="currentColor" opacity="0.85" />
        </svg>
      );

    case 'MULTI':
      // Three fanned kinetic orbs splitting outward
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="5.5" r="2.7" fill="currentColor" />
          <circle cx="5.2" cy="13.5" r="2.6" fill="currentColor" opacity="0.9" />
          <circle cx="14.8" cy="13.5" r="2.6" fill="currentColor" opacity="0.9" />
          <path
            d="M10 8.5L6.8 11.2M10 8.5L13.2 11.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      );

    case 'WIDE':
      // Paddle bar expanding outward with twin chevrons
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M5.5 6.5L2 10L5.5 13.5M14.5 6.5L18 10L14.5 13.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="6.5" y="8.2" width="7" height="3.6" rx="1.8" fill="currentColor" />
        </svg>
      );

    case 'PIERCE':
      // Blazing diagonal spearhead piercing a shard
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M16.5 3.5L11.5 15.5L9.5 10.5L4.5 8.5L16.5 3.5Z"
            fill="currentColor"
          />
          <path
            d="M3.5 16.5L7.5 12.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      );

    case 'SHIELD':
      // Protective floor barrier energy shield
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 2.5L16.5 5.2V9.8C16.5 13.7 13.7 16.6 10 17.8C6.3 16.6 3.5 13.7 3.5 9.8V5.2L10 2.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M6.8 10.2L9.1 12.4L13.5 7.8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};
