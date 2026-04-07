import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, Calendar, FileText } from "lucide-react";

import { IDocPost } from "@/services/docs";
import { computeDocUrl } from "@/lib/docs/doc-url.service";

const DocCard = ({ data }: { data: IDocPost | undefined }) => {
  if (!data) return null;

  const docUrl = data.url || computeDocUrl(data);

  return (
    <Link href={docUrl}>
      <div className="group h-full cursor-pointer mk-card mk-card-static hover:-translate-y-1.5 hover:shadow-lg p-0 bg-slate-50 dark:bg-dark-surface-secondary relative overflow-hidden">
        {/* Top accent bar */}
        <div className="h-0.5 w-0 group-hover:w-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500 absolute top-0 left-0" aria-hidden="true" />

        <div className="p-5 pb-3">
          <div className="flex items-start gap-3 mb-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/[0.08] dark:bg-indigo-500/12 group-hover:bg-indigo-500/15 transition-colors">
              <FileText className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-semibold leading-snug transition-colors group-hover:text-indigo-500 text-slate-900 dark:text-slate-50 line-clamp-2">
                {data.title}
              </h3>
              {data.subtitle && (
                <p className="mt-0.5 text-xs font-medium text-indigo-500 dark:text-indigo-400 line-clamp-1">
                  {data.subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 pb-5 pt-0">
          {data.description && (
            <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {data.description}
            </p>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-600">
              <Calendar className="h-3 w-3" />
              <span>{data.publishedAt ? format(new Date(data.publishedAt), "MMM d, yyyy") : "—"}</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-medium text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity">
              Read
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default DocCard;
