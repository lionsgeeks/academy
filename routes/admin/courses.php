<?php

use App\Http\Controllers\CourseController;
use App\Http\Controllers\CourseConceptRoadmapController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('courses', [CourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{course}', [CourseConceptRoadmapController::class, 'show'])->name('courses.concepts-roadmap.show');
    Route::get('student/courses/{course}', [CourseConceptRoadmapController::class, 'studentShow'])->name('student.courses.show');
    Route::get('courses/{course}/concepts/{concept}', [CourseConceptRoadmapController::class, 'showConcept'])->name('courses.concepts.show');
    Route::post('courses/{course}/concepts/{concept}/lessons/{lesson}/complete', [CourseConceptRoadmapController::class, 'toggleLessonCompletion'])->name('courses.concepts.lessons.complete');
    Route::post('courses/{course}/concepts/{concept}/exercises/{exercise}/complete', [CourseConceptRoadmapController::class, 'completeExercise'])->name('courses.concepts.exercises.complete');
    Route::post('courses/{course}/concepts/{concept}/quizzes/{quiz}/complete', [CourseConceptRoadmapController::class, 'completeQuiz'])->name('courses.concepts.quizzes.complete');
});

Route::middleware(['auth', 'verified', 'role:admin,coach'])->group(function () {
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
});
