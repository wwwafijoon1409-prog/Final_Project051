<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExerciseLog;
use Illuminate\Http\Request;

class ExerciseLogController extends Controller
{
    public function index(Request $request)
    {
        $logs = $request->user()->exerciseLogs()
            ->orderByDesc('performed_at')
            ->limit(100)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $logs,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'activity_name' => 'required|string|max:120',
            'duration_minutes' => 'required|integer|min:1|max:1440',
            'calories_burned' => 'nullable|integer|min:0|max:5000',
            'performed_at' => 'required|date',
            'notes' => 'nullable|string|max:2000',
        ]);

        $log = $request->user()->exerciseLogs()->create($validated);

        return response()->json([
            'success' => true,
            'message' => 'فعالیت ورزشی ثبت شد.',
            'data' => $log,
        ], 201);
    }

    public function update(Request $request, int $id)
    {
        $validated = $request->validate([
            'activity_name' => 'required|string|max:120',
            'duration_minutes' => 'required|integer|min:1|max:1440',
            'calories_burned' => 'nullable|integer|min:0|max:5000',
            'performed_at' => 'required|date',
            'notes' => 'nullable|string|max:2000',
        ]);

        $log = $request->user()->exerciseLogs()->findOrFail($id);
        $log->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'فعالیت ورزشی ویرایش شد.',
            'data' => $log->refresh(),
        ]);
    }

    public function destroy(Request $request, int $id)
    {
        $log = $request->user()->exerciseLogs()->findOrFail($id);
        $log->delete();

        return response()->json([
            'success' => true,
            'message' => 'فعالیت ورزشی حذف شد.',
        ]);
    }
}
