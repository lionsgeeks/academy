<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['course_id', 'title', 'icon', 'emoji', 'description', 'type', 'order_index', 'is_unlocked', 'is_released', 'required_xp'])]
class Concept extends Model
{
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function topics(): HasMany
    {
        return $this->hasMany(Topic::class);
    }

    public function quizzes(): HasMany
    {
        return $this->hasMany(Quiz::class);
    }

    public function weekPlans(): BelongsToMany
    {
        return $this->belongsToMany(WeekPlan::class, 'week_plan_concepts')
            ->withTimestamps();
    }

    protected function casts(): array
    {
        return [
            'is_unlocked' => 'boolean',
            'is_released' => 'boolean',
            'required_xp' => 'integer',
        ];
    }
}
