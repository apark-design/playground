"use client";
import React from "react";

const ICONS: Record<string, string> = {
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12l4 4 10-10",
  sparkle: "M12 3l1.9 4.7L19 9.6l-4.3 2.6L13.5 17 12 12.5 10.5 17l-1.2-4.8L5 9.6l5.1-1.9L12 3z",
  edit: "M4 20h4l10-10-4-4L4 16v4zM14 6l4 4",
  trash: "M4 7h16M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M6 7l1 13a2 2 0 002 2h6a2 2 0 002-2l1-13M10 11v7M14 11v7",
  copy: "M8 8V5a2 2 0 012-2h9a2 2 0 012 2v9a2 2 0 01-2 2h-3M5 8h9a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a2 2 0 012-2z",
  description: "M7 4h7l4 4v12a1 1 0 01-1 1H7a1 1 0 01-1-1V5a1 1 0 011-1zM14 4v4h4M9 12h6M9 16h6",
  rules: "M4 6h16M4 12h10M4 18h16M17 10l3 3-3 3",
  code_tag: "M8 9l-4 3 4 3M16 9l4 3-4 3M14 5l-4 14",
  help: "M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 100-20 10 10 0 000 20z",
  chevron_right: "M9 6l6 6-6 6",
  chevron_down: "M6 9l6 6 6-6",
  bolt: "M13 2L4 14h7l-2 8 9-12h-7l2-8z",
  circle_x: "M12 22a10 10 0 100-20 10 10 0 000 20zM9 9l6 6M15 9l-6 6",
  flag: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7",
  history: "M12 8v4l3 3M3.05 11a9 9 0 100 2M3 4v5h5",
};

interface IconProps {
  name: string;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
  strokeWidth?: number;
  className?: string;
}

export const Icon: React.FC<IconProps> = ({
  name, size = 18, color, style, strokeWidth = 1.75, className,
}) => {
  const d = ICONS[name];
  if (!d) return null;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color || "currentColor"}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, ...style }}
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
};
