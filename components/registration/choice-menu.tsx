import * as Select from "@radix-ui/react-select";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export interface MenuOption {
  id: string | number;
  name: string;
}

interface ChoiceMenuProps {
  /** `form` — над полем и во всю его ширину, `city` — под названием города. */
  look: "form" | "city";
  options: readonly MenuOption[];
}

/** Список, который открывают поле формы и название города. Значение пункта — его `id` строкой. */
export function ChoiceMenu({ look, options }: ChoiceMenuProps) {
  const form = look === "form";
  return (
    <Select.Portal>
      <Select.Content
        position="popper"
        side={form ? "top" : "bottom"}
        align="start"
        sideOffset={form ? 8 : 0}
        collisionPadding={8}
        className={cn(
          "auth-theme z-50 max-h-[var(--radix-select-content-available-height)] overflow-hidden border bg-ui-auth-menu text-ui-auth-fg shadow-[0_4px_18px_rgba(0,0,0,0.3)] data-[state=open]:animate-in data-[state=open]:fade-in-0",
          form ? "w-[var(--radix-select-trigger-width)] rounded-xl border-ui-auth-select-line" : "w-[218px] rounded-[14px] border-ui-auth-menu-line",
        )}
      >
        <Select.Viewport className="p-[5px]">
          {options.map(({ id, name }) => (
            <Select.Item
              key={id}
              value={String(id)}
              className={cn(
                "flex min-h-12 cursor-pointer select-none items-center justify-between gap-2 rounded-[10px] py-2 pl-[11px] pr-[13px] text-base leading-[21px] outline-none data-[highlighted]:bg-ui-auth-menu-chosen data-[state=checked]:bg-ui-auth-menu-chosen data-[state=checked]:text-ui-auth-on-menu-chosen",
                !form && "font-medium",
              )}
            >
              <Select.ItemText>{name}</Select.ItemText>
              <Select.ItemIndicator>
                <Check aria-hidden strokeWidth={2} className="size-5" />
              </Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  );
}
