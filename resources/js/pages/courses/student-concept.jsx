import { Head, Link, router } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowLeft,
    ArrowRight,
    Award,
    BookOpen,
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    ExternalLink,
    Eye,
    FileText,
    HelpCircle,
    ListChecks,
    Lock,
    Paperclip,
    PartyPopper,
    PlayCircle,
    Sparkles,
    Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import ConceptIcon from '@/components/ConceptIcon';
import MarkdownPreview from '@/components/exercices/partials/MarkdownPreview';
import { Button } from '@/components/ui/button';
import StudentHeaderLayout from '@/layouts/app/student-header-layout';
import {
    getConceptIconMeta,
    getRandomConceptIconName,
    resolveConceptIconName,
} from '@/lib/conceptIcons';

function getEmbedVideoUrl(input) {
    if (!input) {
        return null;
    }

    try {
        const url = new URL(input);

        if (url.hostname.includes('youtube.com') && url.searchParams.get('v')) {
            return `https://www.youtube.com/embed/${url.searchParams.get('v')}`;
        }

        if (url.hostname === 'youtu.be') {
            return `https://www.youtube.com/embed${url.pathname}`;
        }

        if (url.pathname.startsWith('/embed/')) {
            return input;
        }
    } catch {
        return null;
    }

    return null;
}

export default function StudentConcept({
    course,
    concept,
    topics = [],
    conceptQuizzes = [],
    nextConcept = null,
    studentTotalXp = 0,
    quizResult = null,
    canManage = false,
    coachSubmissions = [],
    isStudentPreview = false,
    builderUrl = null,
    initialTopicId = null,
}) {
    const [activeTopicId, setActiveTopicId] = useState(() => {
        if (
            initialTopicId &&
            topics.some((topic) => Number(topic.id) === Number(initialTopicId))
        ) {
            return Number(initialTopicId);
        }

        return topics[0]?.id ?? null;
    });
    const [completingLessonId, setCompletingLessonId] = useState(null);
    const [completingExerciseId, setCompletingExerciseId] = useState(null);
    const [reviewingSubmissionId, setReviewingSubmissionId] = useState(null);
    const [coachFeedbacks, setCoachFeedbacks] = useState({});
    const [exerciseSolutions, setExerciseSolutions] = useState({});
    const [openQuizId, setOpenQuizId] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [submittingQuizId, setSubmittingQuizId] = useState(null);
    const [randomFallbackIcon] = useState(() => getRandomConceptIconName());

    useEffect(() => {
        setActiveTopicId((currentId) => {
            if (topics.some((topic) => topic.id === currentId)) {
                return currentId;
            }

            if (
                initialTopicId &&
                topics.some(
                    (topic) => Number(topic.id) === Number(initialTopicId),
                )
            ) {
                return Number(initialTopicId);
            }

            return topics[0]?.id ?? null;
        });
    }, [topics, initialTopicId]);

    const activeIndex = topics.findIndex((topic) => topic.id === activeTopicId);
    const activeTopic = activeIndex >= 0 ? topics[activeIndex] : null;
    const prevTopic = activeIndex > 0 ? topics[activeIndex - 1] : null;
    const nextTopic =
        activeIndex >= 0 && activeIndex < topics.length - 1
            ? topics[activeIndex + 1]
            : null;

    const displayIcon =
        resolveConceptIconName(concept?.icon) ?? randomFallbackIcon;
    const iconMeta = getConceptIconMeta(displayIcon, concept?.type);

    const roadmapUrl = `/courses/${course?.id}`;
    const lessonsWithIds = topics.filter((topic) => Boolean(topic.lesson_id));
    const completedCount = lessonsWithIds.filter(
        (topic) => topic.completed,
    ).length;
    const progressPercent =
        lessonsWithIds.length > 0
            ? Math.round((completedCount / lessonsWithIds.length) * 100)
            : 0;
    const isConceptMastered = concept?.status === 'completed';
    const masteryRoadmapUrl = `/courses/${course?.id}?mastered=${concept?.id}`;

    const conceptEarnedXp = Math.max(0, Number(concept?.earned_xp ?? 0));
    const conceptAvailableXp = Math.max(0, Number(concept?.available_xp ?? 0));
    const nextRequiredXp = Math.max(0, Number(nextConcept?.required_xp ?? 0));
    const xpTarget = nextRequiredXp > 0 ? nextRequiredXp : conceptAvailableXp;
    const xpRemainingForNext =
        nextRequiredXp > 0 ? Math.max(0, nextRequiredXp - conceptEarnedXp) : 0;
    const xpProgressPercent =
        xpTarget > 0
            ? Math.min(100, Math.round((conceptEarnedXp / xpTarget) * 100))
            : 0;

    const handleCompleteExercise = (exercise) => {
        if (isStudentPreview) {
            toast.info(
                'Student preview mode — exercise submissions are disabled while previewing.',
            );
            return;
        }

        if (!exercise?.id || completingExerciseId === exercise.id) {
            return;
        }

        if (exercise.status === 'approved' || exercise.completed) {
            toast.info('This exercise has already been approved.');
            return;
        }

        if (exercise.status === 'rejected' || exercise.status === 'refused') {
            toast.error('This submission was refused by your coach.');
            return;
        }

        const solutionText = String(
            exerciseSolutions[exercise.id] ?? exercise.code_text ?? '',
        ).trim();

        if (!solutionText) {
            toast.error(
                'Please enter solution notes/code or a submission URL before submitting.',
            );
            return;
        }

        setCompletingExerciseId(exercise.id);

        router.post(
            `/courses/${course.id}/concepts/${concept.id}/exercises/${exercise.id}/complete`,
            {
                code_text: solutionText,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Solution submitted for coach review!');
                },
                onError: (errors) => {
                    const firstError = Object.values(errors || {})[0];
                    if (firstError) {
                        toast.error(String(firstError));
                    }
                },
                onFinish: () => setCompletingExerciseId(null),
            },
        );
    };

    const handleReviewSubmission = (submission, status) => {
        if (!submission?.id || reviewingSubmissionId === submission.id) {
            return;
        }

        if (submission.status === 'approved') {
            toast.info('Already approved — XP points are locked.');
            return;
        }

        setReviewingSubmissionId(submission.id);

        router.patch(
            `/courses/${course.id}/concepts/${concept.id}/submissions/${submission.id}/review`,
            {
                status,
                feedback: coachFeedbacks[submission.id] ?? '',
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        status === 'approved'
                            ? 'Submission approved and XP credited!'
                            : 'Submission marked as refused.',
                    );
                },
                onFinish: () => setReviewingSubmissionId(null),
            },
        );
    };

    const handleSelectQuizOption = (quizId, questionId, optionId) => {
        setQuizAnswers((prev) => ({
            ...prev,
            [quizId]: {
                ...(prev[quizId] ?? {}),
                [questionId]: optionId,
            },
        }));
    };

    const handleSubmitQuiz = (quiz) => {
        if (isStudentPreview) {
            toast.info(
                'Student preview mode — quiz submissions are disabled while previewing.',
            );
            return;
        }

        if (!quiz?.id || submittingQuizId === quiz.id) {
            return;
        }

        if (!quiz.questions || quiz.questions.length === 0) {
            toast.error('This quiz has no questions yet.');
            return;
        }

        setSubmittingQuizId(quiz.id);

        router.post(
            `/courses/${course.id}/concepts/${concept.id}/quizzes/${quiz.id}/complete`,
            {
                answers: quizAnswers[quiz.id] ?? {},
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmittingQuizId(null),
            },
        );
    };

    const handleToggleLessonCompletion = (topic, advanceToNext = false) => {
        if (isStudentPreview) {
            if (advanceToNext && nextTopic) {
                setActiveTopicId(nextTopic.id);
                return;
            }
            toast.info(
                'Student preview mode — lesson completion is not saved while previewing.',
            );
            return;
        }

        if (!topic?.lesson_id || completingLessonId === topic.lesson_id) {
            return;
        }

        const nextCompletedState = advanceToNext ? true : !topic.completed;
        setCompletingLessonId(topic.lesson_id);

        router.post(
            `/courses/${course.id}/concepts/${concept.id}/lessons/${topic.lesson_id}/complete`,
            { completed: nextCompletedState },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (advanceToNext && nextTopic) {
                        setActiveTopicId(nextTopic.id);
                    }
                },
                onFinish: () => setCompletingLessonId(null),
            },
        );
    };

    const embedUrl = getEmbedVideoUrl(activeTopic?.videoUrl || '');
    const directVideoUrl =
        !embedUrl && activeTopic?.videoUrl ? activeTopic.videoUrl : null;

    const renderPrimaryPlaylistAction = () => {
        if (!activeTopic) {
            return null;
        }

        if (nextTopic) {
            if (activeTopic.lesson_id && !activeTopic.completed) {
                return (
                    <Button
                        type="button"
                        disabled={completingLessonId === activeTopic.lesson_id}
                        onClick={() =>
                            handleToggleLessonCompletion(activeTopic, true)
                        }
                        className="w-full gap-2 rounded-xl bg-alpha font-semibold text-black shadow-xs hover:brightness-95"
                    >
                        Mark Complete &amp; Next Lesson
                        <ArrowRight className="size-4" />
                    </Button>
                );
            }

            return (
                <Button
                    type="button"
                    onClick={() => setActiveTopicId(nextTopic.id)}
                    className="w-full gap-1.5 rounded-xl bg-alpha font-semibold text-black shadow-xs hover:brightness-95"
                >
                    Next Lesson
                    <ChevronRight className="size-4" />
                </Button>
            );
        }

        if (activeTopic.lesson_id && !activeTopic.completed) {
            return (
                <Button
                    type="button"
                    disabled={completingLessonId === activeTopic.lesson_id}
                    onClick={() =>
                        handleToggleLessonCompletion(activeTopic, false)
                    }
                    className="w-full gap-2 rounded-xl bg-emerald-500 font-semibold text-white shadow-xs hover:bg-emerald-600"
                >
                    <CheckCircle2 className="size-4" />
                    Complete Final Lesson
                </Button>
            );
        }

        return (
            <Link
                href={isConceptMastered ? masteryRoadmapUrl : roadmapUrl}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-alpha px-4 py-2.5 text-xs font-semibold text-black shadow-xs hover:brightness-95"
            >
                {isConceptMastered && nextConcept
                    ? 'Unlock Next Concept on Roadmap'
                    : 'Back to Course Roadmap'}
                <ArrowRight className="size-4" />
            </Link>
        );
    };

    return (
        <StudentHeaderLayout>
            <Head
                title={`${concept?.title ? `${concept.title} · ` : ''}${course?.title || 'Concept'}`}
            />

            <div className="space-y-6">
                {isStudentPreview && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-foreground">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-950">
                                <Eye className="size-3" />
                                Previewing as Student
                            </span>
                            <span className="text-muted-foreground">
                                Read-only view of how students experience this
                                concept.
                            </span>
                        </div>
                        <Link
                            href={builderUrl || `/concept/${concept?.id}/edit`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs transition hover:border-amber-400 hover:bg-amber-500/10"
                        >
                            <ArrowLeft className="size-3.5" />
                            Back to Builder
                        </Link>
                    </div>
                )}

                {/* Concept Context & Progress Strip */}
                <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/90 px-4 py-3.5 shadow-xs backdrop-blur md:px-5">
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,var(--color-alpha),transparent_72%)]" />

                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                        <div className="flex min-w-0 items-center gap-3">
                            <Link
                                href={roadmapUrl}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background/80 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-alpha/60 hover:bg-card"
                            >
                                <ArrowLeft className="size-3.5" />
                                Back to Roadmap
                            </Link>

                            <div
                                className={`hidden size-10 shrink-0 items-center justify-center rounded-xl border sm:flex ${iconMeta.surfaceClass}`}
                            >
                                <ConceptIcon
                                    icon={displayIcon}
                                    type={concept?.type}
                                    className="size-5"
                                />
                            </div>

                            <div className="min-w-0">
                                <p className="truncate text-[11px] font-medium text-muted-foreground">
                                    {course?.title || 'Course Roadmap'}
                                </p>
                                <h1 className="truncate text-base font-semibold text-foreground sm:text-lg">
                                    {concept?.title || 'Concept'}
                                </h1>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-2 text-xs font-bold text-amber-800 tabular-nums dark:border-alpha/40 dark:bg-alpha/15 dark:text-alpha">
                                <Sparkles className="size-3.5" />
                                {studentTotalXp} XP Total
                            </span>

                            {xpTarget > 0 && (
                                <div className="flex min-w-[220px] flex-col gap-1 rounded-xl border border-amber-500/35 bg-amber-500/8 px-3 py-2 dark:border-alpha/35 dark:bg-alpha/10">
                                    <div className="flex items-center justify-between gap-3 text-[11px]">
                                        <span className="font-semibold text-amber-800 tabular-nums dark:text-alpha">
                                            {nextRequiredXp > 0
                                                ? `Concept XP: ${conceptEarnedXp} / ${nextRequiredXp} XP`
                                                : `Concept XP: ${conceptEarnedXp} / ${conceptAvailableXp} XP`}
                                        </span>
                                        <span className="font-bold text-amber-700 tabular-nums dark:text-alpha">
                                            {xpProgressPercent}%
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                        <motion.div
                                            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500"
                                            initial={{ width: 0 }}
                                            animate={{
                                                width: `${xpProgressPercent}%`,
                                            }}
                                            transition={{ duration: 0.4 }}
                                        />
                                    </div>
                                    {nextConcept && nextRequiredXp > 0 && (
                                        <p className="text-[10px] text-muted-foreground">
                                            {xpRemainingForNext > 0
                                                ? `${xpRemainingForNext} XP more to unlock ${nextConcept.title}`
                                                : nextConcept.is_released
                                                  ? `XP requirement met for ${nextConcept.title}`
                                                  : `XP met · awaiting weekly release for ${nextConcept.title}`}
                                        </p>
                                    )}
                                </div>
                            )}

                            {lessonsWithIds.length > 0 && (
                                <div className="flex min-w-[210px] flex-col gap-1 rounded-xl border border-border/80 bg-background/70 px-3 py-2">
                                    <div className="flex items-center justify-between gap-3 text-[11px]">
                                        <span className="font-medium text-muted-foreground tabular-nums">
                                            {completedCount} of{' '}
                                            {lessonsWithIds.length} lessons done
                                        </span>
                                        <span className="font-bold text-amber-700 tabular-nums dark:text-alpha">
                                            {progressPercent}%
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                        <motion.div
                                            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-alpha to-emerald-500"
                                            initial={{ width: 0 }}
                                            animate={{
                                                width: `${progressPercent}%`,
                                            }}
                                            transition={{ duration: 0.4 }}
                                        />
                                    </div>
                                </div>
                            )}

                            {isConceptMastered && (
                                <Link
                                    href={masteryRoadmapUrl}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-600"
                                >
                                    <Sparkles className="size-3.5" />
                                    {nextConcept
                                        ? `Unlock ${nextConcept.title}`
                                        : 'Roadmap Complete'}
                                    <ArrowRight className="size-3.5" />
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

                {/* Theater-Style Learning Grid (~70% Stage / ~30% Up Next Playlist) */}
                {!activeTopic ? (
                    <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
                        <BookOpen className="size-10 text-alpha" />
                        <h2 className="mt-3 text-base font-semibold text-foreground">
                            No lessons in this concept yet
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Your instructor hasn&apos;t published topics here
                            yet. Return to the roadmap to explore your course.
                        </p>
                        <Button
                            type="button"
                            className="mt-4 rounded-xl bg-alpha font-semibold text-black"
                            onClick={() => router.visit(roadmapUrl)}
                        >
                            Back to Roadmap
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                        {/* Left ~70% Stage: Mastery Card, Cinema Video, Theory & Resources */}
                        <div className="space-y-6 lg:col-span-8">
                            <AnimatePresence>
                                {isConceptMastered && (
                                    <motion.section
                                        initial={{
                                            opacity: 0,
                                            y: -10,
                                            scale: 0.98,
                                        }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="relative overflow-hidden rounded-2xl border border-emerald-500/45 bg-gradient-to-r from-emerald-500/15 via-card to-amber-500/15 p-5 shadow-sm"
                                    >
                                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                            <div className="flex items-start gap-3.5">
                                                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-xs">
                                                    <PartyPopper className="size-5" />
                                                </span>
                                                <div>
                                                    <p className="inline-flex items-center gap-1 text-xs font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                                                        <Sparkles className="size-3.5" />
                                                        Concept Mastered!
                                                    </p>
                                                    <h2 className="mt-0.5 text-base font-semibold text-foreground">
                                                        You completed all{' '}
                                                        {lessonsWithIds.length}{' '}
                                                        lessons in{' '}
                                                        {concept?.title}!
                                                    </h2>
                                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                                        {nextConcept
                                                            ? `Head back to the roadmap to start "${nextConcept.title}".`
                                                            : 'You finished the final milestone in this roadmap.'}
                                                    </p>
                                                </div>
                                            </div>

                                            <Link
                                                href={masteryRoadmapUrl}
                                                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-alpha px-4 py-2.5 text-xs font-semibold text-black shadow-xs transition hover:brightness-95"
                                            >
                                                {nextConcept?.status ===
                                                'schedule_locked'
                                                    ? 'Back to Roadmap (Next Scheduled)'
                                                    : nextConcept?.status ===
                                                        'xp_locked'
                                                      ? `Earn ${nextConcept.xp_remaining} XP on Roadmap`
                                                      : nextConcept
                                                        ? 'Unlock Next Concept on Roadmap'
                                                        : 'Back to Course Roadmap'}
                                                <ArrowRight className="size-4" />
                                            </Link>
                                        </div>
                                    </motion.section>
                                )}
                            </AnimatePresence>

                            {/* Cinema Video Stage */}
                            {embedUrl ? (
                                <section className="overflow-hidden rounded-2xl border border-border/80 bg-zinc-950 shadow-md">
                                    <div className="aspect-video w-full">
                                        <iframe
                                            src={embedUrl}
                                            title={
                                                activeTopic.title ||
                                                'Lesson video'
                                            }
                                            className="h-full w-full"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                </section>
                            ) : directVideoUrl ? (
                                <section className="overflow-hidden rounded-2xl border border-border/80 bg-zinc-950 shadow-md">
                                    <video
                                        controls
                                        src={directVideoUrl}
                                        className="aspect-video w-full"
                                    />
                                </section>
                            ) : (
                                <section className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-4 py-3.5 text-xs text-muted-foreground">
                                    <PlayCircle className="size-4 shrink-0 text-alpha" />
                                    Reading-focused lesson — no video attached.
                                </section>
                            )}

                            {/* Lesson Header & Quick Toggle */}
                            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full border border-alpha/35 bg-alpha/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-alpha">
                                            Lesson{' '}
                                            {String(activeIndex + 1).padStart(
                                                2,
                                                '0',
                                            )}
                                        </span>
                                        {activeTopic.duration_minutes && (
                                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                                <Clock className="size-3.5 text-alpha" />
                                                {activeTopic.duration_minutes}{' '}
                                                min
                                            </span>
                                        )}
                                    </div>
                                    <h2 className="mt-2 text-xl font-semibold text-foreground">
                                        {activeTopic.title || 'Untitled lesson'}
                                    </h2>
                                    {activeTopic.description && (
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {activeTopic.description}
                                        </p>
                                    )}
                                </div>

                                {activeTopic.lesson_id && (
                                    <Button
                                        type="button"
                                        disabled={
                                            completingLessonId ===
                                            activeTopic.lesson_id
                                        }
                                        onClick={() =>
                                            handleToggleLessonCompletion(
                                                activeTopic,
                                            )
                                        }
                                        variant={
                                            activeTopic.completed
                                                ? 'outline'
                                                : 'default'
                                        }
                                        className={
                                            activeTopic.completed
                                                ? 'shrink-0 gap-2 rounded-xl border-emerald-500/45 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400'
                                                : 'shrink-0 gap-2 rounded-xl bg-alpha font-semibold text-black hover:brightness-95'
                                        }
                                    >
                                        <CheckCircle2 className="size-4" />
                                        {activeTopic.completed
                                            ? 'Completed'
                                            : 'Mark as Complete'}
                                    </Button>
                                )}
                            </div>

                            {/* Theory */}
                            <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <BookOpen className="size-4 text-alpha" />
                                    Lesson Theory
                                </h3>
                                {activeTopic.theory?.trim() ? (
                                    <MarkdownPreview>
                                        {activeTopic.theory}
                                    </MarkdownPreview>
                                ) : (
                                    <p className="text-sm text-muted-foreground italic">
                                        No written theory content for this
                                        lesson yet.
                                    </p>
                                )}
                            </section>

                            {/* Resources */}
                            {activeTopic.resources?.length > 0 && (
                                <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Paperclip className="size-4 text-alpha" />
                                        Resources (
                                        {activeTopic.resources.length})
                                    </h3>
                                    <div className="grid gap-2.5 sm:grid-cols-2">
                                        {activeTopic.resources.map(
                                            (resource) => (
                                                <a
                                                    key={resource.id}
                                                    href={resource.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/70 px-3.5 py-2.5 text-sm transition hover:border-alpha/50 hover:bg-card"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium text-foreground">
                                                            {resource.name}
                                                        </p>
                                                        {resource.meta && (
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {resource.meta}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <ExternalLink className="size-4 shrink-0 text-alpha" />
                                                </a>
                                            ),
                                        )}
                                    </div>
                                </section>
                            )}

                            {/* Quizzes & Exercises (Interactive with Dynamic +XP Rewards) */}
                            {(activeTopic.quizzes?.length > 0 ||
                                conceptQuizzes?.length > 0 ||
                                activeTopic.exercises?.length > 0) && (
                                <div className="space-y-4">
                                    {(activeTopic.quizzes?.length > 0 ||
                                        conceptQuizzes?.length > 0) && (
                                        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                                <HelpCircle className="size-4 text-sky-500" />
                                                Quizzes
                                            </h3>
                                            <div className="space-y-3">
                                                {[
                                                    ...(activeTopic.quizzes ??
                                                        []),
                                                    ...(conceptQuizzes ?? []),
                                                ].map((quiz) => {
                                                    const isOpen =
                                                        openQuizId === quiz.id;
                                                    const selectedMap =
                                                        quizAnswers[quiz.id] ??
                                                        {};
                                                    const hasLatestResult =
                                                        quizResult &&
                                                        Number(
                                                            quizResult.quiz_id,
                                                        ) === Number(quiz.id);

                                                    return (
                                                        <div
                                                            key={quiz.id}
                                                            className="rounded-xl border border-border/80 bg-background/70 p-3.5 text-xs"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <div className="min-w-0 space-y-1">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <p className="text-sm font-semibold text-foreground">
                                                                            {
                                                                                quiz.title
                                                                            }
                                                                        </p>
                                                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums dark:border-alpha/40 dark:bg-alpha/15 dark:text-alpha">
                                                                            <Sparkles className="size-3" />
                                                                            +
                                                                            {
                                                                                quiz.xp_reward
                                                                            }{' '}
                                                                            XP
                                                                        </span>
                                                                        {quiz.passed && (
                                                                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                                                <CheckCircle2 className="size-3" />
                                                                                Passed
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-muted-foreground">
                                                                        {
                                                                            quiz.questions_count
                                                                        }{' '}
                                                                        questions
                                                                        ·
                                                                        Passing:{' '}
                                                                        {
                                                                            quiz.passing_score
                                                                        }
                                                                        %
                                                                        {quiz.best_score !==
                                                                            null &&
                                                                            quiz.best_score !==
                                                                                undefined && (
                                                                                <>
                                                                                    {' '}
                                                                                    ·
                                                                                    Best:{' '}
                                                                                    {
                                                                                        quiz.best_score
                                                                                    }

                                                                                    %
                                                                                </>
                                                                            )}
                                                                    </p>
                                                                </div>

                                                                {quiz.questions
                                                                    ?.length >
                                                                    0 && (
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant={
                                                                            isOpen
                                                                                ? 'outline'
                                                                                : 'default'
                                                                        }
                                                                        className={
                                                                            isOpen
                                                                                ? 'rounded-lg'
                                                                                : 'rounded-lg bg-alpha font-semibold text-black hover:brightness-95'
                                                                        }
                                                                        onClick={() =>
                                                                            setOpenQuizId(
                                                                                isOpen
                                                                                    ? null
                                                                                    : quiz.id,
                                                                            )
                                                                        }
                                                                    >
                                                                        {isOpen
                                                                            ? 'Hide Quiz'
                                                                            : quiz.passed
                                                                              ? 'Retake Quiz'
                                                                              : 'Take Quiz'}
                                                                    </Button>
                                                                )}
                                                            </div>

                                                            {hasLatestResult && (
                                                                <div
                                                                    className={`mt-2.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                                                                        quizResult.passed
                                                                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                                            : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                                                                    }`}
                                                                >
                                                                    {quizResult.passed
                                                                        ? `Passed with ${quizResult.score}%! Earned +${quizResult.xp_earned} XP.`
                                                                        : `Scored ${quizResult.score}% (need ${quizResult.passing_score}% to pass and earn XP). Try again!`}
                                                                </div>
                                                            )}

                                                            {isOpen &&
                                                                quiz.questions
                                                                    ?.length >
                                                                    0 && (
                                                                    <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
                                                                        {quiz.questions.map(
                                                                            (
                                                                                question,
                                                                                qIdx,
                                                                            ) => (
                                                                                <div
                                                                                    key={
                                                                                        question.id
                                                                                    }
                                                                                    className="space-y-2 rounded-lg border border-border/60 bg-card/80 p-3"
                                                                                >
                                                                                    <p className="font-semibold text-foreground">
                                                                                        {qIdx +
                                                                                            1}

                                                                                        .{' '}
                                                                                        {
                                                                                            question.question_text
                                                                                        }
                                                                                    </p>
                                                                                    <div className="space-y-1.5">
                                                                                        {question.options?.map(
                                                                                            (
                                                                                                option,
                                                                                            ) => {
                                                                                                const isSelected =
                                                                                                    Number(
                                                                                                        selectedMap[
                                                                                                            question
                                                                                                                .id
                                                                                                        ],
                                                                                                    ) ===
                                                                                                    Number(
                                                                                                        option.id,
                                                                                                    );

                                                                                                return (
                                                                                                    <button
                                                                                                        key={
                                                                                                            option.id
                                                                                                        }
                                                                                                        type="button"
                                                                                                        onClick={() =>
                                                                                                            handleSelectQuizOption(
                                                                                                                quiz.id,
                                                                                                                question.id,
                                                                                                                option.id,
                                                                                                            )
                                                                                                        }
                                                                                                        className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left transition ${
                                                                                                            isSelected
                                                                                                                ? 'border-alpha bg-alpha/15 font-semibold text-foreground'
                                                                                                                : 'border-border/70 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground'
                                                                                                        }`}
                                                                                                    >
                                                                                                        <span
                                                                                                            className={`size-3.5 shrink-0 rounded-full border ${
                                                                                                                isSelected
                                                                                                                    ? 'border-alpha bg-alpha'
                                                                                                                    : 'border-muted-foreground/50'
                                                                                                            }`}
                                                                                                        />
                                                                                                        <span>
                                                                                                            {
                                                                                                                option.option_text
                                                                                                            }
                                                                                                        </span>
                                                                                                    </button>
                                                                                                );
                                                                                            },
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            ),
                                                                        )}

                                                                        <div className="flex justify-end">
                                                                            <Button
                                                                                type="button"
                                                                                size="sm"
                                                                                disabled={
                                                                                    submittingQuizId ===
                                                                                    quiz.id
                                                                                }
                                                                                onClick={() =>
                                                                                    handleSubmitQuiz(
                                                                                        quiz,
                                                                                    )
                                                                                }
                                                                                className="gap-1.5 rounded-lg bg-alpha font-semibold text-black hover:brightness-95"
                                                                            >
                                                                                <Sparkles className="size-3.5" />
                                                                                Submit
                                                                                Quiz
                                                                                (+
                                                                                {
                                                                                    quiz.xp_reward
                                                                                }{' '}
                                                                                XP)
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </section>
                                    )}

                                    {canManage &&
                                        !isStudentPreview &&
                                        coachSubmissions.length > 0 && (
                                            <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                                    <CheckCircle2 className="size-4 text-alpha" />
                                                    Coach Submission Review (
                                                    {coachSubmissions.length})
                                                </h3>
                                                <div className="space-y-3">
                                                    {coachSubmissions.map(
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
                                                                    key={
                                                                        submission.id
                                                                    }
                                                                    className="space-y-2.5 rounded-xl border border-border/80 bg-background/70 p-3.5 text-xs"
                                                                >
                                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <div>
                                                                            <p className="font-semibold text-foreground">
                                                                                {
                                                                                    submission.student_name
                                                                                }
                                                                            </p>
                                                                            <p className="text-[11px] text-muted-foreground">
                                                                                {
                                                                                    submission.exercise_title
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                        <span
                                                                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                                                isApproved
                                                                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                                                    : isRefused
                                                                                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                                                                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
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
                                                                        <div className="rounded-lg border border-border/70 bg-background px-3 py-2 font-mono text-[11px] break-all text-foreground">
                                                                            {submission.code_text ||
                                                                                submission.submission_url}
                                                                        </div>
                                                                    )}

                                                                    {isApproved ? (
                                                                        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                                                            <Lock className="size-3" />
                                                                            XP
                                                                            locked
                                                                            at{' '}
                                                                            {
                                                                                submission.xp_earned
                                                                            }{' '}
                                                                            XP
                                                                        </p>
                                                                    ) : (
                                                                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                                                            <input
                                                                                type="text"
                                                                                value={
                                                                                    coachFeedbacks[
                                                                                        submission
                                                                                            .id
                                                                                    ] ??
                                                                                    submission.feedback ??
                                                                                    ''
                                                                                }
                                                                                onChange={(
                                                                                    e,
                                                                                ) =>
                                                                                    setCoachFeedbacks(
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
                                                                                placeholder="Optional review feedback…"
                                                                                className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                                                                            />
                                                                            <div className="flex items-center gap-2">
                                                                                <Button
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    disabled={
                                                                                        isBusy
                                                                                    }
                                                                                    onClick={() =>
                                                                                        handleReviewSubmission(
                                                                                            submission,
                                                                                            'approved',
                                                                                        )
                                                                                    }
                                                                                    className="rounded-lg bg-emerald-500 text-white hover:bg-emerald-600"
                                                                                >
                                                                                    Approve
                                                                                    (+
                                                                                    {
                                                                                        submission.xp_reward
                                                                                    }{' '}
                                                                                    XP)
                                                                                </Button>
                                                                                <Button
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    disabled={
                                                                                        isBusy
                                                                                    }
                                                                                    onClick={() =>
                                                                                        handleReviewSubmission(
                                                                                            submission,
                                                                                            'refused',
                                                                                        )
                                                                                    }
                                                                                    className="rounded-lg border-rose-500/40 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
                                                                                >
                                                                                    Refuse
                                                                                </Button>
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            </section>
                                        )}

                                    {activeTopic.exercises?.length > 0 && (
                                        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                                            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                                <Award className="size-4 text-emerald-500" />
                                                Exercises
                                            </h3>
                                            <div className="space-y-3">
                                                {activeTopic.exercises.map(
                                                    (exercise) => (
                                                        <div
                                                            key={exercise.id}
                                                            className="space-y-2.5 rounded-xl border border-border/80 bg-background/70 p-3.5 text-xs"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <p className="text-sm font-semibold text-foreground">
                                                                        {
                                                                            exercise.title
                                                                        }
                                                                    </p>
                                                                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums dark:border-alpha/40 dark:bg-alpha/15 dark:text-alpha">
                                                                        <Sparkles className="size-3" />
                                                                        +
                                                                        {
                                                                            exercise.xp_reward
                                                                        }{' '}
                                                                        XP
                                                                    </span>
                                                                    {exercise.difficulty && (
                                                                        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground capitalize">
                                                                            {
                                                                                exercise.difficulty
                                                                            }
                                                                        </span>
                                                                    )}
                                                                    {exercise.completed && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                                            <CheckCircle2 className="size-3" />
                                                                            Approved
                                                                        </span>
                                                                    )}
                                                                    {exercise.status ===
                                                                        'pending' && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                                                            Pending
                                                                            Review
                                                                        </span>
                                                                    )}
                                                                    {(exercise.status ===
                                                                        'rejected' ||
                                                                        exercise.status ===
                                                                            'refused') && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                                                            Refused
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {exercise.description && (
                                                                <p className="text-muted-foreground">
                                                                    {
                                                                        exercise.description
                                                                    }
                                                                </p>
                                                            )}

                                                            {(exercise.status ===
                                                                'rejected' ||
                                                                exercise.status ===
                                                                    'refused') &&
                                                                exercise.feedback && (
                                                                    <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
                                                                        {
                                                                            exercise.feedback
                                                                        }
                                                                    </p>
                                                                )}

                                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                                                <input
                                                                    type="text"
                                                                    disabled={
                                                                        exercise.status ===
                                                                            'approved' ||
                                                                        exercise.completed ||
                                                                        exercise.status ===
                                                                            'rejected' ||
                                                                        exercise.status ===
                                                                            'refused'
                                                                    }
                                                                    value={
                                                                        exerciseSolutions[
                                                                            exercise
                                                                                .id
                                                                        ] ??
                                                                        exercise.code_text ??
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        setExerciseSolutions(
                                                                            (
                                                                                prev,
                                                                            ) => ({
                                                                                ...prev,
                                                                                [exercise.id]:
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                            }),
                                                                        )
                                                                    }
                                                                    placeholder="Paste solution link or code notes (required)…"
                                                                    className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-alpha/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                                                                />
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    disabled={
                                                                        completingExerciseId ===
                                                                            exercise.id ||
                                                                        exercise.status ===
                                                                            'approved' ||
                                                                        exercise.completed ||
                                                                        exercise.status ===
                                                                            'rejected' ||
                                                                        exercise.status ===
                                                                            'refused'
                                                                    }
                                                                    onClick={() =>
                                                                        handleCompleteExercise(
                                                                            exercise,
                                                                        )
                                                                    }
                                                                    variant={
                                                                        exercise.completed
                                                                            ? 'outline'
                                                                            : 'default'
                                                                    }
                                                                    className={
                                                                        exercise.completed
                                                                            ? 'shrink-0 gap-1.5 rounded-lg border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                                            : 'shrink-0 gap-1.5 rounded-lg bg-alpha font-semibold text-black hover:brightness-95'
                                                                    }
                                                                >
                                                                    <CheckCircle2 className="size-3.5" />
                                                                    {exercise.status ===
                                                                        'rejected' ||
                                                                    exercise.status ===
                                                                        'refused'
                                                                        ? 'Refused'
                                                                        : exercise.status ===
                                                                            'pending'
                                                                          ? 'Update Pending Submission'
                                                                          : exercise.completed
                                                                            ? 'Approved'
                                                                            : 'Submit Solution'}
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </section>
                                    )}
                                </div>
                            )}

                            {/* Stage Footer Controls */}
                            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={!prevTopic}
                                    onClick={() =>
                                        prevTopic &&
                                        setActiveTopicId(prevTopic.id)
                                    }
                                    className="gap-1.5 rounded-xl"
                                >
                                    <ChevronLeft className="size-4" />
                                    Previous Lesson
                                </Button>

                                <div className="sm:min-w-[260px]">
                                    {renderPrimaryPlaylistAction()}
                                </div>
                            </div>
                        </div>

                        {/* Right ~30% Interactive "Up Next in Concept" Playlist Card */}
                        <aside className="lg:sticky lg:top-22 lg:col-span-4">
                            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                                <div className="border-b border-border/70 bg-muted/30 px-4 py-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="flex items-center gap-2 text-xs font-bold tracking-wider text-foreground uppercase">
                                            <ListChecks className="size-4 text-alpha" />
                                            Up Next in Concept
                                        </h3>
                                        <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                                            {completedCount}/
                                            {lessonsWithIds.length ||
                                                topics.length}
                                        </span>
                                    </div>
                                    {concept?.description && (
                                        <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                                            {concept.description}
                                        </p>
                                    )}
                                </div>

                                <div className="max-h-[420px] space-y-2 overflow-y-auto p-3">
                                    {topics.map((topic, index) => {
                                        const isActive =
                                            activeTopic?.id === topic.id;

                                        return (
                                            <button
                                                key={topic.id}
                                                type="button"
                                                onClick={() =>
                                                    setActiveTopicId(topic.id)
                                                }
                                                className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                                                    isActive
                                                        ? 'border-alpha/70 bg-alpha/12 shadow-xs'
                                                        : topic.completed
                                                          ? 'border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50 hover:bg-card'
                                                          : 'border-border/70 bg-background/60 hover:border-border hover:bg-card'
                                                }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <span
                                                        className={`flex size-7 shrink-0 items-center justify-center rounded-lg border ${
                                                            topic.completed
                                                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                                                : isActive
                                                                  ? 'border-alpha bg-alpha text-black'
                                                                  : 'border-border bg-card text-muted-foreground'
                                                        }`}
                                                    >
                                                        {topic.completed ? (
                                                            <CheckCircle2 className="size-4" />
                                                        ) : isActive ? (
                                                            <PlayCircle className="size-4" />
                                                        ) : (
                                                            <span className="text-[10px] font-bold tabular-nums">
                                                                {String(
                                                                    index + 1,
                                                                ).padStart(
                                                                    2,
                                                                    '0',
                                                                )}
                                                            </span>
                                                        )}
                                                    </span>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="truncate text-xs font-semibold text-foreground">
                                                                {topic.title ||
                                                                    'Untitled lesson'}
                                                            </p>
                                                            {isActive && (
                                                                <span className="shrink-0 rounded-full bg-alpha/25 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:text-alpha">
                                                                    Playing
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                                                            {topic.duration_minutes && (
                                                                <span>
                                                                    {
                                                                        topic.duration_minutes
                                                                    }{' '}
                                                                    min
                                                                </span>
                                                            )}
                                                            {topic.videoUrl && (
                                                                <Video className="size-3 text-emerald-500" />
                                                            )}
                                                            {topic.resources
                                                                ?.length >
                                                                0 && (
                                                                <FileText className="size-3 text-amber-500" />
                                                            )}
                                                            {topic.quizzes
                                                                ?.length >
                                                                0 && (
                                                                <HelpCircle className="size-3 text-sky-500" />
                                                            )}
                                                            {topic.exercises
                                                                ?.length >
                                                                0 && (
                                                                <Award className="size-3 text-violet-500" />
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="border-t border-border/70 bg-muted/20 p-3">
                                    {renderPrimaryPlaylistAction()}
                                </div>
                            </div>
                        </aside>
                    </div>
                )}
            </div>
        </StudentHeaderLayout>
    );
}
