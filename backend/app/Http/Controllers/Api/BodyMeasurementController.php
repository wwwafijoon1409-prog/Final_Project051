<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BodyMeasurement;
use Illuminate\Http\Request;

class BodyMeasurementController extends Controller
{
    /**
     * نمایش تاریخچه اندازه‌گیری‌های کاربر
     */
    public function index(Request $request)
    {
        $measurements = BodyMeasurement::where('user_id', $request->user()->id)
            ->orderBy('measured_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $measurements,
        ]);
    }

    /**
     * ثبت اندازه‌گیری جدید
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'weight_kg' => 'required|numeric|min:1|max:500',
            'body_fat_percentage' => 'nullable|numeric|min:0|max:100',
            'measured_at' => 'required|date',
            'notes' => 'nullable|string|max:2000',
        ]);

        $measurement = BodyMeasurement::create([
            'user_id' => $request->user()->id,
            'weight_kg' => $validated['weight_kg'],
            'body_fat_percentage' => $validated['body_fat_percentage'] ?? null,
            'measured_at' => $validated['measured_at'],
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'اندازه‌گیری وزن با موفقیت ثبت شد.',
            'data' => $measurement,
        ], 201);
    }

    /**
     * نمایش یک اندازه‌گیری مشخص
     */
    public function show(Request $request, $id)
    {
        $measurement = BodyMeasurement::where('user_id', $request->user()->id)
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $measurement,
        ]);
    }

    /**
     * حذف یک اندازه‌گیری
     */
    public function destroy(Request $request, $id)
    {
        $measurement = BodyMeasurement::where('user_id', $request->user()->id)
            ->findOrFail($id);

        $measurement->delete();

        return response()->json([
            'success' => true,
            'message' => 'اندازه‌گیری با موفقیت حذف شد.',
        ]);
    }
}
