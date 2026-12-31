"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type SelectOption = { value: string; label: string };

type SelectProps = {
  options: SelectOption[];
  /** Com `value`, quem usa controla a seleção; com `defaultValue`, o próprio seletor. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Envia o valor junto com o formulário. */
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-busy"?: boolean;
};

const GAP = 6;
const MARGIN = 8;

/**
 * Seletor com a aparência do tema. O foco fica sempre no botão (padrão "combobox" da WAI-ARIA),
 * e a lista usa popover para aparecer inteira mesmo dentro de um modal com rolagem.
 */
export function Select({ options, value, defaultValue, onChange, name, className = "field", ...props }: SelectProps) {
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<CSSProperties>({});
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();

  const current = value ?? internal;
  const selected = options.find((option) => option.value === current);

  useEffect(() => {
    if (!open) return;
    list.current?.showPopover();
    const close = (event: Event) => {
      if (event.target !== list.current) setOpen(false);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    const rect = button.current!.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - GAP - MARGIN;
    const above = rect.top - GAP - MARGIN;
    const upwards = below < Math.min(options.length * 44 + 12, 240) && above > below;
    setPosition({
      minWidth: rect.width,
      maxWidth: window.innerWidth - 2 * MARGIN,
      maxHeight: Math.min(320, upwards ? above : below),
      left: rect.left,
      ...(upwards ? { bottom: window.innerHeight - rect.top + GAP } : { top: rect.bottom + GAP }),
    });
    setActive(Math.max(0, options.findIndex((option) => option.value === current)));
    setOpen(true);
  }

  function choose(index: number) {
    setOpen(false);
    const next = options[index]?.value;
    if (next === undefined || next === current) return;
    setInternal(next);
    onChange?.(next);
  }

  function search(key: string) {
    const now = Date.now();
    const text = (now - typed.current.at < 700 ? typed.current.text : "") + key.toLowerCase();
    typed.current = { text, at: now };
    const index = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
    if (index < 0) return;
    if (!open) show();
    setActive(index);
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      if (open) setActive(moves[event.key]);
      else show();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(active);
      else show();
    } else if (event.key === "Escape" && open) {
      // Fecha só a lista, e não o modal em volta.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      search(event.key);
    }
  }

  return (
    <>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        {...props}
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`inline-flex items-center justify-between gap-2 text-left transition ${className}`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown size={18} aria-hidden className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          ref={list}
          id={listId}
          popover="manual"
          role="listbox"
          aria-label="Opções"
          style={position}
          // Mantém o foco no botão ao clicar em uma opção.
          onMouseDown={(event) => event.preventDefault()}
          className="border-line text-ink fixed inset-auto m-0 overflow-y-auto rounded-xl border bg-white p-1.5 text-base font-normal shadow-lg shadow-black/10"
        >
          {options.map((option, index) => {
            const isSelected = option.value === current;
            return (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => choose(index)}
                onMouseMove={() => setActive(index)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 ${
                  index === active ? "bg-soft" : ""
                } ${isSelected ? "text-primary-text font-semibold" : ""}`}
              >
                {option.label}
                {isSelected && <Check size={18} aria-hidden className="shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
