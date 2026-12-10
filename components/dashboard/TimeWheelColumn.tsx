"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";

const TIME_WHEEL_ITEM_HEIGHT = 28;

export const HOUR_VALUES = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, "0")
);
export const MINUTE_VALUES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0")
);

export function TimeWheelColumn({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (value: string) => boolean;
}) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isScrollingRef = useRef(false);
  const selectedIndex = Math.max(0, values.indexOf(value));
  const [wheelSelection, setWheelSelection] = useState({
    value,
    index: selectedIndex,
  });
  const visibleIndex =
    wheelSelection.value === value ? wheelSelection.index : selectedIndex;

  useEffect(() => {
    if (wheelRef.current && !isScrollingRef.current) {
      wheelRef.current.scrollTop = selectedIndex * TIME_WHEEL_ITEM_HEIGHT;
    }
  }, [selectedIndex]);

  useEffect(
    () => () => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    },
    []
  );

  const handleScroll = () => {
    const wheel = wheelRef.current;
    if (!wheel) return;

    isScrollingRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    const nextIndex = Math.min(
      values.length - 1,
      Math.max(0, Math.round(wheel.scrollTop / TIME_WHEEL_ITEM_HEIGHT))
    );
    setWheelSelection({ value, index: nextIndex });
    scrollTimeoutRef.current = setTimeout(() => {
      isScrollingRef.current = false;
      if (!onChange(values[nextIndex])) {
        wheel.scrollTop = selectedIndex * TIME_WHEEL_ITEM_HEIGHT;
        setWheelSelection({ value, index: selectedIndex });
      }
    }, 120);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = Math.min(
      values.length - 1,
      Math.max(0, visibleIndex + direction)
    );
    if (onChange(values[nextIndex])) {
      setWheelSelection({ value, index: nextIndex });
      wheelRef.current?.scrollTo({
        top: nextIndex * TIME_WHEEL_ITEM_HEIGHT,
        behavior: "smooth",
      });
    }
  };

  const handleSelect = (nextIndex: number) => {
    if (onChange(values[nextIndex])) {
      setWheelSelection({ value, index: nextIndex });
      wheelRef.current?.scrollTo({
        top: nextIndex * TIME_WHEEL_ITEM_HEIGHT,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-2">
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
        {label}
      </p>
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1/2 z-10 h-7 -translate-y-1/2 rounded-lg border border-purple-200 bg-white/70"
        />
        <div
          ref={wheelRef}
          role="listbox"
          aria-label={`Choose ${label.toLowerCase()}`}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onScroll={handleScroll}
          className="time-picker-wheel h-[84px] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <div aria-hidden="true" className="h-7" />
          {values.map((option, index) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={visibleIndex === index}
              tabIndex={-1}
              onClick={() => handleSelect(index)}
              className={`relative z-20 flex h-7 w-full snap-center items-center justify-center text-sm font-bold tabular-nums transition-colors ${
                visibleIndex === index ? "text-[#14092A]" : "text-[#94A3B8]"
              }`}
            >
              {option}
            </button>
          ))}
          <div aria-hidden="true" className="h-7" />
        </div>
      </div>
    </div>
  );
}
