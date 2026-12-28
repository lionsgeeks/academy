<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ClassroomRecordingController;
use App\Http\Controllers\StudentLessonController;
use App\Http\Controllers\StudentLessonNoteController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\WakaTimeController;

Route::inertia('/', 'welcome/index')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
    Route::get('recordings', [ClassroomRecordingController::class, 'index'])->name('recordings.index');
    Route::patch('recordings/{recording}/progress', [ClassroomRecordingController::class, 'saveProgress'])
        ->name('recordings.progress');
    Route::get('courses/{course}/learn/{concept}', [StudentLessonController::class, 'show'])
        ->name('courses.learn.concepts.show');
    Route::post('lessons/{lesson}/notes', [StudentLessonNoteController::class, 'store'])
        ->name('lessons.notes.store');
    Route::put('lesson-notes/{lessonNote}', [StudentLessonNoteController::class, 'update'])
        ->name('lesson-notes.update');
    Route::delete('lesson-notes/{lessonNote}', [StudentLessonNoteController::class, 'destroy'])
        ->name('lesson-notes.destroy');
});


// Route::middleware('auth')->get('/concept', function () {
//     return Inertia::render('Concept');
// });

Route::get("/wakatime/{user}", [WakaTimeController::class, "show"]);
require __DIR__."/admin/management.php";
require __DIR__."/admin/classes.php";
require __DIR__."/admin/courses.php";
require __DIR__."/auth.php";
require __DIR__.'/settings.php';
require __DIR__."/admin/quizes.php";
// require __DIR__.'/admin/concept-builder.php';
require __DIR__.'/concept-builder.php';
