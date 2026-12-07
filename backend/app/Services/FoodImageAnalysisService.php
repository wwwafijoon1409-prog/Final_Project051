<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FoodImageAnalysisService
{
    public function analyze(string $imagePath, string $mimeType): array
    {
        $apiKey = config('services.gemini.api_key');
        $model = config('services.gemini.model');

        if (!$apiKey) {
            throw new \RuntimeException(
                'Gemini API key is not configured.'
            );
        }

        if (!file_exists($imagePath)) {
            throw new \RuntimeException(
                'Image file not found.'
            );
        }

        $imageBase64 = base64_encode(
            file_get_contents($imagePath)
        );

        $prompt = <<<'PROMPT'
Analyze the food image for a dietary tracking application.

Identify the visible food items and estimate the serving size.

Return ONLY valid JSON with this structure:

{
    "food_name": "Name of food in Persian",
    "estimated_weight_grams": 0,
    "calories": 0,
    "protein": 0,
    "carbohydrates": 0,
    "fat": 0,
    "confidence": "medium",
    "description": "Brief explanation in Persian"
}

Rules:
- Nutritional values must be estimates for the visible portion.
- Calories must be in kcal.
- Protein, carbohydrates and fat must be in grams.
- estimated_weight_grams must be in grams.
- Do not invent ingredients that cannot reasonably be identified.
- If the image is not food, indicate that in the food_name field.
- confidence must be high, medium, or low.
- Return JSON only, without Markdown.
PROMPT;

        $response = Http::timeout(90)
            ->post(
                "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}",
                [
                    'contents' => [
                        [
                            'parts' => [
                                [
                                    'text' => $prompt
                                ],
                                [
                                    'inline_data' => [
                                        'mime_type' => $mimeType,
                                        'data' => $imageBase64
                                    ]
                                ]
                            ]
                        ]
                    ],
                    'generationConfig' => [
                        'temperature' => 0.2,
                        'responseMimeType' => 'application/json'
                    ]
                ]
            );

        if ($response->failed()) {
            Log::error('Gemini food image analysis failed', [
                'status' => $response->status(),
                'response' => $response->body()
            ]);

            throw new \RuntimeException(
                'Food image analysis request failed.'
            );
        }

        $responseData = $response->json();

        $text = $responseData['candidates'][0]['content']['parts'][0]['text']
            ?? null;

        if (!$text) {
            throw new \RuntimeException(
                'No analysis result was returned.'
            );
        }

        $result = json_decode($text, true);

        if (!is_array($result)) {
            throw new \RuntimeException(
                'Invalid JSON returned by AI.'
            );
        }

        return $result;
    }
}