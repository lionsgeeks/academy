<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('week_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
            $table->string('title');
            $table->string('goal', 500)->nullable();
            $table->date('starts_at')->nullable();
            $table->date('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['course_id', 'is_active']);
        });

        Schema::create('week_plan_concepts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('week_plan_id')->constrained('week_plans')->cascadeOnDelete();
            $table->foreignId('concept_id')->constrained('concepts')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['week_plan_id', 'concept_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('week_plan_concepts');
        Schema::dropIfExists('week_plans');
    }
};
