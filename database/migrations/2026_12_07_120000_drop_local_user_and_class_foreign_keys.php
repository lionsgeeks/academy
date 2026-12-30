<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Academy rows keep their id values. These foreign keys pointed at local
     * copies of central people and classes, which SQLite cannot enforce
     * across two database files.
     *
     * @var array<string, list<string>>
     */
    private array $centralReferences = [
        'passkeys' => ['user_id'],
        'courses' => ['created_by'],
        'classroom_sessions' => ['host_id'],
        'classroom_participants' => ['user_id'],
        'classroom_messages' => ['sender_id'],
        'classroom_resources' => ['uploaded_by'],
        'classroom_attendance' => ['user_id'],
        'user_roles' => ['user_id'],
        'user_classes' => ['user_id', 'classes_id'],
        'socials' => ['user_id'],
        'waka_times' => ['user_id'],
        'lesson_completions' => ['student_id'],
        'exercise_submissions' => ['student_id'],
        'quiz_attempts' => ['student_id'],
        'course_enrollments' => ['student_id'],
        'promotion_students' => ['student_id'],
        'quiz_questions' => ['reviewed_by'],
        'classroom_recordings' => ['created_by', 'class_id'],
        'classroom_recording_progresses' => ['user_id'],
        'user_badges' => ['user_id'],
        'exercise_attempts' => ['user_id'],
        'exercise_classes' => ['classes_id'],
        'lesson_notes' => ['user_id'],
    ];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlite') {
            foreach ($this->centralReferences as $table => $columns) {
                if (! Schema::hasTable($table)) {
                    continue;
                }

                $foreignKeys = collect(Schema::getForeignKeys($table))
                    ->filter(fn (array $key): bool => count($key['columns']) === 1
                        && in_array($key['columns'][0], $columns, true))
                    ->pluck('name');

                Schema::table($table, function ($blueprint) use ($foreignKeys): void {
                    $foreignKeys->each(fn (string $name) => $blueprint->dropForeign($name));
                });
            }

            return;
        }

        DB::statement('PRAGMA foreign_keys = OFF');

        foreach ($this->centralReferences as $table => $columns) {
            $this->dropSqliteForeignKeys($table, $columns);
        }

        DB::statement('PRAGMA foreign_keys = ON');
    }

    public function down(): void
    {
        // The local user and class tables are no longer the source of these ids.
    }

    /**
     * @param  list<string>  $columns
     */
    private function dropSqliteForeignKeys(string $table, array $columns): void
    {
        $create = DB::table('sqlite_master')
            ->where('type', 'table')
            ->where('name', $table)
            ->value('sql');

        if (! is_string($create) || $create === '') {
            return;
        }

        $updated = $create;

        foreach ($columns as $column) {
            $updated = preg_replace(
                '/,?\s*foreign\s+key\s*\(\s*["`\']?'.preg_quote($column, '/').'["`\']?\s*\)\s*references\s+["`\']?\w+["`\']?\s*\(\s*["`\']?\w+["`\']?\s*\)(?:\s+on\s+delete\s+(?:set\s+null|no\s+action|cascade|restrict))?(?:\s+on\s+update\s+(?:set\s+null|no\s+action|cascade|restrict))?/i',
                '',
                $updated,
            ) ?? $updated;
        }

        if ($updated === $create) {
            return;
        }

        $updated = preg_replace('/,\s*\)/', ')', $updated) ?? $updated;

        $indexes = DB::table('sqlite_master')
            ->where('type', 'index')
            ->where('tbl_name', $table)
            ->whereNotNull('sql')
            ->pluck('sql');

        $temporary = $table.'_central_fk';
        $updated = preg_replace(
            '/^create\s+table\s+(["`\']?)'.preg_quote($table, '/').'\1/i',
            'CREATE TABLE "'.$temporary.'"',
            $updated,
        );

        DB::statement($updated);
        DB::statement('INSERT INTO "'.$temporary.'" SELECT * FROM "'.$table.'"');
        DB::statement('DROP TABLE "'.$table.'"');
        DB::statement('ALTER TABLE "'.$temporary.'" RENAME TO "'.$table.'"');

        foreach ($indexes as $sql) {
            if (is_string($sql) && $sql !== '') {
                DB::statement($sql);
            }
        }
    }
};
