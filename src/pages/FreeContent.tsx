import { Button } from "@/components/ui/button";
import { ArticleCard } from "@/components/site/ArticleCard";
import { PublicLayout } from "@/components/site/PublicLayout";
import { api } from "@/convex/_generated/api";
import { faNum } from "@/lib/format";
import { useQuery } from "convex/react";
import { useState } from "react";
import { useMode } from "@/hooks/useMode";
import { useApiQuery } from "@/hooks/useApiQuery";

export default function FreeContent() {
  const { isIran } = useMode();
  const articlesConvex = useQuery(api.content.listArticles, {});
  const { data: articlesIran } = useApiQuery<any[]>("/api/content/articles");
  const articles = isIran ? articlesIran : articlesConvex;
  const [category, setCategory] = useState<string>("");

  const cats = [...new Set((articles ?? []).map((a) => a.category))];
  const filtered = (articles ?? []).filter((a) => !category || a.category === category);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">مقالات ژنوا</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            یادداشت‌ها و مقالات علوم زیستی
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-[15px]">
            مقالات، یادداشت‌های علمی، روش‌های مطالعه، نکات امتحانی و گزارش نشست‌ها — برای مطالعهٔ همه در آکادمی علوم زیستی ژنوا.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          <Button
            variant={!category ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setCategory("")}
          >
            همه
          </Button>
          {cats.map((c) => (
            <Button
              key={c}
              variant={category === c ? "default" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => setCategory(category === c ? "" : c)}
            >
              {c}
            </Button>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          {filtered ? `${faNum(filtered.length)} مقاله` : "..."}
        </p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => (
            <ArticleCard key={article._id} article={article as any} />
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
