import { cn } from "@/lib/utils";
import { useSettings } from "@/lib/settings";

export function BrandMark({ className }: { className?: string }) {
  const { settings } = useSettings();
  const isDark = settings.theme === "dark";

  return (
    <div
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm",
        className,
      )}
    >
      <img
        src={isDark ? "/logo-dark.png" : "/logo-light.png"}
        alt="آکادمی علوم زیستی ژنوا"
        className="size-full object-contain"
        draggable={false}
      />
    </div>
  );
}

export function BrandLogo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      {withText && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-extrabold tracking-[0.12em]">
            GENOVA
          </span>
          <span className="mt-1 text-[9.5px] font-medium text-muted-foreground">
            آموزش • پژوهش • آینده
          </span>
        </span>
      )}
    </span>
  );
}
