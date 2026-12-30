<?php

namespace App\Services\Exercises;

use App\Models\ExerciseAttempt;
use App\Models\ExerciseSubmission;
use Illuminate\Support\Facades\DB;

class ExerciseAttemptSubmissionSyncService
{
    /**
     * Idempotently synchronize a completed ExerciseAttempt into ExerciseSubmission.
     */
    public function sync(ExerciseAttempt $attempt): ?ExerciseSubmission
    {
        return DB::transaction(function () use ($attempt): ?ExerciseSubmission {
            $attempt->loadMissing('exercise');
            $exercise = $attempt->exercise;

            if (! $exercise) {
                return null;
            }

            $submission = ExerciseSubmission::query()
                ->where('student_id', $attempt->user_id)
                ->where('exercise_id', $attempt->exercise_id)
                ->lockForUpdate()
                ->first();

            if ($attempt->status !== 'completed' || $attempt->passed !== true) {
                return $submission;
            }

            $xpReward = max(0, (int) ($exercise->xp_reward ?? 0));
            $codeText = $attempt->source_type === 'browser_code' && is_array($attempt->source_code)
                ? json_encode($attempt->source_code, JSON_UNESCAPED_SLASHES)
                : $submission?->code_text;
            $submissionUrl = $attempt->source_type === 'github_repository'
                ? ($attempt->repository_url ?? $submission?->submission_url)
                : $submission?->submission_url;
            $feedback = json_encode([
                'attempt_id' => $attempt->id,
                'attempt_number' => $attempt->attempt_number,
                'source_type' => $attempt->source_type,
                'score' => $attempt->score,
                'passed' => true,
                'feedback' => $attempt->feedback,
            ], JSON_UNESCAPED_SLASHES);

            if (! $submission) {
                return ExerciseSubmission::query()->create([
                    'student_id' => $attempt->user_id,
                    'exercise_id' => $attempt->exercise_id,
                    'code_text' => $codeText,
                    'submission_url' => $submissionUrl,
                    'status' => 'approved',
                    'xp_earned' => $xpReward,
                    'feedback' => $feedback,
                    'submitted_at' => $attempt->submitted_at ?? now(),
                    'reviewed_at' => $attempt->completed_at ?? now(),
                ]);
            }

            $alreadyRewarded = $submission->status === 'approved'
                && (int) $submission->xp_earned > 0;

            $submission->forceFill([
                'code_text' => $codeText,
                'submission_url' => $submissionUrl,
                'status' => 'approved',
                'xp_earned' => $alreadyRewarded
                    ? (int) $submission->xp_earned
                    : $xpReward,
                'feedback' => $feedback,
                'submitted_at' => $attempt->submitted_at ?? $submission->submitted_at ?? now(),
                'reviewed_at' => $alreadyRewarded
                    ? ($submission->reviewed_at ?? $attempt->completed_at ?? now())
                    : ($attempt->completed_at ?? now()),
            ])->save();

            return $submission->fresh();
        });
    }
}
