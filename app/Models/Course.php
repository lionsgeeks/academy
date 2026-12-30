<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['created_by', 'title', 'slug', 'description', 'thumbnail_url', 'content_types', 'status', 'estimated_duration_days'])]
class Course extends Model
{
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function concepts(): HasMany
    {
        return $this->hasMany(Concept::class);
    }

    public function weekPlans(): HasMany
    {
        return $this->hasMany(WeekPlan::class);
    }

    public function activeWeekPlan(): HasOne
    {
        return $this->hasOne(WeekPlan::class)->where('is_active', true)->latestOfMany('id');
    }

    public function topics(): HasManyThrough
    {
        return $this->hasManyThrough(Topic::class, Concept::class);
    }

    public function coursePromotions(): HasMany
    {
        return $this->hasMany(CoursePromotion::class);
    }

    public function enrollments(): HasManyThrough
    {
        return $this->hasManyThrough(CourseEnrollment::class, CoursePromotion::class);
    }

    public function promotions(): BelongsToMany
    {
        return $this->belongsToMany(Promotion::class, 'course_promotions')
            ->withPivot(['status', 'starts_at', 'ends_at'])
            ->withTimestamps();
    }

    public function publishablePromotions(): BelongsToMany
    {
        return $this->promotions()
            ->where('promotions.status', 'active')
            ->wherePivot('status', 'active');
    }

    protected function casts(): array
    {
        return [
            'content_types' => 'array',
        ];
    }
}
