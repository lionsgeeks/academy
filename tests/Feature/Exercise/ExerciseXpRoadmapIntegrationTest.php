<?php

use App\Models\Concept;
use App\Models\Course;
use App\Models\Exercise;
use App\Models\ExerciseAttempt;
use App\Models\ExerciseSubmission;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\QuizOption;
use App\Models\QuizQuestion;
use App\Models\Topic;
use App\Models\User;
use App\Services\ConceptProgressionService;
use App\Services\Exercises\BrowserExerciseCorrectionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function makeIntegrationUser(string $roleName): User
{
    return centralUser([
        'role' => [$roleName],
        'email_verified_at' => now(),
    ]);
}

function attachIntegrationStudentToCoach(User $student, User $coach): void
{
    $class = centralFormation([
        'name' => 'Integration-Class-'.$coach->id,
        'user_id' => (string) $coach->id,
    ]);
    assignCentralCoach($coach, $class);
    assignCentralStudent($student, $class);
}

function makeIntegrationRoadmapFixture(
    User $coach,
    string $engine = 'browser',
    int $xpReward = 100,
    int $requiredXpForNext = 100,
): array {
    $course = Course::query()->create([
        'created_by' => $coach->id,
        'title' => 'Integration Roadmap Course',
        'slug' => 'integration-roadmap-'.Str::lower(Str::random(8)),
        'description' => 'End-to-end progression and security fixture',
        'content_types' => ['theory'],
        'status' => 'assigned',
        'estimated_duration_days' => 14,
    ]);

    $firstConcept = Concept::query()->create([
        'course_id' => $course->id,
        'title' => 'First Open Concept',
        'description' => 'Visible first description',
        'order_index' => 0,
        'is_released' => true,
        'required_xp' => 0,
    ]);

    $xpLockedConcept = Concept::query()->create([
        'course_id' => $course->id,
        'title' => 'Secret XP-Locked Concept',
        'description' => 'Confidential XP-locked description',
        'order_index' => 1,
        'is_released' => true,
        'required_xp' => $requiredXpForNext,
    ]);

    $scheduleLockedConcept = Concept::query()->create([
        'course_id' => $course->id,
        'title' => 'Secret Future Week Concept',
        'description' => 'Confidential schedule-locked description',
        'order_index' => 2,
        'is_released' => false,
        'required_xp' => 0,
    ]);

    $topic = Topic::query()->create([
        'concept_id' => $firstConcept->id,
        'title' => 'Starter Topic',
        'order_index' => 0,
    ]);

    $exercise = Exercise::query()->create([
        'topic_id' => $topic->id,
        'title' => 'Auto-Graded Exercise',
        'description' => 'Complete the exercise to unlock Concept 2',
        'difficulty' => 'beginner',
        'xp_reward' => $xpReward,
        'order_index' => 0,
        'correction_engine' => $engine,
        'exercise_type' => $engine === 'browser' ? 'html' : 'laravel',
        'correction_rules' => $engine === 'browser'
            ? [
                'checks' => [
                    [
                        'language' => 'html',
                        'contains' => '<main>',
                        'points' => 100,
                        'message' => 'Include a <main> tag.',
                    ],
                ],
            ]
            : null,
        'status' => 'published',
        'passing_score' => 70,
        'published_at' => now(),
    ]);

    return compact(
        'course',
        'firstConcept',
        'xpLockedConcept',
        'scheduleLockedConcept',
        'topic',
        'exercise',
    );
}

test('passing browser exercise syncs approved submission, grants XP, and unlocks the next roadmap concept', function () {
    $coach = makeIntegrationUser('coach');
    $student = makeIntegrationUser('student');
    attachIntegrationStudentToCoach($student, $coach);
    $fixture = makeIntegrationRoadmapFixture($coach, 'browser', 100, 100);

    // Initially Concept 2 is xp_locked and inaccessible
    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertForbidden();

    $attempt = ExerciseAttempt::query()->create([
        'exercise_id' => $fixture['exercise']->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<main>Valid solution</main>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($attempt);

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $fixture['exercise']->id)
        ->first();

    expect($submission)->not->toBeNull()
        ->and($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(100);

    expect(app(ConceptProgressionService::class)->calculateStudentTotalXp($student->id))->toBe(100);

    // Roadmap reflects completed Concept 1 (100 XP) and unlocks Concept 2
    $this->actingAs($student)
        ->get(route('courses.concepts-roadmap.show', $fixture['course']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('studentTotalXp', 100)
            ->where('course.concepts.0.status', 'completed')
            ->where('course.concepts.0.earned_xp', 100)
            ->where('course.concepts.0.completed_exercises_count', 1)
            ->where('course.concepts.1.status', 'current')
            ->where('course.concepts.1.title', 'Secret XP-Locked Concept')
        );

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertOk();
});

test('passing signed github callback syncs approved submission, grants XP, and unlocks the next roadmap concept', function () {
    $coach = makeIntegrationUser('coach');
    $student = makeIntegrationUser('student');
    attachIntegrationStudentToCoach($student, $coach);
    $fixture = makeIntegrationRoadmapFixture($coach, 'github_actions', 120, 100);
    $token = (string) Str::uuid();

    config()->set('services.github.callback_secret', 'integration-secret');

    $attempt = ExerciseAttempt::query()->create([
        'exercise_id' => $fixture['exercise']->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'processing',
        'source_type' => 'github_repository',
        'repository_url' => 'https://github.com/student/repo',
        'branch' => 'main',
        'github_dispatch_token' => $token,
        'github_dispatched_at' => now(),
        'started_at' => now(),
        'submitted_at' => now(),
    ]);

    $payload = [
        'attempt_token' => $token,
        'status' => 'completed',
        'score' => 92,
        'passed' => true,
    ];
    $rawBody = json_encode($payload, JSON_THROW_ON_ERROR);

    $this->call(
        'POST',
        route('api.exercises.github-callback'),
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_ACADEMY_SIGNATURE' => 'sha256='.hash_hmac('sha256', $rawBody, 'integration-secret'),
        ],
        $rawBody,
    )->assertNoContent();

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $fixture['exercise']->id)
        ->first();

    expect($submission)->not->toBeNull()
        ->and($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(120);

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('studentTotalXp', 120)
        );
});

test('failed attempt leaves concept locked with 0 XP and subsequent failure after a pass preserves approved status, XP, and unlock', function () {
    $coach = makeIntegrationUser('coach');
    $student = makeIntegrationUser('student');
    attachIntegrationStudentToCoach($student, $coach);
    $fixture = makeIntegrationRoadmapFixture($coach, 'browser', 100, 100);

    // 1. Initial failing attempt keeps Concept 2 locked and awards 0 XP
    $failingAttempt = ExerciseAttempt::query()->create([
        'exercise_id' => $fixture['exercise']->id,
        'user_id' => $student->id,
        'attempt_number' => 1,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<div>Missing main</div>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($failingAttempt);

    expect(app(ConceptProgressionService::class)->calculateStudentTotalXp($student->id))->toBe(0);

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertForbidden();

    // 2. Passing attempt unlocks Concept 2 and grants 100 XP
    $passingAttempt = ExerciseAttempt::query()->create([
        'exercise_id' => $fixture['exercise']->id,
        'user_id' => $student->id,
        'attempt_number' => 2,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<main>Passes</main>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($passingAttempt);

    // 3. Subsequent failing attempt must NOT wipe XP or re-lock Concept 2
    $postPassFailAttempt = ExerciseAttempt::query()->create([
        'exercise_id' => $fixture['exercise']->id,
        'user_id' => $student->id,
        'attempt_number' => 3,
        'status' => 'queued',
        'source_type' => 'browser_code',
        'source_code' => ['html' => '<div>Regression</div>'],
        'submitted_at' => now(),
    ]);

    app(BrowserExerciseCorrectionService::class)->correct($postPassFailAttempt);

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $fixture['exercise']->id)
        ->first();

    expect($submission)->not->toBeNull()
        ->and($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(100);

    expect(app(ConceptProgressionService::class)->calculateStudentTotalXp($student->id))->toBe(100);

    $this->actingAs($student)
        ->get(route('courses.concepts-roadmap.show', $fixture['course']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('studentTotalXp', 100)
            ->where('course.concepts.1.status', 'current')
        );

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertOk();
});

test('student cannot resubmit an already approved exercise to overwrite submission or double-earn XP', function () {
    $coach = makeIntegrationUser('coach');
    $student = makeIntegrationUser('student');
    attachIntegrationStudentToCoach($student, $coach);
    $fixture = makeIntegrationRoadmapFixture($coach, 'browser', 100, 100);

    $submission = ExerciseSubmission::query()->create([
        'student_id' => $student->id,
        'exercise_id' => $fixture['exercise']->id,
        'code_text' => 'Original approved solution',
        'status' => 'approved',
        'xp_earned' => 100,
        'reviewed_at' => now(),
    ]);

    $this->actingAs($student)
        ->from(route('courses.concepts.show', [$fixture['course'], $fixture['firstConcept']]))
        ->post(route('courses.concepts.exercises.complete', [
            $fixture['course'],
            $fixture['firstConcept'],
            $fixture['exercise'],
        ]), [
            'code_text' => 'Attempted overwrite',
        ])
        ->assertSessionHasErrors('code_text');

    $submission->refresh();

    expect($submission->status)->toBe('approved')
        ->and($submission->xp_earned)->toBe(100)
        ->and($submission->code_text)->toBe('Original approved solution');

    expect(ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $fixture['exercise']->id)
        ->count())->toBe(1);

    expect(app(ConceptProgressionService::class)->calculateStudentTotalXp($student->id))->toBe(100);
});

test('rejected quiz questions are excluded from showConcept and completeQuiz scoring, and locked roadmap concepts redact title and description', function () {
    $coach = makeIntegrationUser('coach');
    $student = makeIntegrationUser('student');
    attachIntegrationStudentToCoach($student, $coach);
    $fixture = makeIntegrationRoadmapFixture($coach, 'browser', 100, 100);

    // Locked concepts (xp_locked and schedule_locked) redact both title and description on roadmap
    $this->actingAs($student)
        ->get(route('courses.concepts-roadmap.show', $fixture['course']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('course.concepts.0.title', 'First Open Concept')
            ->where('course.concepts.0.description', 'Visible first description')
            ->where('course.concepts.1.title', null)
            ->where('course.concepts.1.description', null)
            ->where('course.concepts.2.title', null)
            ->where('course.concepts.2.description', null)
        );

    $quiz = Quiz::query()->create([
        'topic_id' => $fixture['topic']->id,
        'concept_id' => $fixture['firstConcept']->id,
        'title' => 'Reviewed Quiz',
        'passing_score' => 70,
        'xp_reward' => 100,
        'order_index' => 0,
        'status' => 'approved',
    ]);

    $approvedQuestion = QuizQuestion::query()->create([
        'quiz_id' => $quiz->id,
        'question_text' => 'Approved Question?',
        'order_index' => 0,
        'status' => 'approved',
    ]);
    $approvedCorrect = QuizOption::query()->create([
        'question_id' => $approvedQuestion->id,
        'option_text' => 'Yes',
        'is_correct' => true,
        'order_index' => 0,
    ]);

    $rejectedQuestion = QuizQuestion::query()->create([
        'quiz_id' => $quiz->id,
        'question_text' => 'Rejected Question?',
        'order_index' => 1,
        'status' => 'rejected',
    ]);
    QuizOption::query()->create([
        'question_id' => $rejectedQuestion->id,
        'option_text' => 'No',
        'is_correct' => true,
        'order_index' => 0,
    ]);

    // Student concept view sees only the 1 approved question (count = 1)
    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['firstConcept']]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('topics.0.quizzes.0.questions_count', 1)
            ->has('topics.0.quizzes.0.questions', 1)
            ->where('topics.0.quizzes.0.questions.0.id', $approvedQuestion->id)
        );

    // Answering only the approved question scores 100% (rejected question excluded from denominator)
    $this->actingAs($student)
        ->post(route('courses.concepts.quizzes.complete', [
            $fixture['course'],
            $fixture['firstConcept'],
            $quiz,
        ]), [
            'answers' => [$approvedQuestion->id => $approvedCorrect->id],
        ])
        ->assertRedirect();

    $attempt = QuizAttempt::query()->where('quiz_id', $quiz->id)->first();

    expect($attempt)->not->toBeNull()
        ->and($attempt->score)->toBe(100)
        ->and($attempt->passed)->toBeTrue()
        ->and($attempt->xp_earned)->toBe(100);

    // If a quiz has ONLY rejected questions, completeQuiz rejects with 422 instead of passing empty
    $allRejectedQuiz = Quiz::query()->create([
        'topic_id' => $fixture['topic']->id,
        'concept_id' => $fixture['firstConcept']->id,
        'title' => 'All Rejected Quiz',
        'passing_score' => 70,
        'xp_reward' => 100,
        'order_index' => 1,
        'status' => 'approved',
    ]);
    QuizQuestion::query()->create([
        'quiz_id' => $allRejectedQuiz->id,
        'question_text' => 'Only rejected',
        'order_index' => 0,
        'status' => 'rejected',
    ]);

    $this->actingAs($student)
        ->post(route('courses.concepts.quizzes.complete', [
            $fixture['course'],
            $fixture['firstConcept'],
            $allRejectedQuiz,
        ]), [
            'answers' => [],
        ])
        ->assertSessionHasErrors('quiz');
});

test('coach can approve or refuse student submissions and approved XP cannot be changed or removed', function () {
    $coach = makeIntegrationUser('coach');
    $otherCoach = makeIntegrationUser('coach');
    $student = makeIntegrationUser('student');
    attachIntegrationStudentToCoach($student, $coach);
    $fixture = makeIntegrationRoadmapFixture($coach, 'browser', 100, 100);

    // 1. Refuse flow keeps XP at 0 and keeps Concept 2 locked
    $pendingRefuse = ExerciseSubmission::query()->create([
        'student_id' => $student->id,
        'exercise_id' => $fixture['exercise']->id,
        'code_text' => 'Needs improvement',
        'status' => 'pending',
        'xp_earned' => 0,
        'submitted_at' => now(),
    ]);

    // Student and non-owner coach cannot review
    $this->actingAs($student)
        ->patchJson(route('courses.concepts.submissions.review', [
            $fixture['course'],
            $fixture['firstConcept'],
            $pendingRefuse,
        ]), ['status' => 'approved'])
        ->assertRedirect('/dashboard');

    $this->actingAs($otherCoach)
        ->patchJson(route('courses.concepts.submissions.review', [
            $fixture['course'],
            $fixture['firstConcept'],
            $pendingRefuse,
        ]), ['status' => 'approved'])
        ->assertForbidden();

    $this->actingAs($coach)
        ->patchJson(route('courses.concepts.submissions.review', [
            $fixture['course'],
            $fixture['firstConcept'],
            $pendingRefuse,
        ]), [
            'status' => 'refused',
            'feedback' => 'Missing semantic tags',
        ])
        ->assertOk()
        ->assertJsonPath('submission.status', 'refused')
        ->assertJsonPath('submission.xp_earned', 0);

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertForbidden();

    // 2. Approve flow grants XP and unlocks Concept 2
    $pendingApprove = ExerciseSubmission::query()->create([
        'student_id' => $student->id,
        'exercise_id' => $fixture['exercise']->id,
        'code_text' => '<main>Clean solution</main>',
        'status' => 'pending',
        'xp_earned' => 0,
        'submitted_at' => now(),
    ]);

    $this->actingAs($coach)
        ->patchJson(route('courses.concepts.submissions.review', [
            $fixture['course'],
            $fixture['firstConcept'],
            $pendingApprove,
        ]), [
            'status' => 'approved',
            'feedback' => 'Great work!',
        ])
        ->assertOk()
        ->assertJsonPath('submission.status', 'approved')
        ->assertJsonPath('submission.xp_earned', 100);

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertOk();

    // 3. Re-approving (even if reward changes) or trying to refuse must NOT remove or alter XP
    $fixture['exercise']->update(['xp_reward' => 250]);

    $this->actingAs($coach)
        ->patchJson(route('courses.concepts.submissions.review', [
            $fixture['course'],
            $fixture['firstConcept'],
            $pendingApprove,
        ]), ['status' => 'approved'])
        ->assertOk()
        ->assertJsonPath('submission.status', 'approved')
        ->assertJsonPath('submission.xp_earned', 100);

    $this->actingAs($coach)
        ->patchJson(route('courses.concepts.submissions.review', [
            $fixture['course'],
            $fixture['firstConcept'],
            $pendingApprove,
        ]), ['status' => 'refused'])
        ->assertUnprocessable();

    $pendingApprove->refresh();
    expect($pendingApprove->status)->toBe('approved')
        ->and($pendingApprove->xp_earned)->toBe(100);
});
