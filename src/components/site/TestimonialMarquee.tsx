import type { CSSProperties } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { InstructorAvatar } from "@/components/site/InstructorAvatar";
import { cn } from "@/lib/utils";

export type MarqueeTestimonial = {
  _id?: string;
  name: string;
  role?: string;
  text: string;
  rating: number;
  accent?: string;
};

/**
 * Continuous auto-scrolling row of student reviews.
 * About 3 cards are visible on desktop (2 on tablet, 1 on mobile) and the rest
 * glide past smoothly. The list is repeated enough times and duplicated so the
 * -50% animation loops without a visible jump. Hover/focus pauses the motion.
 */
export function TestimonialMarquee({
  items,
  className,
  cardWidthClass = "w-[82vw] sm:w-[340px] lg:w-[380px] xl:w-[408px]",
}: {
  items: MarqueeTestimonial[];
  className?: string;
  cardWidthClass?: string;
}) {
  if (!items || items.length === 0) return null;

  const copies = Math.max(2, Math.ceil(4 / items.length));
  const base: MarqueeTestimonial[] = [];
  for (let c = 0; c < copies; c++) base.push(...items);
  const loop = [...base, ...base];
  const duration = Math.max(24, base.length * 6);

  return (
    <div className={cn("testimonial-marquee relative overflow-hidden", className)} dir="ltr">
      <div
        className="testimonial-marquee-track"
        style={{ ["--marquee-duration" as string]: `${duration}s` } as CSSProperties}
      >
        {loop.map((t, idx) => (
          <div
            key={`${idx}-${t._id ?? t.name}`}
            dir="rtl"
            aria-hidden={idx >= base.length ? true : undefined}
            className={cn("mr-4 shrink-0", cardWidthClass)}
          >
            <Card className="h-full border-border/70 bg-background shadow-sm">
              <CardContent className="p-6">
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <span key={i}>★</span>
                  ))}
                </div>
                <p className="mt-3 text-sm leading-7 text-foreground/90">«{t.text}»</p>
                <div className="mt-5 flex items-center gap-3 border-t border-border/60 pt-4">
                  <InstructorAvatar name={t.name} accent={t.accent} className="size-9 text-[11px]" />
                  <div>
                    <p className="text-sm font-bold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
