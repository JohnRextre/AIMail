"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, Edit3, Plus, Save, Trash2, X } from "lucide-react";
import {
  MAX_CAMPAIGN_OPTION_LENGTH,
  MAX_CAMPAIGN_OPTIONS,
} from "@/lib/campaign-options";

interface CampaignOptionManagerProps {
  title: string;
  description: string;
  singularLabel: string;
  options: string[];
  selectedOption: string;
  onSelect: (option: string) => void;
  onChangeOptions: (options: string[], selectedOption: string) => void;
}

export function CampaignOptionManager({
  title,
  description,
  singularLabel,
  options,
  selectedOption,
  onSelect,
  onChangeOptions,
}: CampaignOptionManagerProps) {
  const [newOption, setNewOption] = useState("");
  const [editingOption, setEditingOption] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const addOption = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = newOption.trim();
    if (!value) {
      setError(`Enter a ${singularLabel.toLowerCase()} first.`);
      return;
    }
    if (value.length > MAX_CAMPAIGN_OPTION_LENGTH) {
      setError(`Keep each option to ${MAX_CAMPAIGN_OPTION_LENGTH} characters or fewer.`);
      return;
    }
    if (options.some((option) => option.toLowerCase() === value.toLowerCase())) {
      setError(`That ${singularLabel.toLowerCase()} already exists.`);
      return;
    }
    if (options.length >= MAX_CAMPAIGN_OPTIONS) {
      setError(`You can add up to ${MAX_CAMPAIGN_OPTIONS} options.`);
      return;
    }

    onChangeOptions([...options, value], selectedOption);
    setNewOption("");
    setError(null);
  };

  const saveEdit = (previousValue: string) => {
    const value = editingValue.trim();
    if (!value) {
      setError(`Enter a ${singularLabel.toLowerCase()} first.`);
      return;
    }
    if (value.length > MAX_CAMPAIGN_OPTION_LENGTH) {
      setError(`Keep each option to ${MAX_CAMPAIGN_OPTION_LENGTH} characters or fewer.`);
      return;
    }
    if (
      options.some(
        (option) =>
          option !== previousValue && option.toLowerCase() === value.toLowerCase()
      )
    ) {
      setError(`That ${singularLabel.toLowerCase()} already exists.`);
      return;
    }

    onChangeOptions(
      options.map((option) => option === previousValue ? value : option),
      selectedOption === previousValue ? value : selectedOption
    );
    setEditingOption(null);
    setEditingValue("");
    setError(null);
  };

  const handleEditKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    previousValue: string
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveEdit(previousValue);
    } else if (event.key === "Escape") {
      setEditingOption(null);
      setEditingValue("");
      setError(null);
    }
  };

  const deleteOption = (option: string) => {
    if (options.length <= 1) {
      setError(`Keep at least one ${singularLabel.toLowerCase()} option.`);
      return;
    }

    const remaining = options.filter((item) => item !== option);
    const nextSelectedOption = selectedOption === option ? remaining[0] : selectedOption;
    onChangeOptions(remaining, nextSelectedOption);
    setError(null);
  };

  return (
    <section className="rounded-2xl border border-purple-100 bg-[#FAF8FF] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#14092A]">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{description}</p>
        </div>
        <span className="shrink-0 rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-semibold text-[#6D28D9]">
          {options.length} options
        </span>
      </div>

      <form onSubmit={addOption} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          aria-label={`New ${singularLabel}`}
          value={newOption}
          onChange={(event) => {
            setNewOption(event.target.value);
            setError(null);
          }}
          maxLength={MAX_CAMPAIGN_OPTION_LENGTH}
          placeholder={`e.g., ${singularLabel}`}
          className="min-w-0 flex-1 rounded-xl border border-purple-100 bg-white px-3.5 py-3 text-sm text-[#14092A] outline-none transition focus:border-[#6D28D9] focus:ring-2 focus:ring-purple-500/15"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B18E6] to-[#9D2BFF] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Add {singularLabel}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      <ul className="mt-4 space-y-2">
        {options.map((option) => {
          const isSelected = selectedOption === option;
          const isEditing = editingOption === option;

          return (
            <li
              key={option}
              className="flex min-h-12 items-center gap-2 rounded-xl border border-purple-100 bg-white p-2"
            >
              {isEditing ? (
                <>
                  <input
                    autoFocus
                    aria-label={`Edit ${singularLabel}`}
                    value={editingValue}
                    onChange={(event) => {
                      setEditingValue(event.target.value);
                      setError(null);
                    }}
                    onKeyDown={(event) => handleEditKeyDown(event, option)}
                    maxLength={MAX_CAMPAIGN_OPTION_LENGTH}
                    className="min-w-0 flex-1 rounded-lg border border-purple-200 bg-[#FAF8FF] px-2.5 py-2 text-sm text-[#14092A] outline-none focus:border-[#6D28D9]"
                  />
                  <button
                    type="button"
                    onClick={() => saveEdit(option)}
                    aria-label={`Save ${singularLabel}`}
                    className="rounded-lg p-2 text-[#6D28D9] transition hover:bg-purple-50"
                  >
                    <Save className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOption(null);
                      setEditingValue("");
                      setError(null);
                    }}
                    aria-label={`Cancel editing ${singularLabel}`}
                    className="rounded-lg p-2 text-[#64748B] transition hover:bg-purple-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`Select ${singularLabel}: ${option}`}
                    onClick={() => onSelect(option)}
                    className={`flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm font-semibold transition-colors ${
                      isSelected
                        ? "bg-purple-100 text-[#4C1D95]"
                        : "text-[#14092A] hover:bg-purple-50"
                    }`}
                  >
                    <span className="truncate">{option}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold">
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Selected
                        </>
                      ) : (
                        "Use"
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOption(option);
                      setEditingValue(option);
                      setError(null);
                    }}
                    aria-label={`Edit ${option}`}
                    className="rounded-lg p-2 text-[#64748B] transition hover:bg-purple-50 hover:text-[#6D28D9]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOption(option)}
                    aria-label={`Delete ${option}`}
                    className="rounded-lg p-2 text-[#94A3B8] transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
