<?php

namespace App\Services;

use App\Models\Central\Formation;
use App\Models\Concept;
use App\Models\Course;
use App\Models\CourseEnrollment;
use App\Models\Exercise;
use App\Models\ExerciseSubmission;
use App\Models\Lesson;
use App\Models\LessonCompletion;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ConceptProgressionService
{
    public const LOCKED_STATUSES = ['schedule_locked', 'xp_locked', 'locked'];

    public function isCourseAccessibleToStudents(Course $course): bool
    {
        return in_array($course->status, ['assigned', 'published'], true);
    }

    public function studentAllowedCourseIds(User $student): Collection
    {
        $enrolledIds = CourseEnrollment::query()
            ->where('course_enrollments.student_id', $student->id)
            ->join('course_promotions', 'course_enrollments.course_promotion_id', '=', 'course_promotions.id')
            ->pluck('course_promotions.course_id')
            ->map(fn ($id) => (int) $id);

        $classId = (int) ($student->formation_id ?? 0);
        $classTargetedIds = collect();

        if ($classId > 0) {
            $classTargetedIds = DB::table('exercise_classes')
                ->join('exercises', 'exercises.id', '=', 'exercise_classes.exercise_id')
                ->join('topics', 'topics.id', '=', 'exercises.topic_id')
                ->join('concepts', 'concepts.id', '=', 'topics.concept_id')
                ->where('exercise_classes.classes_id', $classId)
                ->pluck('concepts.course_id')
                ->map(fn ($id) => (int) $id);
        }

        return $enrolledIds
            ->concat($classTargetedIds)
            ->filter(fn ($id) => $id > 0)
            ->unique()
            ->values();
    }

    public function studentClassCoachId(User $student): int
    {
        $classId = (int) ($student->formation_id ?? 0);
        if ($classId <= 0) {
            return 0;
        }

        return (int) (Formation::query()->whereKey($classId)->value('user_id') ?? 0);
    }

    public function isCourseAssignedToStudentClass(Course $course, User $student): bool
    {
        if ($this->studentAllowedCourseIds($student)->contains((int) $course->id)) {
            return true;
        }

        $classCoachId = $this->studentClassCoachId($student);

        return $classCoachId > 0 && (int) $course->created_by === $classCoachId;
    }

    public function scopeCoursesForStudent(Builder $query, ?User $student): Builder
    {
        $query->whereIn('courses.status', ['assigned', 'published']);

        if (! $student instanceof User) {
            return $query->whereRaw('1 = 0');
        }

        $allowedCourseIds = $this->studentAllowedCourseIds($student);
        $classCoachId = $this->studentClassCoachId($student);

        if ($allowedCourseIds->isEmpty() && $classCoachId <= 0) {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function (Builder $subQuery) use ($allowedCourseIds, $classCoachId): void {
            if ($allowedCourseIds->isNotEmpty()) {
                $subQuery->whereIn('courses.id', $allowedCourseIds->all());
            }

            if ($classCoachId > 0) {
                $method = $allowedCourseIds->isNotEmpty() ? 'orWhere' : 'where';
                $subQuery->{$method}('courses.created_by', $classCoachId);
            }
        });
    }

    public function ensureCourseAccessible(
        Course $course,
        bool $canManage = false,
        ?User $user = null,
    ): void {
        if ($canManage) {
            return;
        }

        abort_if($course->status === 'archived', 404);
        abort_unless($this->isCourseAccessibleToStudents($course), 403);

        if ($user instanceof User && ! $user->hasAnyRole(['admin', 'super_admin', 'coach'])) {
            abort_unless($this->isCourseAssignedToStudentClass($course, $user), 403);
        } elseif (! $user instanceof User) {
            abort(403);
        }
    }

    public function isConceptLocked(?Concept $concept): bool
    {
        if (! $concept) {
            return true;
        }

        return ! (bool) $concept->is_released
            || in_array($concept->status, self::LOCKED_STATUSES, true);
    }

    /**
     * Load and enrich all concepts for a course with student progression state.
     *
     * @return Collection<int, Concept>
     */
    public function loadCourseConceptsForUser(Course $course, ?int $userId, bool $onlyApprovedQuizzes = true): Collection
    {
        $concepts = $course->concepts()
            ->withCount('topics')
            ->with([
                'topics' => fn ($query) => $query
                    ->orderBy('order_index')
                    ->with([
                        'lessons' => fn ($lessonQuery) => $lessonQuery
                            ->select('id', 'topic_id', 'order_index')
                            ->orderBy('order_index'),
                        'exercises' => fn ($exerciseQuery) => $exerciseQuery
                            ->select('id', 'topic_id', 'xp_reward', 'order_index'),
                        'quizzes' => function ($quizQuery) use ($onlyApprovedQuizzes) {
                            $quizQuery->select('id', 'topic_id', 'concept_id', 'status', 'xp_reward');
                            if ($onlyApprovedQuizzes) {
                                $quizQuery->where('status', 'approved');
                            }
                        },
                    ]),
                'quizzes' => function ($quizQuery) use ($onlyApprovedQuizzes) {
                    $quizQuery->select('id', 'topic_id', 'concept_id', 'status', 'xp_reward');
                    if ($onlyApprovedQuizzes) {
                        $quizQuery->where('status', 'approved');
                    }
                },
            ])
            ->orderBy('order_index')
            ->get();

        $this->enrichConcepts($concepts, $userId, true, $onlyApprovedQuizzes);

        return $concepts;
    }

    /**
     * Authorize a user's access to a specific concept in a course and return its enriched entry.
     */
    public function authorizeConceptAccess(
        Course $course,
        Concept $concept,
        ?User $user,
        bool $canManage = false,
    ): Concept {
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $this->ensureCourseAccessible($course, $canManage, $user);

        $concepts = $this->loadCourseConceptsForUser($course, $user?->id, ! $canManage);
        $entry = $concepts->firstWhere('id', $concept->id);

        if (! $canManage) {
            abort_if($this->isConceptLocked($entry), 403, $this->lockMessage($entry));
        }

        return $entry ?? $concept;
    }

    public function lockMessage(?Concept $concept): string
    {
        if (! $concept || ! (bool) $concept->is_released || $concept->status === 'schedule_locked') {
            return "Locked by your coach's weekly program schedule.";
        }

        return sprintf(
            'Earn %d more XP in %s to unlock.',
            (int) ($concept->xp_remaining ?? 0),
            $concept->previous_concept_title ?: 'the previous concept',
        );
    }

    /**
     * Enrich a course's ordered concepts with dynamic Dual-Gate statuses and XP metrics.
     *
     * @param  Collection<int, Concept>  $concepts
     * @return array{
     *     completed_lesson_ids: Collection<int, int>,
     *     completed_exercise_ids: Collection<int, int>,
     *     passed_quiz_ids: Collection<int, int>,
     *     total_earned_xp: int,
     * }
     */
    public function enrichConcepts(
        Collection $concepts,
        ?int $userId,
        bool $unsetRelations = true,
        bool $onlyApprovedQuizzes = true,
    ): array
    {
        $lessonsByConcept = collect();
        $exercisesByConcept = collect();
        $quizzesByConcept = collect();

        foreach ($concepts as $concept) {
            $topics = $concept->topics ?? collect();

            $lessonsByConcept->put(
                $concept->id,
                $topics->flatMap(fn (Topic $topic) => $topic->lessons ?? collect())->unique('id')->values(),
            );

            $exercisesByConcept->put(
                $concept->id,
                $topics->flatMap(fn (Topic $topic) => $topic->exercises ?? collect())->unique('id')->values(),
            );

            $topicQuizzes = $topics->flatMap(fn (Topic $topic) => $topic->quizzes ?? collect());
            $directQuizzes = $concept->quizzes ?? collect();
            $combinedQuizzes = $topicQuizzes->concat($directQuizzes)->unique('id');
            if ($onlyApprovedQuizzes) {
                $combinedQuizzes = $combinedQuizzes->filter(fn (Quiz $quiz) => $quiz->status === 'approved');
            }
            $quizzesByConcept->put(
                $concept->id,
                $combinedQuizzes->values(),
            );
        }

        $allLessonIds = $lessonsByConcept->flatten(1)->pluck('id')->unique()->values();
        $allExerciseIds = $exercisesByConcept->flatten(1)->pluck('id')->unique()->values();
        $allQuizIds = $quizzesByConcept->flatten(1)->pluck('id')->unique()->values();

        $lessonCompletionsById = collect();
        if ($userId && $allLessonIds->isNotEmpty()) {
            $lessonCompletionsById = LessonCompletion::query()
                ->where('student_id', $userId)
                ->whereIn('lesson_id', $allLessonIds)
                ->get(['lesson_id', 'xp_earned'])
                ->keyBy('lesson_id');
        }

        $exerciseSubmissionsById = collect();
        if ($userId && $allExerciseIds->isNotEmpty()) {
            $exerciseSubmissionsById = ExerciseSubmission::query()
                ->where('student_id', $userId)
                ->where('status', 'approved')
                ->whereIn('exercise_id', $allExerciseIds)
                ->get(['exercise_id', 'status', 'xp_earned'])
                ->groupBy('exercise_id');
        }

        $passedQuizAttemptsById = collect();
        if ($userId && $allQuizIds->isNotEmpty()) {
            $passedQuizAttemptsById = QuizAttempt::query()
                ->where('student_id', $userId)
                ->whereIn('quiz_id', $allQuizIds)
                ->where('passed', true)
                ->get(['quiz_id', 'xp_earned'])
                ->groupBy('quiz_id');
        }

        $previousConceptXp = 0;
        $previousConceptTitle = null;
        $totalCourseXp = 0;

        foreach ($concepts->values() as $index => $concept) {
            /** @var Collection<int, Lesson> $lessons */
            $lessons = $lessonsByConcept->get($concept->id, collect());
            /** @var Collection<int, Exercise> $exercises */
            $exercises = $exercisesByConcept->get($concept->id, collect());
            /** @var Collection<int, Quiz> $quizzes */
            $quizzes = $quizzesByConcept->get($concept->id, collect());

            $lessonsCount = $lessons->count();
            $completedLessonsCount = $lessons
                ->filter(fn (Lesson $lesson) => $lessonCompletionsById->has($lesson->id))
                ->count();

            $exercisesCount = $exercises->count();
            $completedExercisesCount = $exercises
                ->filter(fn (Exercise $exercise) => $exerciseSubmissionsById->has($exercise->id))
                ->count();

            $quizzesCount = $quizzes->count();
            $passedQuizzesCount = $quizzes
                ->filter(fn (Quiz $quiz) => $passedQuizAttemptsById->has($quiz->id))
                ->count();

            $lessonXp = $lessons->sum(function (Lesson $lesson) use ($lessonCompletionsById): int {
                $completion = $lessonCompletionsById->get($lesson->id);

                return $completion ? (int) $completion->xp_earned : 0;
            });

            $exerciseXp = $exercises->sum(function (Exercise $exercise) use ($exerciseSubmissionsById): int {
                $submissions = $exerciseSubmissionsById->get($exercise->id);
                if (! $submissions || $submissions->isEmpty()) {
                    return 0;
                }

                return (int) $submissions->max(function ($submission) use ($exercise): int {
                    if ((int) $submission->xp_earned > 0) {
                        return (int) $submission->xp_earned;
                    }

                    return $submission->status === 'approved' ? (int) $exercise->xp_reward : 0;
                });
            });

            $quizXp = $quizzes->sum(function (Quiz $quiz) use ($passedQuizAttemptsById): int {
                $attempts = $passedQuizAttemptsById->get($quiz->id);
                if (! $attempts || $attempts->isEmpty()) {
                    return 0;
                }

                return (int) $attempts->max(function ($attempt) use ($quiz): int {
                    return (int) ($attempt->xp_earned > 0 ? $attempt->xp_earned : $quiz->xp_reward);
                });
            });

            $conceptEarnedXp = $lessonXp + $exerciseXp + $quizXp;
            $totalCourseXp += $conceptEarnedXp;

            $availableXp = (int) $exercises->sum('xp_reward') + (int) $quizzes->sum('xp_reward');
            $requiredXp = max(0, (int) ($concept->required_xp ?? 0));
            $isReleased = (bool) ($concept->is_released ?? false);
            $xpRemaining = ($index > 0 && $requiredXp > 0)
                ? max(0, $requiredXp - $previousConceptXp)
                : 0;

            $totalLearningItems = $lessonsCount + $exercisesCount + $quizzesCount;
            $completedLearningItems = $completedLessonsCount + $completedExercisesCount + $passedQuizzesCount;
            $isCompleted = $totalLearningItems > 0 && $completedLearningItems >= $totalLearningItems;

            if (! $isReleased) {
                $status = 'schedule_locked';
            } elseif ($index > 0 && $requiredXp > 0 && $previousConceptXp < $requiredXp) {
                $status = 'xp_locked';
            } elseif ($isCompleted) {
                $status = 'completed';
            } else {
                $status = 'current';
            }

            $concept->setAttribute('status', $status);
            $concept->setAttribute('is_released', $isReleased);
            $concept->setAttribute('required_xp', $requiredXp);
            $concept->setAttribute('previous_concept_xp', $index > 0 ? $previousConceptXp : 0);
            $concept->setAttribute('xp_remaining', $xpRemaining);
            $concept->setAttribute('previous_concept_title', $index > 0 ? $previousConceptTitle : null);
            $concept->setAttribute('earned_xp', $conceptEarnedXp);
            $concept->setAttribute('available_xp', $availableXp);
            $concept->setAttribute('lessons_count', $lessonsCount);
            $concept->setAttribute('completed_lessons_count', $completedLessonsCount);
            $concept->setAttribute('exercises_count', $exercisesCount);
            $concept->setAttribute('completed_exercises_count', $completedExercisesCount);
            $concept->setAttribute('quizzes_count', $quizzesCount);
            $concept->setAttribute('passed_quizzes_count', $passedQuizzesCount);

            if ($unsetRelations) {
                $concept->unsetRelation('topics');
                $concept->unsetRelation('quizzes');
            }

            if ($isReleased) {
                $previousConceptXp = $conceptEarnedXp;
                $previousConceptTitle = $concept->title;
            }
        }

        return [
            'completed_lesson_ids' => $lessonCompletionsById->keys()->map(fn ($id) => (int) $id)->flip(),
            'completed_exercise_ids' => $exerciseSubmissionsById->keys()->map(fn ($id) => (int) $id)->flip(),
            'passed_quiz_ids' => $passedQuizAttemptsById->keys()->map(fn ($id) => (int) $id)->flip(),
            'total_earned_xp' => $totalCourseXp,
        ];
    }

    public function calculateStudentTotalXp(?int $userId): int
    {
        if (! $userId) {
            return 0;
        }

        $lessonXp = (int) LessonCompletion::query()
            ->where('student_id', $userId)
            ->sum('xp_earned');

        $exerciseXp = (int) ExerciseSubmission::query()
            ->where('student_id', $userId)
            ->where('status', 'approved')
            ->selectRaw('exercise_id, MAX(xp_earned) as max_xp')
            ->groupBy('exercise_id')
            ->get()
            ->sum('max_xp');

        $quizXp = (int) QuizAttempt::query()
            ->where('student_id', $userId)
            ->where('passed', true)
            ->selectRaw('quiz_id, MAX(xp_earned) as max_xp')
            ->groupBy('quiz_id')
            ->get()
            ->sum('max_xp');

        return $lessonXp + $exerciseXp + $quizXp;
    }
}
