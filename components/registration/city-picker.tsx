import * as Select from "@radix-ui/react-select";
import { ChevronDown, MapPin } from "lucide-react";

import { ChoiceMenu } from "@/components/registration/choice-menu";

interface CityPickerProps {
  city: string;
  cities: readonly string[];
  onChoose: (city: string) => void;
}

/** Выбранный город над списком БЦ: нажатие открывает остальные. */
export function CityPicker({ city, cities, onChoose }: CityPickerProps) {
  return (
    <Select.Root value={city} onValueChange={onChoose}>
      <Select.Trigger
        aria-label={`Город: ${city}. Изменить`}
        className="group mt-0.5 flex min-h-[46px] max-w-full items-center gap-1.5 rounded-lg pr-2 text-left text-base font-medium leading-[21px] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-ui-auth-link"
      >
        <MapPin aria-hidden strokeWidth={1.9} className="size-[21px] shrink-0 text-ui-auth-link" />
        <span className="min-w-0 break-words">{city}</span>
        <ChevronDown aria-hidden strokeWidth={1.9} className="size-5 shrink-0 text-ui-auth-muted group-data-[state=open]:rotate-180" />
      </Select.Trigger>
      <ChoiceMenu look="city" options={cities.map((name) => ({ id: name, name }))} />
    </Select.Root>
  );
}
