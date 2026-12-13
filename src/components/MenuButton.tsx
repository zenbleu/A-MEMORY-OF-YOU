import type { ButtonHTMLAttributes } from 'react';

interface MenuButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  isPrimary?: boolean;
  onHoverFeedback?: () => void;
}

export function MenuButton({
  label,
  disabled = false,
  isPrimary = false,
  onHoverFeedback,
  onClick,
  onMouseEnter,
  onFocus,
  className = '',
  ...rest
}: MenuButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={(e) => {
        if (disabled) return;
        onClick?.(e);
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          onHoverFeedback?.();
        }
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        if (!disabled) {
          onHoverFeedback?.();
        }
        onFocus?.(e);
      }}
      className={[
        'group relative flex items-center gap-3.5 min-h-[44px] py-2 px-1 text-left',
        'font-display text-[17px] sm:text-[18px] tracking-[0.2em] uppercase',
        'whitespace-nowrap shrink-0 select-none',
        'transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93cde2]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#06080d]',
        disabled
          ? 'text-[#7b8798]/45 cursor-not-allowed'
          : isPrimary
            ? 'text-[#edf3fa] hover:text-white hover:translate-x-1.5 cursor-pointer'
            : 'text-[#bcc8d8] hover:text-[#f2f6fb] hover:translate-x-1.5 cursor-pointer',
        className,
      ].join(' ')}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={[
          'block h-px transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          disabled
            ? 'w-3 bg-[#7b8798]/25'
            : isPrimary
              ? 'w-4 bg-[#93cde2]/70 group-hover:w-7 group-hover:bg-[#93cde2] group-focus-visible:w-7 group-focus-visible:bg-[#93cde2]'
              : 'w-3 bg-[#9fb0c6]/40 group-hover:w-6 group-hover:bg-[#93cde2] group-focus-visible:w-6 group-focus-visible:bg-[#93cde2]',
        ].join(' ')}
      />
      <span className="drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">{label}</span>
    </button>
  );
}
