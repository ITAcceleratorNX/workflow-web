import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** The feed did not load: «Повторить» instead of the news. */
export function NewsLoadError({ onRetry, className }: { onRetry: () => void; className?: string }) {
  return (
    <div role="alert" className={className}>
      <EmptyState
        icon={<AlertCircle />}
        title="Не удалось загрузить новости"
        action={
          <Button variant="accent-outline" className="h-10 rounded-xl px-[18px] text-[15px]" onClick={onRetry}>
            Повторить
          </Button>
        }
      />
    </div>
  );
}
