<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MealLog;
use App\Models\Food;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;

class MealLogController extends Controller
{
    // دریافت فهرست وعده‌های غذایی کاربر
    public function index(Request $request)
    {
        $meals = $request->user()
            ->mealLogs()
            ->with('items.food.nutrients')
            ->orderByDesc('meal_date')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $meals,
        ]);
    }


    // ثبت وعده غذایی جدید
    public function store(Request $request)
    {
        $validated = $request->validate([
            'meal_type' => [
                'required',
                Rule::in([
                    'breakfast',
                    'morning_snack',
                    'lunch',
                    'afternoon_snack',
                    'dinner',
                    'other',
                ]),
            ],

            'meal_date' => ['required', 'date'],

            'notes' => ['nullable', 'string', 'max:1000'],

            'items' => ['required', 'array', 'min:1'],

            'items.*.food_id' => [
                'required',
                'integer',
                'exists:foods,id',
            ],

            'items.*.quantity_grams' => [
                'required',
                'numeric',
                'gt:0',
                'max:5000',
            ],
        ]);


        $meal = DB::transaction(function () use ($request, $validated) {

            // ایجاد وعده غذایی
            $meal = $request->user()->mealLogs()->create([
                'meal_type' => $validated['meal_type'],
                'meal_date' => $validated['meal_date'],
                'notes' => $validated['notes'] ?? null,
            ]);


            // ثبت مواد غذایی و محاسبه ارزش غذایی
            foreach ($validated['items'] as $item) {

                $food = Food::with('nutrients')
                    ->findOrFail($item['food_id']);

                if (!$food->nutrients) {
                    throw new \RuntimeException(
                        'اطلاعات ارزش غذایی این ماده غذایی ثبت نشده است.'
                    );
                }

                // محاسبه نسبت مقدار مصرف به ۱۰۰ گرم
                $ratio = $item['quantity_grams'] / 100;

                $nutrients = $food->nutrients;


                // محاسبه و ذخیره ارزش غذایی واقعی
                $meal->items()->create([
                    'food_id' => $food->id,

                    'quantity_grams' => $item['quantity_grams'],

                    'calories' => $nutrients->calories * $ratio,

                    'protein' => $nutrients->protein * $ratio,

                    'carbohydrates' => $nutrients->carbohydrates * $ratio,

                    'fat' => $nutrients->fat * $ratio,
                ]);
            }

            return $meal;
        });


        return response()->json([
            'success' => true,
            'message' => 'وعده غذایی با موفقیت ثبت شد.',
            'data' => $meal->load('items.food.nutrients'),
        ], 201);
    }


    // ویرایش وعده غذایی و اقلام آن
    public function update(Request $request, MealLog $mealLog)
    {
        abort_unless($mealLog->user_id === $request->user()->id, 404);

        $validated = $request->validate([
            'meal_type' => ['required', Rule::in(['breakfast', 'morning_snack', 'lunch', 'afternoon_snack', 'dinner', 'other'])],
            'meal_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.food_id' => ['required', 'integer', 'exists:foods,id'],
            'items.*.quantity_grams' => ['required', 'numeric', 'gt:0', 'max:5000'],
        ]);

        DB::transaction(function () use ($mealLog, $validated) {
            $mealLog->update([
                'meal_type' => $validated['meal_type'],
                'meal_date' => $validated['meal_date'],
                'notes' => $validated['notes'] ?? $mealLog->notes,
            ]);
            $mealLog->items()->delete();

            foreach ($validated['items'] as $item) {
                $food = Food::with('nutrients')->findOrFail($item['food_id']);
                if (!$food->nutrients) {
                    throw new \RuntimeException('اطلاعات ارزش غذایی این ماده غذایی ثبت نشده است.');
                }
                $ratio = $item['quantity_grams'] / 100;
                $nutrients = $food->nutrients;
                $mealLog->items()->create([
                    'food_id' => $food->id,
                    'quantity_grams' => $item['quantity_grams'],
                    'calories' => $nutrients->calories * $ratio,
                    'protein' => $nutrients->protein * $ratio,
                    'carbohydrates' => $nutrients->carbohydrates * $ratio,
                    'fat' => $nutrients->fat * $ratio,
                ]);
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'وعده غذایی با موفقیت ویرایش شد.',
            'data' => $mealLog->load('items.food.nutrients'),
        ]);
    }


    // مشاهده جزئیات یک وعده غذایی
    public function show(Request $request, MealLog $mealLog)
    {
        // بررسی مالکیت وعده غذایی
        abort_unless(
            $mealLog->user_id === $request->user()->id,
            404
        );

        return response()->json([
            'success' => true,
            'data' => $mealLog->load('items.food.nutrients'),
        ]);
    }


    // حذف وعده غذایی
    public function destroy(Request $request, MealLog $mealLog)
    {
        // بررسی مالکیت وعده غذایی
        abort_unless(
            $mealLog->user_id === $request->user()->id,
            404
        );

        $mealLog->delete();

        return response()->json([
            'success' => true,
            'message' => 'وعده غذایی با موفقیت حذف شد.',
        ]);
    }
}
