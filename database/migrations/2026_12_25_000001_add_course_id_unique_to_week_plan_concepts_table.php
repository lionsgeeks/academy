<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('week_plan_concepts', 'course_id')) {
            Schema::table('week_plan_concepts', function (Blueprint $table) {
                $table->foreignId('course_id')
                    ->nullable()
                    ->after('week_plan_id')
                    ->constrained('courses')
                    ->cascadeOnDelete();
            });
        }

        // Backfill course_id from parent week_plans
        $rows = DB::table('week_plan_concepts')
            ->join('week_plans', 'week_plans.id', '=', 'week_plan_concepts.week_plan_id')
            ->select('week_plan_concepts.id', 'week_plans.course_id', 'week_plan_concepts.concept_id')
            ->orderBy('week_plan_concepts.id')
            ->get();

        $seenPairs = [];
        $duplicateIds = [];

        foreach ($rows as $row) {
            $pairKey = $row->course_id.':'.$row->concept_id;

            if (isset($seenPairs[$pairKey])) {
                $duplicateIds[] = $row->id;
                continue;
            }

            $seenPairs[$pairKey] = true;

            DB::table('week_plan_concepts')
                ->where('id', $row->id)
                ->update(['course_id' => $row->course_id]);
        }

        if ($duplicateIds !== []) {
            DB::table('week_plan_concepts')
                ->whereIn('id', $duplicateIds)
                ->delete();
        }

        Schema::table('week_plan_concepts', function (Blueprint $table) {
            $table->unique(['course_id', 'concept_id'], 'week_plan_concepts_course_concept_unique');
        });
    }

    public function down(): void
    {
        Schema::table('week_plan_concepts', function (Blueprint $table) {
            $table->dropUnique('week_plan_concepts_course_concept_unique');

            if (Schema::hasColumn('week_plan_concepts', 'course_id')) {
                $table->dropConstrainedForeignId('course_id');
            }
        });
    }
};
