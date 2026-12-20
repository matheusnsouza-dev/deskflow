import { Headphones } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm shadow-indigo-500/30">
        <Headphones className="h-4 w-4" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-[var(--fg)]">
            DeskFlow
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            HelpDesk TI
          </span>
        </div>
      )}
    </div>
  );
}
