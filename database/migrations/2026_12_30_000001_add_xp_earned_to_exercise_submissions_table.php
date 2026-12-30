<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('exercise_submissions', 'xp_earned')) {
            Schema::table('exercise_submissions', function (Blueprint $table) {
                $table->unsignedInteger('xp_earned')->default(0)->after('status');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('exercise_submissions', 'xp_earned')) {
            Schema::table('exercise_submissions', function (Blueprint $table) {
                $table->dropColumn('xp_earned');
            });
        }
    }
};
