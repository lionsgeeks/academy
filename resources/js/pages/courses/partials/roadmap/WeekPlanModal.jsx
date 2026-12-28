import { router } from '@inertiajs/react';
import {
    CalendarRange,
    Check,
    Lock,
    Plus,
    Save,
    Search,
    Sparkles,
    Unlock,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { formatStepNumber } from './conceptHelpers';

function buildDraftFromPlan(plan, weekCount = 0) {
    if (!plan) {
        return {
            id: null,
            title: `Week ${weekCount + 1}`,
            goal: '',
            starts_at: '',
            ends_at: '',
            is_active: true,
            concept_ids: [],
            unlock_concepts: true,
        };
    }

    return {
        id: plan.id,
        title: plan.title ?? '',
        goal: plan.goal ?? '',
        starts_at: plan.starts_at ?? '',
        ends_at: plan.ends_at ?? '',
        is_active: Boolean(plan.is_active),
        concept_ids: Array.isArray(plan.concept_ids)
            ? plan.concept_ids.map((id) => Number(id))
            : [],
        unlock_concepts: false,
    };
}

export default function WeekPlanModal({
    courseId,
    open = false,
    onOpenChange,
    concepts = [],
    weekPlans = [],
    activeWeekPlan = null,
    initialPlanId = null,
    createNew = false,
}) {
    const [editingPlanId, setEditingPlanId] = useState(null);
    const [draft, setDraft] = useState(() =>
        buildDraftFromPlan(activeWeekPlan, weekPlans.length),
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isActivatingId, setIsActivatingId] = useState(null);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (!open) {
            return;
        }

        if (createNew) {
            setEditingPlanId('new');
            setDraft(buildDraftFromPlan(null, weekPlans.length));
        } else {
            const matchedPlan =
                (initialPlanId
                    ? weekPlans.find((plan) => plan.id === initialPlanId)
                    : null) ??
                activeWeekPlan ??
                weekPlans[0] ??
                null;
            setEditingPlanId(matchedPlan?.id ?? 'new');
            setDraft(buildDraftFromPlan(matchedPlan, weekPlans.length));
        }

        setSearchQuery('');
        setErrors({});
    }, [open, initialPlanId, createNew, activeWeekPlan, weekPlans]);

    const handleSelectPlanTab = (plan) => {
        setErrors({});
        if (!plan) {
            setEditingPlanId('new');
            setDraft(buildDraftFromPlan(null, weekPlans.length));
            return;
        }
        setEditingPlanId(plan.id);
        setDraft(buildDraftFromPlan(plan, weekPlans.length));
    };

    const selectedSet = useMemo(
        () => new Set(draft.concept_ids),
        [draft.concept_ids],
    );

    const assignedElsewhereMap = useMemo(() => {
        const map = new Map();
        const currentPlanId = draft.id ? Number(draft.id) : null;

        weekPlans.forEach((plan) => {
            if (currentPlanId !== null && Number(plan.id) === currentPlanId) {
                return;
            }

            (plan.concept_ids ?? []).forEach((cid) => {
                const numericId = Number(cid);
                if (!map.has(numericId)) {
                    map.set(numericId, plan.title);
                }
            });
        });

        return map;
    }, [weekPlans, draft.id]);

    const selectableConceptIds = useMemo(
        () =>
            concepts
                .map((c) => Number(c.id))
                .filter((id) => !assignedElsewhereMap.has(id)),
        [concepts, assignedElsewhereMap],
    );

    const indexedConcepts = useMemo(
        () =>
            concepts.map((concept, index) => ({
                concept,
                stepLabel: formatStepNumber(index),
            })),
        [concepts],
    );

    const filteredConcepts = useMemo(() => {
        const trimmed = searchQuery.trim().toLowerCase();
        if (!trimmed) {
            return indexedConcepts;
        }
        return indexedConcepts.filter(
            ({ concept, stepLabel }) =>
                (concept.title ?? '').toLowerCase().includes(trimmed) ||
                stepLabel.includes(trimmed),
        );
    }, [indexedConcepts, searchQuery]);

    const toggleConcept = (conceptId) => {
        const id = Number(conceptId);
        if (assignedElsewhereMap.has(id)) {
            return;
        }

        setDraft((prev) => ({
            ...prev,
            concept_ids: prev.concept_ids.includes(id)
                ? prev.concept_ids.filter((item) => item !== id)
                : [...prev.concept_ids, id],
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!courseId || !draft.title.trim() || isSaving) {
            return;
        }

        setIsSaving(true);
        setErrors({});

        const payload = {
            title: draft.title.trim(),
            goal: draft.goal.trim() || null,
            starts_at: draft.starts_at || null,
            ends_at: draft.ends_at || null,
            is_active: Boolean(draft.is_active),
            concept_ids: draft.concept_ids,
            unlock_concepts: Boolean(draft.unlock_concepts),
        };

        const isUpdating = Boolean(draft.id);
        const url = isUpdating
            ? `/courses/${courseId}/week-plans/${draft.id}`
            : `/courses/${courseId}/week-plans`;

        const method = isUpdating ? 'put' : 'post';

        router[method](url, payload, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    isUpdating
                        ? `"${payload.title}" updated.`
                        : `"${payload.title}" saved.`,
                );
                onOpenChange?.(false);
            },
            onError: (validationErrors) => {
                setErrors(validationErrors || {});
                toast.error(
                    validationErrors?.concept_ids ||
                        'Please check the weekly plan fields.',
                );
            },
            onFinish: () => setIsSaving(false),
        });
    };

    const handleQuickActivate = (plan) => {
        if (!courseId || !plan?.id || plan.is_active || isActivatingId) {
            return;
        }

        setIsActivatingId(plan.id);
        router.patch(
            `/courses/${courseId}/week-plans/${plan.id}/activate`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Switched active week to "${plan.title}".`);
                    onOpenChange?.(false);
                },
                onError: () =>
                    toast.error('Could not activate this week plan.'),
                onFinish: () => setIsActivatingId(null),
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-white p-0 sm:max-w-xl dark:bg-zinc-950">
                <div className="h-[2px] w-full bg-[linear-gradient(90deg,var(--color-alpha),transparent_75%)]" />

                <div className="p-5">
                    <DialogHeader className="space-y-1 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
                        <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/12 text-amber-600 dark:text-amber-400">
                                <CalendarRange className="size-4.5" />
                            </span>
                            <div className="min-w-0">
                                <DialogTitle className="text-base">
                                    Program of the Week
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    Choose which concepts belong to this week
                                    and optionally unlock them immediately.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    {weekPlans.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            {weekPlans.map((plan) => {
                                const isSelectedTab = editingPlanId === plan.id;

                                return (
                                    <button
                                        key={plan.id}
                                        type="button"
                                        onClick={() =>
                                            handleSelectPlanTab(plan)
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                                            isSelectedTab
                                                ? 'border-amber-400 bg-amber-400/15 font-semibold text-amber-900 dark:text-amber-300'
                                                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-amber-400/50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                                        }`}
                                    >
                                        <span>{plan.title}</span>
                                        {plan.is_active && (
                                            <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 uppercase dark:text-emerald-400">
                                                Active
                                            </span>
                                        )}
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() => handleSelectPlanTab(null)}
                                className={`inline-flex items-center gap-1 rounded-xl border border-dashed px-2.5 py-1 text-xs font-medium transition ${
                                    editingPlanId === 'new'
                                        ? 'border-amber-400 bg-amber-400/15 font-semibold text-amber-900 dark:text-amber-300'
                                        : 'border-zinc-300 text-zinc-600 hover:border-amber-400 dark:border-zinc-700 dark:text-zinc-400'
                                }`}
                            >
                                <Plus className="size-3" />
                                New Week
                            </button>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                                <Label
                                    htmlFor="week-title"
                                    className="text-xs font-medium"
                                >
                                    Title
                                </Label>
                                <Input
                                    id="week-title"
                                    value={draft.title}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            title: e.target.value,
                                        }))
                                    }
                                    placeholder="e.g. Week 1"
                                    className="mt-1 h-9"
                                    required
                                />
                                {errors.title && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.title}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label
                                    htmlFor="week-starts-at"
                                    className="text-xs font-medium"
                                >
                                    Starts
                                </Label>
                                <Input
                                    id="week-starts-at"
                                    type="date"
                                    value={draft.starts_at}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            starts_at: e.target.value,
                                        }))
                                    }
                                    className="mt-1 h-9"
                                />
                                {errors.starts_at && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.starts_at}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label
                                    htmlFor="week-ends-at"
                                    className="text-xs font-medium"
                                >
                                    Ends
                                </Label>
                                <Input
                                    id="week-ends-at"
                                    type="date"
                                    value={draft.ends_at}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            ends_at: e.target.value,
                                        }))
                                    }
                                    className="mt-1 h-9"
                                />
                                {errors.ends_at && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.ends_at}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <Label
                                htmlFor="week-goal"
                                className="text-xs font-medium"
                            >
                                Weekly Goal (optional)
                            </Label>
                            <Input
                                id="week-goal"
                                value={draft.goal}
                                onChange={(e) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        goal: e.target.value,
                                    }))
                                }
                                placeholder="e.g. Master variables, loops, and your first DOM project"
                                className="mt-1 h-9"
                                maxLength={500}
                            />
                            {errors.goal && (
                                <p className="mt-1 text-xs text-rose-500">
                                    {errors.goal}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label className="text-xs font-medium">
                                    Concepts ({draft.concept_ids.length}{' '}
                                    selected)
                                </Label>
                                <div className="flex items-center gap-2 text-xs">
                                    <button
                                        type="button"
                                        disabled={
                                            selectableConceptIds.length === 0
                                        }
                                        onClick={() =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                concept_ids:
                                                    selectableConceptIds,
                                            }))
                                        }
                                        className="font-medium text-amber-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 dark:text-amber-400"
                                    >
                                        Select all
                                    </button>
                                    <span className="text-zinc-300 dark:text-zinc-700">
                                        ·
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                concept_ids: [],
                                            }))
                                        }
                                        className="text-zinc-500 hover:text-zinc-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200"
                                    >
                                        Clear
                                    </button>
                                </div>
                            </div>

                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Filter concepts..."
                                    className="h-8 bg-zinc-50 pl-8 text-xs dark:bg-zinc-900"
                                />
                            </div>

                            <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-1.5 dark:border-zinc-800 dark:bg-zinc-900/50">
                                {filteredConcepts.length === 0 ? (
                                    <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                                        No concepts match "{searchQuery}".
                                    </p>
                                ) : (
                                    filteredConcepts.map(
                                        ({ concept, stepLabel }) => {
                                            const conceptId = Number(
                                                concept.id,
                                            );
                                            const assignedWeekTitle =
                                                assignedElsewhereMap.get(
                                                    conceptId,
                                                ) ?? null;
                                            const isDisabledByOtherWeek =
                                                assignedWeekTitle !== null;
                                            const checked =
                                                !isDisabledByOtherWeek &&
                                                selectedSet.has(conceptId);
                                            const isReleased = Boolean(
                                                concept.is_released,
                                            );

                                            return (
                                                <button
                                                    key={concept.id}
                                                    type="button"
                                                    disabled={
                                                        isDisabledByOtherWeek
                                                    }
                                                    onClick={() =>
                                                        toggleConcept(
                                                            concept.id,
                                                        )
                                                    }
                                                    title={
                                                        isDisabledByOtherWeek
                                                            ? `Already assigned to ${assignedWeekTitle}`
                                                            : undefined
                                                    }
                                                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${
                                                        isDisabledByOtherWeek
                                                            ? 'cursor-not-allowed border-zinc-200/60 bg-zinc-100/70 opacity-60 dark:border-zinc-800/60 dark:bg-zinc-900/40'
                                                            : checked
                                                              ? 'border-amber-400/50 bg-amber-500/10 dark:border-amber-400/40 dark:bg-amber-400/12'
                                                              : 'border-transparent bg-white hover:border-zinc-200 dark:bg-zinc-950/70 dark:hover:border-zinc-800'
                                                    }`}
                                                >
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <span
                                                            className={`flex size-4 shrink-0 items-center justify-center rounded border transition ${
                                                                isDisabledByOtherWeek
                                                                    ? 'border-zinc-300/70 bg-zinc-200/70 dark:border-zinc-700 dark:bg-zinc-800'
                                                                    : checked
                                                                      ? 'border-amber-500 bg-amber-400 text-zinc-950'
                                                                      : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900'
                                                            }`}
                                                        >
                                                            {checked && (
                                                                <Check className="size-3 stroke-[3]" />
                                                            )}
                                                        </span>
                                                        <span className="font-mono text-[11px] font-bold text-zinc-500 tabular-nums dark:text-zinc-400">
                                                            {stepLabel}
                                                        </span>
                                                        <span className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                                            {concept.title}
                                                        </span>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-1.5">
                                                        {isDisabledByOtherWeek && (
                                                            <span className="rounded-full border border-zinc-300/80 bg-zinc-200/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                                                In{' '}
                                                                {
                                                                    assignedWeekTitle
                                                                }
                                                            </span>
                                                        )}

                                                        <span
                                                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                                                isReleased
                                                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                                                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                            }`}
                                                        >
                                                            {isReleased ? (
                                                                <>
                                                                    <Unlock className="size-2.5" />
                                                                    Open
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Lock className="size-2.5" />
                                                                    Locked
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        },
                                    )
                                )}
                            </div>

                            {errors.concept_ids && (
                                <p className="text-xs text-rose-500">
                                    {errors.concept_ids}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/50">
                            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                                <input
                                    type="checkbox"
                                    checked={draft.unlock_concepts}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            unlock_concepts: e.target.checked,
                                        }))
                                    }
                                    className="size-3.5 rounded border-zinc-300 accent-amber-500"
                                />
                                <span className="font-medium">
                                    Unlock selected concepts now
                                </span>
                            </label>

                            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                                <input
                                    type="checkbox"
                                    checked={draft.is_active}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            is_active: e.target.checked,
                                        }))
                                    }
                                    className="size-3.5 rounded border-zinc-300 accent-amber-500"
                                />
                                <span className="font-medium">
                                    Set as active week
                                </span>
                            </label>
                        </div>

                        <DialogFooter className="border-t border-zinc-200/80 pt-3 sm:justify-between dark:border-zinc-800">
                            <div>
                                {draft.id && !draft.is_active && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isActivatingId === draft.id}
                                        onClick={() => {
                                            const plan = weekPlans.find(
                                                (p) => p.id === draft.id,
                                            );
                                            if (plan) {
                                                handleQuickActivate(plan);
                                            }
                                        }}
                                        className="gap-1.5 rounded-xl text-xs"
                                    >
                                        <Sparkles className="size-3 text-amber-500" />
                                        Set Active Only
                                    </Button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => onOpenChange?.(false)}
                                    disabled={isSaving}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={!draft.title.trim() || isSaving}
                                    className="gap-1.5 rounded-xl bg-alpha font-semibold text-black hover:bg-alpha/90"
                                >
                                    {isSaving ? (
                                        <Spinner className="size-4" />
                                    ) : (
                                        <Save className="size-3.5" />
                                    )}
                                    Save Week Plan
                                </Button>
                            </div>
                        </DialogFooter>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
