import { Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Clock,
    Eye,
    Layers3,
    List,
    Lock,
    PlayCircle,
    Plus,
    Search,
    Sparkles,
    Unlock,
    X,
} from 'lucide-react';
import { TransText } from '@/components/TransText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { index as coursesIndex } from '@/routes/courses';
import { courseStatusLabel, courseStatusStyles } from '../courseHelpers';

export default function RoadmapTopBar({
    course,
    conceptCount = 0,
    filteredCount = 0,
    completedCount = 0,
    releasedCount = 0,
    studentTotalXp = 0,
    activeConcept = null,
    activeConceptStep = null,
    isStudentView = false,
    showStatusOverlay = true,
    onToggleStatusOverlay,
    isListOpen = false,
    onToggleList,
    pendingSubmissionsCount = 0,
    searchQuery = '',
    onSearchChange,
    typeFilter = 'all',
    onTypeFilterChange,
    availableTypes = [],
    onResetFilters,
    onAdd,
}) {
    const hasActiveFilter = Boolean(searchQuery.trim()) || typeFilter !== 'all';
    const progressPercent =
        conceptCount > 0
            ? Math.round((completedCount / conceptCount) * 100)
            : 0;

    return (
        <motion.header
            className={
                isStudentView
                    ? 'mx-auto w-full max-w-6xl px-4 pt-4 md:px-6'
                    : 'relative border-b border-border/70 bg-card/90 backdrop-blur-md'
            }
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
            <div
                className={
                    isStudentView
                        ? 'relative overflow-hidden rounded-2xl border border-border/80 bg-card/85 shadow-sm backdrop-blur-md'
                        : ''
                }
            >
                {/* Brand top hairline */}
                <div className="absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,var(--color-alpha),transparent_72%)]" />

                <div
                    className={
                        isStudentView
                            ? 'flex flex-col gap-3 px-4 py-3.5 md:px-5'
                            : 'mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 md:px-6'
                    }
                >
                    {/* Primary row: Back, course identity + status, summary + CTA */}
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex min-w-0 items-start gap-3 sm:items-center">
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="shrink-0 rounded-xl"
                                onClick={() => router.visit(coursesIndex().url)}
                                aria-label="Back to courses"
                            >
                                <ArrowLeft className="size-4" />
                            </Button>

                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-alpha/30 bg-alpha/12 text-xs font-bold text-amber-700 dark:text-alpha">
                                        {course?.emoji ||
                                            course?.title
                                                ?.slice(0, 2)
                                                .toUpperCase() ||
                                            'LG'}
                                    </span>

                                    <h1 className="truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                                        {course?.title || 'Course Roadmap'}
                                    </h1>

                                    {course?.status && (
                                        <span
                                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${courseStatusStyles(course.status)}`}
                                        >
                                            {courseStatusLabel(course.status)}
                                        </span>
                                    )}
                                </div>

                                {course?.description && (
                                    <p className="line-clamp-1 max-w-2xl text-xs text-muted-foreground">
                                        {course.description}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {course?.estimated_duration_days && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                                    <Clock className="size-3.5 text-alpha" />
                                    {course.estimated_duration_days}{' '}
                                    <TransText en="days" fr="days" ar="days" />
                                </span>
                            )}

                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                                <Layers3 className="size-3.5 text-alpha" />
                                <span className="font-semibold text-foreground tabular-nums">
                                    {hasActiveFilter
                                        ? `${filteredCount}/${conceptCount}`
                                        : conceptCount}
                                </span>
                                <TransText
                                    en="concepts"
                                    fr="concepts"
                                    ar="concepts"
                                />
                            </span>

                            {isStudentView ? (
                                activeConcept && (
                                    <Button
                                        asChild
                                        className="gap-1.5 rounded-xl bg-alpha px-4 font-semibold text-black shadow-sm hover:brightness-95"
                                    >
                                        <Link
                                            href={`/courses/${course?.id}/concepts/${activeConcept.id}`}
                                        >
                                            <PlayCircle className="size-4" />
                                            Resume Current Concept
                                            <ArrowRight className="size-3.5" />
                                        </Link>
                                    </Button>
                                )
                            ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                    {conceptCount > 0 && (
                                        <>
                                            <div className="hidden items-center gap-1.5 rounded-xl border border-border/70 bg-background/70 px-2.5 py-1.5 text-[11px] font-medium sm:inline-flex">
                                                <span className="inline-flex items-center gap-1 text-emerald-700 tabular-nums dark:text-emerald-400">
                                                    <Unlock className="size-3" />
                                                    {releasedCount} Open
                                                </span>
                                                <span
                                                    aria-hidden="true"
                                                    className="h-3 w-px bg-border"
                                                />
                                                <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                                                    <Lock className="size-3" />
                                                    {Math.max(
                                                        0,
                                                        conceptCount -
                                                            releasedCount,
                                                    )}{' '}
                                                    Locked
                                                </span>
                                            </div>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                aria-pressed={showStatusOverlay}
                                                onClick={onToggleStatusOverlay}
                                                className={`gap-1.5 rounded-xl px-3 text-xs font-medium transition ${
                                                    showStatusOverlay
                                                        ? 'border-emerald-500/50 bg-emerald-500/15 font-semibold text-emerald-800 hover:bg-emerald-500/20 dark:text-emerald-300'
                                                        : 'border-border/80 bg-background/70 text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                <Eye className="size-3.5" />
                                                <span>Show Status</span>
                                                <span
                                                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                                        showStatusOverlay
                                                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {showStatusOverlay
                                                        ? 'ON'
                                                        : 'OFF'}
                                                </span>
                                            </Button>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                aria-pressed={isListOpen}
                                                onClick={onToggleList}
                                                className={`gap-1.5 rounded-xl px-3 text-xs font-medium transition ${
                                                    isListOpen
                                                        ? 'border-amber-400 bg-amber-400/15 font-semibold text-amber-800 hover:bg-amber-400/25 dark:text-amber-300'
                                                        : 'border-border/80 bg-background/70 text-muted-foreground hover:border-amber-400/60 hover:text-foreground'
                                                }`}
                                            >
                                                <List className="size-3.5" />
                                                <span>Concepts List</span>
                                                {pendingSubmissionsCount >
                                                    0 && (
                                                    <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950 tabular-nums">
                                                        {
                                                            pendingSubmissionsCount
                                                        }
                                                    </span>
                                                )}
                                            </Button>
                                        </>
                                    )}

                                    <Button
                                        type="button"
                                        className="gap-1.5 rounded-xl bg-alpha px-4 font-semibold shadow-sm"
                                        onClick={onAdd}
                                    >
                                        <Plus className="size-4" />
                                        <TransText
                                            en="Add Concept"
                                            fr="Add Concept"
                                            ar="Add Concept"
                                        />
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Floating Student Course Progress HUD */}
                    {isStudentView && conceptCount > 0 && (
                        <div className="flex flex-col gap-2.5 rounded-2xl border border-alpha/30 bg-gradient-to-r from-amber-500/10 via-background/85 to-emerald-500/10 px-4 py-3 shadow-xs backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2 font-semibold text-foreground">
                                        <CheckCircle2 className="size-4 text-emerald-500" />
                                        <span className="tabular-nums">
                                            {completedCount} / {conceptCount}{' '}
                                            Concepts Completed
                                        </span>
                                        {activeConcept && (
                                            <span className="hidden rounded-full border border-alpha/40 bg-alpha/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 sm:inline-flex dark:text-alpha">
                                                {activeConcept.title
                                                    ? `Active: ${activeConcept.title}`
                                                    : `Active: Step ${String(activeConceptStep ?? 1).padStart(2, '0')}`}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums dark:border-alpha/40 dark:bg-alpha/20 dark:text-alpha">
                                            <Sparkles className="size-3" />
                                            {studentTotalXp} XP
                                        </span>
                                        <span className="font-bold text-amber-700 tabular-nums dark:text-alpha">
                                            {progressPercent}% Complete
                                        </span>
                                    </div>
                                </div>

                                <div className="h-2 w-full overflow-hidden rounded-full bg-muted/90">
                                    <motion.div
                                        className="h-full rounded-full bg-gradient-to-r from-amber-400 via-alpha to-emerald-500"
                                        initial={{ width: 0 }}
                                        animate={{
                                            width: `${progressPercent}%`,
                                        }}
                                        transition={{
                                            duration: 0.65,
                                            ease: [0.16, 1, 0.3, 1],
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Secondary toolbar: Search + type filters when course has concepts */}
                    {conceptCount > 0 &&
                        (!isStudentView || availableTypes.length > 0) && (
                            <div className="flex flex-col gap-2 border-t border-border/50 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
                                {!isStudentView && (
                                    <div className="relative w-full sm:max-w-xs">
                                        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) =>
                                                onSearchChange?.(e.target.value)
                                            }
                                            placeholder="Filter concepts by title or summary..."
                                            className="h-8 rounded-lg bg-background/70 pr-8 pl-8 text-xs"
                                            aria-label="Filter concepts"
                                        />
                                        {searchQuery && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onSearchChange?.('')
                                                }
                                                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                                                aria-label="Clear search"
                                            >
                                                <X className="size-3.5" />
                                            </button>
                                        )}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-1.5">
                                    {availableTypes.length > 0 && (
                                        <>
                                            <FilterPill
                                                active={typeFilter === 'all'}
                                                onClick={() =>
                                                    onTypeFilterChange?.('all')
                                                }
                                            >
                                                <Sparkles className="size-3" />
                                                All
                                            </FilterPill>
                                            {availableTypes.map((type) => (
                                                <FilterPill
                                                    key={type}
                                                    active={
                                                        typeFilter.toLowerCase() ===
                                                        type.toLowerCase()
                                                    }
                                                    onClick={() =>
                                                        onTypeFilterChange?.(
                                                            type,
                                                        )
                                                    }
                                                >
                                                    {type}
                                                </FilterPill>
                                            ))}
                                        </>
                                    )}

                                    {hasActiveFilter && (
                                        <button
                                            type="button"
                                            onClick={onResetFilters}
                                            className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                        >
                                            <X className="size-3" />
                                            Reset
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                </div>
            </div>
        </motion.header>
    );
}

function FilterPill({ active, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                active
                    ? 'border-alpha/60 bg-alpha/15 text-amber-700 dark:text-alpha'
                    : 'border-border/70 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground'
            }`}
        >
            {children}
        </button>
    );
}
