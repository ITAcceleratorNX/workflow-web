"use client";

import { useId, useState, type ClipboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { WindowField } from "@/components/organizations/organization-window";
import { Switch } from "@/components/ui/switch";
import { pointOnMap, splitCoordinatesPair } from "@/lib/offices/coordinates";
import type { OfficeField } from "@/lib/offices/form";
import { cn } from "@/lib/utils";

interface OfficeExtraFieldsProps {
  fields: Record<OfficeField, string>;
  /** Свойства поля окна: значение, ошибка, изменение. */
  field: (name: OfficeField) => { value: string; error?: string; onChange: (value: string) => void; readOnly: boolean };
  change: (name: OfficeField, value: string) => void;
}

/**
 * «Дополнительно»: блок, этаж, координаты и авто-трекер. В макете формы их нет, но ими пользуются выбор ближайшего
 * офиса и мобильное приложение, поэтому они остаются здесь, свёрнутыми.
 */
export function OfficeExtraFields({ fields, field, change }: OfficeExtraFieldsProps) {
  const details = useId();
  const tracker = useId();
  const [opened, setOpened] = useState(false);
  const extra = { block: field("block"), floor: field("floor"), lat: field("lat"), lon: field("lon") };
  // Ошибку в свёрнутом поле не увидеть.
  const open = opened || Object.values(extra).some(({ error }) => error);
  const map = pointOnMap(fields);

  // Точку из карт вставляют одной строкой в любое из двух полей.
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const point = splitCoordinatesPair(event.clipboardData.getData("text"));
    if (!point || extra.lat.readOnly) return;
    event.preventDefault();
    change("lat", point.lat);
    change("lon", point.lon);
  };

  return (
    <div className="flex flex-col [gap:inherit]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? details : undefined}
        onClick={() => setOpened(!open)}
        className="flex items-center gap-2 self-start rounded-md text-sm font-medium leading-[19px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-fg/70"
      >
        Дополнительно
        {open || map ? null : <span className="font-normal text-ui-org-muted">нет координат</span>}
        <ChevronDown
          className={cn("size-4 text-ui-org-muted transition-transform motion-reduce:transition-none", open && "rotate-180")}
          strokeWidth={2.5}
          aria-hidden
        />
      </button>
      {open ? (
        <div id={details} className="flex flex-col [gap:inherit]">
          <div className="grid grid-cols-2 items-start gap-3">
            <WindowField label="Блок" maxLength={255} {...extra.block} />
            <WindowField label="Этаж" inputMode="numeric" {...extra.floor} />
            <WindowField label="Широта" inputMode="decimal" onPaste={paste} {...extra.lat} />
            <WindowField label="Долгота" inputMode="decimal" onPaste={paste} {...extra.lon} />
          </div>
          {map ? (
            <a
              href={map}
              target="_blank"
              rel="noreferrer"
              className="self-start text-sm font-medium leading-[19px] text-ui-org-link hover:underline"
            >
              Проверить точку на карте
            </a>
          ) : (
            <p className="text-sm leading-[19px] text-ui-org-muted">
              Скопируйте точку здания в Google Maps или 2ГИС и вставьте в любое из двух полей. Без координат офис не
              предлагается как ближайший.
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={tracker} className="text-sm font-medium leading-[19px]">
              Авто-трекер по рабочим часам
            </label>
            <Switch
              id={tracker}
              checked={fields.auto_track_enabled === "true"}
              disabled={extra.lat.readOnly}
              onCheckedChange={(enabled) => change("auto_track_enabled", String(enabled))}
              className="data-[state=unchecked]:bg-ui-org-control-line"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
