<?php

use App\Models\Concept;
use App\Models\Course;
use App\Models\User;
use App\Models\WeekPlan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

function createUserWithRole(string $roleName): User
{
    return centralUser([
        'role' => [$roleName],
        'email_verified_at' => now(),
    ]);
}

function createCourseWithConcepts(User $owner, int $count = 3): array
{
    $course = Course::create([
        'created_by' => $owner->id,
        'title' => 'Web Engineering',
        'slug' => 'web-engineering-'.$owner->id,
        'description' => 'Roadmap test course',
        'thumbnail_url' => null,
        'content_types' => ['theory'],
        'status' => 'published',
        'estimated_duration_days' => 14,
    ]);

    $concepts = [];
    for ($i = 0; $i < $count; $i++) {
        $concepts[] = Concept::create([
            'course_id' => $course->id,
            'title' => 'Concept '.($i + 1),
            'description' => 'Description '.($i + 1),
            'order_index' => $i,
            'is_released' => $i === 0,
            'required_xp' => 0,
        ]);
    }

    return [$course, $concepts];
}

test('coach can toggle concept access via JSON PATCH without redirect reload', function () {
    $coach = createUserWithRole('coach');
    [$course, $concepts] = createCourseWithConcepts($coach, 3);

    $targetIds = [$concepts[1]->id, $concepts[2]->id];

    $response = $this->actingAs($coach)
        ->patchJson(route('courses.concepts.access', $course), [
            'concept_ids' => $targetIds,
            'is_released' => true,
        ]);

    $response->assertOk()
        ->assertJson([
            'updated_ids' => $targetIds,
            'message' => 'Concept access updated.',
        ]);

    expect($concepts[1]->fresh()->is_released)->toBeTrue();
    expect($concepts[2]->fresh()->is_released)->toBeTrue();

    $lockResponse = $this->actingAs($coach)
        ->patchJson(route('courses.concepts.access', $course), [
            'concept_ids' => [$concepts[1]->id],
            'is_released' => false,
        ]);

    $lockResponse->assertOk();
    expect($concepts[1]->fresh()->is_released)->toBeFalse();
});

test('student is forbidden from toggling concept access or mutating week plans', function () {
    $coach = createUserWithRole('coach');
    $student = createUserWithRole('student');
    [$course, $concepts] = createCourseWithConcepts($coach, 2);

    $response = $this->actingAs($student)
        ->patchJson(route('courses.concepts.access', $course), [
            'concept_ids' => [$concepts[1]->id],
            'is_released' => true,
        ]);

    $response->assertRedirect('/dashboard');
    expect($concepts[1]->fresh()->is_released)->toBeFalse();

    $weekResponse = $this->actingAs($student)
        ->postJson(route('courses.week-plans.store', $course), [
            'title' => 'Student Week',
            'concept_ids' => [$concepts[0]->id],
        ]);

    $weekResponse->assertRedirect('/dashboard');
    expect(WeekPlan::query()->count())->toBe(0);
});

test('non-owner coach gets 403 when updating another coach course access', function () {
    $owner = createUserWithRole('coach');
    $otherCoach = createUserWithRole('coach');
    [$course, $concepts] = createCourseWithConcepts($owner, 2);

    $this->actingAs($otherCoach)
        ->patchJson(route('courses.concepts.access', $course), [
            'concept_ids' => [$concepts[1]->id],
            'is_released' => true,
        ])
        ->assertForbidden();

    expect($concepts[1]->fresh()->is_released)->toBeFalse();
});

test('coach cannot assign a concept to two different weeks and can reassign after removal', function () {
    $coach = createUserWithRole('coach');
    [$course, $concepts] = createCourseWithConcepts($coach, 3);

    $createWeek1 = $this->actingAs($coach)
        ->post(route('courses.week-plans.store', $course), [
            'title' => 'Week 1',
            'goal' => 'Learn basics',
            'is_active' => true,
            'concept_ids' => [$concepts[0]->id, $concepts[1]->id],
            'unlock_concepts' => true,
        ]);
    $createWeek1->assertRedirect(route('courses.concepts-roadmap.show', $course));
    expect($createWeek1->getSession()?->get('errors'))->toBeNull();

    $week1 = WeekPlan::query()->where('title', 'Week 1')->firstOrFail();

    expect($concepts[1]->fresh()->is_released)->toBeTrue();
    expect(
        DB::table('week_plan_concepts')
            ->where('week_plan_id', $week1->id)
            ->pluck('course_id')
            ->unique()
            ->all(),
    )->toBe([$course->id]);

    // Attempting to create Week 2 with Concept 2 fails with 422 validation error
    $conflictCreate = $this->actingAs($coach)
        ->postJson(route('courses.week-plans.store', $course), [
            'title' => 'Week 2',
            'concept_ids' => [$concepts[1]->id, $concepts[2]->id],
        ]);

    $conflictCreate->assertStatus(422)
        ->assertJsonValidationErrors(['concept_ids']);

    expect(WeekPlan::query()->where('title', 'Week 2')->exists())->toBeFalse();

    // Create Week 2 with Concept 3 only
    $createWeek2 = $this->actingAs($coach)
        ->post(route('courses.week-plans.store', $course), [
            'title' => 'Week 2',
            'is_active' => false,
            'concept_ids' => [$concepts[2]->id],
        ]);
    $createWeek2->assertRedirect(route('courses.concepts-roadmap.show', $course))
        ->assertSessionHasNoErrors();

    $week2 = WeekPlan::query()->where('title', 'Week 2')->firstOrFail();

    // Attempting to update Week 2 to add Concept 2 still fails 422
    $this->actingAs($coach)
        ->putJson(route('courses.week-plans.update', [$course, $week2]), [
            'title' => 'Week 2',
            'concept_ids' => [$concepts[1]->id, $concepts[2]->id],
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['concept_ids']);

    // Remove Concept 2 from Week 1
    $this->actingAs($coach)
        ->put(route('courses.week-plans.update', [$course, $week1]), [
            'title' => 'Week 1',
            'is_active' => true,
            'concept_ids' => [$concepts[0]->id],
        ])
        ->assertRedirect(route('courses.concepts-roadmap.show', $course))
        ->assertSessionHasNoErrors();

    // Reassign Concept 2 to Week 2 now succeeds
    $this->actingAs($coach)
        ->put(route('courses.week-plans.update', [$course, $week2]), [
            'title' => 'Week 2',
            'is_active' => false,
            'concept_ids' => [$concepts[1]->id, $concepts[2]->id],
        ])
        ->assertRedirect(route('courses.concepts-roadmap.show', $course))
        ->assertSessionHasNoErrors();

    expect($week2->concepts()->pluck('concepts.id')->all())
        ->toEqualCanonicalizing([$concepts[1]->id, $concepts[2]->id]);
});

test('student roadmap view masks locked concept titles across concepts and weekPlans', function () {
    $coach = createUserWithRole('coach');
    $student = createUserWithRole('student');
    $class = centralFormation(['name' => 'WeekPlan-Class-'.$coach->id, 'user_id' => (string) $coach->id]);
    assignCentralCoach($coach, $class);
    assignCentralStudent($student, $class);
    [$course, $concepts] = createCourseWithConcepts($coach, 3);

    $this->actingAs($coach)
        ->post(route('courses.week-plans.store', $course), [
            'title' => 'Week 1',
            'is_active' => true,
            'concept_ids' => [$concepts[0]->id, $concepts[1]->id],
            'unlock_concepts' => false,
        ])
        ->assertSessionHasNoErrors();

    $response = $this->actingAs($student)
        ->get(route('courses.concepts-roadmap.show', $course));

    $response->assertOk();
    $response->assertInertia(function ($page) use ($concepts) {
        $props = $page->toArray()['props'];

        expect($props['isStudentView'])->toBeTrue();
        expect($props['canManage'])->toBeFalse();

        $conceptProps = collect($props['course']['concepts'])->keyBy('id');
        expect($conceptProps->get($concepts[0]->id)['title'])->toBe('Concept 1');
        expect($conceptProps->get($concepts[1]->id)['title'])->toBeNull();

        $week1 = $props['weekPlans'][0];
        expect($week1['anchor_concept_id'])->toBe($concepts[0]->id);
        expect($week1['end_concept_id'])->toBe($concepts[1]->id);
        expect($week1['total_concepts_count'])->toBe(2);
        // Locked Concept 2 must never leak in student-visible week concepts
        expect(collect($week1['concepts'])->pluck('id')->all())->toBe([$concepts[0]->id]);
    });
});
