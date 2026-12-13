import { useEffect, useRef } from 'react';
import { PhoneCall, Smartphone } from 'lucide-react';
import { getThreadContactName, type ComputedPhoneState } from '../data/phoneThreadState';

interface PhoneMessagePanelProps {
  phoneState: ComputedPhoneState;
}

export function PhoneMessagePanel({ phoneState }: PhoneMessagePanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [
    phoneState.messages.length,
    phoneState.isTyping,
    phoneState.notifications.length,
    phoneState.activeThreadId,
  ]);

  if (!phoneState.isPhoneVisible) {
    return null;
  }

  const headerTitle = phoneState.activeCallWith
    ? phoneState.activeCallWith
    : phoneState.activeThreadId
      ? getThreadContactName(phoneState.activeThreadId)
      : 'Notifications';

  return (
    <aside
      aria-label="Phone Messages"
      data-testid="phone-message-panel"
      className="amoy-fade-in w-full lg:w-[320px] shrink-0 rounded-sm border border-[#c6d7ea]/18 bg-[#090d15]/95 shadow-[0_18px_48px_rgba(0,0,0,0.68)] flex flex-col overflow-hidden max-h-[204px] lg:max-h-none lg:h-full"
    >
      {/* Phone Status / Contact Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#c6d7ea]/12 bg-[#0d1320]">
        <div className="flex items-center gap-2 min-w-0">
          {phoneState.activeCallWith ? (
            <PhoneCall className="w-3.5 h-3.5 text-[#93cde2] shrink-0" aria-hidden="true" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 text-[#93cde2] shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs font-medium tracking-[0.08em] uppercase text-[#e4ecf5] truncate">
            {headerTitle}
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#8ea1b7] shrink-0">
          {phoneState.timeLabel}
        </span>
      </div>

      {/* Phone Body */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5"
      >
        {phoneState.activeCallWith ? (
          <div className="my-auto py-4 text-center flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full border border-[#93cde2]/35 bg-[#93cde2]/10 flex items-center justify-center">
              <PhoneCall className="w-4 h-4 text-[#93cde2]" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[#e8eff7]">
              {phoneState.activeCallWith}
            </p>
            <p className="text-xs tracking-[0.14em] uppercase text-[#93cde2]">
              Active Voice Call
            </p>
          </div>
        ) : phoneState.activeThreadId ? (
          <>
            {phoneState.messages.map((msg) => (
              <div
                key={msg.id}
                className={[
                  'flex flex-col max-w-[88%]',
                  msg.isSelf ? 'self-end items-end' : 'self-start items-start',
                ].join(' ')}
              >
                <span className="text-[10px] tracking-[0.08em] uppercase text-[#7f92a8] mb-0.5 px-1">
                  {msg.sender}
                </span>
                <div
                  className={[
                    'rounded-sm px-3 py-2 text-xs sm:text-[13px] leading-relaxed border',
                    msg.isSelf
                      ? 'bg-[#172638] border-[#93cde2]/30 text-[#ebf3fa]'
                      : 'bg-[#101622] border-[#c6d7ea]/14 text-[#d5e0ec]',
                  ].join(' ')}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {phoneState.isTyping && (
              <div className="self-start rounded-sm px-3 py-1.5 bg-[#101622] border border-[#c6d7ea]/14 text-xs tracking-[0.2em] text-[#93cde2]">
                ...
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-2">
            {phoneState.notifications.map((notif) => (
              <div
                key={notif.id}
                className="rounded-sm border border-[#c6d7ea]/14 bg-[#101622] px-3 py-2"
              >
                <p className="text-[10px] tracking-[0.14em] uppercase text-[#93cde2]">
                  {notif.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#d2dde9]">
                  {notif.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
