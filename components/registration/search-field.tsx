import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}

export function SearchField({ value, onChange, placeholder, className }: SearchFieldProps) {
  return (
    <div
      className={cn(
        "flex h-[46px] items-center rounded-[10px] border border-ui-auth-field bg-ui-auth-field pl-[11px] text-ui-auth-muted transition-colors focus-within:border-ui-auth-accent",
        className,
      )}
    >
      <Search aria-hidden strokeWidth={1.9} className="size-5 shrink-0" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-ui-auth-fg caret-ui-auth-link outline-none placeholder:text-ui-auth-muted"
      />
      {value ? (
        <button type="button" onClick={() => onChange("")} aria-label="Очистить поиск" className="flex h-full w-11 items-center justify-center">
          <X aria-hidden strokeWidth={1.9} className="size-[18px]" />
        </button>
      ) : null}
    </div>
  );
}
