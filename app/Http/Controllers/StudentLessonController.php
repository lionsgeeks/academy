<?php

namespace App\Http\Controllers;

use App\Models\Concept;
use App\Models\Course;
use App\Models\Topic;
use App\Models\User;
use App\Services\ConceptProgressionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StudentLessonController extends Controller
{
    public function __construct(
        private readonly ConceptProgressionService $progression,
    ) {}

    public function show(Request $request, Course $course, Concept $concept): Response
    {
        $student = $this->ensureCanAccessCourse($request, $course, $concept);

        $concept->load([
            'course:id,title,slug,description,status',
            'topics' => fn ($query) => $query->orderBy('order_index'),
            'topics.lessons' => fn ($query) => $query->orderBy('order_index'),
            'topics.lessons.notes' => fn ($query) => $query
                ->where('user_id', $student->id)
                ->latest(),
            'topics.resources',
            'topics.quizzes' => fn ($query) => $query
                ->where('status', 'approved')
                ->orderBy('order_index'),
            'topics.exercises' => fn ($query) => $query->orderBy('order_index'),
        ]);

        return Inertia::render('learn/concepts/show', [
            'course' => [
                'id' => $course->id,
                'title' => $course->title,
                'slug' => $course->slug,
            ],
            'concept' => [
                'id' => $concept->id,
                'course_id' => $concept->course_id,
                'title' => $concept->title,
                'description' => $concept->description,
            ],
            'topics' => $concept->topics
                ->map(fn (Topic $topic) => $this->transformTopic($topic))
                ->values(),
        ]);
    }

    private function ensureCanAccessCourse(Request $request, Course $course, Concept $concept): User
    {
        $student = $request->user();

        abort_unless($student instanceof User, 403);
        abort_unless($this->userHasRole($student, 'student'), 403);

        $this->progression->authorizeConceptAccess($course, $concept, $student, false);

        return $student;
    }

    private function hasActiveEnrollment(User $student, Course $course): bool
    {
        $today = now()->toDateString();

        return DB::table('course_enrollments')
            ->join('course_promotions', 'course_promotions.id', '=', 'course_enrollments.course_promotion_id')
            ->join('promotions', 'promotions.id', '=', 'course_promotions.promotion_id')
            ->join('promotion_students', function ($join) {
                $join->on('promotion_students.promotion_id', '=', 'course_promotions.promotion_id')
                    ->on('promotion_students.student_id', '=', 'course_enrollments.student_id');
            })
            ->where('course_enrollments.student_id', $student->id)
            ->where('course_enrollments.status', 'active')
            ->where('course_promotions.course_id', $course->id)
            ->where('course_promotions.status', 'active')
            ->where('promotions.status', 'active')
            ->where('promotion_students.status', 'active')
            ->where(function ($query) use ($today) {
                $query->whereNull('course_promotions.starts_at')
                    ->orWhereDate('course_promotions.starts_at', '<=', $today);
            })
            ->where(function ($query) use ($today) {
                $query->whereNull('course_promotions.ends_at')
                    ->orWhereDate('course_promotions.ends_at', '>=', $today);
            })
            ->where(function ($query) use ($today) {
                $query->whereNull('promotions.starts_at')
                    ->orWhereDate('promotions.starts_at', '<=', $today);
            })
            ->where(function ($query) use ($today) {
                $query->whereNull('promotions.ends_at')
                    ->orWhereDate('promotions.ends_at', '>=', $today);
            })
            ->where(function ($query) {
                $query->whereNull('promotion_students.left_at')
                    ->orWhere('promotion_students.left_at', '>=', now());
            })
            ->where('promotion_students.joined_at', '<=', now())
            ->exists();
    }

    private function userHasRole(User $user, string $role): bool
    {
        return $user->Roles()->where('role', $role)->exists();
    }

    private function transformTopic(Topic $topic): array
    {
        $lesson = $topic->lessons->sortBy('order_index')->first();

        return [
            'id' => $topic->id,
            'title' => $topic->title,
            'description' => $topic->description,
            'order_index' => $topic->order_index,
            'lesson' => [
                'id' => $lesson?->id,
                'title' => $lesson?->title,
                'description' => $lesson?->description,
                'content' => $lesson?->content,
                'content_url' => $lesson?->content_url,
                'duration_minutes' => $lesson?->duration_minutes,
                'notes' => $lesson?->notes->map(fn ($note) => [
                    'id' => $note->id,
                    'title' => $note->title,
                    'body' => $note->body,
                    'created_at' => $note->created_at?->toISOString(),
                    'updated_at' => $note->updated_at?->toISOString(),
                ])->values() ?? [],
            ],
            'resources' => $topic->resources->map(fn ($resource) => [
                'id' => $resource->id,
                'type' => $resource->type,
                'name' => $resource->name,
                'url' => $resource->url,
                'meta' => $resource->meta,
                'order_index' => $resource->order_index,
            ])->values(),
            'quizzes_count' => $topic->quizzes->count(),
            'exercises_count' => $topic->exercises->count(),
        ];
    }
}
