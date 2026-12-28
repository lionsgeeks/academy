<?php

namespace App\Http\Middleware;

use App\Models\Concept;
use App\Models\CourseEnrollment;
use App\Models\Lesson;
use App\Models\LessonCompletion;
use App\Services\ConceptProgressionService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $user?->load('Roles:id,role');
        $roles = $user
            ? $user->Roles
                ->pluck('role')
                ->map(fn ($role) => strtolower((string) $role))
                ->values()
                ->all()
            : [];

        $isStaff = in_array('admin', $roles, true) || in_array('coach', $roles, true);
        $isStudentView = $user !== null && in_array('student', $roles, true) && ! $isStaff;
        $shouldComputeStudentMomentum = $isStudentView;

        $studentMomentum = null;
        if ($shouldComputeStudentMomentum) {
            $completedLessonsCount = LessonCompletion::query()
                ->where('student_id', $user->id)
                ->count();

            $enrolledCourseIds = CourseEnrollment::query()
                ->where('course_enrollments.student_id', $user->id)
                ->join('course_promotions', 'course_enrollments.course_promotion_id', '=', 'course_promotions.id')
                ->pluck('course_promotions.course_id')
                ->unique();

            $conceptsQuery = Concept::query()
                ->whereHas('course', function ($query) use ($enrolledCourseIds) {
                    $query->where('status', '!=', 'archived');

                    if ($enrolledCourseIds->isNotEmpty()) {
                        $query->where(function ($q) use ($enrolledCourseIds) {
                            $q->where('status', 'assigned')
                                ->orWhereIn('id', $enrolledCourseIds);
                        });
                    }
                })
                ->with(['topics.lessons:id,topic_id']);

            $concepts = $conceptsQuery->get(['id', 'course_id']);
            $allLessonIds = $concepts
                ->flatMap(fn (Concept $concept) => $concept->topics->flatMap(
                    fn ($topic) => $topic->lessons->pluck('id'),
                ))
                ->unique();

            $completedLessonMap = $allLessonIds->isNotEmpty()
                ? LessonCompletion::query()
                    ->where('student_id', $user->id)
                    ->whereIn('lesson_id', $allLessonIds)
                    ->pluck('lesson_id')
                    ->flip()
                : collect();

            $completedConceptsCount = $concepts->filter(function (Concept $concept) use ($completedLessonMap): bool {
                $lessons = $concept->topics->flatMap(fn ($topic) => $topic->lessons);

                return $lessons->isNotEmpty()
                    && $lessons->every(fn (Lesson $lesson) => $completedLessonMap->has($lesson->id));
            })->count();

            $totalConceptsCount = $concepts->count();
            $overallPercent = $allLessonIds->isNotEmpty()
                ? (int) round(($completedLessonMap->count() / $allLessonIds->count()) * 100)
                : ($totalConceptsCount > 0
                    ? (int) round(($completedConceptsCount / $totalConceptsCount) * 100)
                    : 0);

            $studentMomentum = [
                'completed_lessons' => $completedLessonsCount,
                'completed_concepts' => $completedConceptsCount,
                'total_concepts' => $totalConceptsCount,
                'overall_progress' => $overallPercent,
                'total_xp' => app(ConceptProgressionService::class)->calculateStudentTotalXp($user->id),
            ];
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
                'roles' => $roles,
            ],
            'isStudentView' => $isStudentView,
            'studentMomentum' => $studentMomentum,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
