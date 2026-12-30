import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    CANVAS_WIDTH,
    getCanvasHeight,
    getLaneCount,
    getNodePosition,
} from './conceptHelpers';
import AddConceptButton from './AddConceptButton';
import ConceptNode from './ConceptNode';
import ConceptPath from './ConceptPath';
import ConceptsListDrawer from './ConceptsListDrawer';
import EmptyConcepts from './EmptyConcepts';
import EndOfWeekCard from './EndOfWeekCard';

/*
 * Restores the original HEAD multi-lane canvas geometry and wavy path connectors
 * while keeping the upgraded Media & Coding icon nodes and hover-reveal cards.
 */
export default function ConceptsRoadmap({
    course,
    totalCount = 0,
    conceptEntries = [],
    isStudentView = false,
    allConcepts = [],
    isListOpen = false,
    onCloseList,
    exerciseSubmissions = [],
    reviewingSubmissionId = null,
    onReviewSubmission,
    activeWeekPlan = null,
    weekPlans = [],
    onEditWeekPlan,
    onCreateWeekPlan,
    showStatusOverlay = true,
    isFiltered = false,
    isReordering = false,
    isSavingAccess = false,
    unlockingConceptId = null,
    releasingConceptId = null,
    updatingXpConceptId = null,
    renamingConceptId = null,
    selectedConcept,
    lockedNoticeConceptId = null,
    onLockedConceptClick,
    onAddConcept,
    onEditConcept,
    onDeleteConcept,
    onToggleUnlockConcept,
    onToggleReleaseConcept,
    onBulkToggleReleaseConcepts,
    onUpdateRequiredXp,
    onRenameConcept,
    onMoveConcept,
    onReorderConcepts,
    onResetFilters,
}) {
    const canvasRef = useRef(null);
    const highlightTimerRef = useRef(null);
    const [canvasWidth, setCanvasWidth] = useState(CANVAS_WIDTH);
    const [pinnedConceptId, setPinnedConceptId] = useState(null);
    const [highlightedConceptId, setHighlightedConceptId] = useState(null);
    const [draggingConceptId, setDraggingConceptId] = useState(null);
    const [dragOverConceptId, setDragOverConceptId] = useState(null);

    useEffect(() => {
        return () => {
            if (highlightTimerRef.current) {
                window.clearTimeout(highlightTimerRef.current);
            }
        };
    }, []);

    const handleFocusWeekConcept = (conceptId) => {
        if (!conceptId) {
            return;
        }

        if (isFiltered) {
            onResetFilters?.();
        }

        const scrollToTarget = () => {
            const nodeEl = canvasRef.current?.querySelector(
                `[data-concept-node-id="${conceptId}"]`,
            );
            nodeEl?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });
        };

        window.requestAnimationFrame(() => {
            scrollToTarget();
        });

        if (highlightTimerRef.current) {
            window.clearTimeout(highlightTimerRef.current);
        }

        setHighlightedConceptId(conceptId);
        highlightTimerRef.current = window.setTimeout(() => {
            setHighlightedConceptId(null);
        }, 2200);
    };

    const isAnyDragging = draggingConceptId !== null;
    const canDrag =
        !isStudentView && !isFiltered && !isReordering && totalCount > 1;

    useEffect(() => {
        if (!isAnyDragging) {
            return undefined;
        }

        const clearDragState = () => {
            setDraggingConceptId(null);
            setDragOverConceptId(null);
        };

        window.addEventListener('dragend', clearDragState);
        window.addEventListener('drop', clearDragState);

        return () => {
            window.removeEventListener('dragend', clearDragState);
            window.removeEventListener('drop', clearDragState);
        };
    }, [isAnyDragging]);

    useEffect(() => {
        const element = canvasRef.current;

        if (!element) {
            return undefined;
        }

        const updateWidth = () => {
            setCanvasWidth(
                element.getBoundingClientRect().width || CANVAS_WIDTH,
            );
        };

        updateWidth();

        const observer = new ResizeObserver(updateWidth);
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    const primaryActiveConceptId = useMemo(
        () =>
            conceptEntries.find(({ concept }) => concept.status === 'current')
                ?.concept?.id ?? null,
        [conceptEntries],
    );

    const roadmapLayout = useMemo(() => {
        const lanes = getLaneCount(canvasWidth);
        const indexByConceptId = new Map();
        conceptEntries.forEach(({ concept, stepIndex }, visualIndex) => {
            indexByConceptId.set(Number(concept.id), {
                visualIndex,
                stepIndex,
            });
        });

        // Compute week start anchors & end-of-week card descriptors
        const weekStarts = {};
        const endCardsByRow = new Map();

        if (!isFiltered && weekPlans.length > 0) {
            const resolvedWeeks = weekPlans
                .map((plan) => {
                    const candidateIds = new Set();
                    if (plan.anchor_concept_id) {
                        candidateIds.add(Number(plan.anchor_concept_id));
                    }
                    if (plan.end_concept_id) {
                        candidateIds.add(Number(plan.end_concept_id));
                    }
                    (plan.concept_ids ?? []).forEach((id) =>
                        candidateIds.add(Number(id)),
                    );

                    let firstVisual = Number.POSITIVE_INFINITY;
                    let firstId = null;
                    let lastVisual = -1;
                    let lastId = null;

                    candidateIds.forEach((id) => {
                        const match = indexByConceptId.get(id);
                        if (!match) return;
                        if (match.visualIndex < firstVisual) {
                            firstVisual = match.visualIndex;
                            firstId = id;
                        }
                        if (match.visualIndex > lastVisual) {
                            lastVisual = match.visualIndex;
                            lastId = id;
                        }
                    });

                    return {
                        plan,
                        firstId,
                        firstVisual,
                        lastId,
                        lastVisual,
                    };
                })
                .filter(
                    (item) => item.firstId !== null && item.lastId !== null,
                );

            resolvedWeeks.forEach((item, idx) => {
                if (!weekStarts[item.firstId]) {
                    weekStarts[item.firstId] = [];
                }
                weekStarts[item.firstId].push({
                    id: item.plan.id,
                    title: item.plan.title,
                    is_active: Boolean(item.plan.is_active),
                });

                const nextWeek = resolvedWeeks[idx + 1] ?? null;
                const row = Math.floor(item.lastVisual / lanes);
                if (!endCardsByRow.has(row)) {
                    endCardsByRow.set(row, []);
                }
                endCardsByRow.get(row).push({
                    plan: item.plan,
                    lastVisual: item.lastVisual,
                    nextWeekAnchorId: nextWeek?.firstId ?? null,
                    nextWeekTitle: nextWeek?.plan?.title ?? null,
                });
            });
        } else if (weekPlans.length > 0) {
            weekPlans.forEach((plan) => {
                const candidateIds = new Set();
                if (plan.anchor_concept_id) {
                    candidateIds.add(Number(plan.anchor_concept_id));
                }
                (plan.concept_ids ?? []).forEach((id) =>
                    candidateIds.add(Number(id)),
                );

                let firstVisual = Number.POSITIVE_INFINITY;
                let firstId = null;
                candidateIds.forEach((id) => {
                    const match = indexByConceptId.get(id);
                    if (match && match.visualIndex < firstVisual) {
                        firstVisual = match.visualIndex;
                        firstId = id;
                    }
                });

                if (firstId !== null) {
                    if (!weekStarts[firstId]) {
                        weekStarts[firstId] = [];
                    }
                    weekStarts[firstId].push({
                        id: plan.id,
                        title: plan.title,
                        is_active: Boolean(plan.is_active),
                    });
                }
            });
        }

        const totalRows = Math.max(
            1,
            Math.ceil((conceptEntries.length + 1) / lanes),
        );
        const rowShiftY = new Array(totalRows + 1).fill(0);
        const endOfWeekCards = [];

        const horizontalLimit = Math.max(145, canvasWidth - 145);
        const clampX = (x) => Math.min(Math.max(x, 145), horizontalLimit);

        let cumulativeShift = 0;
        for (let r = 0; r < totalRows; r++) {
            rowShiftY[r] = cumulativeShift;
            const rowCards = endCardsByRow.get(r) ?? [];

            if (rowCards.length > 0) {
                const rowNodeYs = [];
                for (let c = 0; c < lanes; c++) {
                    const nodeIdx = r * lanes + c;
                    if (nodeIdx < conceptEntries.length) {
                        rowNodeYs.push(
                            getNodePosition(nodeIdx, canvasWidth).y +
                                cumulativeShift,
                        );
                    }
                }
                const rowMaxY =
                    rowNodeYs.length > 0
                        ? Math.max(...rowNodeYs)
                        : getNodePosition(r * lanes, canvasWidth).y +
                          cumulativeShift;

                const placedXs = [];
                let maxTier = 0;

                rowCards.forEach((cardItem) => {
                    const nodePos = getNodePosition(
                        cardItem.lastVisual,
                        canvasWidth,
                    );
                    const cardX = clampX(nodePos.x);

                    let tier = 0;
                    while (
                        placedXs.some(
                            (p) =>
                                p.tier === tier && Math.abs(p.x - cardX) < 250,
                        )
                    ) {
                        tier++;
                    }
                    placedXs.push({ x: cardX, tier });
                    if (tier > maxTier) {
                        maxTier = tier;
                    }

                    endOfWeekCards.push({
                        week: {
                            ...cardItem.plan,
                            nextWeekAnchorId: cardItem.nextWeekAnchorId,
                            nextWeekTitle: cardItem.nextWeekTitle,
                        },
                        x: cardX,
                        y: rowMaxY + 86 + tier * 54,
                    });
                });

                cumulativeShift += 74 + maxTier * 54;
            }
        }
        rowShiftY[totalRows] = cumulativeShift;

        const positions = conceptEntries.map((_, index) => {
            const base = getNodePosition(index, canvasWidth);
            const row = Math.floor(index / lanes);
            return {
                x: base.x,
                y: base.y + (rowShiftY[row] ?? cumulativeShift),
            };
        });

        const addBase = getNodePosition(conceptEntries.length, canvasWidth);
        const addRow = Math.floor(conceptEntries.length / lanes);
        const addPosition = {
            x: addBase.x,
            y: addBase.y + (rowShiftY[addRow] ?? cumulativeShift),
        };

        const canvasHeight =
            getCanvasHeight(
                conceptEntries.length,
                canvasWidth,
                !isStudentView && !isFiltered,
            ) + cumulativeShift;

        return {
            weekLabelsByConceptId: weekStarts,
            endOfWeekCards,
            positions,
            addPosition,
            canvasHeight,
        };
    }, [conceptEntries, weekPlans, canvasWidth, isFiltered, isStudentView]);

    const {
        weekLabelsByConceptId,
        endOfWeekCards,
        positions,
        addPosition,
        canvasHeight,
    } = roadmapLayout;

    if (totalCount === 0) {
        return (
            <EmptyConcepts onAdd={onAddConcept} isStudentView={isStudentView} />
        );
    }

    if (conceptEntries.length === 0 && isFiltered) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center justify-center px-6 py-24 text-center">
                <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-border bg-card/90 text-muted-foreground shadow-sm">
                    <SearchX className="size-6 text-alpha" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                    No matching concepts
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    Try adjusting your search or filter to see the rest of the
                    roadmap.
                </p>
                <Button
                    type="button"
                    variant="outline"
                    className="mt-4 rounded-xl"
                    onClick={onResetFilters}
                >
                    Clear filters
                </Button>
            </div>
        );
    }

    return (
        <>
            <motion.div
                ref={canvasRef}
                className="relative mx-auto w-full px-8 sm:px-12 lg:px-16"
                style={{ minHeight: Math.max(canvasHeight, 560) }}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    duration: 0.4,
                    delay: 0.08,
                    ease: [0.16, 1, 0.3, 1],
                }}
            >
                {/* Single unified SVG layer for all concepts */}
                <svg
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                >
                    {conceptEntries.map(({ concept, stepIndex }, index) => {
                        if (index === 0) {
                            return null;
                        }

                        const prevConcept = conceptEntries[index - 1]?.concept;
                        const prevStatus =
                            prevConcept?.status ||
                            (prevConcept?.is_released
                                ? 'current'
                                : 'schedule_locked');
                        const currentStatus =
                            concept.status ||
                            (concept.is_released
                                ? 'current'
                                : 'schedule_locked');

                        const isScheduleLockedSegment =
                            isStudentView &&
                            (!prevConcept?.is_released ||
                                !concept?.is_released ||
                                prevStatus === 'schedule_locked' ||
                                currentStatus === 'schedule_locked');

                        return (
                            <ConceptPath
                                key={concept.id}
                                from={positions[index - 1]}
                                to={positions[index]}
                                index={index}
                                canvasWidth={canvasWidth}
                                isStudentView={isStudentView}
                                fromStatus={prevStatus}
                                toStatus={currentStatus}
                                isMutedDashed={isScheduleLockedSegment}
                            />
                        );
                    })}

                    {!isStudentView &&
                        !isFiltered &&
                        conceptEntries.length > 0 && (
                            <ConceptPath
                                from={positions[conceptEntries.length - 1]}
                                to={addPosition}
                                index={conceptEntries.length}
                                canvasWidth={canvasWidth}
                            />
                        )}
                </svg>

                {/* All concept nodes in one continuous S-curve */}
                {conceptEntries.map(
                    (
                        { concept, stepIndex, previousConceptTitle },
                        visualIndex,
                    ) => (
                        <ConceptNode
                            key={concept.id}
                            concept={concept}
                            courseId={course?.id}
                            position={positions[visualIndex]}
                            canvasWidth={canvasWidth}
                            stepIndex={stepIndex}
                            visualIndex={visualIndex}
                            isStudentView={isStudentView}
                            canManage={!isStudentView}
                            showStatusOverlay={showStatusOverlay}
                            isPrimaryActive={
                                concept.id === primaryActiveConceptId
                            }
                            conceptStatus={concept.status}
                            previousConceptTitle={previousConceptTitle ?? null}
                            isTogglingUnlock={unlockingConceptId === concept.id}
                            isTogglingRelease={
                                releasingConceptId === concept.id
                            }
                            isUpdatingXp={updatingXpConceptId === concept.id}
                            isRenaming={renamingConceptId === concept.id}
                            isLockedNotice={
                                lockedNoticeConceptId === concept.id
                            }
                            onLockedClick={() =>
                                onLockedConceptClick?.(
                                    concept,
                                    previousConceptTitle ?? null,
                                )
                            }
                            onToggleUnlock={
                                !isStudentView && onToggleUnlockConcept
                                    ? () => onToggleUnlockConcept(concept)
                                    : undefined
                            }
                            onToggleRelease={
                                !isStudentView && onToggleReleaseConcept
                                    ? () => onToggleReleaseConcept(concept)
                                    : undefined
                            }
                            onUpdateRequiredXp={
                                !isStudentView && onUpdateRequiredXp
                                    ? (nextXp) =>
                                          onUpdateRequiredXp(concept, nextXp)
                                    : undefined
                            }
                            onRename={
                                !isStudentView && onRenameConcept
                                    ? (nextTitle) =>
                                          onRenameConcept(concept, nextTitle)
                                    : undefined
                            }
                            selected={selectedConcept?.id === concept.id}
                            isWeekHighlighted={
                                highlightedConceptId === concept.id
                            }
                            weekLabels={
                                weekLabelsByConceptId[Number(concept.id)] ?? []
                            }
                            isPinned={pinnedConceptId === concept.id}
                            canMoveUp={
                                !isStudentView && !isFiltered && stepIndex > 0
                            }
                            canMoveDown={
                                !isStudentView &&
                                !isFiltered &&
                                stepIndex < totalCount - 1
                            }
                            isReordering={isReordering}
                            canDrag={canDrag}
                            isAnyDragging={isAnyDragging}
                            isDragging={draggingConceptId === concept.id}
                            isDropTarget={
                                dragOverConceptId === concept.id &&
                                draggingConceptId !== null &&
                                draggingConceptId !== concept.id
                            }
                            onDragStart={(id) => {
                                setPinnedConceptId(null);
                                setDraggingConceptId(id);
                                setDragOverConceptId(null);
                            }}
                            onDragTargetEnter={(id) => {
                                if (draggingConceptId !== null) {
                                    setDragOverConceptId(id);
                                }
                            }}
                            onDragTargetLeave={(id) => {
                                setDragOverConceptId((current) =>
                                    current === id ? null : current,
                                );
                            }}
                            onDropTarget={(targetId, transferredId) => {
                                const parsedId = Number(transferredId);
                                const sourceId =
                                    draggingConceptId ??
                                    (Number.isInteger(parsedId) && parsedId > 0
                                        ? parsedId
                                        : null);
                                setDraggingConceptId(null);
                                setDragOverConceptId(null);

                                if (sourceId && sourceId !== targetId) {
                                    onReorderConcepts?.(sourceId, targetId);
                                }
                            }}
                            onDragEnd={() => {
                                setDraggingConceptId(null);
                                setDragOverConceptId(null);
                            }}
                            onTogglePin={() =>
                                setPinnedConceptId((current) =>
                                    current === concept.id ? null : concept.id,
                                )
                            }
                            onClosePin={() =>
                                setPinnedConceptId((current) =>
                                    current === concept.id ? null : current,
                                )
                            }
                            onMoveUp={
                                !isStudentView && !isFiltered && onMoveConcept
                                    ? () => onMoveConcept(concept.id, -1)
                                    : undefined
                            }
                            onMoveDown={
                                !isStudentView && !isFiltered && onMoveConcept
                                    ? () => onMoveConcept(concept.id, 1)
                                    : undefined
                            }
                            onEdit={() => {
                                setPinnedConceptId(null);
                                onEditConcept?.(concept);
                            }}
                            onDelete={() => {
                                setPinnedConceptId(null);
                                onDeleteConcept?.(concept);
                            }}
                        />
                    ),
                )}

                {/* Compact On-Curve End-of-Week Cards */}
                {endOfWeekCards.map(({ week, x, y }) => (
                    <EndOfWeekCard
                        key={`end-week-${week.id}`}
                        week={week}
                        x={x}
                        y={y}
                        isStudentView={isStudentView}
                        onEditWeek={onEditWeekPlan}
                        onFocusConcept={handleFocusWeekConcept}
                    />
                ))}

                {/* Add button — coach only */}
                {!isStudentView && !isFiltered && (
                    <AddConceptButton
                        position={addPosition}
                        onAdd={onAddConcept}
                        index={conceptEntries.length}
                    />
                )}

                {!isStudentView && (
                    <ConceptsListDrawer
                        open={isListOpen}
                        onClose={onCloseList}
                        courseId={course?.id}
                        concepts={allConcepts}
                        weekPlans={weekPlans}
                        activeWeekPlan={activeWeekPlan}
                        exerciseSubmissions={exerciseSubmissions}
                        reviewingSubmissionId={reviewingSubmissionId}
                        onReviewSubmission={onReviewSubmission}
                        releasingConceptId={releasingConceptId}
                        isBulkSaving={isSavingAccess}
                        onToggleRelease={onToggleReleaseConcept}
                        onBulkToggleRelease={onBulkToggleReleaseConcepts}
                        onFocusConcept={handleFocusWeekConcept}
                        onEditWeekPlan={onEditWeekPlan}
                        onCreateWeekPlan={onCreateWeekPlan}
                    />
                )}
            </motion.div>
        </>
    );
}
