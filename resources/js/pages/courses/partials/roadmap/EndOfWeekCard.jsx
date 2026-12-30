import {
    ArrowRight,
    CalendarCheck2,
    CalendarRange,
    Pencil,
} from 'lucide-react';
import { formatWeekDateRange } from './conceptHelpers';

export default function EndOfWeekCard({
    week,
    x,
    y,
    isStudentView = false,
    onEditWeek,
    onFocusConcept,
}) {
    const dateRange = formatWeekDateRange(week.starts_at, week.ends_at);
    const totalCount = week.total_concepts_count ?? week.concepts?.length ?? 0;
    const unlockedCount = week.concepts?.length ?? 0;

    const countSummary = isStudentView
        ? totalCount > 0 && unlockedCount < totalCount
            ? `${unlockedCount}/${totalCount} unlocked`
            : `${totalCount} ${totalCount === 1 ? 'concept' : 'concepts'}`
        : `${totalCount} ${totalCount === 1 ? 'concept' : 'concepts'}`;

    return (
        <div
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: x, top: y }}
        >
            <div className="flex max-w-[270px] items-center gap-2 rounded-xl border border-amber-500/30 bg-white/95 px-2.5 py-1.5 text-xs shadow-xs backdrop-blur-sm dark:border-amber-400/25 dark:bg-zinc-950/95">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/12 text-amber-600 dark:text-amber-400">
                    <CalendarCheck2 className="size-3.5" />
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                            End of {week.title}
                        </span>
                        {week.is_active && (
                            <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
                        )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                        <span className="tabular-nums">{countSummary}</span>
                        {dateRange && (
                            <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5 truncate">
                                    <CalendarRange className="size-2.5 text-amber-500" />
                                    {dateRange}
                                </span>
                            </>
                        )}
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    {!isStudentView && onEditWeek && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEditWeek(week.id);
                            }}
                            title={`Edit ${week.title}`}
                            className="inline-flex h-6 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-[10px] font-medium text-zinc-700 transition hover:border-amber-400/60 hover:bg-amber-500/10 hover:text-amber-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-amber-300"
                        >
                            <Pencil className="size-2.5" />
                            Edit
                        </button>
                    )}

                    {week.nextWeekAnchorId && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onFocusConcept?.(week.nextWeekAnchorId);
                            }}
                            title={
                                week.nextWeekTitle
                                    ? `Jump to ${week.nextWeekTitle}`
                                    : 'Jump to next week'
                            }
                            className="inline-flex h-6 items-center gap-0.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 text-[10px] font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300"
                        >
                            Next
                            <ArrowRight className="size-2.5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
