"use client";

import {
  useEffect,
  useState,
} from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { AdminSendingRules, AdminSendingWindow } from "../types";
import { HOUR_VALUES, MINUTE_VALUES, TimeWheelColumn } from "../TimeWheelColumn";
import {
  getTimeParts,
  toDisplayTime,
  toTimeInputValue,
  type TimeParts,
} from "../timeUtils";

interface AdminSendingRulesTabProps {
  rules: AdminSendingRules;
  onSaveRules: (updated: AdminSendingRules) => void;
}

function isTimeTaken(
  time: string,
  windows: AdminSendingWindow[],
  excludeId?: string
) {
  const normalizedTime = toTimeInputValue(time);
  return Boolean(normalizedTime) &&
    windows.some(
      (window) =>
        window.id !== excludeId &&
        toTimeInputValue(window.time) === normalizedTime
    );
}

function hasDuplicateTimes(windows: AdminSendingWindow[]) {
  const seenTimes = new Set<string>();
  return windows.some((window) => {
    const time = toTimeInputValue(window.time);
    if (!time) return false;
    if (seenTimes.has(time)) return true;
    seenTimes.add(time);
    return false;
  });
}

function areRulesEqual(left: AdminSendingRules, right: AdminSendingRules) {
  return (
    left.contactsPerBatch === right.contactsPerBatch &&
    left.dailyLimit === right.dailyLimit &&
    left.minDelaySeconds === right.minDelaySeconds &&
    left.maxDelaySeconds === right.maxDelaySeconds &&
    left.requireEmployeeCheck === right.requireEmployeeCheck &&
    left.windows.length === right.windows.length &&
    left.windows.every((window, index) => {
      const savedWindow = right.windows[index];
      return (
        window.id === savedWindow.id &&
        window.time === savedWindow.time &&
        window.label === savedWindow.label &&
        window.active === savedWindow.active
      );
    })
  );
}

function findAvailableTime(
  time: string,
  windows: AdminSendingWindow[],
  excludeId?: string,
  stepMinutes = 1,
  includeCurrent = false
) {
  const [hourText, minuteText] = (toTimeInputValue(time) || "09:00").split(":");
  const currentMinutes = Number(hourText) * 60 + Number(minuteText);
  const stepCount = (24 * 60) / Math.abs(stepMinutes);
  const firstStep = includeCurrent ? 0 : 1;

  for (let step = firstStep; step < stepCount; step += 1) {
    const minutes = (currentMinutes + stepMinutes * step + 24 * 60) % (24 * 60);
    const candidate = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    if (!isTimeTaken(candidate, windows, excludeId)) {
      return toDisplayTime(candidate);
    }
  }

  return null;
}

export function AdminSendingRulesTab({
  rules,
  onSaveRules,
}: AdminSendingRulesTabProps) {
  const [draft, setDraft] = useState<AdminSendingRules>(rules);
  const [savedBanner, setSavedBanner] = useState(false);
  const [timeError, setTimeError] = useState("");
  const [openTimePickerId, setOpenTimePickerId] = useState<string | null>(null);
  const hasChanges = !areRulesEqual(draft, rules);

  useEffect(() => {
    if (!openTimePickerId) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      const row =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-time-picker-row]")
          : null;
      if (row?.dataset.timePickerRow !== openTimePickerId) {
        setOpenTimePickerId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenTimePickerId(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openTimePickerId]);

  const handleToggleWindow = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, active: !w.active } : w
      ),
    }));
  };

  const handleUpdateWindow = (
    id: string,
    field: "time" | "label",
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      windows: prev.windows.map((w) =>
        w.id === id ? { ...w, [field]: value } : w
      ),
    }));
  };

  const handleSelectTime = (window: AdminSendingWindow, parts: TimeParts) => {
    const selectedTime = `${parts.hour}:${parts.minute} ${parts.period}`;
    if (isTimeTaken(selectedTime, draft.windows, window.id)) {
      setTimeError("Each sending window must use a different time.");
      return false;
    }

    setTimeError("");
    handleUpdateWindow(window.id, "time", selectedTime);
    return true;
  };

  const handleAddWindow = () => {
    const time = findAvailableTime("6:00 PM", draft.windows, undefined, 1, true);
    if (!time) {
      setTimeError("No unused sending times are available.");
      return;
    }

    const nextNum = draft.windows.length + 1;
    setTimeError("");
    setDraft((prev) => ({
      ...prev,
      windows: [
        ...prev.windows,
        {
          id: `w-${Date.now()}`,
          time,
          label: `Batch Window ${nextNum}`,
          active: true,
        },
      ],
    }));
  };

  const handleRemoveWindow = (id: string) => {
    if (draft.windows.length <= 1) return;
    setTimeError("");
    if (openTimePickerId === id) setOpenTimePickerId(null);
    setDraft((prev) => ({
      ...prev,
      windows: prev.windows.filter((w) => w.id !== id),
    }));
  };

  const handleSave = () => {
    if (draft.windows.some((window) => !toTimeInputValue(window.time))) {
      setTimeError("Choose a valid time for every sending window.");
      return;
    }
    if (hasDuplicateTimes(draft.windows)) {
      setTimeError("Each sending window must use a different time.");
      return;
    }

    setTimeError("");
    onSaveRules(draft);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Dark Midnight Purple Banner */}
      <div className="relative overflow-hidden rounded-[1.6rem] border border-purple-500/30 bg-gradient-to-r from-[#14092A] via-[#1E0E3F] to-[#2A1458] p-5 text-white shadow-[0_16px_38px_rgba(27,16,48,0.18)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-purple-500/15 blur-2xl"
        />
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
            <SlidersHorizontal className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-white">
              Company-Wide Sending &amp; Batch Rules
            </h2>
            <p className="mt-1 text-sm text-purple-200">
              Set the default daily sending limits, batch times, and natural
              delay between emails for FSudoLab.
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation Banner */}
      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-xs"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Default sending rules saved!</span>
        </div>
      )}

      {/* Two Clean Configuration Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left Card — Default Batch & Delay Limits */}
        <div className="rounded-[1.6rem] border border-purple-100/80 bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex items-center gap-3 border-b border-purple-100 bg-purple-50/70 px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-bold text-[#14092A]">
              Default Batch &amp; Delay Limits
            </h3>
          </div>

          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Default Contacts per Batch
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.contactsPerBatch}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contactsPerBatch: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Daily Sending Limit (Max Emails/Day)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={draft.dailyLimit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      dailyLimit: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Minimum Delay Between Emails (Seconds)
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={draft.minDelaySeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minDelaySeconds: Math.max(5, Number(e.target.value) || 5),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#14092A]">
                  Maximum Delay Between Emails (Seconds)
                </label>
                <input
                  type="number"
                  min={10}
                  max={600}
                  value={draft.maxDelaySeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      maxDelaySeconds: Math.max(
                        prev.minDelaySeconds,
                        Number(e.target.value) || 10
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm text-[#14092A] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
            </div>

            <p className="rounded-xl border border-purple-100 bg-purple-50/50 px-3.5 py-2.5 text-xs text-[#475569]">
              A {draft.minDelaySeconds}–{draft.maxDelaySeconds} second delay
              between each email makes sending look natural and helps avoid spam
              filters.
            </p>

            {/* Locked Safety Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-purple-200 bg-[#FAF8FF] p-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold text-[#14092A]">
                    Require Employee Check Before Sending
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                    <Lock className="h-3 w-3" />
                    Required by Company Policy
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#475569]">
                  Locked ON so no unchecked email can ever be sent automatically.
                </p>
              </div>

              <button
                type="button"
                disabled
                aria-label="Require Employee Check Before Sending (Locked ON)"
                className="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed items-center rounded-full bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] p-0.5 opacity-90"
              >
                <span className="inline-block h-5 w-5 translate-x-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Card — Default Daily Sending Times */}
        <div className="flex flex-col rounded-[1.6rem] border border-purple-100/80 bg-white shadow-[0_12px_34px_rgba(20,9,42,0.07)]">
          <div className="flex flex-col gap-3 border-b border-purple-100 bg-purple-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9]">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#14092A]">
                  Default Daily Sending Times
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Choose from the time picker or type a time.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddWindow}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 self-start rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#6D28D9] transition-colors hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Sending Time
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
            <div className="space-y-3">
              {draft.windows.map((win) => {
                const timeParts = getTimeParts(win.time);
                const pickerOpen = openTimePickerId === win.id;

                return (
                <div
                  key={win.id}
                  data-time-picker-row={win.id}
                  className={`relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-2xl border border-purple-100/80 bg-[#FAF8FF] p-3 transition-colors hover:border-purple-200 sm:flex sm:flex-nowrap ${pickerOpen ? "z-40" : ""}`}
                >
                  {/* Active Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleWindow(win.id)}
                    aria-label={`Toggle ${win.label}`}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      win.active
                        ? "bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF]"
                        : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        win.active ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>

                  {/* Time Input */}
                  <div className="relative col-start-2 min-w-0 w-full sm:col-auto sm:w-40 sm:shrink-0">
                    <div className="flex items-center rounded-xl border border-purple-200 bg-white focus-within:border-[#6D28D9] focus-within:ring-2 focus-within:ring-purple-500/20">
                      <input
                        type="text"
                        value={win.time}
                        onChange={(event) => {
                          const nextTime = event.target.value;
                          setTimeError(
                            isTimeTaken(nextTime, draft.windows, win.id)
                              ? "Each sending window must use a different time."
                              : ""
                          );
                          handleUpdateWindow(win.id, "time", nextTime);
                        }}
                        onBlur={() => {
                          const validTime = toTimeInputValue(win.time);
                          if (validTime) {
                            if (isTimeTaken(validTime, draft.windows, win.id)) {
                              setTimeError(
                                "Each sending window must use a different time."
                              );
                            } else {
                              handleUpdateWindow(
                                win.id,
                                "time",
                                toDisplayTime(validTime)
                              );
                            }
                          }
                        }}
                        placeholder="9:00 AM"
                        aria-label={`Sending time for ${win.label}`}
                        aria-invalid={Boolean(
                          timeError &&
                            (!toTimeInputValue(win.time) ||
                              isTimeTaken(win.time, draft.windows, win.id))
                        )}
                        className="min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3 py-2 text-sm font-semibold text-[#14092A] outline-none focus:ring-0"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setOpenTimePickerId(pickerOpen ? null : win.id)
                        }
                        aria-label={`Choose time for ${win.label}`}
                        aria-haspopup="dialog"
                        aria-expanded={pickerOpen}
                        aria-controls={`time-picker-${win.id}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-r-xl text-[#6D28D9] transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                      >
                        <Clock className="h-4 w-4" />
                      </button>
                    </div>

                    {pickerOpen && (
                      <div
                        id={`time-picker-${win.id}`}
                        role="dialog"
                        aria-label={`Choose sending time for ${win.label}`}
                        className="fixed inset-x-3 bottom-[4.75rem] z-[70] mx-auto max-h-[calc(100dvh-6rem)] w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-purple-100 bg-white p-3.5 shadow-[0_16px_44px_rgba(20,9,42,0.2)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mx-0 sm:mt-2 sm:max-h-none sm:w-64 sm:overflow-visible"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-purple-50/70 px-3 py-2.5">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                              Set sending time
                            </p>
                            <p
                              aria-live="polite"
                              className="mt-0.5 text-lg font-bold leading-tight text-[#14092A]"
                            >
                              {timeParts.hour}:{timeParts.minute} {timeParts.period}
                            </p>
                          </div>
                          <Clock className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <TimeWheelColumn
                            label="Hour"
                            values={HOUR_VALUES}
                            value={String(timeParts.hour).padStart(2, "0")}
                            onChange={(hour) =>
                              handleSelectTime(win, {
                                ...timeParts,
                                hour: Number(hour),
                              })
                            }
                          />
                          <TimeWheelColumn
                            label="Minute"
                            values={MINUTE_VALUES}
                            value={timeParts.minute}
                            onChange={(minute) =>
                              handleSelectTime(win, { ...timeParts, minute })
                            }
                          />
                        </div>
                        <div className="mt-2.5">
                          <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                            Period
                          </p>
                          <div
                            role="group"
                            aria-label="Period"
                            className="grid grid-cols-2 gap-1 rounded-xl bg-purple-50 p-1"
                          >
                            {(["AM", "PM"] as const).map((period) => {
                              const periodTime = `${timeParts.hour}:${timeParts.minute} ${period}`;
                              const unavailable = isTimeTaken(
                                periodTime,
                                draft.windows,
                                win.id
                              );
                              return (
                                <button
                                  key={period}
                                  type="button"
                                  disabled={unavailable}
                                  aria-pressed={timeParts.period === period}
                                  aria-label={`${period}${unavailable ? ", already used" : ""}`}
                                  onClick={() =>
                                    handleSelectTime(win, {
                                      ...timeParts,
                                      period,
                                    })
                                  }
                                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                    timeParts.period === period
                                      ? "bg-[#6D28D9] text-white shadow-sm"
                                      : "text-[#475569] hover:bg-purple-100"
                                  }`}
                                >
                                  {period}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOpenTimePickerId(null)}
                          className="mt-3 w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
                        >
                          Done
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Label Input */}
                  <input
                    type="text"
                    value={win.label}
                    onChange={(e) =>
                      handleUpdateWindow(win.id, "label", e.target.value)
                    }
                    aria-label="Batch label"
                    className="col-span-full row-start-2 w-full min-w-0 rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-[#475569] focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-purple-500/20 sm:col-auto sm:row-auto sm:w-auto sm:flex-1"
                  />

                  {draft.windows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveWindow(win.id)}
                      aria-label={`Remove ${win.label}`}
                      className="col-start-3 row-start-1 rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-red-50 hover:text-red-600 sm:col-auto sm:row-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                    );
              })}
            </div>

            {timeError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {timeError}
              </p>
            )}

            <button
              type="button"
              disabled={!hasChanges}
              onClick={handleSave}
              className="w-full rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] py-3 text-sm font-semibold text-white shadow-md shadow-purple-600/20 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-400 disabled:opacity-65 disabled:shadow-none disabled:hover:brightness-100"
            >
              Save Default Rules
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
