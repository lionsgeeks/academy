<?php

use App\Models\Concept;
use App\Models\Course;
use App\Models\Role;
use App\Models\Topic;
use App\Models\TopicResource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function createTestUserAndConcept(): array {
    $user = User::create([
        'name' => 'Test User',
        'email' => 'test@example.com',
    ]);

    $role = new Role();
    $role->role = 'admin';
    $role->save();

    $user->Roles()->attach($role);

    $course = Course::create([
        'title' => 'Test Course',
        'slug' => 'test-course-' . rand(1000, 9999),
        'created_by' => $user->id,
    ]);

    $concept = Concept::create([
        'course_id' => $course->id,
        'title' => 'Test Concept',
        'order_index' => 1,
    ]);

    return [$user, $concept];
}

test('deleting a topic with integer IDs in payload', function () {
    [$user, $concept] = createTestUserAndConcept();

    $t1 = Topic::create(['concept_id' => $concept->id, 'title' => 'A', 'order_index' => 1]);
    $t2 = Topic::create(['concept_id' => $concept->id, 'title' => 'B', 'order_index' => 2]);
    $t3 = Topic::create(['concept_id' => $concept->id, 'title' => 'C', 'order_index' => 3]);

    $payload = [
        'topics' => [
            ['id' => $t1->id, 'title' => 'A', 'order_index' => 1],
            ['id' => $t3->id, 'title' => 'C', 'order_index' => 2],
        ],
    ];

    $response = $this->actingAs($user)->put(route('concept.update', $concept), $payload);
    $response->assertRedirect();
    expect(Topic::where('concept_id', $concept->id)->count())->toBe(2);
    expect(Topic::where('id', $t2->id)->exists())->toBeFalse();
});

test('deleting a topic with string numeric IDs in payload', function () {
    [$user, $concept] = createTestUserAndConcept();

    $t1 = Topic::create(['concept_id' => $concept->id, 'title' => 'A', 'order_index' => 1]);
    $t2 = Topic::create(['concept_id' => $concept->id, 'title' => 'B', 'order_index' => 2]);
    $t3 = Topic::create(['concept_id' => $concept->id, 'title' => 'C', 'order_index' => 3]);

    $payload = [
        'topics' => [
            ['id' => (string)$t1->id, 'title' => 'A', 'order_index' => 1],
            ['id' => (string)$t3->id, 'title' => 'C', 'order_index' => 2],
        ],
    ];

    $response = $this->actingAs($user)->put(route('concept.update', $concept), $payload);
    $response->assertRedirect();
    expect(Topic::where('concept_id', $concept->id)->count())->toBe(2);
    expect(Topic::where('id', $t2->id)->exists())->toBeFalse();
});

test('deleting all topics by sending empty topics array', function () {
    [$user, $concept] = createTestUserAndConcept();

    Topic::create(['concept_id' => $concept->id, 'title' => 'A', 'order_index' => 1]);
    Topic::create(['concept_id' => $concept->id, 'title' => 'B', 'order_index' => 2]);

    $payload = ['topics' => []];

    $response = $this->actingAs($user)->put(route('concept.update', $concept), $payload);
    $response->assertRedirect();
    expect(Topic::where('concept_id', $concept->id)->count())->toBe(0);
});

test('deleting topic cleans up topic resources storage files', function () {
    Storage::fake('public');

    [$user, $concept] = createTestUserAndConcept();

    $t1 = Topic::create(['concept_id' => $concept->id, 'title' => 'A', 'order_index' => 1]);
    $t2 = Topic::create(['concept_id' => $concept->id, 'title' => 'B', 'order_index' => 2]);

    $filePath = 'topic-resources/testfile.pdf';
    Storage::disk('public')->put($filePath, 'content');

    TopicResource::create([
        'topic_id' => $t2->id,
        'type' => 'file',
        'name' => 'testfile.pdf',
        'url' => Storage::disk('public')->url($filePath),
        'order_index' => 1,
    ]);

    Storage::disk('public')->assertExists($filePath);

    // Now delete topic 2
    $payload = [
        'topics' => [
            ['id' => $t1->id, 'title' => 'A', 'order_index' => 1],
        ],
    ];

    $response = $this->actingAs($user)->put(route('concept.update', $concept), $payload);
    $response->assertRedirect();

    expect(Topic::where('id', $t2->id)->exists())->toBeFalse();
    // Check if the resource file was deleted from disk
    Storage::disk('public')->assertMissing($filePath);
});
