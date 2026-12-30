<?php

use App\Models\Concept;
use App\Models\Course;
use App\Models\Exercise;
use App\Models\ExerciseSubmission;
use App\Models\Lesson;
use App\Models\LessonNote;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\QuizOption;
use App\Models\QuizQuestion;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function makeUserWithRole(string $roleName): User
{
    return centralUser([
        'role' => [$roleName],
        'email_verified_at' => now(),
    ]);
}

function linkStudentToCoachClass(User $student, User $coach): void
{
    $class = centralFormation([
        'name' => 'Class-'.$coach->id,
        'user_id' => (string) $coach->id,
    ]);
    assignCentralCoach($coach, $class);
    assignCentralStudent($student, $class);
}

function makeCourseFixture(User $owner, string $status = 'assigned'): array
{
    $course = Course::create([
        'created_by' => $owner->id,
        'title' => 'Security Course '.$status,
        'slug' => 'security-course-'.$status.'-'.$owner->id.'-'.uniqid(),
        'description' => 'Course fixture',
        'thumbnail_url' => null,
        'content_types' => ['theory'],
        'status' => $status,
        'estimated_duration_days' => 14,
    ]);

    $unlockedConcept = Concept::create([
        'course_id' => $course->id,
        'title' => 'Concept 1',
        'description' => 'First concept',
        'order_index' => 0,
        'is_released' => true,
        'required_xp' => 0,
    ]);

    $xpLockedConcept = Concept::create([
        'course_id' => $course->id,
        'title' => 'Concept 2 XP Locked',
        'description' => 'Second concept',
        'order_index' => 1,
        'is_released' => true,
        'required_xp' => 100,
    ]);

    $scheduleLockedConcept = Concept::create([
        'course_id' => $course->id,
        'title' => 'Concept 3 Schedule Locked',
        'description' => 'Third concept',
        'order_index' => 2,
        'is_released' => false,
        'required_xp' => 0,
    ]);

    $topic1 = Topic::create([
        'concept_id' => $unlockedConcept->id,
        'title' => 'Topic 1',
        'order_index' => 0,
    ]);
    $lesson1 = Lesson::create([
        'topic_id' => $topic1->id,
        'title' => 'Lesson 1',
        'content_type' => 'markdown',
        'content' => 'Lesson 1 content',
        'duration_minutes' => 10,
        'order_index' => 0,
    ]);
    $exercise1 = Exercise::create([
        'topic_id' => $topic1->id,
        'title' => 'Exercise 1',
        'description' => 'Submit your code',
        'difficulty' => 'easy',
        'xp_reward' => 100,
        'order_index' => 0,
    ]);

    $topic2 = Topic::create([
        'concept_id' => $xpLockedConcept->id,
        'title' => 'Topic 2',
        'order_index' => 0,
    ]);
    $lesson2 = Lesson::create([
        'topic_id' => $topic2->id,
        'title' => 'Lesson 2',
        'content_type' => 'markdown',
        'content' => 'Lesson 2 content',
        'duration_minutes' => 10,
        'order_index' => 0,
    ]);

    $topic3 = Topic::create([
        'concept_id' => $scheduleLockedConcept->id,
        'title' => 'Topic 3',
        'order_index' => 0,
    ]);
    $lesson3 = Lesson::create([
        'topic_id' => $topic3->id,
        'title' => 'Lesson 3',
        'content_type' => 'markdown',
        'content' => 'Lesson 3 content',
        'duration_minutes' => 10,
        'order_index' => 0,
    ]);

    return compact(
        'course',
        'unlockedConcept',
        'xpLockedConcept',
        'scheduleLockedConcept',
        'topic1',
        'lesson1',
        'exercise1',
        'topic2',
        'lesson2',
        'topic3',
        'lesson3',
    );
}

test('student is blocked from draft courses across index, roadmap, concept, learn, and lesson notes', function () {
    $coach = makeUserWithRole('coach');
    $student = makeUserWithRole('student');
    linkStudentToCoachClass($student, $coach);
    $draft = makeCourseFixture($coach, 'draft');
    $published = makeCourseFixture($coach, 'assigned');

    $this->actingAs($student)
        ->get(route('courses.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('courses', 1)
            ->where('courses.0.id', $published['course']->id)
        );

    $this->actingAs($student)
        ->get(route('courses.concepts-roadmap.show', $draft['course']))
        ->assertForbidden();

    $this->actingAs($student)
        ->get(route('student.courses.show', $draft['course']))
        ->assertForbidden();

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$draft['course'], $draft['unlockedConcept']]))
        ->assertForbidden();

    $this->actingAs($student)
        ->get(route('courses.learn.concepts.show', [$draft['course'], $draft['unlockedConcept']]))
        ->assertForbidden();

    $this->actingAs($student)
        ->post(route('lessons.notes.store', $draft['lesson1']), [
            'title' => 'Hack Note',
            'body' => 'Should be blocked',
        ])
        ->assertForbidden();

    expect(LessonNote::query()->count())->toBe(0);
});

test('student cannot bypass locked concepts across concept show, learn route, actions, or lesson notes', function () {
    $coach = makeUserWithRole('coach');
    $student = makeUserWithRole('student');
    linkStudentToCoachClass($student, $coach);
    $fixture = makeCourseFixture($coach, 'assigned');
    $course = $fixture['course'];

    foreach ([$fixture['xpLockedConcept'], $fixture['scheduleLockedConcept']] as $index => $lockedConcept) {
        $lockedLesson = $index === 0 ? $fixture['lesson2'] : $fixture['lesson3'];

        $this->actingAs($student)
            ->get(route('courses.concepts.show', [$course, $lockedConcept]))
            ->assertForbidden();

        $this->actingAs($student)
            ->get(route('courses.learn.concepts.show', [$course, $lockedConcept]))
            ->assertForbidden();

        $this->actingAs($student)
            ->post(route('courses.concepts.lessons.complete', [$course, $lockedConcept, $lockedLesson]), [
                'completed' => true,
            ])
            ->assertForbidden();

        $this->actingAs($student)
            ->post(route('lessons.notes.store', $lockedLesson), [
                'title' => 'Locked Note',
                'body' => 'Should fail',
            ])
            ->assertForbidden();
    }

    // Also block update/destroy on an existing note if its concept later becomes schedule locked
    $existingNote = LessonNote::create([
        'user_id' => $student->id,
        'lesson_id' => $fixture['lesson3']->id,
        'title' => 'Old note',
        'body' => 'Old body',
    ]);

    $this->actingAs($student)
        ->put(route('lesson-notes.update', $existingNote), [
            'title' => 'Updated',
            'body' => 'Should be blocked',
        ])
        ->assertForbidden();

    $this->actingAs($student)
        ->delete(route('lesson-notes.destroy', $existingNote))
        ->assertForbidden();

    expect(LessonNote::query()->count())->toBe(1);
});

test('empty exercise submissions are rejected with 422', function () {
    $coach = makeUserWithRole('coach');
    $student = makeUserWithRole('student');
    linkStudentToCoachClass($student, $coach);
    $fixture = makeCourseFixture($coach, 'assigned');

    $this->actingAs($student)
        ->from(route('courses.concepts.show', [$fixture['course'], $fixture['unlockedConcept']]))
        ->post(route('courses.concepts.exercises.complete', [
            $fixture['course'],
            $fixture['unlockedConcept'],
            $fixture['exercise1'],
        ]), [
            'code_text' => '   ',
            'submission_url' => '',
        ])
        ->assertSessionHasErrors('code_text');

    expect(ExerciseSubmission::query()->count())->toBe(0);
});

test('submitted exercise stays pending with 0 XP and only unlocks next concept once approved', function () {
    $coach = makeUserWithRole('coach');
    $student = makeUserWithRole('student');
    linkStudentToCoachClass($student, $coach);
    $fixture = makeCourseFixture($coach, 'assigned');

    $this->actingAs($student)
        ->post(route('courses.concepts.exercises.complete', [
            $fixture['course'],
            $fixture['unlockedConcept'],
            $fixture['exercise1'],
        ]), [
            'code_text' => 'console.log("my solution")',
        ])
        ->assertRedirect();

    $submission = ExerciseSubmission::query()
        ->where('student_id', $student->id)
        ->where('exercise_id', $fixture['exercise1']->id)
        ->first();

    expect($submission)->not->toBeNull();
    expect($submission->status)->toBe('pending');
    expect($submission->xp_earned)->toBe(0);

    // Next concept requiring 100 XP must still be blocked while submission is pending
    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertForbidden();

    // Once approved by coach with 100 XP, student gains XP and unlocks Concept 2
    $submission->update([
        'status' => 'approved',
        'xp_earned' => 100,
        'reviewed_at' => now(),
    ]);

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('studentTotalXp', 100)
        );
});

test('coach refused exercise submission preserves refused status and cannot auto approve on resubmit', function () {
    $coach = makeUserWithRole('coach');
    $student = makeUserWithRole('student');
    linkStudentToCoachClass($student, $coach);
    $fixture = makeCourseFixture($coach, 'assigned');

    foreach (['rejected', 'refused'] as $refusedStatus) {
        $submission = ExerciseSubmission::updateOrCreate(
            [
                'student_id' => $student->id,
                'exercise_id' => $fixture['exercise1']->id,
            ],
            [
                'code_text' => 'Initial attempt',
                'status' => $refusedStatus,
                'xp_earned' => 0,
                'feedback' => 'Needs unit tests',
                'reviewed_at' => now(),
            ],
        );

        $this->actingAs($student)
            ->post(route('courses.concepts.exercises.complete', [
                $fixture['course'],
                $fixture['unlockedConcept'],
                $fixture['exercise1'],
            ]), [
                'code_text' => 'Attempting silent override',
            ])
            ->assertSessionHasErrors('code_text');

        $submission->refresh();
        expect($submission->status)->toBe($refusedStatus);
        expect($submission->xp_earned)->toBe(0);
    }

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertForbidden();
});

test('unapproved and empty quizzes cannot be viewed or passed for XP by students', function () {
    $coach = makeUserWithRole('coach');
    $student = makeUserWithRole('student');
    linkStudentToCoachClass($student, $coach);
    $fixture = makeCourseFixture($coach, 'assigned');

    $draftQuiz = Quiz::create([
        'topic_id' => $fixture['topic1']->id,
        'concept_id' => $fixture['unlockedConcept']->id,
        'title' => 'Draft Quiz',
        'passing_score' => 70,
        'xp_reward' => 100,
        'order_index' => 0,
        'status' => 'draft',
    ]);

    $pendingQuiz = Quiz::create([
        'topic_id' => $fixture['topic1']->id,
        'concept_id' => $fixture['unlockedConcept']->id,
        'title' => 'Pending Review Quiz',
        'passing_score' => 70,
        'xp_reward' => 100,
        'order_index' => 1,
        'status' => 'pending_review',
    ]);

    $emptyApprovedQuiz = Quiz::create([
        'topic_id' => $fixture['topic1']->id,
        'concept_id' => $fixture['unlockedConcept']->id,
        'title' => 'Empty Approved Quiz',
        'passing_score' => 70,
        'xp_reward' => 100,
        'order_index' => 2,
        'status' => 'approved',
    ]);

    // Student concept & learn views only receive approved quizzes (never draft or pending_review)
    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['unlockedConcept']]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('topics.0.quizzes', 1)
            ->where('topics.0.quizzes.0.id', $emptyApprovedQuiz->id)
        );

    $this->actingAs($student)
        ->get(route('courses.learn.concepts.show', [$fixture['course'], $fixture['unlockedConcept']]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('topics.0.quizzes_count', 1)
        );

    // Completing draft or pending_review quiz is forbidden (403)
    foreach ([$draftQuiz, $pendingQuiz] as $unapprovedQuiz) {
        $this->actingAs($student)
            ->post(route('courses.concepts.quizzes.complete', [
                $fixture['course'],
                $fixture['unlockedConcept'],
                $unapprovedQuiz,
            ]), ['answers' => []])
            ->assertForbidden();
    }

    // Completing approved 0-question quiz fails validation (422) without scoring 100% or awarding XP
    $this->actingAs($student)
        ->post(route('courses.concepts.quizzes.complete', [
            $fixture['course'],
            $fixture['unlockedConcept'],
            $emptyApprovedQuiz,
        ]), ['answers' => []])
        ->assertSessionHasErrors('quiz');

    expect(QuizAttempt::query()->count())->toBe(0);

    // Real approved quiz with question still passes when answered correctly and unlocks Concept 2
    $question = QuizQuestion::create([
        'quiz_id' => $emptyApprovedQuiz->id,
        'question_text' => 'What is 2 + 2?',
        'order_index' => 0,
    ]);
    $correctOption = QuizOption::create([
        'question_id' => $question->id,
        'option_text' => '4',
        'is_correct' => true,
        'order_index' => 0,
    ]);

    $this->actingAs($student)
        ->post(route('courses.concepts.quizzes.complete', [
            $fixture['course'],
            $fixture['unlockedConcept'],
            $emptyApprovedQuiz,
        ]), [
            'answers' => [$question->id => $correctOption->id],
        ])
        ->assertRedirect();

    $attempt = QuizAttempt::query()->latest('id')->first();
    expect($attempt)->not->toBeNull();
    expect($attempt->passed)->toBeTrue();
    expect($attempt->xp_earned)->toBe(100);

    $this->actingAs($student)
        ->get(route('courses.concepts.show', [$fixture['course'], $fixture['xpLockedConcept']]))
        ->assertOk();
});

test('students only see and open courses assigned to their own class', function () {
    $coachA = makeUserWithRole('coach');
    $coachB = makeUserWithRole('coach');
    $studentA = makeUserWithRole('student');
    $unassignedStudent = makeUserWithRole('student');

    linkStudentToCoachClass($studentA, $coachA);

    $classACourse = makeCourseFixture($coachA, 'assigned');
    $classBCourse = makeCourseFixture($coachB, 'assigned');

    // Student with no class/enrollment sees 0 courses and is blocked from both courses
    $this->actingAs($unassignedStudent)
        ->get(route('courses.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('courses', 0));

    $this->actingAs($unassignedStudent)
        ->get(route('courses.concepts-roadmap.show', $classACourse['course']))
        ->assertForbidden();

    // Student A sees only Class A's course, never Class B's assigned course
    $this->actingAs($studentA)
        ->get(route('courses.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('courses', 1)
            ->where('courses.0.id', $classACourse['course']->id)
        );

    $this->actingAs($studentA)
        ->get(route('courses.concepts-roadmap.show', $classACourse['course']))
        ->assertOk();

    $this->actingAs($studentA)
        ->get(route('courses.concepts-roadmap.show', $classBCourse['course']))
        ->assertForbidden();

    $this->actingAs($studentA)
        ->get(route('student.courses.show', $classBCourse['course']))
        ->assertForbidden();

    $this->actingAs($studentA)
        ->get(route('courses.concepts.show', [$classBCourse['course'], $classBCourse['unlockedConcept']]))
        ->assertForbidden();

    $this->actingAs($studentA)
        ->get(route('courses.learn.concepts.show', [$classBCourse['course'], $classBCourse['unlockedConcept']]))
        ->assertForbidden();
});
