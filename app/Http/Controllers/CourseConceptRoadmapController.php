<?php

namespace App\Http\Controllers;

use App\Models\Concept;
use App\Models\Course;
use App\Models\Exercise;
use App\Models\ExerciseSubmission;
use App\Models\Lesson;
use App\Models\LessonCompletion;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\Topic;
use App\Models\User;
use App\Models\WeekPlan;
use App\Services\ConceptProgressionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CourseConceptRoadmapController extends Controller
{
    public function __construct(
        private readonly ConceptProgressionService $progression,
    ) {}
    public function show(Request $request, $id): Response
    {
        $canManage = $this->canManageCourses($request);

        return $this->renderRoadmap($request, $id, $canManage);
    }

    public function studentShow(Request $request, $id): Response
    {
        return $this->renderRoadmap($request, $id, false);
    }

    public function showConcept(
        Request $request,
        Course $course,
        Concept $concept,
    ): Response|RedirectResponse {
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $canManage = $this->canManageCourses($request);
        $isStudentPreview = $canManage && $request->query('preview') === 'student';
        $onlyApprovedQuizzes = ! $canManage || $isStudentPreview;
        $previewTopicId = $request->integer('topic') ?: null;

        $this->progression->ensureCourseAccessible($course, $canManage, $request->user());

        $concepts = $this->progression->loadCourseConceptsForUser(
            $course,
            $request->user()?->id,
            $onlyApprovedQuizzes,
        );
        $course->setRelation('concepts', $concepts);

        $currentIndex = $concepts->search(
            fn (Concept $item) => (int) $item->id === (int) $concept->id,
        );
        $currentEntry = $currentIndex !== false ? $concepts->get($currentIndex) : null;
        $conceptStatus = $currentEntry?->status ?? 'schedule_locked';

        if (! $canManage) {
            abort_if(
                $this->progression->isConceptLocked($currentEntry),
                403,
                $this->progression->lockMessage($currentEntry),
            );
        }

        $concept->load([
            'topics' => fn ($query) => $query->orderBy('order_index'),
            'topics.lessons' => fn ($query) => $query->orderBy('order_index'),
            'topics.resources',
            'topics.quizzes' => fn ($query) => $query
                ->when($onlyApprovedQuizzes, fn ($quizQuery) => $quizQuery->where('status', 'approved'))
                ->withCount([
                    'questions' => fn ($questionQuery) => $questionQuery
                        ->when($onlyApprovedQuizzes, fn ($q) => $q->where('status', '!=', 'rejected')),
                ])
                ->with([
                    'questions' => fn ($questionQuery) => $questionQuery
                        ->when($onlyApprovedQuizzes, fn ($q) => $q->where('status', '!=', 'rejected'))
                        ->orderBy('order_index')
                        ->with(['options' => fn ($optionQuery) => $optionQuery->orderBy('order_index')]),
                ])
                ->latest(),
            'topics.exercises' => fn ($query) => $query->orderBy('order_index'),
            'quizzes' => fn ($query) => $query
                ->when($onlyApprovedQuizzes, fn ($quizQuery) => $quizQuery->where('status', 'approved'))
                ->withCount([
                    'questions' => fn ($questionQuery) => $questionQuery
                        ->when($onlyApprovedQuizzes, fn ($q) => $q->where('status', '!=', 'rejected')),
                ])
                ->with([
                    'questions' => fn ($questionQuery) => $questionQuery
                        ->when($onlyApprovedQuizzes, fn ($q) => $q->where('status', '!=', 'rejected'))
                        ->orderBy('order_index')
                        ->with(['options' => fn ($optionQuery) => $optionQuery->orderBy('order_index')]),
                ])
                ->latest(),
        ]);

        $userId = $request->user()?->id;

        $lessonIds = $concept->topics
            ->flatMap(fn (Topic $topic) => $topic->lessons->pluck('id'))
            ->values();

        $exerciseIds = $concept->topics
            ->flatMap(fn (Topic $topic) => $topic->exercises->pluck('id'))
            ->values();

        $quizIds = $concept->topics
            ->flatMap(fn (Topic $topic) => $topic->quizzes->pluck('id'))
            ->concat($concept->quizzes->pluck('id'))
            ->unique()
            ->values();

        $completedLessonIds = ($userId && $lessonIds->isNotEmpty())
            ? LessonCompletion::query()
                ->where('student_id', $userId)
                ->whereIn('lesson_id', $lessonIds)
                ->pluck('lesson_id')
                ->flip()
            : collect();

        $submissionsByExercise = ($userId && $exerciseIds->isNotEmpty())
            ? ExerciseSubmission::query()
                ->where('student_id', $userId)
                ->whereIn('exercise_id', $exerciseIds)
                ->latest('id')
                ->get()
                ->keyBy('exercise_id')
            : collect();

        $attemptsByQuiz = ($userId && $quizIds->isNotEmpty())
            ? QuizAttempt::query()
                ->where('student_id', $userId)
                ->whereIn('quiz_id', $quizIds)
                ->get()
                ->groupBy('quiz_id')
            : collect();

        $serializeQuiz = function (Quiz $quiz) use ($attemptsByQuiz, $canManage, $isStudentPreview): array {
            $attempts = $attemptsByQuiz->get($quiz->id, collect());
            $passed = $attempts->contains(fn ($attempt) => (bool) $attempt->passed);
            $bestScore = $attempts->max('score');

            return [
                'id' => $quiz->id,
                'title' => $quiz->title,
                'description' => $quiz->description,
                'passing_score' => (int) ($quiz->passing_score ?? 70),
                'xp_reward' => (int) ($quiz->xp_reward ?? 0),
                'questions_count' => $quiz->questions_count ?? $quiz->questions->count(),
                'passed' => $passed,
                'best_score' => $bestScore !== null ? (int) $bestScore : null,
                'questions' => $quiz->questions->map(fn ($question) => [
                    'id' => $question->id,
                    'question_text' => $question->question_text,
                    'options' => $question->options->map(fn ($option) => [
                        'id' => $option->id,
                        'option_text' => $option->option_text,
                        ...($canManage && ! $isStudentPreview ? ['is_correct' => (bool) $option->is_correct] : []),
                    ])->values(),
                ])->values(),
            ];
        };

        $topics = $concept->topics->map(function (Topic $topic) use ($completedLessonIds, $submissionsByExercise, $serializeQuiz): array {
            $lesson = $topic->lessons->sortBy('order_index')->first();

            return [
                'id' => $topic->id,
                'lesson_id' => $lesson?->id,
                'title' => $topic->title,
                'description' => $topic->description,
                'order_index' => $topic->order_index,
                'duration_minutes' => $lesson?->duration_minutes,
                'completed' => $lesson ? $completedLessonIds->has($lesson->id) : false,
                'theory' => $lesson?->content ?? '',
                'videoUrl' => $lesson?->content_url ?? '',
                'resources' => $topic->resources->map(fn ($resource) => [
                    'id' => $resource->id,
                    'type' => $resource->type,
                    'name' => $resource->name,
                    'url' => $resource->url,
                    'meta' => $resource->meta,
                ])->values(),
                'quizzes' => $topic->quizzes->map($serializeQuiz)->values(),
                'exercises' => $topic->exercises->map(function (Exercise $exercise) use ($submissionsByExercise): array {
                    $submission = $submissionsByExercise->get($exercise->id);
                    $submissionStatus = $submission?->status;

                    return [
                        'id' => $exercise->id,
                        'title' => $exercise->title,
                        'description' => $exercise->description,
                        'difficulty' => $exercise->difficulty,
                        'xp_reward' => (int) ($exercise->xp_reward ?? 0),
                        'completed' => $submissionStatus === 'approved',
                        'status' => $submissionStatus,
                        'feedback' => $submission?->feedback,
                        'xp_earned' => $submissionStatus === 'approved' ? (int) $submission->xp_earned : 0,
                        'code_text' => $submission?->code_text,
                        'submission_url' => $submission?->submission_url,
                    ];
                })->values(),
            ];
        })->values();

        $conceptQuizzes = $concept->quizzes
            ->whereNull('topic_id')
            ->map($serializeQuiz)
            ->values();

        $nextConceptModel = $currentIndex !== false ? $concepts->get($currentIndex + 1) : null;
        $user = $request->user();
        $isStudentView = $user !== null
            && $this->userHasAnyRole($user, ['student'])
            && ! $this->canManageCourses($request);

        return Inertia::render('courses/student-concept', [
            'course' => [
                'id' => $course->id,
                'title' => $course->title,
                'description' => $course->description,
                'status' => $course->status,
            ],
            'concept' => [
                'id' => $concept->id,
                'course_id' => $concept->course_id,
                'title' => $concept->title,
                'icon' => $concept->icon ?? null,
                'description' => $concept->description,
                'type' => $concept->type ?? null,
                'order_index' => $concept->order_index,
                'status' => $conceptStatus,
                'is_released' => (bool) ($currentEntry?->is_released ?? $concept->is_released ?? false),
                'required_xp' => (int) ($currentEntry?->required_xp ?? $concept->required_xp ?? 0),
                'earned_xp' => (int) ($currentEntry?->earned_xp ?? 0),
                'available_xp' => (int) ($currentEntry?->available_xp ?? 0),
                'lessons_count' => $currentEntry?->lessons_count ?? 0,
                'completed_lessons_count' => $currentEntry?->completed_lessons_count ?? 0,
                'exercises_count' => $currentEntry?->exercises_count ?? 0,
                'completed_exercises_count' => $currentEntry?->completed_exercises_count ?? 0,
                'quizzes_count' => $currentEntry?->quizzes_count ?? 0,
                'passed_quizzes_count' => $currentEntry?->passed_quizzes_count ?? 0,
            ],
            'topics' => $topics,
            'conceptQuizzes' => $conceptQuizzes,
            'nextConcept' => $nextConceptModel ? [
                'id' => $nextConceptModel->id,
                'title' => $nextConceptModel->title,
                'status' => $nextConceptModel->status,
                'is_released' => (bool) ($nextConceptModel->is_released ?? false),
                'required_xp' => (int) ($nextConceptModel->required_xp ?? 0),
                'xp_remaining' => (int) ($nextConceptModel->xp_remaining ?? 0),
            ] : null,
            'studentTotalXp' => $this->progression->calculateStudentTotalXp($userId),
            'quizResult' => $request->session()->get('quiz_result'),
            'canManage' => $canManage,
            'isStudentView' => $isStudentView,
            'isStudentPreview' => $isStudentPreview,
            'builderUrl' => $isStudentPreview ? route('concept.edit', $concept) : null,
            'initialTopicId' => $previewTopicId,
            'coachSubmissions' => ($canManage && ! $isStudentPreview)
                ? $this->serializeSubmissionsForCoach($course, $concept)
                : [],
        ]);
    }

    public function toggleLessonCompletion(
        Request $request,
        Course $course,
        Concept $concept,
        Lesson $lesson,
    ): RedirectResponse {
        abort_unless((int) $concept->course_id === (int) $course->id, 404);
        $lesson->loadMissing('topic');
        abort_unless((int) $lesson->topic?->concept_id === (int) $concept->id, 404);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $this->progression->authorizeConceptAccess($course, $concept, $user, $this->canManageCourses($request));

        if ($request->boolean('completed', true)) {
            LessonCompletion::firstOrCreate(
                [
                    'student_id' => $user->id,
                    'lesson_id' => $lesson->id,
                ],
                [
                    'completed_at' => now(),
                ],
            );

            $updatedConcepts = $this->enrichConceptsWithStudentProgress($course, $user);
            $updatedConcept = $updatedConcepts->firstWhere('id', $concept->id);

            if ($updatedConcept?->status === 'completed') {
                session()->flash('mastered_concept_id', (int) $concept->id);
            }
        } else {
            LessonCompletion::query()
                ->where('student_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->delete();
        }

        return redirect()->route('courses.concepts.show', [
            'course' => $course->id,
            'concept' => $concept->id,
        ]);
    }

    private function renderRoadmap(Request $request, $id, bool $canManage): Response
    {
        $course = Course::findOrFail($id);
        $this->progression->ensureCourseAccessible($course, $canManage, $request->user());

        $celebration = null;

        $user = $request->user();
        $isStudentView = ! $canManage
            && ($user === null || $this->userHasAnyRole($user, ['student']) || $request->routeIs('student.courses.show'));

        if ($canManage) {
            $course->load([
                'concepts' => fn ($query) => $query
                    ->withCount('topics')
                    ->with([
                        'topics' => fn ($topicQuery) => $topicQuery
                            ->orderBy('order_index')
                            ->with([
                                'lessons:id,topic_id,order_index',
                                'exercises:id,topic_id,xp_reward',
                                'quizzes:id,topic_id,concept_id,status,xp_reward',
                            ]),
                        'quizzes:id,topic_id,concept_id,status,xp_reward',
                    ])
                    ->orderBy('order_index'),
            ]);

            $this->progression->enrichConcepts($course->concepts, $request->user()?->id, true, false);
        } else {
            $concepts = $this->enrichConceptsWithStudentProgress($course, $request->user());
            $masteredConceptId = (int) ($request->query('mastered') ?: $request->session()->get('mastered_concept_id', 0));

            if ($masteredConceptId > 0) {
                $masteredIndex = $concepts->search(
                    fn (Concept $item) => (int) $item->id === $masteredConceptId && $item->status === 'completed',
                );

                if ($masteredIndex !== false) {
                    $masteredConcept = $concepts->get($masteredIndex);
                    $nextConcept = $concepts->get($masteredIndex + 1);

                    $celebration = [
                        'mastered_concept_id' => $masteredConcept->id,
                        'mastered_concept_title' => $masteredConcept->title,
                        'next_concept' => $nextConcept && ! in_array($nextConcept->status, ['schedule_locked', 'xp_locked', 'locked'], true)
                            ? [
                                'id' => $nextConcept->id,
                                'title' => $nextConcept->title,
                                'status' => $nextConcept->status,
                            ]
                            : null,
                    ];
                }
            }

            if ($isStudentView) {
                $lockedStatuses = ['schedule_locked', 'xp_locked', 'locked'];
                $previousWasLocked = false;

                $concepts->each(function (Concept $concept) use ($lockedStatuses, &$previousWasLocked): void {
                    $isLocked = ! (bool) $concept->is_released
                        || in_array($concept->status, $lockedStatuses, true);

                    if ($isLocked) {
                        $concept->setAttribute('title', null);
                        $concept->setAttribute('description', null);
                    }

                    if ($previousWasLocked) {
                        $concept->setAttribute('previous_concept_title', null);
                    }

                    $previousWasLocked = $isLocked;
                });
            }
        }

        $weekPlanPayload = $this->buildWeekPlanPayload($course, $course->concepts, $canManage, $isStudentView);

        return Inertia::render('courses/[id]', [
            'course' => $course,
            'canManage' => $canManage,
            'isStudentView' => $isStudentView,
            'celebration' => $celebration,
            'studentTotalXp' => $this->progression->calculateStudentTotalXp($user?->id),
            'activeWeekPlan' => $weekPlanPayload['activeWeekPlan'],
            'weekPlans' => $weekPlanPayload['weekPlans'],
            'exerciseSubmissions' => $canManage
                ? $this->serializeSubmissionsForCoach($course)
                : [],
        ]);
    }

    private function enrichConceptsWithStudentProgress(Course $course, ?User $user): Collection
    {
        $concepts = $this->progression->loadCourseConceptsForUser($course, $user?->id, true);
        $course->setRelation('concepts', $concepts);

        return $concepts;
    }

    public function storeConcept(Request $request, $courseId): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $course = Course::findOrFail($courseId);
        $this->ensureOwnsCourse($request, $course);

        $validated = $request->validate([
            'title'       => ['required', 'string', 'max:50'],
            'icon'        => ['nullable', 'string', 'max:50'],
            'emoji'       => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:500'],
            'type'        => ['nullable', 'string', 'max:30'],
            'is_unlocked' => ['nullable', 'boolean'],
            'is_released' => ['nullable', 'boolean'],
            'required_xp' => ['nullable', 'integer', 'min:0', 'max:1000000'],
        ]);

        $nextIndex = ($course->concepts()->max('order_index') ?? -1) + 1;
        $iconValue = $validated['icon'] ?? $validated['emoji'] ?? null;

        $data = [
            'course_id'   => $course->id,
            'title'       => $validated['title'],
            'description' => $validated['description'] ?? null,
            'order_index' => $nextIndex,
        ];

        if (Schema::hasColumn('concepts', 'is_unlocked')) {
            $data['is_unlocked'] = (bool) ($validated['is_unlocked'] ?? false);
        }

        if (Schema::hasColumn('concepts', 'is_released')) {
            $data['is_released'] = array_key_exists('is_released', $validated)
                ? (bool) $validated['is_released']
                : ($nextIndex === 0);
        }

        if (Schema::hasColumn('concepts', 'required_xp')) {
            $data['required_xp'] = max(0, (int) ($validated['required_xp'] ?? 0));
        }

        if (Schema::hasColumn('concepts', 'icon')) {
            $data['icon'] = $iconValue ?: null;
        }

        if (Schema::hasColumn('concepts', 'emoji')) {
            $data['emoji'] = $iconValue ?: null;
        }

        if (Schema::hasColumn('concepts', 'type')) {
            $data['type'] = $validated['type'] ?? null;
        }

        Concept::create($data);

        return redirect()->back();
    }

    public function updateConcept(Request $request, Course $course, Concept $concept): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $validated = $request->validate([
            'title'       => ['required', 'string', 'max:50'],
            'icon'        => ['nullable', 'string', 'max:50'],
            'emoji'       => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:500'],
            'type'        => ['nullable', 'string', 'max:30'],
            'is_unlocked' => ['nullable', 'boolean'],
            'is_released' => ['nullable', 'boolean'],
            'required_xp' => ['nullable', 'integer', 'min:0', 'max:1000000'],
        ]);

        $iconValue = $validated['icon'] ?? $validated['emoji'] ?? null;

        $data = [
            'title'       => $validated['title'],
            'description' => $validated['description'] ?? null,
        ];

        if (Schema::hasColumn('concepts', 'is_unlocked') && array_key_exists('is_unlocked', $validated)) {
            $data['is_unlocked'] = (bool) $validated['is_unlocked'];
        }

        if (Schema::hasColumn('concepts', 'is_released') && array_key_exists('is_released', $validated)) {
            $data['is_released'] = (bool) $validated['is_released'];
        }

        if (Schema::hasColumn('concepts', 'required_xp') && array_key_exists('required_xp', $validated) && $validated['required_xp'] !== null) {
            $data['required_xp'] = max(0, (int) $validated['required_xp']);
        }

        if (Schema::hasColumn('concepts', 'icon')) {
            $data['icon'] = $iconValue ?: null;
        }

        if (Schema::hasColumn('concepts', 'emoji')) {
            $data['emoji'] = $iconValue ?: null;
        }

        if (Schema::hasColumn('concepts', 'type')) {
            $data['type'] = $validated['type'] ?? null;
        }

        $concept->update($data);

        return redirect()->back();
    }

    public function renameConcept(Request $request, Course $course, Concept $concept): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
        ]);

        $concept->update([
            'title' => trim($validated['title']),
        ]);

        return redirect()->route('courses.concepts-roadmap.show', $course);
    }

    public function destroyConcept(Request $request, Course $course, Concept $concept): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $concept->delete();

        return redirect()->back();
    }

    public function toggleConceptUnlock(Request $request, Course $course, Concept $concept): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $concept->update([
            'is_unlocked' => ! (bool) $concept->is_unlocked,
        ]);

        return redirect()->route('courses.concepts-roadmap.show', $course);
    }

    public function toggleConceptRelease(Request $request, Course $course, Concept $concept): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $concept->update([
            'is_released' => ! (bool) $concept->is_released,
        ]);

        return redirect()->route('courses.concepts-roadmap.show', $course);
    }

    public function updateConceptsAccess(Request $request, Course $course): RedirectResponse|JsonResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);

        $validated = $request->validate([
            'concept_ids' => ['required_without:changes', 'array', 'min:1'],
            'concept_ids.*' => ['integer'],
            'is_released' => ['required_with:concept_ids', 'boolean'],
            'changes' => ['required_without:concept_ids', 'array', 'min:1'],
            'changes.*.id' => ['required', 'integer'],
            'changes.*.is_released' => ['required', 'boolean'],
        ]);

        $accessMap = [];

        if (! empty($validated['changes'])) {
            foreach ($validated['changes'] as $change) {
                $accessMap[(int) $change['id']] = (bool) $change['is_released'];
            }
        } else {
            $isReleased = (bool) $validated['is_released'];

            foreach ($validated['concept_ids'] as $conceptId) {
                $accessMap[(int) $conceptId] = $isReleased;
            }
        }

        $targetIds = array_keys($accessMap);
        $courseConceptIds = $course->concepts()
            ->whereIn('id', $targetIds)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        abort_unless(count($courseConceptIds) === count($targetIds), 422, 'All selected concepts must belong to this course.');

        DB::transaction(function () use ($course, $accessMap): void {
            $concepts = $course->concepts()
                ->whereIn('id', array_keys($accessMap))
                ->get();

            foreach ($concepts as $concept) {
                $concept->update([
                    'is_released' => $accessMap[(int) $concept->id],
                ]);
            }
        });

        if ($request->expectsJson()) {
            return response()->json([
                'updated_ids' => $courseConceptIds,
                'access_map' => $accessMap,
                'message' => 'Concept access updated.',
            ]);
        }

        return redirect()
            ->route('courses.concepts-roadmap.show', $course)
            ->with('success', 'Concept access updated.');
    }

    public function updateReleaseWindow(Request $request, Course $course): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);

        $validated = $request->validate([
            'release_count' => ['required', 'integer', 'min:0', 'max:10000'],
        ]);

        $releaseCount = (int) $validated['release_count'];

        DB::transaction(function () use ($course, $releaseCount): void {
            $concepts = $course->concepts()
                ->orderBy('order_index')
                ->orderBy('id')
                ->get();

            foreach ($concepts->values() as $index => $concept) {
                $updates = [
                    'is_released' => $index < $releaseCount,
                ];

                if ($index === 0) {
                    $updates['required_xp'] = 0;
                }

                $concept->update($updates);
            }
        });

        return redirect()
            ->route('courses.concepts-roadmap.show', $course)
            ->with('success', 'Weekly program release window updated.');
    }

    public function storeWeekPlan(Request $request, Course $course): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);

        [$attributes, $conceptIds, $unlockConcepts] = $this->validateWeekPlanPayload($request, $course);

        DB::transaction(function () use ($course, $attributes, $conceptIds, $unlockConcepts): void {
            if ($attributes['is_active']) {
                $course->weekPlans()->update(['is_active' => false]);
            }

            $weekPlan = $course->weekPlans()->create($attributes);
            $syncData = array_fill_keys($conceptIds, ['course_id' => $course->id]);
            $weekPlan->concepts()->sync($syncData);

            if ($unlockConcepts && $conceptIds !== []) {
                $course->concepts()
                    ->whereIn('id', $conceptIds)
                    ->update(['is_released' => true]);
            }
        });

        return redirect()
            ->route('courses.concepts-roadmap.show', $course)
            ->with('success', 'Program of the week saved.');
    }

    public function updateWeekPlan(Request $request, Course $course, WeekPlan $weekPlan): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $weekPlan->course_id === (int) $course->id, 404);

        [$attributes, $conceptIds, $unlockConcepts] = $this->validateWeekPlanPayload($request, $course, $weekPlan);

        DB::transaction(function () use ($course, $weekPlan, $attributes, $conceptIds, $unlockConcepts): void {
            if ($attributes['is_active']) {
                $course->weekPlans()
                    ->whereKeyNot($weekPlan->id)
                    ->update(['is_active' => false]);
            }

            $weekPlan->update($attributes);
            $syncData = array_fill_keys($conceptIds, ['course_id' => $course->id]);
            $weekPlan->concepts()->sync($syncData);

            if ($unlockConcepts && $conceptIds !== []) {
                $course->concepts()
                    ->whereIn('id', $conceptIds)
                    ->update(['is_released' => true]);
            }
        });

        return redirect()
            ->route('courses.concepts-roadmap.show', $course)
            ->with('success', 'Program of the week updated.');
    }

    public function activateWeekPlan(Request $request, Course $course, WeekPlan $weekPlan): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $weekPlan->course_id === (int) $course->id, 404);

        DB::transaction(function () use ($course, $weekPlan): void {
            $course->weekPlans()
                ->whereKeyNot($weekPlan->id)
                ->update(['is_active' => false]);

            $weekPlan->update(['is_active' => true]);
        });

        return redirect()
            ->route('courses.concepts-roadmap.show', $course)
            ->with('success', "Switched active program to \"{$weekPlan->title}\".");
    }

    private function validateWeekPlanPayload(Request $request, Course $course, ?WeekPlan $ignoreWeekPlan = null): array
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:100'],
            'goal' => ['nullable', 'string', 'max:500'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['nullable', 'boolean'],
            'unlock_concepts' => ['nullable', 'boolean'],
            'concept_ids' => ['nullable', 'array'],
            'concept_ids.*' => ['integer'],
        ]);

        $conceptIds = collect($validated['concept_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->filter(fn ($id) => $id > 0)
            ->unique()
            ->values()
            ->all();

        if ($conceptIds !== []) {
            $validCount = $course->concepts()
                ->whereIn('id', $conceptIds)
                ->count();

            abort_unless($validCount === count($conceptIds), 422, 'All selected concepts must belong to this course.');

            $conflicts = DB::table('week_plan_concepts')
                ->join('week_plans', 'week_plans.id', '=', 'week_plan_concepts.week_plan_id')
                ->where('week_plans.course_id', $course->id)
                ->whereIn('week_plan_concepts.concept_id', $conceptIds)
                ->when($ignoreWeekPlan !== null, fn ($query) => $query->where('week_plan_concepts.week_plan_id', '!=', $ignoreWeekPlan->id))
                ->select('week_plan_concepts.concept_id', 'week_plans.title as week_title')
                ->get();

            if ($conflicts->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'concept_ids' => 'One or more selected concepts are already assigned to another week.',
                ]);
            }
        }

        $attributes = [
            'title' => trim($validated['title']),
            'goal' => isset($validated['goal']) && trim((string) $validated['goal']) !== ''
                ? trim((string) $validated['goal'])
                : null,
            'starts_at' => $validated['starts_at'] ?? null,
            'ends_at' => $validated['ends_at'] ?? null,
            'is_active' => array_key_exists('is_active', $validated)
                ? (bool) $validated['is_active']
                : true,
        ];

        return [
            $attributes,
            $conceptIds,
            (bool) ($validated['unlock_concepts'] ?? false),
        ];
    }

    private function buildWeekPlanPayload(
        Course $course,
        Collection $concepts,
        bool $canManage,
        bool $isStudentView,
    ): array {
        if (! Schema::hasTable('week_plans')) {
            return [
                'activeWeekPlan' => null,
                'weekPlans' => [],
            ];
        }

        $stepByConceptId = [];
        $conceptById = [];
        foreach ($concepts->values() as $index => $concept) {
            $stepByConceptId[(int) $concept->id] = $index;
            $conceptById[(int) $concept->id] = $concept;
        }

        $lockedStatuses = ['schedule_locked', 'xp_locked', 'locked'];

        $serializePlan = function (WeekPlan $plan) use ($conceptById, $stepByConceptId, $lockedStatuses, $isStudentView): array {
            $orderedMatchedConcepts = $plan->concepts
                ->map(function (Concept $pivotConcept) use ($conceptById, $stepByConceptId): ?array {
                    $enriched = $conceptById[(int) $pivotConcept->id] ?? null;

                    if (! $enriched) {
                        return null;
                    }

                    return [
                        'enriched' => $enriched,
                        'step_index' => $stepByConceptId[(int) $enriched->id] ?? 0,
                    ];
                })
                ->filter()
                ->sortBy('step_index')
                ->values();

            $earliestEntry = $orderedMatchedConcepts->first();
            $latestEntry = $orderedMatchedConcepts->last();
            $anchorConceptId = $earliestEntry ? (int) $earliestEntry['enriched']->id : null;
            $endConceptId = $latestEntry ? (int) $latestEntry['enriched']->id : null;
            $totalConceptsCount = $orderedMatchedConcepts->count();

            $planConcepts = $orderedMatchedConcepts
                ->map(function (array $entry) use ($lockedStatuses, $isStudentView): ?array {
                    /** @var Concept $enriched */
                    $enriched = $entry['enriched'];
                    $isLocked = ! (bool) $enriched->is_released
                        || in_array($enriched->status, $lockedStatuses, true);

                    if ($isStudentView && $isLocked) {
                        return null;
                    }

                    return [
                        'id' => (int) $enriched->id,
                        'title' => $enriched->title,
                        'step_index' => $entry['step_index'],
                        'is_released' => (bool) $enriched->is_released,
                        'status' => $enriched->status,
                    ];
                })
                ->filter()
                ->values();

            return [
                'id' => (int) $plan->id,
                'title' => $plan->title,
                'goal' => $plan->goal,
                'starts_at' => $plan->starts_at?->format('Y-m-d'),
                'ends_at' => $plan->ends_at?->format('Y-m-d'),
                'is_active' => (bool) $plan->is_active,
                'anchor_concept_id' => $anchorConceptId,
                'end_concept_id' => $endConceptId,
                'total_concepts_count' => $totalConceptsCount,
                'concept_ids' => $planConcepts->pluck('id')->values()->all(),
                'concepts' => $planConcepts->all(),
            ];
        };

        $plans = $course->weekPlans()
            ->with('concepts:id')
            ->orderByRaw('starts_at IS NULL, starts_at ASC')
            ->orderBy('id')
            ->get()
            ->map($serializePlan)
            ->values();

        $activePlan = $plans->firstWhere('is_active', true);

        return [
            'activeWeekPlan' => $activePlan,
            'weekPlans' => $plans->all(),
        ];
    }

    public function completeExercise(
        Request $request,
        Course $course,
        Concept $concept,
        Exercise $exercise,
    ): RedirectResponse {
        abort_unless((int) $concept->course_id === (int) $course->id, 404);
        $exercise->loadMissing('topic');
        abort_unless((int) $exercise->topic?->concept_id === (int) $concept->id, 404);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $this->progression->authorizeConceptAccess($course, $concept, $user, $this->canManageCourses($request));

        $validated = $request->validate([
            'code_text' => ['nullable', 'string', 'max:20000'],
            'submission_url' => ['nullable', 'string', 'max:500'],
        ]);

        $codeText = trim((string) ($validated['code_text'] ?? ''));
        $submissionUrl = trim((string) ($validated['submission_url'] ?? ''));

        if ($codeText === '' && $submissionUrl === '') {
            throw ValidationException::withMessages([
                'code_text' => 'Please enter solution notes/code or a submission URL.',
            ]);
        }

        $existingSubmission = ExerciseSubmission::query()
            ->where('student_id', $user->id)
            ->where('exercise_id', $exercise->id)
            ->latest('id')
            ->first();

        if ($existingSubmission && $existingSubmission->status === 'approved') {
            throw ValidationException::withMessages([
                'code_text' => 'This exercise has already been approved and cannot be resubmitted.',
            ]);
        }

        if ($existingSubmission && in_array($existingSubmission->status, ['rejected', 'refused'], true)) {
            throw ValidationException::withMessages([
                'code_text' => 'This exercise submission was refused by your coach and cannot be auto-approved.',
            ]);
        }

        ExerciseSubmission::updateOrCreate(
            [
                'student_id' => $user->id,
                'exercise_id' => $exercise->id,
            ],
            [
                'code_text' => $codeText !== '' ? $codeText : null,
                'submission_url' => $submissionUrl !== '' ? $submissionUrl : null,
                'status' => 'pending',
                'xp_earned' => 0,
                'submitted_at' => now(),
                'reviewed_at' => null,
            ],
        );

        $updatedConcepts = $this->enrichConceptsWithStudentProgress($course, $user);
        $updatedConcept = $updatedConcepts->firstWhere('id', $concept->id);

        if ($updatedConcept?->status === 'completed') {
            session()->flash('mastered_concept_id', (int) $concept->id);
        }

        return redirect()->route('courses.concepts.show', [
            'course' => $course->id,
            'concept' => $concept->id,
        ]);
    }

    public function reviewExerciseSubmission(
        Request $request,
        Course $course,
        Concept $concept,
        ExerciseSubmission $submission,
    ): RedirectResponse|JsonResponse {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $submission->loadMissing('exercise.topic');
        abort_unless((int) $submission->exercise?->topic?->concept_id === (int) $concept->id, 404);

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:approved,rejected,refused'],
            'feedback' => ['nullable', 'string', 'max:2000'],
        ]);

        $updatedSubmission = DB::transaction(function () use ($submission, $validated): ExerciseSubmission {
            /** @var ExerciseSubmission $locked */
            $locked = ExerciseSubmission::query()
                ->with('exercise')
                ->whereKey($submission->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status === 'approved') {
                if ($validated['status'] === 'approved') {
                    return $locked;
                }

                throw ValidationException::withMessages([
                    'status' => 'An already approved submission cannot be refused or have its XP removed.',
                ]);
            }

            $feedback = array_key_exists('feedback', $validated) && trim((string) ($validated['feedback'] ?? '')) !== ''
                ? trim((string) $validated['feedback'])
                : $locked->feedback;

            $isApproved = $validated['status'] === 'approved';

            $locked->forceFill([
                'status' => $validated['status'],
                'xp_earned' => $isApproved
                    ? max(0, (int) ($locked->exercise?->xp_reward ?? 0))
                    : 0,
                'feedback' => $feedback,
                'reviewed_at' => now(),
            ])->save();

            return $locked->fresh();
        });

        if ($request->expectsJson()) {
            return response()->json([
                'submission' => [
                    'id' => (int) $updatedSubmission->id,
                    'status' => $updatedSubmission->status,
                    'xp_earned' => (int) $updatedSubmission->xp_earned,
                    'feedback' => $updatedSubmission->feedback,
                    'reviewed_at' => $updatedSubmission->reviewed_at?->toISOString(),
                ],
                'message' => $updatedSubmission->status === 'approved'
                    ? 'Submission approved and XP credited.'
                    : 'Submission marked as refused.',
            ]);
        }

        return back();
    }

    private function serializeSubmissionsForCoach(Course $course, ?Concept $concept = null): array
    {
        $submissions = ExerciseSubmission::query()
            ->whereHas('exercise.topic.concept', function ($query) use ($course, $concept) {
                $query->where('course_id', $course->id);

                if ($concept) {
                    $query->where('concepts.id', $concept->id);
                }
            })
            ->with(['exercise.topic.concept:id,title,order_index'])
            ->latest('id')
            ->get();

        if ($submissions->isEmpty()) {
            return [];
        }

        $studentIds = $submissions->pluck('student_id')->filter()->unique()->values();
        $studentsById = $studentIds->isNotEmpty()
            ? User::query()->whereIn('id', $studentIds)->get(['id', 'name', 'email'])->keyBy('id')
            : collect();

        return $submissions->map(function (ExerciseSubmission $submission) use ($studentsById): array {
            $student = $studentsById->get((int) $submission->student_id);
            $exercise = $submission->exercise;
            $topic = $exercise?->topic;
            $submissionConcept = $topic?->concept;

            return [
                'id' => (int) $submission->id,
                'student_id' => (int) $submission->student_id,
                'student_name' => $student?->name ?? 'Student #'.$submission->student_id,
                'student_email' => $student?->email,
                'exercise_id' => (int) $submission->exercise_id,
                'exercise_title' => $exercise?->title ?? 'Exercise',
                'xp_reward' => (int) ($exercise?->xp_reward ?? 0),
                'concept_id' => (int) ($submissionConcept?->id ?? 0),
                'concept_title' => $submissionConcept?->title ?? 'Concept',
                'topic_title' => $topic?->title ?? 'Lesson',
                'code_text' => $submission->code_text,
                'submission_url' => $submission->submission_url,
                'status' => $submission->status,
                'xp_earned' => (int) ($submission->xp_earned ?? 0),
                'feedback' => $submission->feedback,
                'submitted_at' => $submission->submitted_at?->toISOString(),
                'reviewed_at' => $submission->reviewed_at?->toISOString(),
            ];
        })->values()->all();
    }

    public function completeQuiz(
        Request $request,
        Course $course,
        Concept $concept,
        Quiz $quiz,
    ): RedirectResponse {
        abort_unless((int) $concept->course_id === (int) $course->id, 404);

        $canManage = $this->canManageCourses($request);
        $quiz->loadMissing([
            'topic',
            'questions' => fn ($questionQuery) => $questionQuery
                ->when(! $canManage, fn ($q) => $q->where('status', '!=', 'rejected'))
                ->orderBy('order_index')
                ->with('options'),
        ]);

        $belongsToConcept = (int) $quiz->concept_id === (int) $concept->id
            || (int) $quiz->topic?->concept_id === (int) $concept->id;
        abort_unless($belongsToConcept, 404);

        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $this->progression->authorizeConceptAccess($course, $concept, $user, $canManage);

        if (! $canManage && $quiz->status !== 'approved') {
            abort(403, 'This quiz is not available yet.');
        }

        $validated = $request->validate([
            'answers' => ['nullable', 'array'],
        ]);

        $answers = $validated['answers'] ?? [];
        $questions = $quiz->questions;
        $totalQuestions = $questions->count();

        if ($totalQuestions === 0) {
            throw ValidationException::withMessages([
                'quiz' => 'This quiz has no questions yet.',
            ]);
        }

        $correctCount = 0;

        foreach ($questions as $question) {
            $selectedOptionId = $answers[(string) $question->id] ?? $answers[$question->id] ?? null;
            $correctOptionIds = $question->options
                ->filter(fn ($option) => (bool) $option->is_correct)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            if ($selectedOptionId !== null && in_array((int) $selectedOptionId, $correctOptionIds, true)) {
                $correctCount++;
            }
        }

        $score = (int) round(($correctCount / $totalQuestions) * 100);
        $passingScore = max(0, (int) ($quiz->passing_score ?? 70));
        $passed = $score >= $passingScore;
        $xpEarned = $passed ? (int) ($quiz->xp_reward ?? 0) : 0;

        QuizAttempt::create([
            'student_id' => $user->id,
            'quiz_id' => $quiz->id,
            'score' => $score,
            'passed' => $passed,
            'xp_earned' => $xpEarned,
            'started_at' => now(),
            'completed_at' => now(),
        ]);

        if ($passed) {
            $updatedConcepts = $this->enrichConceptsWithStudentProgress($course, $user);
            $updatedConcept = $updatedConcepts->firstWhere('id', $concept->id);

            if ($updatedConcept?->status === 'completed') {
                session()->flash('mastered_concept_id', (int) $concept->id);
            }
        }

        return redirect()
            ->route('courses.concepts.show', [
                'course' => $course->id,
                'concept' => $concept->id,
            ])
            ->with('quiz_result', [
                'quiz_id' => $quiz->id,
                'score' => $score,
                'passed' => $passed,
                'xp_earned' => $xpEarned,
                'passing_score' => $passingScore,
            ]);
    }

    public function reorderConcepts(Request $request, Course $course): RedirectResponse
    {
        $this->ensureCanManageCourses($request);
        $this->ensureOwnsCourse($request, $course);

        $validated = $request->validate([
            'concept_ids' => ['required', 'array', 'min:1'],
            'concept_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        $orderedIds = array_map('intval', $validated['concept_ids']);
        $courseConceptIds = $course->concepts()->pluck('id')->map(fn ($id) => (int) $id)->all();

        abort_unless(
            count($orderedIds) === count($courseConceptIds)
            && array_diff($orderedIds, $courseConceptIds) === [],
            422
        );

        DB::transaction(function () use ($course, $orderedIds) {
            $offset = ((int) ($course->concepts()->max('order_index') ?? 0)) + 1000;

            foreach ($orderedIds as $index => $conceptId) {
                $course->concepts()
                    ->whereKey($conceptId)
                    ->update(['order_index' => $offset + $index]);
            }

            foreach ($orderedIds as $index => $conceptId) {
                $course->concepts()
                    ->whereKey($conceptId)
                    ->update(['order_index' => $index]);
            }
        });

        return redirect()->route('courses.concepts-roadmap.show', $course);
    }

    private function canManageCourses(Request $request): bool
    {
        $manager = $this->courseManager($request);

        return $this->userHasAnyRole($manager, ['admin', 'super_admin', 'coach']);
    }

    private function ensureCanManageCourses(Request $request): void
    {
        abort_unless($this->canManageCourses($request), 403);
    }

    private function ensureOwnsCourse(Request $request, Course $course): void
    {
        abort_unless((int) $course->created_by === (int) $this->courseManager($request)->id, 403);
    }

    private function courseManager(Request $request): ?User
    {
        $user = $request->user();

        return $user instanceof User ? $user : null;
    }

    private function userHasAnyRole(?User $user, array $allowedRoles): bool
    {
        if (! $user) {
            return false;
        }

        return $user->hasAnyRole($allowedRoles);
    }
}
