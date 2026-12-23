<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\FoodImageAnalysisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class FoodImageAnalysisController extends Controller
{
    public function __construct(private readonly FoodImageAnalysisService $analysisService)
    {
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);

        if (!config('services.gemini.api_key')) {
            return response()->json([
                'success' => false,
                'message' => 'سرویس تحلیل تصویر هنوز پیکربندی نشده است.',
            ], 503);
        }

        try {
            $image = $validated['image'];
            $analysis = $this->analysisService->analyze(
                $image->getRealPath(),
                $image->getMimeType()
            );

            return response()->json([
                'success' => true,
                'message' => 'تحلیل تصویر با موفقیت انجام شد.',
                'data' => $analysis,
            ]);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'تحلیل تصویر انجام نشد. کمی بعد دوباره تلاش کن.',
            ], 502);
        }
    }
}
