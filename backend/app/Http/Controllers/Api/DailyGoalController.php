<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DailyGoalController extends Controller
{
    /**
     * Get the active daily goal for the authenticated user.
     */
    public function show(Request $request)
    {
        $validated = $request->validate([
            'date' => ['nullable', 'date'],
        ]);

        $date = isset($validated['date'])
            ? Carbon::parse($validated['date'])->toDateString()
            : now()->toDateString();

        $goal = $request->user()
            ->dailyGoals()
            ->whereDate('start_date', '<=', $date)
            ->where(function ($query) use ($date) {
                $query->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $date);
            })
            ->orderByDesc('start_date')
            ->first();

        return response()->json([
            'success' => true,
            'data' => $goal,
        ]);
    }

    /**
     * Create a daily nutrition goal.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'target_calories' => ['required', 'numeric', 'min:1'],
            'target_protein' => ['required', 'numeric', 'min:0'],
            'target_carbohydrates' => ['required', 'numeric', 'min:0'],
            'target_fat' => ['required', 'numeric', 'min:0'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $goal = $request->user()
            ->dailyGoals()
            ->create($validated);

        return response()->json([
            'success' => true,
            'message' => 'هدف غذایی روزانه با موفقیت ثبت شد.',
            'data' => $goal,
        ], 201);
    }
}
