import { Link } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowUpRight,
    Calendar,
    CalendarCheck2,
    CalendarClock,
    Check,
    ChevronDown,
    ChevronUp,
    GripVertical,
    Layers,
    Loader2,
    Lock,
    Pencil,
    Sparkles,
    Trash2,
    Unlock,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ConceptIcon from '@/components/ConceptIcon';
import { Button } from '@/components/ui/button';
import {
    getRandomConceptIconName,
    resolveConceptIconName,
} from '@/lib/conceptIcons';
import { edit as editConceptRoute } from '@/routes/concept';
import {
    conceptStatusMeta,
    conceptTypeStyles,
    formatShortDate,
    formatStepNumber,
    studentConceptStatusMeta,
} from './conceptHelpers';

export default function ConceptNode({
    concept,
    courseId,
    position,
    canvasWidth = 560,
    stepIndex = 0,
    visualIndex = 0,
    isStudentView = false,
    canManage = false,
    showStatusOverlay = true,
    isPrimaryActive = false,
    conceptStatus,
    previousConceptTitle = null,
    isTogglingUnlock = false,
    isTogglingRelease = false,
    isUpdatingXp = false,
    isRenaming = false,
    isLockedNotice = false,
    onLockedClick,
    onToggleUnlock,
    onToggleRelease,
    onUpdateRequiredXp,
    onRename,
    selected = false,
    isWeekHighlighted = false,
    weekLabels = [],
    isPinned = false,
    canMoveUp = false,
    canMoveDown = false,
    isReordering = false,
    canDrag = false,
    isAnyDragging = false,
    isDragging = false,
    isDropTarget = false,
    onDragStart,
    onDragTargetEnter,
    onDragTargetLeave,
    onDropTarget,
    onDragEnd,
    onTogglePin,
    onClosePin,
    onMoveUp,
    onMoveDown,
    onEdit,
    onDelete,
}) {
    const [isHovered, setIsHovered] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleDraft, setTitleDraft] = useState(concept.title ?? '');
    const [randomDefaultIcon] = useState(() => getRandomConceptIconName());
    const wrapperRef = useRef(null);
    const closeTimerRef = useRef(null);
    const titleInputRef = useRef(null);
    const cancelledRenameRef = useRef(false);

    const canRename =
        Boolean(canManage) && !isStudentView && typeof onRename === 'function';

    useEffect(() => {
        if (!isEditingTitle) {
            setTitleDraft(concept.title ?? '');
        }
    }, [concept.title, isEditingTitle]);

    useEffect(() => {
        if (!isEditingTitle) {
            return undefined;
        }

        const frameId = window.requestAnimationFrame(() => {
            titleInputRef.current?.focus();
            titleInputRef.current?.select();
        });

        return () => window.cancelAnimationFrame(frameId);
    }, [isEditingTitle]);

    const startEditingTitle = (event) => {
        if (!canRename || isRenaming) {
            return;
        }

        event.stopPropagation();
        clearCloseTimer();
        setIsHovered(false);
        cancelledRenameRef.current = false;
        setTitleDraft(concept.title ?? '');
        setIsEditingTitle(true);
    };

    const commitRename = () => {
        if (cancelledRenameRef.current) {
            cancelledRenameRef.current = false;
            return;
        }

        const trimmed = titleDraft.trim();
        const original = String(concept.title ?? '').trim();
        setIsEditingTitle(false);

        if (!trimmed || trimmed === original) {
            setTitleDraft(concept.title ?? '');
            return;
        }

        onRename?.(trimmed);
    };

    const cancelRename = () => {
        cancelledRenameRef.current = true;
        setTitleDraft(concept.title ?? '');
        setIsEditingTitle(false);
    };

    const displayIcon =
        resolveConceptIconName(concept.icon ?? concept.emoji) ??
        randomDefaultIcon;

    const stepNumber = formatStepNumber(stepIndex);
    const studentState = isStudentView
        ? conceptStatus ||
          (concept?.is_released ? 'current' : 'schedule_locked')
        : null;
    const isCompleted = studentState === 'completed';
    const isCurrent = studentState === 'current';
    const isScheduleLocked = studentState === 'schedule_locked';
    const isXpLocked = studentState === 'xp_locked';
    const isLocked =
        isScheduleLocked || isXpLocked || studentState === 'locked';
    const isReleased = Boolean(concept?.is_released);
    const requiredXp = Math.max(0, Number(concept?.required_xp ?? 0));
    const [xpDraft, setXpDraft] = useState(() => String(requiredXp));

    useEffect(() => {
        setXpDraft(String(requiredXp));
    }, [requiredXp]);
    const previousConceptXp = Math.max(
        0,
        Number(concept?.previous_concept_xp ?? 0),
    );
    const xpRemaining = Math.max(
        0,
        Number(
            concept?.xp_remaining ??
                Math.max(0, requiredXp - previousConceptXp),
        ),
    );
    const hideLockedStudentTitle =
        Boolean(isStudentView) && !canManage && isLocked;
    const prevConceptLabel =
        concept?.previous_concept_title ||
        previousConceptTitle ||
        'the previous concept';
    const xpGatePercent =
        requiredXp > 0
            ? Math.min(100, Math.round((previousConceptXp / requiredXp) * 100))
            : 100;

    const builderUrl = editConceptRoute(concept).url;
    const studentConceptUrl = `/courses/${courseId ?? concept.course_id}/concepts/${concept.id}`;
    const targetUrl = isStudentView ? studentConceptUrl : builderUrl;

    const dateLabel = formatShortDate(concept.updated_at || concept.created_at);
    const statusMeta = isStudentView
        ? studentConceptStatusMeta(studentState)
        : conceptStatusMeta(concept);
    const hasTopicsCount = typeof concept.topics_count === 'number';
    const topicsCount = concept.topics_count ?? 0;
    const lessonsCount = Number(concept.lessons_count ?? 0);
    const completedLessonsCount = Number(concept.completed_lessons_count ?? 0);
    const lessonProgressFraction =
        lessonsCount > 0
            ? Math.min(completedLessonsCount / lessonsCount, 1)
            : 0;
    const lockReasonText = isScheduleLocked
        ? "Locked by your coach's weekly program schedule — even with enough XP, upcoming concepts stay locked until released."
        : isXpLocked
          ? `Earn ${xpRemaining} more XP in ${prevConceptLabel} to unlock`
          : previousConceptTitle
            ? `Finish ${previousConceptTitle} to unlock this step`
            : 'Complete previous concept to unlock';

    const isOpen =
        !isAnyDragging &&
        !isEditingTitle &&
        (isHovered || isFocused || isPinned);

    // Edge-aware hover card placement based on original canvas position
    const placement =
        position.x > canvasWidth * 0.62
            ? 'left'
            : position.x < canvasWidth * 0.38
              ? 'right'
              : 'bottom-center';

    const clearCloseTimer = () => {
        if (closeTimerRef.current) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const handleMouseEnter = () => {
        if (isAnyDragging) {
            return;
        }

        clearCloseTimer();
        setIsHovered(true);
    };

    const handleMouseLeave = () => {
        clearCloseTimer();
        closeTimerRef.current = window.setTimeout(() => {
            setIsHovered(false);
        }, 180);
    };

    const handleFocusCapture = () => {
        clearCloseTimer();
        setIsFocused(true);
    };

    const handleBlurCapture = (event) => {
        if (!wrapperRef.current?.contains(event.relatedTarget)) {
            setIsFocused(false);
        }
    };

    useEffect(() => {
        if (isAnyDragging) {
            clearCloseTimer();
        }
    }, [isAnyDragging]);

    useEffect(() => {
        return () => clearCloseTimer();
    }, []);

    useEffect(() => {
        if (!isPinned) {
            return undefined;
        }

        function handleOutsideClick(event) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target)
            ) {
                onClosePin?.();
            }
        }

        function handleEscape(event) {
            if (event.key === 'Escape') {
                onClosePin?.();
            }
        }

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isPinned, onClosePin]);

    const mobileCardClass =
        position.x > canvasWidth / 2
            ? '-translate-x-[82%]'
            : '-translate-x-[18%]';

    const desktopCardClass =
        placement === 'left'
            ? 'md:right-full md:top-1/2 md:left-auto md:-translate-y-1/2 md:translate-x-0 md:pt-0 md:pr-3.5'
            : placement === 'right'
              ? 'md:left-full md:top-1/2 md:-translate-y-1/2 md:translate-x-0 md:pt-0 md:pl-3.5'
              : 'md:top-full md:left-1/2 md:-translate-x-1/2 md:translate-y-0 md:pt-9';

    const enterInitial =
        placement === 'left'
            ? { opacity: 0, scale: 0.94, x: 8, y: 0 }
            : placement === 'right'
              ? { opacity: 0, scale: 0.94, x: -8, y: 0 }
              : { opacity: 0, scale: 0.94, x: 0, y: -6 };

    return (
        /*
         * Outer div: handles absolute positioning via CSS transforms and acts as the drop zone.
         * Smooth left/top transition animates nodes cleanly into their new positions on drop.
         */
        <div
            data-concept-node-id={concept.id}
            onDragOver={(e) => {
                if (!canDrag) {
                    return;
                }

                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                onDragTargetEnter?.(concept.id);
            }}
            onDragEnter={(e) => {
                if (!canDrag) {
                    return;
                }

                e.preventDefault();
                onDragTargetEnter?.(concept.id);
            }}
            onDragLeave={(e) => {
                if (!canDrag) {
                    return;
                }

                if (!e.currentTarget.contains(e.relatedTarget)) {
                    onDragTargetLeave?.(concept.id);
                }
            }}
            onDrop={(e) => {
                if (!canDrag) {
                    return;
                }

                e.preventDefault();
                const transferredId =
                    e.dataTransfer.getData('application/x-concept-id') ||
                    e.dataTransfer.getData('text/plain');
                onDropTarget?.(concept.id, transferredId);
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 p-4 transition-[left,top] duration-300 ease-out ${
                isOpen
                    ? 'z-50'
                    : isDropTarget
                      ? 'z-30'
                      : isDragging
                        ? 'z-20'
                        : 'z-10'
            }`}
            style={{ left: position.x, top: position.y }}
        >
            <div
                ref={wrapperRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onFocusCapture={handleFocusCapture}
                onBlurCapture={handleBlurCapture}
                className="group/node relative flex items-center justify-center"
            >
                <motion.div
                    initial={{ opacity: 0, y: 14, scale: 0.88 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                        type: 'spring',
                        stiffness: 260,
                        damping: 20,
                        delay: Math.min(0.15 + visualIndex * 0.07, 0.5),
                    }}
                    className="relative flex items-center justify-center"
                >
                    {/* Week start pill badge on S-curve */}
                    {Array.isArray(weekLabels) && weekLabels.length > 0 && (
                        <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2.5 flex -translate-x-1/2 items-center gap-1">
                            {weekLabels.map((week) => (
                                <span
                                    key={week.id}
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shadow-xs backdrop-blur-sm ${
                                        week.is_active
                                            ? 'border-amber-400/60 bg-amber-50/95 text-amber-800 dark:border-amber-400/50 dark:bg-zinc-900/95 dark:text-amber-300'
                                            : 'border-zinc-200/90 bg-white/95 text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-950/95 dark:text-zinc-300'
                                    }`}
                                >
                                    {week.is_active && (
                                        <span className="size-1.5 rounded-full bg-amber-500" />
                                    )}
                                    {week.title}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Drop position indicator pill */}
                    <AnimatePresence>
                        {isDropTarget && !isStudentView && (
                            <motion.span
                                initial={{ opacity: 0, y: 4, scale: 0.9 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.9 }}
                                transition={{ duration: 0.14 }}
                                className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 rounded-full bg-alpha px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-black shadow-md"
                            >
                                Drop at #{stepNumber}
                            </motion.span>
                        )}
                    </AnimatePresence>

                    {/* Current concept floating START HERE / CONTINUE pill — single active node only */}
                    {isStudentView && isCurrent && isPrimaryActive && (
                        <motion.span
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: [0, -3, 0] }}
                            transition={{
                                opacity: { duration: 0.25 },
                                y: {
                                    duration: 2.4,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                },
                            }}
                            className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider whitespace-nowrap text-black uppercase shadow-md ring-2 ring-background ${
                                Array.isArray(weekLabels) &&
                                weekLabels.length > 0
                                    ? '-top-14'
                                    : '-top-9'
                            }`}
                        >
                            {completedLessonsCount > 0
                                ? 'CONTINUE'
                                : 'START HERE'}
                        </motion.span>
                    )}

                    {/* Locked concept click feedback */}
                    <AnimatePresence>
                        {isStudentView && isLocked && isLockedNotice && (
                            <motion.span
                                initial={{ opacity: 0, y: 4, scale: 0.92 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.92 }}
                                transition={{ duration: 0.16 }}
                                className="pointer-events-none absolute -top-9 left-1/2 z-40 -translate-x-1/2 rounded-full border border-gray-300 bg-white px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-gray-700 shadow-md dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                            >
                                {lockReasonText}
                            </motion.span>
                        )}
                    </AnimatePresence>

                    {/* Selected / hover / active / completed / drop target glow */}
                    <AnimatePresence>
                        {!isLocked &&
                            (selected ||
                                isOpen ||
                                isDropTarget ||
                                isCurrent ||
                                isCompleted) && (
                                <motion.div
                                    key="glow"
                                    className={`pointer-events-none absolute inset-0 -m-4 rounded-full blur-xl ${
                                        isDropTarget
                                            ? 'bg-alpha/40'
                                            : isCompleted
                                              ? 'bg-emerald-500/22'
                                              : isCurrent
                                                ? 'animate-pulse bg-amber-500/32'
                                                : 'bg-alpha/25'
                                    }`}
                                    initial={{ opacity: 0, scale: 0.6 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.6 }}
                                    transition={{ duration: 0.25 }}
                                />
                            )}
                    </AnimatePresence>

                    {/* Circular milestone node with drag grip, vibrant Media/Coding icon & step badge */}
                    <div
                        draggable={canDrag}
                        onDragStart={(e) => {
                            if (!canDrag) {
                                e.preventDefault();
                                return;
                            }

                            e.stopPropagation();
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData(
                                'application/x-concept-id',
                                String(concept.id),
                            );
                            e.dataTransfer.setData(
                                'text/plain',
                                String(concept.id),
                            );
                            clearCloseTimer();
                            setIsHovered(false);
                            setIsFocused(false);
                            onDragStart?.(concept.id);
                        }}
                        onDragEnd={() => {
                            clearCloseTimer();
                            setIsHovered(false);
                            setIsFocused(false);
                            onDragEnd?.();
                        }}
                        className={`relative transition-all duration-200 ${
                            isDragging
                                ? 'scale-95 cursor-grabbing opacity-45'
                                : isDropTarget
                                  ? 'scale-110'
                                  : canDrag
                                    ? 'cursor-grab'
                                    : ''
                        }`}
                    >
                        {isDropTarget && !isStudentView && (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -inset-2 animate-pulse rounded-full border-2 border-dashed border-alpha"
                            />
                        )}

                        {isWeekHighlighted && (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -inset-2.5 animate-ping rounded-full border-2 border-amber-400/80"
                            />
                        )}

                        {isCurrent && (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -inset-1.5 animate-pulse rounded-full border-2 border-amber-500/55"
                            />
                        )}

                        {isCurrent && lessonsCount > 0 && (
                            <svg
                                viewBox="0 0 76 76"
                                className="pointer-events-none absolute -inset-[5px] size-[76px] -rotate-90"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="38"
                                    cy="38"
                                    r="35"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    className="text-amber-500/20"
                                />
                                <circle
                                    cx="38"
                                    cy="38"
                                    r="35"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeDasharray={2 * Math.PI * 35}
                                    strokeDashoffset={
                                        2 *
                                        Math.PI *
                                        35 *
                                        (1 - lessonProgressFraction)
                                    }
                                    className="text-amber-500 transition-all duration-500"
                                />
                            </svg>
                        )}

                        <motion.div
                            whileHover={
                                isAnyDragging || isLocked
                                    ? undefined
                                    : { scale: 1.1 }
                            }
                            whileTap={
                                isAnyDragging || isLocked
                                    ? undefined
                                    : { scale: 0.93 }
                            }
                            transition={{
                                type: 'spring',
                                stiffness: 400,
                                damping: 18,
                            }}
                        >
                            {isLocked ? (
                                <button
                                    type="button"
                                    data-concept-node="true"
                                    aria-disabled="true"
                                    aria-label={
                                        hideLockedStudentTitle
                                            ? `Step ${stepNumber} (Locked)`
                                            : `Step ${stepNumber}: ${concept.title} (Locked)`
                                    }
                                    onClick={() => onLockedClick?.(concept)}
                                    className="relative flex size-[66px] cursor-not-allowed items-center justify-center rounded-full border-2 border-gray-300/90 bg-gray-100/85 text-gray-400 opacity-75 shadow-sm backdrop-blur-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:outline-none dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-500"
                                >
                                    <ConceptIcon
                                        icon={displayIcon}
                                        type={concept.type}
                                        className="size-6 opacity-45 grayscale"
                                        strokeWidth={2}
                                    />
                                </button>
                            ) : (
                                <Link
                                    href={targetUrl}
                                    data-concept-node="true"
                                    aria-label={
                                        hideLockedStudentTitle
                                            ? `Step ${stepNumber}`
                                            : `Step ${stepNumber}: ${concept.title}`
                                    }
                                    className={`relative flex size-[66px] items-center justify-center rounded-full border-2 bg-white transition-colors duration-200 hover:border-alpha focus-visible:ring-2 focus-visible:ring-alpha focus-visible:outline-none dark:bg-zinc-900 ${
                                        isDropTarget
                                            ? 'border-alpha shadow-[0_10px_28px_rgba(0,0,0,0.22),0_0_0_6px_rgba(255,204,0,0.035)] ring-4 ring-alpha/45'
                                            : isDragging
                                              ? 'border-dashed border-alpha/70 shadow-[0_10px_28px_rgba(0,0,0,0.22)] ring-2 ring-alpha/30'
                                              : isCurrent
                                                ? 'border-[#F59E0B] shadow-[0_10px_28px_rgba(245,158,11,0.28),0_0_0_6px_rgba(245,158,11,0.08)] ring-4 ring-amber-500/30'
                                                : isCompleted
                                                  ? 'border-emerald-500 shadow-[0_10px_28px_rgba(16,185,129,0.2),0_0_0_6px_rgba(245,158,11,0.06)] ring-2 ring-amber-400/35 dark:border-emerald-400 dark:ring-alpha/25'
                                                  : selected || isOpen
                                                    ? 'border-alpha shadow-[0_10px_28px_rgba(0,0,0,0.22),0_0_0_6px_rgba(255,204,0,0.035)] ring-4 ring-alpha/20'
                                                    : 'border-alpha/65 shadow-[0_10px_28px_rgba(0,0,0,0.22),0_0_0_6px_rgba(255,204,0,0.035)]'
                                    }`}
                                >
                                    <ConceptIcon
                                        icon={displayIcon}
                                        type={concept.type}
                                        className="size-6"
                                        strokeWidth={2}
                                    />
                                </Link>
                            )}
                        </motion.div>

                        {/* Drag grip badge */}
                        {canDrag && !isStudentView && (
                            <span
                                aria-hidden="true"
                                title="Drag to reorder"
                                className={`absolute -top-1 -left-1 flex size-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-opacity duration-150 ${
                                    isDragging
                                        ? 'opacity-100'
                                        : 'opacity-0 group-focus-within/node:opacity-100 group-hover/node:opacity-100'
                                }`}
                            >
                                <GripVertical className="size-3" />
                            </span>
                        )}

                        {/* Step number badge */}
                        <span
                            className={`pointer-events-none absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-background px-1 text-[10px] font-bold tabular-nums shadow-xs ${
                                isLocked
                                    ? 'bg-gray-200 text-gray-600 dark:bg-zinc-700 dark:text-zinc-300'
                                    : 'bg-alpha text-black'
                            }`}
                        >
                            {stepNumber}
                        </span>

                        {/* Student progression corner badge (Completed check / Current fraction / Locked lock) */}
                        {isStudentView && isCompleted && (
                            <span
                                aria-hidden="true"
                                title="Completed"
                                className="pointer-events-none absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border border-background bg-emerald-500 text-white shadow-xs"
                            >
                                <Check className="size-3 stroke-[3]" />
                            </span>
                        )}

                        {isStudentView && isCurrent && lessonsCount > 0 && (
                            <span
                                aria-hidden="true"
                                title={`${completedLessonsCount} of ${lessonsCount} lessons completed`}
                                className="pointer-events-none absolute -bottom-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-background bg-card px-1.5 text-[9px] font-bold text-amber-700 tabular-nums shadow-xs dark:text-alpha"
                            >
                                {completedLessonsCount}/{lessonsCount}
                            </span>
                        )}

                        {!isStudentView && canManage && showStatusOverlay && (
                            <span
                                aria-hidden="true"
                                title={
                                    isReleased
                                        ? 'Open to students'
                                        : 'Locked for students'
                                }
                                className={`pointer-events-none absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border backdrop-blur-sm ${
                                    isReleased
                                        ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-500 dark:text-emerald-400'
                                        : 'border-rose-500/30 bg-rose-500/15 text-rose-500 dark:text-rose-400'
                                }`}
                            >
                                {isReleased ? (
                                    <Unlock className="size-2.5" />
                                ) : (
                                    <Lock className="size-2.5" />
                                )}
                            </span>
                        )}

                        {isStudentView && isLocked && (
                            <span
                                aria-hidden="true"
                                title="Locked"
                                className="pointer-events-none absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border border-gray-300 bg-gray-100 text-gray-500 shadow-xs dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                            >
                                <Lock className="size-2.5" />
                            </span>
                        )}
                    </div>

                    {/* Concise Title Pill directly beneath the circle (visible when canManage or unlocked; hidden only on locked student nodes) */}
                    {!hideLockedStudentTitle &&
                        (isEditingTitle && canRename ? (
                            <input
                                ref={titleInputRef}
                                type="text"
                                value={titleDraft}
                                maxLength={255}
                                disabled={isRenaming}
                                aria-label={`Rename ${concept.title}`}
                                onClick={(e) => e.stopPropagation()}
                                onDoubleClick={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                                onChange={(e) => setTitleDraft(e.target.value)}
                                onBlur={commitRename}
                                onKeyDown={(e) => {
                                    e.stopPropagation();
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        commitRename();
                                    } else if (e.key === 'Escape') {
                                        e.preventDefault();
                                        cancelRename();
                                    }
                                }}
                                className="absolute top-full left-1/2 z-30 mt-2 w-[148px] -translate-x-1/2 rounded border border-amber-500/60 bg-zinc-900 px-2 py-0.5 text-center text-xs leading-tight font-medium text-white shadow-sm outline-none focus:ring-2 focus:ring-amber-500/40"
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={(e) => {
                                    if (isLocked) {
                                        onLockedClick?.(concept);
                                        return;
                                    }
                                    e.stopPropagation();
                                    onTogglePin?.();
                                }}
                                onDoubleClick={
                                    canRename ? startEditingTitle : undefined
                                }
                                className={`absolute top-full left-1/2 mt-2 inline-flex max-w-[130px] -translate-x-1/2 items-center gap-1 rounded-full border px-2.5 py-0.5 text-center text-xs leading-tight font-medium shadow-sm backdrop-blur transition-colors ${
                                    isLocked
                                        ? 'cursor-not-allowed border-gray-200 bg-gray-100/90 text-gray-500 dark:border-zinc-700/80 dark:bg-zinc-900/80 dark:text-zinc-400'
                                        : canRename
                                          ? isOpen
                                              ? 'cursor-text border-alpha/60 bg-card text-amber-700 hover:text-amber-500 dark:text-alpha dark:hover:text-amber-300'
                                              : 'cursor-text border-border/70 bg-background/85 text-foreground hover:border-alpha/50 hover:text-amber-600 dark:hover:text-amber-300'
                                          : isOpen
                                            ? 'cursor-pointer border-alpha/60 bg-card text-amber-700 dark:text-alpha'
                                            : 'cursor-pointer border-border/70 bg-background/85 text-foreground hover:border-alpha/50'
                                }`}
                                title={
                                    canRename
                                        ? 'Double-click to rename'
                                        : concept.title
                                }
                            >
                                {isRenaming && (
                                    <Loader2 className="size-2.5 shrink-0 animate-spin text-amber-500" />
                                )}
                                <span className="truncate">
                                    {concept.title}
                                </span>
                            </button>
                        ))}
                </motion.div>

                {/* Hover-Reveal Concept Card with interactive hover bridge */}
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            key={`card-${concept.id}`}
                            initial={enterInitial}
                            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                            exit={enterInitial}
                            transition={{
                                duration: 0.18,
                                ease: [0.16, 1, 0.3, 1],
                            }}
                            className={`absolute top-full left-1/2 z-50 w-[min(82vw,310px)] pt-9 md:w-80 ${mobileCardClass} ${desktopCardClass}`}
                        >
                            <article className="relative overflow-hidden rounded-2xl border border-border/90 bg-card/98 p-4 shadow-[0_22px_54px_rgba(0,0,0,0.28)] backdrop-blur-md dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
                                <div
                                    className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
                                        isLocked
                                            ? 'bg-[linear-gradient(90deg,#d1d5db,transparent_72%)] dark:bg-[linear-gradient(90deg,#52525b,transparent_72%)]'
                                            : 'bg-[linear-gradient(90deg,var(--color-alpha),transparent_72%)]'
                                    }`}
                                />

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {!isStudentView && canManage && (
                                            <button
                                                type="button"
                                                disabled={isTogglingRelease}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    onToggleRelease?.();
                                                }}
                                                title={
                                                    isReleased
                                                        ? 'Click to lock for students'
                                                        : 'Click to open for students'
                                                }
                                                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition disabled:pointer-events-none disabled:opacity-50 ${
                                                    isReleased
                                                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                                                        : 'border-rose-500/35 bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 dark:text-rose-300'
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
                                            </button>
                                        )}

                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                                        >
                                            <span
                                                className={`size-1.5 rounded-full ${statusMeta.dotClassName}`}
                                            />
                                            {statusMeta.label}
                                        </span>

                                        {hasTopicsCount && (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-background/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                                                <Layers
                                                    className={`size-3 ${isLocked ? 'text-muted-foreground' : 'text-alpha/80'}`}
                                                />
                                                {topicsCount}{' '}
                                                {topicsCount === 1
                                                    ? 'topic'
                                                    : 'topics'}
                                            </span>
                                        )}

                                        {concept.type && (
                                            <span
                                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${conceptTypeStyles(concept.type)}`}
                                            >
                                                {concept.type}
                                            </span>
                                        )}

                                        {!isStudentView && requiredXp > 0 && (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-800 tabular-nums dark:border-alpha/40 dark:bg-alpha/15 dark:text-alpha">
                                                <Sparkles className="size-3" />
                                                Requires {requiredXp} XP
                                            </span>
                                        )}
                                    </div>

                                    {!isStudentView && (
                                        <div className="flex items-center gap-0.5">
                                            {(onMoveUp || onMoveDown) && (
                                                <>
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="ghost"
                                                        disabled={
                                                            !canMoveUp ||
                                                            isReordering
                                                        }
                                                        className="size-7 rounded-lg text-muted-foreground hover:bg-alpha/15 hover:text-amber-700 disabled:pointer-events-none disabled:opacity-30 dark:hover:text-alpha"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onMoveUp?.();
                                                        }}
                                                        aria-label={`Move ${concept.title} earlier`}
                                                        title="Move earlier"
                                                    >
                                                        <ChevronUp className="size-3.5" />
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="ghost"
                                                        disabled={
                                                            !canMoveDown ||
                                                            isReordering
                                                        }
                                                        className="size-7 rounded-lg text-muted-foreground hover:bg-alpha/15 hover:text-amber-700 disabled:pointer-events-none disabled:opacity-30 dark:hover:text-alpha"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onMoveDown?.();
                                                        }}
                                                        aria-label={`Move ${concept.title} later`}
                                                        title="Move later"
                                                    >
                                                        <ChevronDown className="size-3.5" />
                                                    </Button>

                                                    <span
                                                        aria-hidden="true"
                                                        className="mx-0.5 h-3.5 w-px bg-border/80"
                                                    />
                                                </>
                                            )}

                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                className="size-7 rounded-lg text-muted-foreground hover:bg-alpha/15 hover:text-amber-700 dark:hover:text-alpha"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onEdit();
                                                }}
                                                aria-label={`Edit ${concept.title} details`}
                                                title="Edit concept details"
                                            >
                                                <Pencil className="size-3.5" />
                                            </Button>

                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                className="size-7 rounded-lg text-muted-foreground hover:bg-error/12 hover:text-error"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDelete();
                                                }}
                                                aria-label={`Delete ${concept.title}`}
                                                title="Delete concept"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-2.5">
                                    {!hideLockedStudentTitle && (
                                        <h3 className="text-sm leading-snug font-semibold break-words text-foreground">
                                            {concept.title}
                                        </h3>
                                    )}

                                    {!isLocked && (
                                        <p
                                            className={`mt-1 line-clamp-3 text-xs leading-relaxed ${
                                                concept.description
                                                    ? 'text-muted-foreground'
                                                    : 'text-muted-foreground/70 italic'
                                            }`}
                                        >
                                            {concept.description ||
                                                (isStudentView
                                                    ? 'Open this concept to study its lessons and resources.'
                                                    : 'No description yet — click Edit to add a short summary.')}
                                        </p>
                                    )}

                                    {isStudentView && isXpLocked && (
                                        <div className="mt-2.5 space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/8 p-2.5 dark:border-alpha/30 dark:bg-alpha/10">
                                            <div className="flex items-center justify-between text-[11px] font-semibold">
                                                <span className="inline-flex items-center gap-1 text-amber-800 dark:text-alpha">
                                                    <Sparkles className="size-3" />
                                                    {previousConceptXp} /{' '}
                                                    {requiredXp} XP
                                                </span>
                                                <span className="text-muted-foreground tabular-nums">
                                                    {xpGatePercent}%
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-amber-500 transition-all dark:bg-alpha"
                                                    style={{
                                                        width: `${xpGatePercent}%`,
                                                    }}
                                                />
                                            </div>
                                            <p className="text-[11px] leading-snug text-amber-900/85 dark:text-amber-200/90">
                                                Earn {xpRemaining} more XP in{' '}
                                                <span className="font-semibold">
                                                    {prevConceptLabel}
                                                </span>{' '}
                                                to unlock
                                            </p>
                                        </div>
                                    )}

                                    {isStudentView && isScheduleLocked && (
                                        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-zinc-300/80 bg-zinc-100/80 px-2.5 py-2 text-[11px] leading-snug font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300">
                                            <CalendarClock className="mt-0.5 size-3.5 shrink-0" />
                                            <span>
                                                Locked by your coach&apos;s
                                                weekly program schedule. Even
                                                with enough XP, this step stays
                                                locked until released by your
                                                coach.
                                            </span>
                                        </div>
                                    )}

                                    {!isStudentView && onUpdateRequiredXp && (
                                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 px-2.5 py-1.5 text-[11px]">
                                            <label
                                                htmlFor={`node-xp-${concept.id}`}
                                                className="inline-flex items-center gap-1 font-medium text-muted-foreground"
                                            >
                                                <Sparkles className="size-3 text-amber-600 dark:text-alpha" />
                                                Required XP
                                            </label>
                                            <div className="flex items-center gap-1">
                                                <input
                                                    id={`node-xp-${concept.id}`}
                                                    type="number"
                                                    min={0}
                                                    step={50}
                                                    disabled={isUpdatingXp}
                                                    value={xpDraft}
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                    onChange={(e) =>
                                                        setXpDraft(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-6 w-16 rounded-md border border-input bg-card px-1.5 text-center text-[11px] font-semibold text-foreground tabular-nums focus:border-alpha focus:outline-none"
                                                />
                                                <button
                                                    type="button"
                                                    disabled={
                                                        isUpdatingXp ||
                                                        Number.parseInt(
                                                            xpDraft,
                                                            10,
                                                        ) === requiredXp
                                                    }
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onUpdateRequiredXp(
                                                            xpDraft,
                                                        );
                                                    }}
                                                    className="h-6 cursor-pointer rounded-md border border-alpha/40 bg-alpha/15 px-2 text-[10px] font-semibold text-amber-800 transition hover:bg-alpha hover:text-black disabled:cursor-default disabled:opacity-40 dark:text-alpha dark:hover:text-black"
                                                >
                                                    Set
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px]">
                                    {isStudentView ? (
                                        <>
                                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                                                {isCompleted ? (
                                                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                                                        <Check className="size-3 stroke-[2.5]" />
                                                        {lessonsCount > 0
                                                            ? `Completed • ${completedLessonsCount}/${lessonsCount} Lessons`
                                                            : 'Completed'}
                                                    </span>
                                                ) : lessonsCount > 0 ? (
                                                    <span className="tabular-nums">
                                                        {completedLessonsCount}/
                                                        {lessonsCount} lessons
                                                    </span>
                                                ) : (
                                                    <span>
                                                        {topicsCount}{' '}
                                                        {topicsCount === 1
                                                            ? 'topic'
                                                            : 'topics'}
                                                    </span>
                                                )}
                                            </span>

                                            {isLocked ? (
                                                <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                                                    <Lock className="size-3 shrink-0" />
                                                    {isScheduleLocked
                                                        ? 'Schedule locked'
                                                        : `${xpRemaining} XP needed`}
                                                </span>
                                            ) : (
                                                <Link
                                                    href={targetUrl}
                                                    className="inline-flex items-center gap-1 rounded-lg bg-alpha/14 px-2.5 py-1 font-semibold text-amber-700 transition-colors hover:bg-alpha hover:text-black dark:text-alpha dark:hover:text-black"
                                                >
                                                    {isCompleted
                                                        ? 'Review concept'
                                                        : 'Start learning'}
                                                    <ArrowUpRight className="size-3.5" />
                                                </Link>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                                                {dateLabel && (
                                                    <>
                                                        <Calendar className="size-3 text-alpha/75" />
                                                        {dateLabel}
                                                    </>
                                                )}
                                            </span>

                                            <Link
                                                href={targetUrl}
                                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-alpha/14 px-2.5 py-1 font-semibold text-amber-700 transition-colors hover:bg-alpha hover:text-black dark:text-alpha dark:hover:text-black"
                                            >
                                                Open builder
                                                <ArrowUpRight className="size-3.5" />
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </article>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
