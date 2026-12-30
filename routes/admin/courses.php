<?php

use App\Http\Controllers\CourseConceptRoadmapController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\ExerciseController;
use App\Http\Controllers\StudentExerciseAttemptController;
use App\Http\Controllers\StudentExerciseController;
use App\Models\Exercise;
use App\Services\Exercises\StudentExerciseVisibilityService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('courses', [CourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{course}', [CourseConceptRoadmapController::class, 'show'])->name('courses.concepts-roadmap.show');
    Route::get('student/courses/{course}', [CourseConceptRoadmapController::class, 'studentShow'])->name('student.courses.show');
    Route::get('courses/{course}/concepts/{concept}', [CourseConceptRoadmapController::class, 'showConcept'])->name('courses.concepts.show');
    Route::post('courses/{course}/concepts/{concept}/lessons/{lesson}/complete', [CourseConceptRoadmapController::class, 'toggleLessonCompletion'])->name('courses.concepts.lessons.complete');
    Route::post('courses/{course}/concepts/{concept}/exercises/{exercise}/complete', [CourseConceptRoadmapController::class, 'completeExercise'])->name('courses.concepts.exercises.complete');
    Route::post('courses/{course}/concepts/{concept}/quizzes/{quiz}/complete', [CourseConceptRoadmapController::class, 'completeQuiz'])->name('courses.concepts.quizzes.complete');
});

Route::middleware(['auth', 'verified', 'role:admin,super_admin,coach'])->group(function () {
    Route::post('courses', [CourseController::class, 'store'])->name('courses.store');
    Route::post('courses/{course}/update', [CourseController::class, 'update'])->name('courses.update.upload');
    Route::put('courses/{course}', [CourseController::class, 'update'])->name('courses.update');
    Route::patch('courses/{course}/status', [CourseController::class, 'updateStatus'])->name('courses.update-status');
    Route::delete('courses/{course}', [CourseController::class, 'destroy'])->name('courses.destroy');

    Route::post('courses/{course}/concepts-roadmap/concepts', [CourseConceptRoadmapController::class, 'storeConcept'])->name('courses.concepts-roadmap.concepts.store');
    Route::patch('courses/{course}/concepts-roadmap/concepts/reorder', [CourseConceptRoadmapController::class, 'reorderConcepts'])->name('courses.concepts-roadmap.concepts.reorder');
    Route::patch('courses/{course}/concepts/access', [CourseConceptRoadmapController::class, 'updateConceptsAccess'])->name('courses.concepts.access');
    Route::patch('courses/{course}/concepts/release-window', [CourseConceptRoadmapController::class, 'updateReleaseWindow'])->name('courses.concepts.release-window');
    Route::post('courses/{course}/week-plans', [CourseConceptRoadmapController::class, 'storeWeekPlan'])->name('courses.week-plans.store');
    Route::put('courses/{course}/week-plans/{weekPlan}', [CourseConceptRoadmapController::class, 'updateWeekPlan'])->name('courses.week-plans.update');
    Route::patch('courses/{course}/week-plans/{weekPlan}/activate', [CourseConceptRoadmapController::class, 'activateWeekPlan'])->name('courses.week-plans.activate');
    Route::patch('courses/{course}/concepts-roadmap/concepts/{concept}/toggle-unlock', [CourseConceptRoadmapController::class, 'toggleConceptUnlock'])->name('courses.concepts-roadmap.concepts.toggle-unlock');
    Route::patch('courses/{course}/concepts-roadmap/concepts/{concept}/toggle-release', [CourseConceptRoadmapController::class, 'toggleConceptRelease'])->name('courses.concepts-roadmap.concepts.toggle-release');
    Route::patch('courses/{course}/concepts/{concept}', [CourseConceptRoadmapController::class, 'renameConcept'])->name('courses.concepts.rename');
    Route::put('courses/{course}/concepts-roadmap/concepts/{concept}', [CourseConceptRoadmapController::class, 'updateConcept'])->name('courses.concepts-roadmap.concepts.update');
    Route::delete('courses/{course}/concepts-roadmap/concepts/{concept}', [CourseConceptRoadmapController::class, 'destroyConcept'])->name('courses.concepts-roadmap.concepts.destroy');
    Route::patch('courses/{course}/concepts/{concept}/submissions/{submission}/review', [CourseConceptRoadmapController::class, 'reviewExerciseSubmission'])->name('courses.concepts.submissions.review');

    Route::post(
        'topics/{topic}/exercises',
        [ExerciseController::class, 'store'],
    )->name('topics.exercises.store');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // Student exercises page - serves Inertia view
    Route::get(
        'student/exercises',
        function (Request $request) {
            abort_unless($request->user()?->hasRole('student'), 403);

            if ($request->expectsJson()) {
                return app(StudentExerciseController::class)->index(
                    $request,
                    app(StudentExerciseVisibilityService::class),
                );
            }

            return Inertia::render('student/exercises/index');
        },
    )->name('student.exercises.index');

    Route::get('student/exercise-lab', function (Request $request) {
        abort_unless($request->user()?->hasRole('student'), 403);

        return Inertia::render('student/exercise-lab/index', [
            'csrfToken' => csrf_token(),
        ]);
    })->name('student.exercise-lab.index');

    // Student exercise detail page - serves Inertia view
    Route::get(
        'student/exercises/{exercise}',
        function (Request $request, Exercise $exercise) {
            abort_unless($request->user()?->hasRole('student'), 403);

            if ($request->expectsJson()) {
                return app(StudentExerciseController::class)->show(
                    $request,
                    $exercise,
                    app(StudentExerciseVisibilityService::class),
                );
            }

            $exerciseVisibility = app(StudentExerciseVisibilityService::class);
            $visibleExercise = $exerciseVisibility->visibleExerciseFor($request->user(), $exercise);

            abort_unless($visibleExercise, 404);

            return Inertia::render('student/exercises/show', [
                'exercise' => [
                    'id' => $visibleExercise->id,
                    'title' => $visibleExercise->title,
                    'description' => $visibleExercise->description,
                    'difficulty' => $visibleExercise->difficulty,
                    'xp_reward' => $visibleExercise->xp_reward,
                    'correction_engine' => $visibleExercise->correction_engine,
                    'exercise_type' => $visibleExercise->exercise_type,
                    'passing_score' => $visibleExercise->passing_score,
                    'topic' => [
                        'id' => $visibleExercise->topic->id,
                        'title' => $visibleExercise->topic->title,
                        'concept' => [
                            'id' => $visibleExercise->topic->concept->id,
                            'title' => $visibleExercise->topic->concept->title,
                            'course' => [
                                'id' => $visibleExercise->topic->concept->course->id,
                                'title' => $visibleExercise->topic->concept->course->title,
                                'slug' => $visibleExercise->topic->concept->course->slug,
                            ],
                        ],
                    ],
                ],
            ]);
        },
    )->name('student.exercises.show');

    Route::post(
        'student/exercises/{exercise}/attempts',
        [StudentExerciseAttemptController::class, 'store'],
    )->name('student.exercises.attempts.store');

    Route::get(
        'student/exercises/{exercise}/attempts',
        [StudentExerciseAttemptController::class, 'index'],
    )->name('student.exercises.attempts.index');
});
