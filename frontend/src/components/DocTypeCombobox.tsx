import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface DocTypeOption {
  value: string;
  count?: number;
}

interface DocTypeComboboxProps {
  value: string;
  options: DocTypeOption[];
  onChange: (value: string) => void;
}

export function DocTypeCombobox({ value, options, onChange }: DocTypeComboboxProps) {
  const [open, setOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setIsFiltering(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const needle = value.trim().toLowerCase();
  const visibleOptions =
    isFiltering && needle
      ? options.filter((opt) => opt.value.toLowerCase().includes(needle))
      : options;

  // Entry 0 is always "All document types" (value "")
  const allEntries: DocTypeOption[] = [{ value: "" }, ...visibleOptions];

  const selectValue = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setIsFiltering(false);
    setActiveIndex(-1);
  };

  const handleOpenAll = () => {
    setOpen(true);
    setIsFiltering(false);
    setActiveIndex(-1);
  };

  const handleToggleButton = () => {
    if (open) {
      setOpen(false);
      setIsFiltering(false);
      setActiveIndex(-1);
    } else {
      handleOpenAll();
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        handleOpenAll();
        setActiveIndex(0);
      } else {
        setActiveIndex((prev) => (prev + 1) % allEntries.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        handleOpenAll();
        setActiveIndex(allEntries.length - 1);
      } else {
        setActiveIndex((prev) => (prev <= 0 ? allEntries.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter" && open && activeIndex >= 0 && activeIndex < allEntries.length) {
      e.preventDefault();
      selectValue(allEntries[activeIndex].value);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setIsFiltering(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-label="Document Type"
          value={value}
          onFocus={handleOpenAll}
          onClick={handleOpenAll}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setIsFiltering(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="All document types"
          className="field-input pr-12"
        />

        <div className="absolute right-0 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsFiltering(false);
                inputRef.current?.focus();
              }}
              aria-label="Clear document type"
              className="p-1 text-ash transition-colors hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleButton}
            aria-label={open ? "Close document type options" : "Show all document type options"}
            className="p-1 text-mute transition-colors hover:text-ink"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto border border-ink bg-parchment py-1 shadow-lg"
        >
          {allEntries.map((entry, idx) => {
            const isSelected = value.trim().toLowerCase() === entry.value.toLowerCase();
            const isActive = idx === activeIndex;
            const label = entry.value || "All document types";

            return (
              <li key={entry.value || "__all__"} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectValue(entry.value)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors ${
                    isActive
                      ? "bg-ink text-paper"
                      : isSelected
                        ? "bg-sand font-semibold text-ink"
                        : "text-graphite hover:bg-sand"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex w-3.5 shrink-0 justify-center">
                      {isSelected && (
                        <Check
                          className={`h-3.5 w-3.5 ${isActive ? "text-accent-light" : "text-accent"}`}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className={`truncate ${!entry.value ? "italic" : ""}`}>{label}</span>
                  </span>

                  {typeof entry.count === "number" && entry.count > 0 && (
                    <span
                      className={`shrink-0 font-mono text-[11px] tabular-nums ${
                        isActive ? "text-smoke" : "text-ash"
                      }`}
                    >
                      {entry.count.toLocaleString()}
                    </span>
                  )}
                </button>
              </li>
            );
          })}

          {isFiltering && needle && visibleOptions.length === 0 && (
            <li className="border-t border-line px-3 py-2 text-xs text-mute">
              No preset matches — press <span className="font-medium text-ink">Search</span> to
              filter by <span className="font-mono text-ink">&ldquo;{value.trim()}&rdquo;</span>.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
