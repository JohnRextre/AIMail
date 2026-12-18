"use client";

import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface OwnerSelectOption<Value extends string | number> {
  value: Value;
  label: string;
}

interface OwnerSelectProps<Value extends string | number> {
  value: Value;
  options: OwnerSelectOption<Value>[];
  onChange: (value: Value) => void;
  ariaLabel: string;
  prefix?: string;
  containerClassName: string;
  portalOptions?: boolean;
}

export function OwnerSelect<Value extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  prefix,
  containerClassName,
  portalOptions = false,
}: OwnerSelectProps<Value>) {
  const [isOpen, setIsOpen] = useState(false);
  const [portalPosition, setPortalPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionsId = useId();
  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !portalOptions) return;

    const updatePosition = () => {
      const button = buttonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const margin = 12;
      const preferredHeight = 288;
      const bottomNavigationSpace = window.matchMedia("(max-width: 1023px)").matches ? 72 : 0;
      const spaceBelow = window.innerHeight - bottomNavigationSpace - rect.bottom - 8;
      const spaceAbove = rect.top - 8;
      const openAbove = spaceBelow < Math.min(preferredHeight, 240) && spaceAbove > spaceBelow;
      const availableSpace = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(80, Math.min(preferredHeight, availableSpace));
      const width = Math.min(rect.width, window.innerWidth - margin * 2);
      const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
      const top = openAbove
        ? rect.top - maxHeight - 8
        : rect.bottom + 8;

      setPortalPosition({ top, left, width, maxHeight });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, portalOptions]);

  const optionsMenu = isOpen && (!portalOptions || portalPosition) ? (
    <div
      ref={menuRef}
      id={optionsId}
      role="group"
      aria-label={`${ariaLabel} options`}
      style={portalOptions && portalPosition
        ? {
            position: "fixed",
            top: portalPosition.top,
            left: portalPosition.left,
            width: portalPosition.width,
            maxHeight: portalPosition.maxHeight,
          }
        : undefined}
      className={`${
        portalOptions
          ? "owner-portal-dialog z-[80]"
          : "absolute left-0 top-full z-30 mt-2 w-full sm:left-auto sm:right-0"
      } max-h-72 overflow-y-auto rounded-2xl border border-purple-100 bg-white p-1.5 shadow-[0_16px_40px_rgba(20,9,42,0.16)]`}
    >
      {options.map((option) => {
        const isSelected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => {
              onChange(option.value);
              setIsOpen(false);
            }}
            className={`flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm transition-colors ${
              isSelected
                ? "bg-purple-50 font-semibold text-[#4C1D95]"
                : "text-[#14092A] hover:bg-purple-50"
            }`}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {isSelected && <Check className="h-4 w-4 shrink-0 text-[#6D28D9]" />}
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div ref={containerRef} className={`relative shrink-0 ${containerClassName}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-controls={optionsId}
        onClick={() => {
          setPortalPosition(null);
          setIsOpen((open) => !open);
        }}
        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 text-sm text-[#14092A] shadow-sm transition focus:outline-none focus:ring-2 focus:ring-purple-500/20 ${
          isOpen ? "border-[#6D28D9]" : "border-purple-200"
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {prefix && <span className="shrink-0 text-[#64748B]">{prefix}</span>}
          <span className="truncate font-semibold">{selectedOption?.label ?? value}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
        {portalOptions && optionsMenu
          ? createPortal(optionsMenu, document.body)
          : optionsMenu}
    </div>
  );
}
