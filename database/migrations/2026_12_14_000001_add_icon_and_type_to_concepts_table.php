<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            if (! Schema::hasColumn('concepts', 'icon')) {
                $table->string('icon', 50)->nullable()->after('title');
            }

            if (! Schema::hasColumn('concepts', 'type')) {
                $table->string('type', 30)->nullable()->after('description');
            }
        });
    }

    public function down(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            if (Schema::hasColumn('concepts', 'icon')) {
                $table->dropColumn('icon');
            }

            if (Schema::hasColumn('concepts', 'type')) {
                $table->dropColumn('type');
            }
        });
    }
};
