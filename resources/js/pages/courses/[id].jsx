import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, PartyPopper, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import DeleteModal from '@/components/DeleteModal';
import { TransText } from '@/components/TransText';
import AppSidebarLayout from '@/layouts/app/app-sidebar-layout';
import StudentHeaderLayout from '@/layouts/app/student-header-layout';
import { getRandomConceptIconName } from '@/lib/conceptIcons';
import {
    store as storeConceptRoute,
    reorder as reorderConceptsRoute,
    update as updateConceptRoute,
    destroy as destroyConceptRoute,
} from '@/routes/courses/concepts-roadmap/concepts';
import { edit as editConceptRoute } from '@/routes/concept';
import ConceptModal from './partials/roadmap/ConceptModal';
import ConceptsRoadmap from './partials/roadmap/ConceptsRoadmap';
import RoadmapBackground from './partials/roadmap/RoadmapBackground';
import RoadmapTopBar from './partials/roadmap/RoadmapTopBar';
import WeekPlanModal from './partials/roadmap/WeekPlanModal';
import { emptyConceptForm } from './partials/roadmap/conceptHelpers';

function getXsrfToken() {
    if (typeof document === 'undefined') {
        return '';
    }

    const cookieRow = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));

    return cookieRow
        ? decodeURIComponent(cookieRow.split('=').slice(1).join('='))
        : '';
}

export default function CourseDetails({
    course,
    canManage = true,
    isStudentView: propIsStudentView,
    celebration = null,
    studentTotalXp = 0,
    activeWeekPlan = null,
    weekPlans = [],
    exerciseSubmissions = [],
}) {
    const { auth } = usePage().props;
    const roles = auth?.roles ?? [];
    const isStaff =
        roles.includes('admin') ||
        roles.includes('super_admin') ||
        roles.includes('coach');
    const isStudentView =
        (typeof propIsStudentView === 'boolean'
            ? propIsStudentView
            : !canManage) &&
        roles.includes('student') &&
        !isStaff;
    const [orderedConcepts, setOrderedConcepts] = useState(
        () => course?.concepts ?? [],
    );
    const [localWeekPlans, setLocalWeekPlans] = useState(() => weekPlans);
    const [localSubmissions, setLocalSubmissions] = useState(
        () => exerciseSubmissions,
    );
    const [reviewingSubmissionId, setReviewingSubmissionId] = useState(null);
    const [selectedConcept, setSelectedConcept] = useState(null);
    const [isConceptModalOpen, setIsConceptModalOpen] = useState(false);
    const [conceptToDelete, setConceptToDelete] = useState(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [isReordering, setIsReordering] = useState(false);
    const [unlockingConceptId, setUnlockingConceptId] = useState(null);
    const [releasingConceptId, setReleasingConceptId] = useState(null);
    const [updatingXpConceptId, setUpdatingXpConceptId] = useState(null);
    const [renamingConceptId, setRenamingConceptId] = useState(null);
    const [isListOpen, setIsListOpen] = useState(false);
    const [weekPlanModalState, setWeekPlanModalState] = useState({
        open: false,
        planId: null,
        createNew: false,
    });
    const [showStatusOverlay, setShowStatusOverlay] = useState(true);
    const [isSavingAccess, setIsSavingAccess] = useState(false);
    const [lockedNoticeConceptId, setLockedNoticeConceptId] = useState(null);
    const [showCelebration, setShowCelebration] = useState(() =>
        Boolean(celebration),
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const lockedNoticeTimerRef = useRef(null);

    useEffect(() => {
        setOrderedConcepts(course?.concepts ?? []);
    }, [course?.concepts]);

    useEffect(() => {
        setLocalWeekPlans(weekPlans);
    }, [weekPlans]);

    useEffect(() => {
        setLocalSubmissions(exerciseSubmissions);
    }, [exerciseSubmissions]);

    const pendingSubmissionsCount = useMemo(
        () =>
            localSubmissions.filter((item) => item.status === 'pending').length,
        [localSubmissions],
    );

    const handleReviewSubmission = async (
        submission,
        nextStatus,
        feedbackText = '',
    ) => {
        if (!submission?.id || reviewingSubmissionId === submission.id) {
            return;
        }

        if (submission.status === 'approved') {
            toast.info('Already approved — XP points are locked.');
            return;
        }

        setReviewingSubmissionId(submission.id);

        try {
            const response = await fetch(
                `/courses/${course.id}/concepts/${submission.concept_id}/submissions/${submission.id}/review`,
                {
                    method: 'PATCH',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-XSRF-TOKEN': getXsrfToken(),
                    },
                    body: JSON.stringify({
                        status: nextStatus,
                        feedback: feedbackText,
                    }),
                },
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data?.submission) {
                throw new Error(
                    data?.message || 'Unable to review submission.',
                );
            }

            setLocalSubmissions((prev) =>
                prev.map((item) =>
                    item.id === submission.id
                        ? { ...item, ...data.submission }
                        : item,
                ),
            );
            toast.success(
                data.message ||
                    (nextStatus === 'approved'
                        ? 'Submission approved!'
                        : 'Submission refused.'),
            );
        } catch (error) {
            toast.error(error?.message || 'Unable to review submission.');
        } finally {
            setReviewingSubmissionId(null);
        }
    };

    const localActiveWeekPlan = useMemo(
        () =>
            localWeekPlans.find((plan) => plan.is_active) ??
            activeWeekPlan ??
            null,
        [localWeekPlans, activeWeekPlan],
    );

    useEffect(() => {
        setShowCelebration(Boolean(celebration));
    }, [celebration]);

    useEffect(() => {
        return () => {
            if (lockedNoticeTimerRef.current) {
                window.clearTimeout(lockedNoticeTimerRef.current);
            }
        };
    }, []);

    const concepts = orderedConcepts;
    const completedConceptsCount = useMemo(
        () =>
            concepts.filter((concept) => concept.status === 'completed').length,
        [concepts],
    );
    const releasedConceptsCount = useMemo(
        () => concepts.filter((concept) => Boolean(concept.is_released)).length,
        [concepts],
    );
    const activeConcept = useMemo(
        () =>
            concepts.find((concept) => concept.status === 'current') ??
            concepts.find((concept) => concept.status === 'completed') ??
            null,
        [concepts],
    );

    const activeConceptIndex = useMemo(() => {
        if (!activeConcept) return null;
        const idx = concepts.findIndex(
            (concept) => concept.id === activeConcept.id,
        );
        return idx >= 0 ? idx + 1 : null;
    }, [concepts, activeConcept]);

    const form = useForm(emptyConceptForm);

    const availableTypes = useMemo(() => {
        const types = new Set();
        concepts.forEach((concept) => {
            const value = concept.type?.trim();
            if (value) types.add(value);
        });
        return Array.from(types);
    }, [concepts]);

    const filteredConcepts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return concepts
            .map((concept, index) => {
                const prevConcept = index > 0 ? concepts[index - 1] : null;
                const prevIsLocked =
                    prevConcept &&
                    ['schedule_locked', 'xp_locked', 'locked'].includes(
                        prevConcept.status,
                    );

                return {
                    concept,
                    stepIndex: index,
                    previousConceptTitle:
                        index > 0 && (!isStudentView || !prevIsLocked)
                            ? (prevConcept?.title ?? null)
                            : null,
                };
            })
            .filter(({ concept }) => {
                const matchesType =
                    typeFilter === 'all' ||
                    (concept.type?.trim().toLowerCase() ?? '') ===
                        typeFilter.toLowerCase();

                if (!matchesType) return false;
                if (!query) return true;

                const isLockedStudentConcept =
                    isStudentView &&
                    (!concept.is_released ||
                        ['schedule_locked', 'xp_locked', 'locked'].includes(
                            concept.status,
                        ));

                if (isLockedStudentConcept) {
                    return false;
                }

                const haystack =
                    `${concept.title ?? ''} ${concept.description ?? ''} ${concept.type ?? ''}`.toLowerCase();
                return haystack.includes(query);
            });
    }, [concepts, isStudentView, searchQuery, typeFilter]);

    const isFiltered = Boolean(searchQuery.trim()) || typeFilter !== 'all';

    const handleLockedConceptClick = (concept, previousTitle = null) => {
        if (!concept?.id) {
            return;
        }

        const prevLabel =
            concept.previous_concept_title ||
            previousTitle ||
            'the previous concept';

        const message =
            concept.status === 'schedule_locked'
                ? "Locked by your coach's weekly program schedule — even with enough XP, upcoming concepts stay locked until your coach releases them."
                : concept.status === 'xp_locked'
                  ? `Earn ${concept.xp_remaining ?? 0} more XP in ${prevLabel} to unlock`
                  : previousTitle
                    ? `Finish ${previousTitle} to unlock this step`
                    : 'Complete previous concept to unlock';

        toast.info(message);

        if (lockedNoticeTimerRef.current) {
            window.clearTimeout(lockedNoticeTimerRef.current);
        }

        setLockedNoticeConceptId(concept.id);
        lockedNoticeTimerRef.current = window.setTimeout(() => {
            setLockedNoticeConceptId(null);
        }, 2600);
    };

    const handleAddConcept = () => {
        if (isStudentView) {
            return;
        }

        setSelectedConcept(null);
        form.clearErrors();
        form.setData({
            ...emptyConceptForm,
            icon: getRandomConceptIconName(),
        });
        setIsConceptModalOpen(true);
    };

    const handleEditConcept = (concept) => {
        if (isStudentView) {
            return;
        }

        setSelectedConcept(concept);
        form.clearErrors();
        form.setData({
            title: concept.title ?? '',
            icon: concept.icon ?? concept.emoji ?? '',
            description: concept.description ?? '',
            type: concept.type ?? '',
            is_unlocked: Boolean(concept.is_unlocked),
            is_released: Boolean(concept.is_released),
            required_xp: Number(concept.required_xp ?? 0),
        });
        setIsConceptModalOpen(true);
    };

    const handleToggleConceptUnlock = (concept) => {
        if (
            isStudentView ||
            !concept?.id ||
            unlockingConceptId === concept.id
        ) {
            return;
        }

        setUnlockingConceptId(concept.id);

        router.patch(
            `/courses/${course.id}/concepts-roadmap/concepts/${concept.id}/toggle-unlock`,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setUnlockingConceptId(null),
            },
        );
    };

    const applyBulkConceptAccess = async (
        targetIds,
        nextReleased,
        { customToast = null, singleConceptId = null } = {},
    ) => {
        const uniqueIds = Array.from(
            new Set((targetIds || []).map((id) => Number(id)).filter(Boolean)),
        );

        if (isStudentView || isSavingAccess || uniqueIds.length === 0) {
            return;
        }

        const idSet = new Set(uniqueIds);
        const previousConceptsSnapshot = orderedConcepts;
        const previousWeekPlansSnapshot = localWeekPlans;
        const targetBoolean = Boolean(nextReleased);

        if (singleConceptId) {
            setReleasingConceptId(singleConceptId);
        } else {
            setIsSavingAccess(true);
        }

        setOrderedConcepts((prev) =>
            prev.map((item) =>
                idSet.has(Number(item.id))
                    ? { ...item, is_released: targetBoolean }
                    : item,
            ),
        );
        setLocalWeekPlans((prev) =>
            prev.map((plan) => ({
                ...plan,
                concepts: (plan.concepts ?? []).map((item) =>
                    idSet.has(Number(item.id))
                        ? { ...item, is_released: targetBoolean }
                        : item,
                ),
            })),
        );

        try {
            const response = await fetch(
                `/courses/${course.id}/concepts/access`,
                {
                    method: 'PATCH',
                    credentials: 'same-origin',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-XSRF-TOKEN': getXsrfToken(),
                    },
                    body: JSON.stringify({
                        concept_ids: uniqueIds,
                        is_released: targetBoolean,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            toast.success(
                customToast ??
                    (targetBoolean
                        ? `Unlocked ${uniqueIds.length} ${uniqueIds.length === 1 ? 'concept' : 'concepts'}.`
                        : `Locked ${uniqueIds.length} ${uniqueIds.length === 1 ? 'concept' : 'concepts'}.`),
            );
        } catch {
            setOrderedConcepts(previousConceptsSnapshot);
            setLocalWeekPlans(previousWeekPlansSnapshot);
            toast.error('Could not update concept access.');
        } finally {
            if (singleConceptId) {
                setReleasingConceptId(null);
            } else {
                setIsSavingAccess(false);
            }
        }
    };

    const handleToggleConceptRelease = (concept) => {
        if (
            isStudentView ||
            !concept?.id ||
            isSavingAccess ||
            releasingConceptId === concept.id
        ) {
            return;
        }

        const nextReleased = !Boolean(concept.is_released);

        applyBulkConceptAccess([concept.id], nextReleased, {
            singleConceptId: concept.id,
            customToast: nextReleased
                ? `"${concept.title}" opened to students.`
                : `"${concept.title}" locked for students.`,
        });
    };

    const handleUpdateRequiredXp = (concept, nextRequiredXp) => {
        if (
            isStudentView ||
            !concept?.id ||
            updatingXpConceptId === concept.id
        ) {
            return;
        }

        const parsedXp = Math.max(0, Number.parseInt(nextRequiredXp, 10) || 0);
        setUpdatingXpConceptId(concept.id);

        router.put(
            updateConceptRoute({ course, concept }).url,
            {
                title: concept.title ?? '',
                icon: concept.icon ?? concept.emoji ?? '',
                description: concept.description ?? '',
                type: concept.type ?? '',
                is_released: Boolean(concept.is_released),
                required_xp: parsedXp,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(
                        `Updated required XP for "${concept.title}" to ${parsedXp} XP.`,
                    ),
                onFinish: () => setUpdatingXpConceptId(null),
            },
        );
    };

    const handleRenameConcept = (concept, nextTitle) => {
        if (
            isStudentView ||
            !canManage ||
            !concept?.id ||
            renamingConceptId === concept.id
        ) {
            return;
        }

        const trimmed = String(nextTitle ?? '').trim();
        const original = String(concept.title ?? '').trim();

        if (!trimmed || trimmed === original) {
            return;
        }

        const previousConcepts = orderedConcepts;
        setOrderedConcepts((prev) =>
            prev.map((item) =>
                item.id === concept.id ? { ...item, title: trimmed } : item,
            ),
        );
        setRenamingConceptId(concept.id);

        router.patch(
            `/courses/${course.id}/concepts/${concept.id}`,
            { title: trimmed },
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(`Renamed concept to "${trimmed}".`),
                onError: (errors) => {
                    setOrderedConcepts(previousConcepts);
                    toast.error(errors?.title || 'Unable to rename concept.');
                },
                onFinish: () => setRenamingConceptId(null),
            },
        );
    };

    const closeConceptModal = () => {
        setIsConceptModalOpen(false);
        setSelectedConcept(null);
        form.clearErrors();
        form.setData(emptyConceptForm);
    };

    const handleDeleteConcept = (concept) => {
        setConceptToDelete(concept);
    };

    const confirmDeleteConcept = () => {
        if (!conceptToDelete) {
            return Promise.resolve();
        }

        setDeleteProcessing(true);

        return new Promise((resolve, reject) => {
            router.delete(
                destroyConceptRoute({ course, concept: conceptToDelete }).url,
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        if (selectedConcept?.id === conceptToDelete.id) {
                            setSelectedConcept(null);
                        }
                        setConceptToDelete(null);
                        resolve();
                    },
                    onError: (errors) => reject(errors),
                    onFinish: () => setDeleteProcessing(false),
                },
            );
        });
    };

    const openConceptBuilder = (concept) => {
        router.visit(editConceptRoute(concept).url);
    };

    const handleSubmitConcept = (event) => {
        event.preventDefault();

        if (!selectedConcept) {
            form.post(storeConceptRoute(course.id).url, {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    closeConceptModal();
                },
            });
            return;
        }

        form.put(updateConceptRoute({ course, concept: selectedConcept }).url, {
            preserveScroll: true,
            onSuccess: () => {
                closeConceptModal();
            },
        });
    };

    const persistConceptOrder = (nextConcepts) => {
        if (isReordering || isFiltered) {
            return;
        }

        const previousConcepts = orderedConcepts;
        const normalizedConcepts = nextConcepts.map((item, idx) => ({
            ...item,
            order_index: idx,
        }));
        const nextIds = normalizedConcepts.map((item) => item.id);

        setOrderedConcepts(normalizedConcepts);
        setIsReordering(true);

        router.patch(
            reorderConceptsRoute(course.id).url,
            { concept_ids: nextIds },
            {
                preserveScroll: true,
                onError: () => setOrderedConcepts(previousConcepts),
                onFinish: () => setIsReordering(false),
            },
        );
    };

    const handleMoveConcept = (conceptId, direction) => {
        if (isReordering || isFiltered) {
            return;
        }

        const currentIndex = concepts.findIndex(
            (item) => item.id === conceptId,
        );
        const targetIndex = currentIndex + direction;

        if (
            currentIndex < 0 ||
            targetIndex < 0 ||
            targetIndex >= concepts.length
        ) {
            return;
        }

        const nextConcepts = [...concepts];
        [nextConcepts[currentIndex], nextConcepts[targetIndex]] = [
            nextConcepts[targetIndex],
            nextConcepts[currentIndex],
        ];

        persistConceptOrder(nextConcepts);
    };

    const handleReorderConcepts = (draggedConceptId, targetConceptId) => {
        if (
            isReordering ||
            isFiltered ||
            draggedConceptId === targetConceptId
        ) {
            return;
        }

        const fromIndex = concepts.findIndex(
            (item) => item.id === draggedConceptId,
        );
        const toIndex = concepts.findIndex(
            (item) => item.id === targetConceptId,
        );

        if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
            return;
        }

        const nextConcepts = [...concepts];
        const [moved] = nextConcepts.splice(fromIndex, 1);
        nextConcepts.splice(toIndex, 0, moved);

        persistConceptOrder(nextConcepts);
    };

    const resetFilters = () => {
        setSearchQuery('');
        setTypeFilter('all');
    };

    const RoadmapShell = isStudentView ? StudentHeaderLayout : AppSidebarLayout;
    const shellProps = isStudentView ? { fullBleed: true } : {};

    return (
        <RoadmapShell {...shellProps}>
            <Head
                title={`${course?.title ? `${course.title} · ` : ''}Concepts Roadmap`}
            />
            <div className="relative flex flex-1 flex-col overflow-hidden">
                <div className="flex-none">
                    <RoadmapTopBar
                        course={course}
                        conceptCount={concepts.length}
                        filteredCount={filteredConcepts.length}
                        completedCount={completedConceptsCount}
                        releasedCount={releasedConceptsCount}
                        studentTotalXp={studentTotalXp}
                        activeConcept={activeConcept}
                        activeConceptStep={activeConceptIndex}
                        isStudentView={isStudentView}
                        showStatusOverlay={showStatusOverlay}
                        onToggleStatusOverlay={() =>
                            setShowStatusOverlay((prev) => !prev)
                        }
                        isListOpen={isListOpen}
                        onToggleList={() => setIsListOpen((prev) => !prev)}
                        pendingSubmissionsCount={pendingSubmissionsCount}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        typeFilter={typeFilter}
                        onTypeFilterChange={setTypeFilter}
                        availableTypes={availableTypes}
                        onResetFilters={resetFilters}
                        onAdd={handleAddConcept}
                    />
                </div>

                <div
                    className="relative flex-1 overflow-x-hidden overflow-y-auto"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle, color-mix(in srgb, var(--color-alpha) 12%, transparent) 1px, transparent 1px)',
                        backgroundSize: '24px 24px',
                        backgroundAttachment: 'local',
                    }}
                >
                    <RoadmapBackground />

                    <AnimatePresence>
                        {isStudentView && showCelebration && celebration && (
                            <div className="relative z-30 mx-auto max-w-3xl px-4 pt-4">
                                <motion.div
                                    initial={{
                                        opacity: 0,
                                        y: -14,
                                        scale: 0.96,
                                    }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -10, scale: 0.96 }}
                                    transition={{ duration: 0.3 }}
                                    className="relative overflow-hidden rounded-2xl border border-emerald-500/45 bg-gradient-to-r from-emerald-500/15 via-card/95 to-amber-500/15 p-4 shadow-lg backdrop-blur-md"
                                >
                                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                                        {[
                                            'left-[8%] top-2 bg-alpha',
                                            'left-[24%] top-4 bg-emerald-400',
                                            'right-[28%] top-3 bg-amber-400',
                                            'right-[10%] top-2 bg-emerald-500',
                                        ].map((pos, idx) => (
                                            <motion.span
                                                key={idx}
                                                className={`absolute size-2 rounded-full ${pos}`}
                                                initial={{
                                                    y: -8,
                                                    opacity: 0,
                                                    scale: 0.5,
                                                }}
                                                animate={{
                                                    y: [0, 14, 6],
                                                    opacity: [0, 1, 0],
                                                    scale: [0.6, 1.2, 0.7],
                                                }}
                                                transition={{
                                                    duration: 1.8,
                                                    delay: idx * 0.15,
                                                    repeat: 2,
                                                }}
                                            />
                                        ))}
                                    </div>

                                    <div className="relative flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                        <div className="flex items-start gap-3">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                                                <PartyPopper className="size-5" />
                                            </span>
                                            <div>
                                                <p className="inline-flex items-center gap-1 text-xs font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                                                    <Sparkles className="size-3.5" />
                                                    Concept Mastered!
                                                </p>
                                                <p className="text-sm font-semibold text-foreground">
                                                    {celebration.mastered_concept_title
                                                        ? `You completed ${celebration.mastered_concept_title}`
                                                        : 'You completed this concept'}
                                                    {celebration.next_concept
                                                        ? celebration
                                                              .next_concept
                                                              .title
                                                            ? ` — "${celebration.next_concept.title}" is now unlocked!`
                                                            : ' — the next concept is now unlocked!'
                                                        : ' — awesome milestone progress!'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {celebration.next_concept && (
                                                <Link
                                                    href={`/courses/${course.id}/concepts/${celebration.next_concept.id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-xl bg-alpha px-3.5 py-2 text-xs font-semibold text-black shadow-xs hover:brightness-95"
                                                >
                                                    {celebration.next_concept
                                                        .title
                                                        ? `Start ${celebration.next_concept.title}`
                                                        : 'Start Next Concept'}
                                                    <ArrowRight className="size-3.5" />
                                                </Link>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowCelebration(false)
                                                }
                                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                aria-label="Dismiss celebration"
                                            >
                                                <X className="size-4" />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    <ConceptsRoadmap
                        course={course}
                        totalCount={concepts.length}
                        conceptEntries={filteredConcepts}
                        allConcepts={concepts}
                        isListOpen={isListOpen}
                        onCloseList={() => setIsListOpen(false)}
                        exerciseSubmissions={localSubmissions}
                        reviewingSubmissionId={reviewingSubmissionId}
                        onReviewSubmission={handleReviewSubmission}
                        activeWeekPlan={localActiveWeekPlan}
                        weekPlans={localWeekPlans}
                        onEditWeekPlan={(planId) =>
                            setWeekPlanModalState({
                                open: true,
                                planId: planId ?? null,
                                createNew: false,
                            })
                        }
                        onCreateWeekPlan={() =>
                            setWeekPlanModalState({
                                open: true,
                                planId: null,
                                createNew: true,
                            })
                        }
                        isStudentView={isStudentView}
                        showStatusOverlay={showStatusOverlay}
                        isFiltered={isFiltered}
                        isReordering={isReordering}
                        isSavingAccess={isSavingAccess}
                        unlockingConceptId={unlockingConceptId}
                        releasingConceptId={releasingConceptId}
                        updatingXpConceptId={updatingXpConceptId}
                        renamingConceptId={renamingConceptId}
                        selectedConcept={selectedConcept}
                        lockedNoticeConceptId={lockedNoticeConceptId}
                        onLockedConceptClick={handleLockedConceptClick}
                        onSelectConcept={openConceptBuilder}
                        onAddConcept={handleAddConcept}
                        onEditConcept={handleEditConcept}
                        onDeleteConcept={handleDeleteConcept}
                        onToggleUnlockConcept={handleToggleConceptUnlock}
                        onToggleReleaseConcept={handleToggleConceptRelease}
                        onBulkToggleReleaseConcepts={(ids, nextReleased) =>
                            applyBulkConceptAccess(ids, nextReleased)
                        }
                        onUpdateRequiredXp={handleUpdateRequiredXp}
                        onRenameConcept={handleRenameConcept}
                        onMoveConcept={handleMoveConcept}
                        onReorderConcepts={handleReorderConcepts}
                        onResetFilters={resetFilters}
                    />
                </div>

                {!isStudentView && (
                    <>
                        <WeekPlanModal
                            courseId={course?.id}
                            open={weekPlanModalState.open}
                            onOpenChange={(open) =>
                                setWeekPlanModalState((prev) => ({
                                    ...prev,
                                    open,
                                }))
                            }
                            concepts={concepts}
                            weekPlans={localWeekPlans}
                            activeWeekPlan={localActiveWeekPlan}
                            initialPlanId={weekPlanModalState.planId}
                            createNew={weekPlanModalState.createNew}
                        />

                        <ConceptModal
                            course={course}
                            open={isConceptModalOpen}
                            onOpenChange={(open) => {
                                if (!open) {
                                    closeConceptModal();
                                } else {
                                    setIsConceptModalOpen(true);
                                }
                            }}
                            form={form}
                            onSubmit={handleSubmitConcept}
                            isEditing={Boolean(selectedConcept)}
                        />

                        <DeleteModal
                            open={Boolean(conceptToDelete)}
                            onOpenChange={(open) =>
                                !open && setConceptToDelete(null)
                            }
                            title={
                                <TransText
                                    en="Delete concept"
                                    fr="Delete concept"
                                    ar="Delete concept"
                                />
                            }
                            description={
                                <>
                                    <TransText
                                        en="Delete"
                                        fr="Delete"
                                        ar="Delete"
                                    />{' '}
                                    <span className="font-semibold text-foreground">
                                        {conceptToDelete?.title ??
                                            'this concept'}
                                    </span>
                                    ?{' '}
                                    <TransText
                                        en="All topics and lessons inside this concept will also be removed."
                                        fr="All topics and lessons inside this concept will also be removed."
                                        ar="All topics and lessons inside this concept will also be removed."
                                    />
                                </>
                            }
                            confirmLabel={
                                <TransText
                                    en="Delete"
                                    fr="Delete"
                                    ar="Delete"
                                />
                            }
                            cancelLabel={
                                <TransText
                                    en="Cancel"
                                    fr="Cancel"
                                    ar="Cancel"
                                />
                            }
                            loading={deleteProcessing}
                            onConfirm={confirmDeleteConcept}
                        />
                    </>
                )}
            </div>
        </RoadmapShell>
    );
}
