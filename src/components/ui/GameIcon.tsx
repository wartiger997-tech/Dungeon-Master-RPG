"use client";

import { useId } from "react";

export type IconName =
  | "dragon"
  | "sword"
  | "shield"
  | "staff"
  | "potion"
  | "scroll"
  | "d20"
  | "coin"
  | "skull"
  | "heart"
  | "boot"
  | "target"
  | "spark";

interface Props {
  name: IconName;
  size?: number;
  className?: string;
}

/**
 * Hand-built "3D" SVG assets: layered gradients, rim light, inner shadow and a
 * drop shadow. No external images, no network, crisp at every size.
 */
export default function GameIcon({ name, size = 48, className }: Props) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `${uid}-${n}`;
  const fill = (n: string) => `url(#${id(n)})`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff2c4" />
          <stop offset="42%" stopColor="#e3b45c" />
          <stop offset="100%" stopColor="#8a5a1f" />
        </linearGradient>
        <linearGradient id={id("steel")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#c3ccdd" />
          <stop offset="100%" stopColor="#4b5568" />
        </linearGradient>
        <linearGradient id={id("gem")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e6dcff" />
          <stop offset="45%" stopColor="#9b86ff" />
          <stop offset="100%" stopColor="#3f2f8f" />
        </linearGradient>
        <linearGradient id={id("blood")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff9b8f" />
          <stop offset="55%" stopColor="#c24543" />
          <stop offset="100%" stopColor="#5a1717" />
        </linearGradient>
        <linearGradient id={id("wood")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d3a468" />
          <stop offset="55%" stopColor="#8a5a2f" />
          <stop offset="100%" stopColor="#3a2210" />
        </linearGradient>
        <linearGradient id={id("parch")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6dd" />
          <stop offset="55%" stopColor="#e6cfa0" />
          <stop offset="100%" stopColor="#9a7947" />
        </linearGradient>
        <radialGradient id={id("glow")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#b9a7ff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#6d5bd0" stopOpacity="0" />
        </radialGradient>
        <filter id={id("shadow")} x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#000" floodOpacity="0.55" />
        </filter>
        <filter id={id("soft")} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      <g filter={fill("shadow")}>
        {name === "sword" && (
          <>
            <polygon
              points="32,3 38,12 36,40 32,47 28,40 26,12"
              fill={fill("steel")}
              stroke="#2a2f3a"
              strokeWidth="1.4"
            />
            <path d="M32 7 L32 40" stroke="#fff" strokeOpacity="0.65" strokeWidth="1.2" />
            <rect x="19" y="40" width="26" height="5.5" rx="2.4" fill={fill("gold")} stroke="#5a3a10" strokeWidth="1" />
            <rect x="29.6" y="45" width="4.8" height="12" rx="1.6" fill={fill("wood")} />
            <circle cx="32" cy="58.5" r="4.2" fill={fill("gem")} stroke="#2a1f4a" strokeWidth="1" />
            <circle cx="30.8" cy="57.2" r="1.2" fill="#fff" fillOpacity="0.8" />
          </>
        )}

        {name === "shield" && (
          <>
            <path
              d="M32 3.5 L57 12 V30 C57 46.5 45 56.5 32 60.5 C19 56.5 7 46.5 7 30 V12 Z"
              fill={fill("gold")}
              stroke="#5a3a10"
              strokeWidth="1.4"
            />
            <path
              d="M32 8.5 L52 15.2 V30 C52 43 42.5 51.5 32 55 C21.5 51.5 12 43 12 30 V15.2 Z"
              fill="#172554"
              stroke="#0b1226"
              strokeWidth="1.2"
            />
            <path d="M34.5 16 L24 34 H31 L28.5 47 L40 28 H33 Z" fill={fill("gem")} stroke="#2a1f4a" strokeWidth="1" />
            <path d="M32 10 L50 16" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.4" />
          </>
        )}

        {name === "staff" && (
          <>
            <path d="M30 20 L34 20 L38 58 L26 58 Z" fill={fill("wood")} stroke="#2a1808" strokeWidth="1.2" />
            <path d="M28 30 L36 30 M27 42 L37 42" stroke="#3a2210" strokeWidth="1.4" strokeOpacity="0.7" />
            <circle cx="32" cy="16" r="15" fill={fill("glow")} filter={fill("soft")} />
            <circle cx="32" cy="16" r="9.5" fill={fill("gem")} stroke="#2a1f4a" strokeWidth="1.4" />
            <path d="M32 8.5 L34.8 14 L40 16 L34.8 18 L32 23.5 L29.2 18 L24 16 L29.2 14 Z" fill="#fff" fillOpacity="0.85" />
            <path d="M18 10 L20 14 L24 16 L20 18 L18 22 L16 18 L12 16 L16 14 Z" fill="#e6dcff" fillOpacity="0.8" />
          </>
        )}

        {name === "potion" && (
          <>
            <path
              d="M26 6 H38 V16 L45 27 V52 C45 56 42 58 38 58 H26 C22 58 19 56 19 52 V27 L26 16 Z"
              fill="#cfe3ff"
              fillOpacity="0.22"
              stroke="#cfe3ff"
              strokeOpacity="0.65"
              strokeWidth="1.6"
            />
            <path
              d="M22 34 H42 V51 C42 54.5 40 56 37 56 H27 C24 56 22 54.5 22 51 Z"
              fill={fill("blood")}
              stroke="#5a1717"
              strokeWidth="1"
            />
            <rect x="24.5" y="3" width="15" height="6" rx="2" fill={fill("wood")} stroke="#2a1808" strokeWidth="1" />
            <circle cx="29" cy="42" r="2.2" fill="#ffd9d3" fillOpacity="0.75" />
            <circle cx="36" cy="47" r="1.4" fill="#ffd9d3" fillOpacity="0.6" />
            <path d="M27 20 L27 30" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}

        {name === "scroll" && (
          <>
            <rect x="12" y="10" width="40" height="44" rx="4" fill={fill("parch")} stroke="#6b4e26" strokeWidth="1.3" />
            <rect x="9" y="7" width="46" height="9" rx="4.5" fill={fill("gold")} stroke="#5a3a10" strokeWidth="1.1" />
            <rect x="9" y="48" width="46" height="9" rx="4.5" fill={fill("gold")} stroke="#5a3a10" strokeWidth="1.1" />
            <path d="M19 24 H45 M19 31 H45 M19 38 H38" stroke="#8a6a3a" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.75" />
            <circle cx="45" cy="38" r="3.4" fill={fill("blood")} stroke="#5a1717" strokeWidth="0.8" />
          </>
        )}

        {name === "d20" && (
          <>
            <polygon points="32,3 56,18 56,46 32,61 8,46 8,18" fill={fill("gem")} stroke="#2a1f4a" strokeWidth="1.6" />
            <polygon points="32,3 56,18 32,26 8,18" fill="#c9bcff" fillOpacity="0.55" />
            <polygon points="8,18 32,26 32,61 8,46" fill="#5b49b8" fillOpacity="0.55" />
            <polygon points="56,18 56,46 32,61 32,26" fill="#2f2568" fillOpacity="0.55" />
            <path d="M32 3 V26 M8 18 L32 26 L56 18 M32 26 V61 M8 46 L32 26 L56 46" stroke="#e6dcff" strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M32 3 L56 18 L32 26 Z" fill="#fff" fillOpacity="0.25" />
            <text x="32" y="42" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fillOpacity="0.9" fontFamily="Georgia, serif">20</text>
          </>
        )}

        {name === "coin" && (
          <>
            <circle cx="32" cy="32" r="25" fill={fill("gold")} stroke="#5a3a10" strokeWidth="1.6" />
            <circle cx="32" cy="32" r="19" fill="none" stroke="#7a4a12" strokeWidth="1.4" strokeOpacity="0.7" />
            <path d="M32 17 L36 27 L47 28 L38.5 35 L41.5 46 L32 39.5 L22.5 46 L25.5 35 L17 28 L28 27 Z" fill="#7a4a12" fillOpacity="0.65" />
            <path d="M18 18 A20 20 0 0 1 38 12" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {name === "skull" && (
          <>
            <path
              d="M32 6 C48 6 56 17 56 30 C56 39 51 44 45 47 V54 C45 57 42 58 38 58 H26 C22 58 19 57 19 54 V47 C13 44 8 39 8 30 C8 17 16 6 32 6 Z"
              fill="#e8e2d0"
              stroke="#5f5779"
              strokeWidth="1.5"
            />
            <ellipse cx="23" cy="30" rx="6.5" ry="7.5" fill="#1a1424" />
            <ellipse cx="41" cy="30" rx="6.5" ry="7.5" fill="#1a1424" />
            <path d="M32 36 L28 44 H36 Z" fill="#1a1424" />
            <path d="M25 50 V56 M32 50 V57 M39 50 V56" stroke="#5f5779" strokeWidth="2" strokeLinecap="round" />
            <path d="M18 16 A20 20 0 0 1 40 10" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {name === "heart" && (
          <>
            <path
              d="M32 56 C20 47 8 37 8 24 C8 14 16 8 24 8 C28 8 31 10 32 13 C33 10 36 8 40 8 C48 8 56 14 56 24 C56 37 44 47 32 56 Z"
              fill={fill("blood")}
              stroke="#5a1717"
              strokeWidth="1.5"
            />
            <path d="M18 20 C20 14 26 12 30 14" stroke="#ffd9d3" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {name === "boot" && (
          <>
            <path
              d="M20 8 H34 V34 C34 38 37 40 42 41 L52 44 C56 45 57 48 56 52 C55 56 52 58 47 58 H20 C16 58 14 56 14 52 V14 C14 10 16 8 20 8 Z"
              fill={fill("wood")}
              stroke="#2a1808"
              strokeWidth="1.5"
            />
            <path d="M14 48 H56 V53 C56 56 53 58 49 58 H20 C16 58 14 56 14 53 Z" fill="#2a1808" fillOpacity="0.65" />
            <path d="M20 16 H34 M20 23 H34 M20 30 H34" stroke="#3a2210" strokeWidth="1.6" strokeOpacity="0.65" />
            <path d="M18 12 H30" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}

        {name === "target" && (
          <>
            <circle cx="32" cy="32" r="25" fill="#1b1730" stroke={fill("gold")} strokeWidth="3" />
            <circle cx="32" cy="32" r="16" fill="none" stroke={fill("blood")} strokeWidth="3" />
            <circle cx="32" cy="32" r="6" fill={fill("blood")} stroke="#5a1717" strokeWidth="1" />
            <path d="M32 4 V16 M32 48 V60 M4 32 H16 M48 32 H60" stroke={fill("gold")} strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {name === "spark" && (
          <>
            <path
              d="M32 3 L37 25 L59 32 L37 39 L32 61 L27 39 L5 32 L27 25 Z"
              fill={fill("gold")}
              stroke="#5a3a10"
              strokeWidth="1.2"
            />
            <path d="M32 12 L34.5 27 L49 32 L34.5 37 L32 52 L29.5 37 L15 32 L29.5 27 Z" fill="#fff" fillOpacity="0.55" />
          </>
        )}

        {name === "dragon" && (
          <>
            <path
              d="M12 46 C7 33 14 16 30 10 C40 6 52 10 56 20 L45 22 L52 29 L41 31 C43 41 35 51 23 55 L25 45 Z"
              fill={fill("gem")}
              stroke="#2a1f4a"
              strokeWidth="1.6"
            />
            <path d="M30 10 L27 2 L36 8 M45 12 L50 4 L50 15" fill={fill("gold")} stroke="#5a3a10" strokeWidth="1" />
            <path d="M12 46 L4 40 L10 52 L18 54 Z" fill={fill("gold")} stroke="#5a3a10" strokeWidth="1" />
            <ellipse cx="38" cy="22" rx="3.2" ry="2.4" fill="#0b0714" />
            <circle cx="39" cy="21.4" r="1" fill="#fff" />
            <path d="M44 30 C48 32 50 36 48 40" stroke="#2a1f4a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M20 18 C26 12 34 10 42 12" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  );
}