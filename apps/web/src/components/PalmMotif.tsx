interface PalmCornerAccentProps {
  position?: 'top-right' | 'bottom-right' | 'bottom-left' | 'top-left';
  tone?: 'emerald' | 'gold' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const POSITION_CLASSES: Record<NonNullable<PalmCornerAccentProps['position']>, string> = {
  'top-right': 'top-0 right-0',
  'bottom-right': 'right-0 bottom-0',
  'bottom-left': 'bottom-0 left-0 -scale-x-100',
  'top-left': 'top-0 left-0 -scale-x-100',
};

const SIZE_CLASSES: Record<NonNullable<PalmCornerAccentProps['size']>, string> = {
  sm: 'h-36 w-36 sm:h-44 sm:w-44',
  md: 'h-48 w-48 sm:h-64 sm:w-64',
  lg: 'h-56 w-56 sm:h-72 sm:w-72 lg:h-80 lg:w-80',
};

const TONE_CLASSES: Record<NonNullable<PalmCornerAccentProps['tone']>, string> = {
  emerald: 'text-brand-leaf/14',
  gold: 'text-brand-accent/22',
  light: 'text-brand-gold-soft/16',
};

/**
 * Họa tiết cây dừa & tàu lá dừa cách điệu (bản sắc Xứ Dừa Hưng Phú),
 * đung đưa nhẹ theo gió bằng CSS thuần (GPU-composited, tự tắt với prefers-reduced-motion).
 */
export function PalmCornerAccent({
  position = 'bottom-right',
  tone = 'emerald',
  size = 'md',
  className = '',
}: PalmCornerAccentProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute overflow-hidden select-none ${POSITION_CLASSES[position]} ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`}
    >
      <svg
        viewBox="0 0 280 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        {/* Thân dừa uốn cong mềm mại */}
        <path
          d="M238 280 C226 232 214 190 198 148 C189 124 182 108 176 96"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M231 278 C219 234 208 192 192 150"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray="4 9"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Tán lá dừa chính đung đưa theo gió */}
        <g className="hp-palm-sway">
          {/* Tàu lá vươn sang trái trên */}
          <path
            d="M176 96 C140 62 94 52 44 64 C84 68 122 80 162 104"
            fill="currentColor"
          />
          <path
            d="M175 96 C132 76 82 80 30 108 C78 96 122 96 168 106"
            fill="currentColor"
            opacity="0.88"
          />
          {/* Tàu lá rủ sang trái dưới */}
          <path
            d="M174 100 C138 106 102 128 72 164 C106 138 138 120 172 110"
            fill="currentColor"
            opacity="0.78"
          />
          {/* Tàu lá vươn cao lên đỉnh */}
          <path
            d="M178 94 C166 56 146 28 116 12 C142 36 156 62 168 94"
            fill="currentColor"
            opacity="0.9"
          />
          <path
            d="M180 94 C188 54 206 28 238 16 C214 40 198 64 186 96"
            fill="currentColor"
            opacity="0.82"
          />
          {/* Tàu lá vươn sang phải */}
          <path
            d="M182 97 C216 74 248 70 278 82 C246 84 216 92 184 106"
            fill="currentColor"
            opacity="0.85"
          />
          <path
            d="M182 102 C218 102 248 118 274 148 C244 126 216 114 182 111"
            fill="currentColor"
            opacity="0.72"
          />
          {/* Quả dừa nhỏ tạo điểm nhấn bản sắc */}
          <circle cx="171" cy="107" r="5.5" fill="currentColor" />
          <circle cx="181" cy="109" r="5" fill="currentColor" opacity="0.9" />
          <circle cx="175" cy="114" r="4.5" fill="currentColor" opacity="0.85" />
        </g>

        {/* Tàu lá phụ góc xa tạo chiều sâu */}
        <g className="hp-palm-sway-slow" opacity="0.55">
          <path
            d="M280 184 C248 176 218 184 190 206 C220 194 248 192 280 198"
            fill="currentColor"
          />
          <path
            d="M280 198 C252 204 226 220 206 244 C230 226 254 214 280 210"
            fill="currentColor"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Đường phân cách tinh tế có biểu tượng đôi lá dừa ở giữa.
 */
export function PalmSectionDivider({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`mx-auto flex w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8 ${className}`}
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-brand-accent/45 to-brand-primary/25" />
      <svg
        width="36"
        height="20"
        viewBox="0 0 36 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 text-brand-accent"
      >
        <path
          d="M18 18 C17 12 13 6 4 4 C10 8 14 12 17 18"
          fill="currentColor"
          opacity="0.9"
        />
        <path
          d="M18 18 C19 12 23 6 32 4 C26 8 22 12 19 18"
          fill="currentColor"
          opacity="0.9"
        />
        <path
          d="M18 18 C18 11 18 6 18 2"
          stroke="#123D35"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="18" cy="17" r="2" fill="#123D35" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-brand-accent/45 to-brand-primary/25" />
    </div>
  );
}
