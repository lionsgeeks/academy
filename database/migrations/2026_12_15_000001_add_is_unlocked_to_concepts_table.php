<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            if (! Schema::hasColumn('concepts', 'is_unlocked')) {
                $table->boolean('is_unlocked')->default(false)->after('order_index');
            }
        });
    }

    public function down(): void
    {
        Schema::table('concepts', function (Blueprint $table) {
            if (Schema::hasColumn('concepts', 'is_unlocked')) {
                $table->dropColumn('is_unlocked');
            }
        });
    }
};
