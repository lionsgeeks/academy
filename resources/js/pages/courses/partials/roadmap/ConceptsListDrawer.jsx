import { router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    CalendarRange,
    CheckCircle2,
    ChevronDown,
    Layers,
    Lock,
    Pencil,
    Plus,
    Search,
    SearchX,
    Sparkles,
    Unlock,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatStepNumber, formatWeekDateRange } from './conceptHelpers';

export default function ConceptsListDrawer({
    open = false,
    onClose,
    courseId,
    concepts = [],
    weekPlans = [],
    activeWeekPlan = null,
    exerciseSubmissions = [],
    reviewingSubmissionId = null,
    onReviewSubmission,
    releasingConceptId = null,
    isBulkSaving = false,
    onToggleRelease,
    onBulkToggleRelease,
    onFocusConcept,
    onEditWeekPlan,
    onCreateWeekPlan,
}) {
    const [drawerTab, setDrawerTab] = useState('concepts');
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [expandedWeekId, setExpandedWeekId] = useState(
        () => activeWeekPlan?.id ?? null,
    );
    const [activatingWeekId, setActivatingWeekId] = useState(null);
    const [submissionFilter, setSubmissionFilter] = useState('pending');
    const [submissionFeedbacks, setSubmissionFeedbacks] = useState({});

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, onClose]);

    useEffect(() => {
        if (expandedWeekId === null) {
            return;
        }

        const stillExists = weekPlans.some(
            (plan) => plan.id === expandedWeekId,
        );
        if (!stillExists) {
            setExpandedWeekId(activeWeekPlan?.id ?? null);
        }
    }, [weekPlans, activeWeekPlan?.id, expandedWeekId]);

    const unlockedCount = useMemo(
        () => concepts.filter((concept) => Boolean(concept.is_released)).length,
        [concepts],
    );
    const lockedCount = concepts.length - unlockedCount;

    const pendingSubmissionsCount = useMemo(
        () =>
            exerciseSubmissions.filter((item) => item.status === 'pending')
                .length,
        [exerciseSubmissions],
    );

    const filteredSubmissions = useMemo(() => {
        if (submissionFilter === 'all') {
            return exerciseSubmissions;
        }
        if (submissionFilter === 'refused') {
            return exerciseSubmissions.filter(
                (item) =>
                    item.status === 'rejected' || item.status === 'refused',
            );
        }
        return exerciseSubmissions.filter(
            (item) => item.status === submissionFilter,
        );
    }, [exerciseSubmissions, submissionFilter]);

    const indexedConcepts = useMemo(
        () =>
            concepts.map((concept, index) => ({
                concept,
                index,
                stepNumber: formatStepNumber(index),
            })),
        [concepts],
    );

    const filteredItems = useMemo(() => {
        const trimmed = query.trim().toLowerCase();

        return indexedConcepts.filter(({ concept, index, stepNumber }) => {
            if (filter === 'unlocked' && !concept.is_released) {
                return false;
            }
            if (filter === 'locked' && concept.is_released) {
                return false;
            }
            if (!trimmed) {
                return true;
            }

            const titleText = String(concept.title ?? '').toLowerCase();
            const rawStep = String(index + 1);
            return (
                titleText.includes(trimmed) ||
                stepNumber.toLowerCase().includes(trimmed) ||
                rawStep === trimmed
            );
        });
    }, [indexedConcepts, filter, query]);

    const visibleIds = useMemo(
        () => filteredItems.map(({ concept }) => concept.id),
        [filteredItems],
    );
    const allShownUnlocked =
        filteredItems.length > 0 &&
        filteredItems.every(({ concept }) => Boolean(concept.is_released));
    const allShownLocked =
        filteredItems.length > 0 &&
        filteredItems.every(({ concept }) => !concept.is_released);

    const filterOptions = [
        { id: 'all', label: 'All', count: concepts.length },
        { id: 'unlocked', label: 'Unlocked', count: unlockedCount },
        { id: 'locked', label: 'Locked', count: lockedCount },
    ];

    const hasActiveControls = filter !== 'all' || query.trim() !== '';

    const handleSetActiveWeek = (plan) => {
        if (!courseId || !plan?.id || plan.is_active || activatingWeekId) {
            return;
        }

        setActivatingWeekId(plan.id);
        router.patch(
            `/courses/${courseId}/week-plans/${plan.id}/activate`,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setExpandedWeekId(plan.id);
                    toast.success(`Set "${plan.title}" as active week.`);
                },
                onError: () => toast.error('Could not activate this week.'),
                onFinish: () => setActivatingWeekId(null),
            },
        );
    };

    const toggleWeekAccordion = (planId) => {
        setExpandedWeekId((current) => (current === planId ? null : planId));
    };

    return (
        <AnimatePresence>
            {open && (
                <div
                    className="fixed inset-0 z-50 flex justify-end"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Concepts and weeks manager"
                >
                    {/* Click-outside backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-zinc-900/20 backdrop-blur-[2px] dark:bg-black/60"
                    />

                    {/* Theme-aware slide-over drawer */}
                    <motion.aside
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{
                            type: 'spring',
                            stiffness: 340,
                            damping: 32,
                        }}
                        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white text-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    >
                        <div className="pointer-events-none h-[2px] w-full bg-[linear-gradient(90deg,#f59e0b,transparent_80%)]" />

                        {/* Header + Concepts / Weeks switcher */}
                        <div className="space-y-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        Concepts & Weeks
                                    </h2>
                                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                        {drawerTab === 'concepts'
                                            ? 'Manage student access across all roadmap steps.'
                                            : drawerTab === 'weeks'
                                              ? 'Curate weekly plans and jump directly to steps.'
                                              : 'Approve student exercise submissions or mark them refused.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close concepts list"
                                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>

                            <div className="grid grid-cols-3 gap-1 rounded-xl border border-zinc-200/80 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900/80">
                                <button
                                    type="button"
                                    onClick={() => setDrawerTab('concepts')}
                                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                                        drawerTab === 'concepts'
                                            ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <Layers className="size-3.5 text-amber-500" />
                                    <span>Concepts</span>
                                    <span className="rounded-full bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums dark:bg-zinc-800">
                                        {concepts.length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setDrawerTab('weeks')}
                                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                                        drawerTab === 'weeks'
                                            ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <CalendarRange className="size-3.5 text-amber-500" />
                                    <span>Weeks</span>
                                    <span className="rounded-full bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums dark:bg-zinc-800">
                                        {weekPlans.length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setDrawerTab('submissions')}
                                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                                        drawerTab === 'submissions'
                                            ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                                    }`}
                                >
                                    <CheckCircle2 className="size-3.5 text-amber-500" />
                                    <span>Review</span>
                                    <span
                                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                            pendingSubmissionsCount > 0
                                                ? 'bg-amber-400 text-zinc-950'
                                                : 'bg-zinc-200/70 dark:bg-zinc-800'
                                        }`}
                                    >
                                        {pendingSubmissionsCount > 0
                                            ? pendingSubmissionsCount
                                            : exerciseSubmissions.length}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {drawerTab === 'concepts' ? (
                            <>
                                {/* Search + Filter pills */}
                                <div className="space-y-3 border-b border-zinc-200 px-5 py-3 dark:border-zinc-800">
                                    <div className="relative">
                                        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                                        <input
                                            type="text"
                                            value={query}
                                            onChange={(e) =>
                                                setQuery(e.target.value)
                                            }
                                            placeholder="Search by concept title or number..."
                                            aria-label="Search concepts"
                                            className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-8 pl-8.5 text-xs text-zinc-900 transition outline-none placeholder:text-zinc-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
                                        />
                                        {query && (
                                            <button
                                                type="button"
                                                onClick={() => setQuery('')}
                                                aria-label="Clear search"
                                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-zinc-400 transition hover:text-zinc-700 dark:hover:text-zinc-200"
                                            >
                                                <X className="size-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {filterOptions.map((option) => {
                                            const active = filter === option.id;
                                            return (
                                                <button
                                                    key={option.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setFilter(option.id)
                                                    }
                                                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition ${
                                                        active
                                                            ? 'border-amber-400 bg-amber-400 font-medium text-zinc-950 shadow-xs'
                                                            : 'border-zinc-200/80 bg-zinc-100 text-zinc-600 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                                                    }`}
                                                >
                                                    <span>{option.label}</span>
                                                    <span
                                                        className={`py-0.2 rounded-full px-1.5 text-[10px] tabular-nums ${
                                                            active
                                                                ? 'bg-zinc-950/12 text-zinc-950'
                                                                : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                                                        }`}
                                                    >
                                                        {option.count}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* List */}
                                <div className="modal-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
                                    {filteredItems.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 px-6 py-12 text-center dark:border-zinc-800">
                                            <SearchX className="size-7 text-zinc-400 dark:text-zinc-500" />
                                            <p className="mt-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                                No concepts match this filter
                                            </p>
                                            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                                Try clearing the search query or
                                                switching filters.
                                            </p>
                                            {hasActiveControls && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setFilter('all');
                                                        setQuery('');
                                                    }}
                                                    className="mt-3 h-7 rounded-lg border-zinc-200 text-xs text-zinc-700 dark:border-zinc-800 dark:text-zinc-300"
                                                >
                                                    Reset filters
                                                </Button>
                                            )}
                                        </div>
                                    ) : (
                                        filteredItems.map(
                                            ({ concept, stepNumber }) => {
                                                const isReleased = Boolean(
                                                    concept.is_released,
                                                );
                                                const isBusy =
                                                    isBulkSaving ||
                                                    releasingConceptId ===
                                                        concept.id;

                                                return (
                                                    <div
                                                        key={concept.id}
                                                        className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5 transition hover:bg-zinc-100 dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:hover:bg-zinc-900"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <span className="w-6 shrink-0 font-mono text-xs font-semibold text-zinc-500 tabular-nums dark:text-zinc-400">
                                                                {stepNumber}
                                                            </span>

                                                            <div className="min-w-0">
                                                                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                                                    {
                                                                        concept.title
                                                                    }
                                                                </p>
                                                                <span
                                                                    className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                                        isReleased
                                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                                    }`}
                                                                >
                                                                    {isReleased ? (
                                                                        <>
                                                                            <Unlock className="size-2.5" />
                                                                            Unlocked
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <Lock className="size-2.5" />
                                                                            Locked
                                                                        </>
                                                                    )}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            role="switch"
                                                            aria-checked={
                                                                isReleased
                                                            }
                                                            aria-label={`Toggle access for ${concept.title}`}
                                                            disabled={isBusy}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                onToggleRelease?.(
                                                                    concept,
                                                                );
                                                            }}
                                                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:opacity-50 ${
                                                                isReleased
                                                                    ? 'border-emerald-500/35 bg-emerald-500/20'
                                                                    : 'border-zinc-300 bg-zinc-200/80 dark:border-zinc-700 dark:bg-zinc-800'
                                                            }`}
                                                        >
                                                            <span
                                                                className={`inline-block size-4 rounded-full shadow-xs transition-transform ${
                                                                    isReleased
                                                                        ? 'translate-x-5.5 bg-emerald-500 dark:bg-emerald-400'
                                                                        : 'translate-x-1 bg-white dark:bg-zinc-400'
                                                                }`}
                                                            />
                                                        </button>
                                                    </div>
                                                );
                                            },
                                        )
                                    )}
                                </div>

                                {/* Sticky Footer Quick Actions */}
                                {concepts.length > 0 && (
                                    <div className="flex items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50/80 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-950">
                                        <span className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                                            {filteredItems.length} shown
                                        </span>

                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={
                                                    visibleIds.length === 0 ||
                                                    allShownUnlocked ||
                                                    isBulkSaving
                                                }
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    onBulkToggleRelease?.(
                                                        visibleIds,
                                                        true,
                                                    );
                                                }}
                                                className="h-8 gap-1.5 rounded-lg border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-40 dark:text-emerald-400"
                                            >
                                                <Unlock className="size-3" />
                                                Unlock all shown
                                            </Button>

                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={
                                                    visibleIds.length === 0 ||
                                                    allShownLocked ||
                                                    isBulkSaving
                                                }
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    onBulkToggleRelease?.(
                                                        visibleIds,
                                                        false,
                                                    );
                                                }}
                                                className="h-8 gap-1.5 rounded-lg border-rose-500/30 bg-rose-500/10 px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-500/20 disabled:opacity-40 dark:text-rose-400"
                                            >
                                                <Lock className="size-3" />
                                                Lock all shown
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : drawerTab === 'weeks' ? (
                            /* Weeks Management Tab — Sticky Action Bar + Vertical Accordion */
                            <>
                                <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3 dark:border-zinc-800">
                                    <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                            Weekly Schedule
                                        </span>
                                        <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 tabular-nums dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                                            {weekPlans.length}{' '}
                                            {weekPlans.length === 1
                                                ? 'week'
                                                : 'weeks'}
                                        </span>
                                    </div>

                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            onClose?.();
                                            onCreateWeekPlan?.();
                                        }}
                                        className="h-8 gap-1 rounded-xl border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-800 hover:border-amber-500 hover:bg-amber-500/20 dark:border-amber-400/35 dark:text-amber-300 dark:hover:bg-amber-400/20"
                                    >
                                        <Plus className="size-3.5" />
                                        New Week
                                    </Button>
                                </div>

                                <div className="modal-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
                                    {weekPlans.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 px-6 py-12 text-center dark:border-zinc-800">
                                            <Sparkles className="size-7 text-amber-500" />
                                            <p className="mt-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                                                No weekly programs yet
                                            </p>
                                            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                                Group concepts into Week 1, Week
                                                2, and beyond to organize your
                                                roadmap.
                                            </p>
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() => {
                                                    onClose?.();
                                                    onCreateWeekPlan?.();
                                                }}
                                                className="mt-3 h-8 gap-1.5 rounded-xl bg-alpha px-3 text-xs font-semibold text-black hover:bg-alpha/90"
                                            >
                                                <Plus className="size-3.5" />
                                                Create Week 1
                                            </Button>
                                        </div>
                                    ) : (
                                        weekPlans.map((plan) => {
                                            const isExpanded =
                                                expandedWeekId === plan.id;
                                            const dateRange =
                                                formatWeekDateRange(
                                                    plan.starts_at,
                                                    plan.ends_at,
                                                );
                                            const planConcepts =
                                                plan.concepts ?? [];
                                            const conceptCount =
                                                plan.total_concepts_count ??
                                                planConcepts.length;

                                            return (
                                                <div
                                                    key={plan.id}
                                                    className={`overflow-hidden rounded-xl border transition-colors ${
                                                        isExpanded
                                                            ? 'border-amber-400/55 bg-zinc-50/90 shadow-2xs dark:border-amber-400/40 dark:bg-zinc-900/70'
                                                            : plan.is_active
                                                              ? 'border-emerald-500/30 bg-white hover:bg-zinc-50 dark:border-emerald-500/25 dark:bg-zinc-950 dark:hover:bg-zinc-900'
                                                              : 'border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900'
                                                    }`}
                                                >
                                                    <button
                                                        type="button"
                                                        aria-expanded={
                                                            isExpanded
                                                        }
                                                        onClick={() =>
                                                            toggleWeekAccordion(
                                                                plan.id,
                                                            )
                                                        }
                                                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                                                    {plan.title}
                                                                </span>

                                                                {plan.is_active && (
                                                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                                        <CheckCircle2 className="size-2.5" />
                                                                        Active
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                                                                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 tabular-nums dark:bg-zinc-800/80 dark:text-zinc-300">
                                                                    {
                                                                        conceptCount
                                                                    }{' '}
                                                                    {conceptCount ===
                                                                    1
                                                                        ? 'concept'
                                                                        : 'concepts'}
                                                                </span>

                                                                {dateRange && (
                                                                    <span className="inline-flex items-center gap-1 text-[10px]">
                                                                        <CalendarRange className="size-2.5 text-amber-500" />
                                                                        {
                                                                            dateRange
                                                                        }
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <ChevronDown
                                                            className={`size-4 shrink-0 text-zinc-400 transition-transform duration-200 dark:text-zinc-500 ${
                                                                isExpanded
                                                                    ? 'rotate-180 text-amber-500 dark:text-amber-400'
                                                                    : ''
                                                            }`}
                                                        />
                                                    </button>

                                                    <AnimatePresence
                                                        initial={false}
                                                    >
                                                        {isExpanded && (
                                                            <motion.div
                                                                key={`week-body-${plan.id}`}
                                                                initial={{
                                                                    height: 0,
                                                                    opacity: 0,
                                                                }}
                                                                animate={{
                                                                    height: 'auto',
                                                                    opacity: 1,
                                                                }}
                                                                exit={{
                                                                    height: 0,
                                                                    opacity: 0,
                                                                }}
                                                                transition={{
                                                                    duration: 0.18,
                                                                    ease: 'easeOut',
                                                                }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="space-y-3 border-t border-zinc-200/80 px-3.5 py-3 dark:border-zinc-800/80">
                                                                    {plan.goal && (
                                                                        <p className="rounded-lg border border-zinc-200/70 bg-white/80 px-2.5 py-1.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-300">
                                                                            {
                                                                                plan.goal
                                                                            }
                                                                        </p>
                                                                    )}

                                                                    {planConcepts.length >
                                                                    0 ? (
                                                                        <div className="flex flex-wrap gap-1.5">
                                                                            {planConcepts.map(
                                                                                (
                                                                                    concept,
                                                                                ) => {
                                                                                    const stepLabel =
                                                                                        formatStepNumber(
                                                                                            concept.step_index ??
                                                                                                0,
                                                                                        );
                                                                                    const isLockedConcept =
                                                                                        !concept.is_released;

                                                                                    return (
                                                                                        <button
                                                                                            key={
                                                                                                concept.id
                                                                                            }
                                                                                            type="button"
                                                                                            onClick={() => {
                                                                                                onClose?.();
                                                                                                onFocusConcept?.(
                                                                                                    concept.id,
                                                                                                );
                                                                                            }}
                                                                                            title={`Jump to ${stepLabel}: ${concept.title}`}
                                                                                            className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition hover:border-amber-400/70 hover:bg-amber-500/12 ${
                                                                                                isLockedConcept
                                                                                                    ? 'border-zinc-200 bg-white text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                                                                                                    : 'border-amber-500/25 bg-amber-500/10 text-zinc-900 dark:border-amber-400/25 dark:text-zinc-100'
                                                                                            }`}
                                                                                        >
                                                                                            <span className="font-mono text-[10px] font-bold text-amber-600 tabular-nums dark:text-amber-400">
                                                                                                {
                                                                                                    stepLabel
                                                                                                }
                                                                                            </span>
                                                                                            <span className="truncate">
                                                                                                {
                                                                                                    concept.title
                                                                                                }
                                                                                            </span>
                                                                                            {isLockedConcept && (
                                                                                                <Lock className="size-3 shrink-0 text-rose-500 dark:text-rose-400" />
                                                                                            )}
                                                                                        </button>
                                                                                    );
                                                                                },
                                                                            )}
                                                                        </div>
                                                                    ) : (
                                                                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                                            No
                                                                            concepts
                                                                            assigned
                                                                            to
                                                                            this
                                                                            week
                                                                            yet.
                                                                        </p>
                                                                    )}

                                                                    <div className="flex items-center justify-between gap-2 pt-1">
                                                                        <div>
                                                                            {!plan.is_active && (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={
                                                                                        activatingWeekId ===
                                                                                        plan.id
                                                                                    }
                                                                                    onClick={(
                                                                                        e,
                                                                                    ) => {
                                                                                        e.preventDefault();
                                                                                        e.stopPropagation();
                                                                                        handleSetActiveWeek(
                                                                                            plan,
                                                                                        );
                                                                                    }}
                                                                                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-[11px] font-semibold text-zinc-700 transition hover:border-amber-400/60 hover:bg-amber-500/10 hover:text-amber-800 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-amber-300"
                                                                                >
                                                                                    <CheckCircle2 className="size-3 text-emerald-500" />
                                                                                    Set
                                                                                    Active
                                                                                </button>
                                                                            )}
                                                                        </div>

                                                                        <Button
                                                                            type="button"
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => {
                                                                                onClose?.();
                                                                                onEditWeekPlan?.(
                                                                                    plan.id,
                                                                                );
                                                                            }}
                                                                            className="h-7 gap-1 rounded-lg border-amber-500/30 bg-amber-500/10 px-2.5 text-xs font-medium text-amber-800 hover:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300"
                                                                        >
                                                                            <Pencil className="size-3" />
                                                                            Edit
                                                                            Week
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex flex-wrap gap-1.5 border-b border-zinc-200 px-5 py-3 dark:border-zinc-800">
                                    {[
                                        { key: 'pending', label: 'Pending' },
                                        { key: 'approved', label: 'Approved' },
                                        { key: 'refused', label: 'Refused' },
                                        { key: 'all', label: 'All' },
                                    ].map((pill) => (
                                        <button
                                            key={pill.key}
                                            type="button"
                                            onClick={() =>
                                                setSubmissionFilter(pill.key)
                                            }
                                            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                                                submissionFilter === pill.key
                                                    ? 'bg-amber-400 font-semibold text-zinc-950 shadow-xs'
                                                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                                            }`}
                                        >
                                            {pill.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-3">
                                    {filteredSubmissions.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-10 text-center dark:border-zinc-800">
                                            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                                No {submissionFilter}{' '}
                                                submissions
                                            </p>
                                            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                                                Student exercise solutions
                                                submitted here will appear for
                                                approval.
                                            </p>
                                        </div>
                                    ) : (
                                        filteredSubmissions.map(
                                            (submission) => {
                                                const isApproved =
                                                    submission.status ===
                                                    'approved';
                                                const isRefused =
                                                    submission.status ===
                                                        'rejected' ||
                                                    submission.status ===
                                                        'refused';
                                                const isBusy =
                                                    reviewingSubmissionId ===
                                                    submission.id;

                                                return (
                                                    <div
                                                        key={submission.id}
                                                        className="space-y-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3 text-xs dark:border-zinc-800/80 dark:bg-zinc-900/60"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="min-w-0">
                                                                <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                                                                    {
                                                                        submission.student_name
                                                                    }
                                                                </p>
                                                                <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                                                    {
                                                                        submission.concept_title
                                                                    }{' '}
                                                                    ·{' '}
                                                                    {
                                                                        submission.exercise_title
                                                                    }
                                                                </p>
                                                            </div>
                                                            <span
                                                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                                    isApproved
                                                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                                        : isRefused
                                                                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                                                                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                                                }`}
                                                            >
                                                                {isApproved
                                                                    ? `Approved (+${submission.xp_earned} XP)`
                                                                    : isRefused
                                                                      ? 'Refused'
                                                                      : `Pending (+${submission.xp_reward} XP)`}
                                                            </span>
                                                        </div>

                                                        {(submission.code_text ||
                                                            submission.submission_url) && (
                                                            <div className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-2 font-mono text-[11px] break-all text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                                                                {submission.code_text ||
                                                                    submission.submission_url}
                                                            </div>
                                                        )}

                                                        {!isApproved && (
                                                            <input
                                                                type="text"
                                                                value={
                                                                    submissionFeedbacks[
                                                                        submission
                                                                            .id
                                                                    ] ??
                                                                    submission.feedback ??
                                                                    ''
                                                                }
                                                                onChange={(e) =>
                                                                    setSubmissionFeedbacks(
                                                                        (
                                                                            prev,
                                                                        ) => ({
                                                                            ...prev,
                                                                            [submission.id]:
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                        }),
                                                                    )
                                                                }
                                                                placeholder="Optional coach feedback…"
                                                                className="h-8 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-[11px] text-zinc-900 placeholder:text-zinc-400 focus:border-amber-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                                                            />
                                                        )}

                                                        {isApproved ? (
                                                            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                                                <Lock className="size-3" />
                                                                XP locked at{' '}
                                                                {
                                                                    submission.xp_earned
                                                                }{' '}
                                                                XP
                                                            </p>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        isBusy
                                                                    }
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        onReviewSubmission?.(
                                                                            submission,
                                                                            'approved',
                                                                            submissionFeedbacks[
                                                                                submission
                                                                                    .id
                                                                            ] ??
                                                                                '',
                                                                        );
                                                                    }}
                                                                    className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500 px-2.5 text-[11px] font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                                                                >
                                                                    Approve (+
                                                                    {
                                                                        submission.xp_reward
                                                                    }{' '}
                                                                    XP)
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        isBusy
                                                                    }
                                                                    onClick={(
                                                                        e,
                                                                    ) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        onReviewSubmission?.(
                                                                            submission,
                                                                            'refused',
                                                                            submissionFeedbacks[
                                                                                submission
                                                                                    .id
                                                                            ] ??
                                                                                '',
                                                                        );
                                                                    }}
                                                                    className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                                                                >
                                                                    Refuse
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            },
                                        )
                                    )}
                                </div>
                            </>
                        )}
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>
    );
}
