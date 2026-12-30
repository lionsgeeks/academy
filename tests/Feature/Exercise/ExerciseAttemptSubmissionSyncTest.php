<?php

use App\Models\Concept;
use App\Models\Course;
use App\Models\Exercise;
use App\Models\ExerciseAttempt;
use App\Models\ExerciseSubmission;
use App\Models\Topic;
use App\Services\Exercises\BrowserExerciseCorrectionService;
use App\Services\Exercises\ExerciseAttemptSubmissionSyncService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

function makeSyncFixture(string $engine = 'browser', int $xpReward = 75): array
{
    $coach = centralUser([
        'name' => 'Sync Coach',
        'email' => 'sync-coach-' . Str::lower(Str::random(10)) . '@example.test',
        'role' => ['coach'],
    ]);

    $student = centralUser([
        'name' => 'Sync Student',
        'email' => 'sync-student-' . Str::lower(Str::random(10)) . '@example.test',
        'role' => ['student'],
    ]);

    $course = Course::query()->create([
        'created_by' => $coach->id,
        'title' => 'Sync Course',
        'slug' => 'sync-course-' . Str::lower(Str::random(8)),
        'status' => 'published',
    ]);

    $concept = Concept::query()->create([
        'course_id' => $course->id,
        'title' => 'Sync Concept',
        'order_index' => 1,
    ]);

    $topic = Topic::query()->create([
        'concept_id' => $concept->id,
        'title' => 'Sync Topic',
        'order_index' => 1,
    ]);

    $exercise = Exercise::query()->create([
        'topic_id' => $topic->id,
        'title' => 'Sync Exercise',
        'description' => 'Complete the exercise.',
        'difficulty' => 'beginner',
        'xp_reward' => $xpReward,
        'order_index' => 1,
        'correction_engine' => $engine,
        'exercise_type' => $engine === 'browser' ? 'html' : 'laravel',
        'correction_rules' => $engine === 'browser'
            ? [
                'checks' => [
                    [
                        'language' => 'html',
                        'contains' => '<main>',
                        'points' => 100,
                        'message' => 'Include <main>.',
                    ],
                ],
            ]
            : null,
        'status' => 'published',
        'passing_score' => 70,
        'published_at' => now(),
    ]);

    return [$student, $exercise];
}

function sendSignedGithubCallback($testCase, array $payload, string $secret = 'sync-callback-secret'): void
{
    config()->set('services.github.callback_secret', $secret);
    $rawBody = json_encode($payload, JSON_THROW_ON_ERROR);

    $testCase->call(
        'POST',
        route('api.exercises.github-callback'),
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_ACADEMY_SIGNATURE' => 'sha256=' . hash_hmac('sha256', $rawBody, $secret),
        ],
        $rawBody,
    )->assertNoContent();
}

it('creates an approved ExerciseSubmission and grants XP on first passing browser attempt', function () {
    [$student, $exercise] = makeSyncFixture('browser', 75);

    $attempt = ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<main>Hello</main>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($attempt);

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $exercise->id)
        ->first();

    expect($submission)->not->toBeNull()
        ->and($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(75)
        ->and($submission->reviewed_at)->not->toBeNull()
        ->and($submission->code_text)->toContain('<main>Hello</main>');

    $feedbackMeta = json_decode((string) $submission->feedback, true);
    expect($feedbackMeta['attempt_id'])->toBe($attempt->id)
        ->and($feedbackMeta['score'])->toBe(100)
        ->and($feedbackMeta['passed'])->toBeTrue();
});

it('creates an approved ExerciseSubmission and grants XP on first passing github callback', function () {
    [$student, $exercise] = makeSyncFixture('github_actions', 120);
    $token = (string) Str::uuid();

    $attempt = ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'processing',
        'source_type' => 'github_repository',
        'repository_url' => 'https://github.com/student/project',
        'branch' => 'main',
        'commit_sha' => 'deadbeef',
        'github_dispatch_token' => $token,
        'github_dispatched_at' => now(),
        'started_at' => now(),
        'submitted_at' => now(),
    ]);

    sendSignedGithubCallback($this, [
        'attempt_token' => $token,
        'status' => 'completed',
        'score' => 95,
        'passed' => true,
        'feedback' => [
            'earned_points' => 95,
            'total_points' => 100,
            'checks' => [
                [
                    'language' => 'php',
                    'points' => 95,
                    'passed' => true,
                    'message' => 'All tests passed.',
                ],
            ],
        ],
    ]);

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $exercise->id)
        ->first();

    expect($submission)->not->toBeNull()
        ->and($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(120)
        ->and($submission->submission_url)->toBe('https://github.com/student/project')
        ->and($submission->reviewed_at)->not->toBeNull();
});

it('does not double-grant XP on duplicate or replay passing attempts', function () {
    [$student, $exercise] = makeSyncFixture('browser', 75);

    $firstAttempt = ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<main>First</main>'],
        'submitted_at' => now(),
    ]);

    $correctedFirst = app(BrowserExerciseCorrectionService::class)->correct($firstAttempt);

    // Direct replay of sync service with the same attempt
    app(ExerciseAttemptSubmissionSyncService::class)->sync($correctedFirst);

    // Simulate exercise reward increasing before a second passing attempt
    $exercise->update(['xp_reward' => 200]);

    $secondAttempt = ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 2,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<main>Second</main>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($secondAttempt);

    $submissions = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $exercise->id)
        ->get();

    expect($submissions)->toHaveCount(1)
        ->and($submissions->first()->status)->toBe('approved')
        ->and($submissions->first()->xp_earned)->toBe(75);
});

it('upgrades an unrewarded pending submission on pass without duplicating rows', function () {
    [$student, $exercise] = makeSyncFixture('browser', 90);

    $existing = ExerciseSubmission::query()->create([
        'student_id' => $student->id,
        'exercise_id' => $exercise->id,
        'code_text' => 'Pending draft',
        'status' => 'pending',
        'xp_earned' => 0,
        'submitted_at' => now()->subMinute(),
    ]);

    $attempt = ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<main>Solved</main>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($attempt);

    $existing->refresh();

    expect(ExerciseSubmission::query()->where('student_id', $student->id)->where('exercise_id', $exercise->id)->count())->toBe(1)
        ->and($existing->status)->toBe('approved')
        ->and($existing->xp_earned)->toBe(90)
        ->and($existing->reviewed_at)->not->toBeNull();
});

it('preserves approved status and XP when a subsequent attempt fails', function () {
    [$student, $exercise] = makeSyncFixture('github_actions', 100);

    // Prior pass already granted approved submission with 100 XP
    $passingToken = (string) Str::uuid();
    ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'processing',
        'source_type' => 'github_repository',
        'repository_url' => 'https://github.com/student/project',
        'branch' => 'main',
        'github_dispatch_token' => $passingToken,
        'github_dispatched_at' => now(),
        'started_at' => now(),
        'submitted_at' => now(),
    ]);

    sendSignedGithubCallback($this, [
        'attempt_token' => $passingToken,
        'status' => 'completed',
        'score' => 100,
        'passed' => true,
    ]);

    // Subsequent failed callback (passed = false) and hard failure (status = failed)
    $failedScoreToken = (string) Str::uuid();
    ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 2,
        'status' => 'processing',
        'source_type' => 'github_repository',
        'repository_url' => 'https://github.com/student/project',
        'branch' => 'main',
        'github_dispatch_token' => $failedScoreToken,
        'github_dispatched_at' => now(),
        'started_at' => now(),
        'submitted_at' => now(),
    ]);

    sendSignedGithubCallback($this, [
        'attempt_token' => $failedScoreToken,
        'status' => 'completed',
        'score' => 30,
        'passed' => false,
    ]);

    $hardFailedToken = (string) Str::uuid();
    ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 3,
        'status' => 'processing',
        'source_type' => 'github_repository',
        'repository_url' => 'https://github.com/student/project',
        'branch' => 'main',
        'github_dispatch_token' => $hardFailedToken,
        'github_dispatched_at' => now(),
        'started_at' => now(),
        'submitted_at' => now(),
    ]);

    sendSignedGithubCallback($this, [
        'attempt_token' => $hardFailedToken,
        'status' => 'failed',
        'failure_reason' => 'CI runner crashed.',
    ]);

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $exercise->id)
        ->first();

    expect($submission)->not->toBeNull()
        ->and($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(100);
});

it('does not approve or grant XP when initial browser attempt fails', function () {
    [$student, $exercise] = makeSyncFixture('browser', 75);

    $attempt = ExerciseAttempt::query()->create([
        'exercise_id' => $exercise->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<div>Missing main</div>'],
        'submitted_at' => now(),
    ]);

    $corrected = app(BrowserExerciseCorrectionService::class)->correct($attempt);

    expect($corrected->passed)->toBeFalse()
        ->and(
            ExerciseSubmission::query()
                ->where('student_id', $student->id)
                ->where('exercise_id', $exercise->id)
                ->count()
        )->toBe(0);
});
