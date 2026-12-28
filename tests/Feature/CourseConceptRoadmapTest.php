<?php

namespace Tests\Feature;

use App\Models\Concept;
use App\Models\Course;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CourseConceptRoadmapTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_create_concept_with_svg_icon_string(): void
    {
        $user = User::create([
            'name' => 'Coach Admin',
            'email' => 'coach@example.test',
            'password' => Hash::make('password'),
        ]);

        $role = Role::forceCreate(['role' => 'admin']);
        $user->roles()->attach($role->id);

        $course = Course::create([
            'title' => 'Test Course',
            'slug' => 'test-course',
            'created_by' => $user->id,
        ]);

        $response = $this->actingAs($user)->post(route('courses.concepts-roadmap.concepts.store', $course->id), [
            'title'       => 'Introduction to Tech Icons',
            'emoji'       => 'terminal',
            'description' => 'A test concept with terminal icon key.',
            'type'        => 'practice',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('concepts', [
            'course_id' => $course->id,
            'title'     => 'Introduction to Tech Icons',
            'emoji'     => 'terminal',
        ]);
    }
}
