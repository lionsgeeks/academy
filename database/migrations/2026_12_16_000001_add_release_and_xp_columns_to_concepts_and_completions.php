<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            if (! Schema::hasColumn('concepts', 'is_released')) {
                $table->boolean('is_released')->default(false)->after('is_unlocked');
            }

            if (! Schema::hasColumn('concepts', 'required_xp')) {
                $table->unsignedInteger('required_xp')->default(0)->after('is_released');
            }
        });

        // Release the first concept per course (and any already-unlocked concepts)
        // so existing courses remain accessible on day one.
        $firstConceptIds = DB::table('concepts')
            ->selectRaw('MIN(id) as id')
            ->groupBy('course_id')
            ->pluck('id');

        DB::table('concepts')
            ->where(function ($query) use ($firstConceptIds) {
                $query->where('order_index', 0)
                    ->orWhere('is_unlocked', true);

                if ($firstConceptIds->isNotEmpty()) {
                    $query->orWhereIn('id', $firstConceptIds);
                }
            })
            ->update(['is_released' => true]);

        Schema::table('lesson_completions', function (Blueprint $table) {
            if (! Schema::hasColumn('lesson_completions', 'xp_earned')) {
                $table->unsignedInteger('xp_earned')->default(0)->after('completed_at');
            }
        });

        Schema::table('quiz_attempts', function (Blueprint $table) {
            if (! Schema::hasColumn('quiz_attempts', 'xp_earned')) {
                $table->unsignedInteger('xp_earned')->default(0)->after('passed');
            }
        });

        Schema::table('exercise_submissions', function (Blueprint $table) {
            if (! Schema::hasColumn('exercise_submissions', 'xp_earned')) {
                $table->unsignedInteger('xp_earned')->default(0)->after('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            $cols = array_values(array_filter([
                Schema::hasColumn('concepts', 'is_released') ? 'is_released' : null,
                Schema::hasColumn('concepts', 'required_xp') ? 'required_xp' : null,
            ]));

            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('lesson_completions', function (Blueprint $table) {
            if (Schema::hasColumn('lesson_completions', 'xp_earned')) {
                $table->dropColumn('xp_earned');
            }
        });

        Schema::table('quiz_attempts', function (Blueprint $table) {
            if (Schema::hasColumn('quiz_attempts', 'xp_earned')) {
                $table->dropColumn('xp_earned');
            }
        });

        Schema::table('exercise_submissions', function (Blueprint $table) {
            if (Schema::hasColumn('exercise_submissions', 'xp_earned')) {
                $table->dropColumn('xp_earned');
            }
        });
    }
};
