<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DailySummaryController extends Controller
{
    /**
     * Get daily nutrition summary for authenticated user.
     */
    public function show(Request $request)
    {
        $validated = $request->validate([
            'date' => ['nullable', 'date'],
        ]);

        $date = isset($validated['date'])
            ? Carbon::parse($validated['date'])->toDateString()
            : now()->toDateString();

        // Get user's meals for the selected date
        $meals = $request->user()
            ->mealLogs()
            ->whereDate('meal_date', $date)
            ->with('items')
            ->get();

        // Calculate consumed nutrients
        $consumed = [
            'calories' => 0,
            'protein' => 0,
            'carbohydrates' => 0,
            'fat' => 0,
        ];

        foreach ($meals as $meal) {
            foreach ($meal->items as $item) {
                $consumed['calories'] += (float) $item->calories;
                $consumed['protein'] += (float) $item->protein;
                $consumed['carbohydrates'] += (float) $item->carbohydrates;
                $consumed['fat'] += (float) $item->fat;
            }
        }

        // Find active daily goal for selected date
        $goal = $request->user()
            ->dailyGoals()
            ->whereDate('start_date', '<=', $date)
            ->where(function ($query) use ($date) {
                $query->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $date);
            })
            ->orderByDesc('start_date')
            ->first();

        // Calculate remaining nutrients
        $targets = null;
        $remaining = null;

        if ($goal) {
            $targets = [
                'calories' => (float) $goal->target_calories,
                'protein' => (float) $goal->target_protein,
                'carbohydrates' => (float) $goal->target_carbohydrates,
                'fat' => (float) $goal->target_fat,
            ];

            $remaining = [
                'calories' => round(
                    $targets['calories'] - $consumed['calories'], 2
                ),
                'protein' => round(
                    $targets['protein'] - $consumed['protein'], 2
                ),
                'carbohydrates' => round(
                    $targets['carbohydrates'] - $consumed['carbohydrates'], 2
                ),
                'fat' => round(
                    $targets['fat'] - $consumed['fat'], 2
                ),
            ];
        }

        // Return daily summary
        return response()->json([
            'success' => true,
            'data' => [
                'date' => $date,
                'meal_count' => $meals->count(),
                'consumed' => [
                    'calories' => round($consumed['calories'], 2),
                    'protein' => round($consumed['protein'], 2),
                    'carbohydrates' => round($consumed['carbohydrates'], 2),
                    'fat' => round($consumed['fat'], 2),
                ],
                'targets' => $targets,
                'remaining' => $remaining,
            ],
        ]);
    }
}
