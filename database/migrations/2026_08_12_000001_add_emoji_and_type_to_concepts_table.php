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
        Schema::table('concepts', function (Blueprint $table) {
            if (! Schema::hasColumn('concepts', 'emoji')) {
                $table->string('emoji', 50)->nullable()->after('description');
            }
            if (! Schema::hasColumn('concepts', 'type')) {
                $table->string('type', 30)->nullable()->after('emoji');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            if (Schema::hasColumn('concepts', 'emoji')) {
                $table->dropColumn('emoji');
            }
            if (Schema::hasColumn('concepts', 'type')) {
                $table->dropColumn('type');
            }
        });
    }
};
