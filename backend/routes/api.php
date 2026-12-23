
<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FoodController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\MealLogController;
use App\Http\Controllers\Api\DailySummaryController;
use App\Http\Controllers\Api\DailyGoalController;
use App\Http\Controllers\Api\BodyMeasurementController;
use App\Http\Controllers\Api\ExerciseLogController;
use App\Http\Controllers\Api\FoodImageAnalysisController;


// ========================================
// مسیرهای عمومی
// ========================================

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);


// ========================================
// مسیرهای مربوط به غذاها
// ========================================

Route::get('/foods', [FoodController::class, 'index']);


// ========================================
// مسیرهای نیازمند احراز هویت
// ========================================

Route::middleware('auth:sanctum')->group(function () {

    // اطلاعات کاربر
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // خروج از حساب کاربری
    Route::post('/logout', [AuthController::class, 'logout']);


    // مدیریت پروفایل
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);


    // تحلیل تصویر بشقاب غذا
    Route::post('/food-image-analysis', [FoodImageAnalysisController::class, 'store']);

    // مدیریت وعده‌های غذایی
    Route::get('/meals', [MealLogController::class, 'index']);
    Route::post('/meals', [MealLogController::class, 'store']);
    Route::get('/meals/{mealLog}', [MealLogController::class, 'show']);
    Route::put('/meals/{mealLog}', [MealLogController::class, 'update']);
    Route::delete('/meals/{mealLog}', [MealLogController::class, 'destroy']);


    // خلاصه تغذیه روزانه
    Route::get('/daily-summary', [DailySummaryController::class, 'show']);


    // اهداف غذایی روزانه
    Route::get('/daily-goals', [DailyGoalController::class, 'show']);
    Route::post('/daily-goals', [DailyGoalController::class, 'store']);


    // اندازه‌گیری‌های بدن
    Route::get('/body-measurements', [BodyMeasurementController::class, 'index']);
    Route::post('/body-measurements', [BodyMeasurementController::class, 'store']);
    Route::get('/body-measurements/{id}', [BodyMeasurementController::class, 'show']);
    Route::delete('/body-measurements/{id}', [BodyMeasurementController::class, 'destroy']);

    // ثبت و مدیریت فعالیت‌های ورزشی
    Route::get('/exercise-logs', [ExerciseLogController::class, 'index']);
    Route::post('/exercise-logs', [ExerciseLogController::class, 'store']);
    Route::put('/exercise-logs/{id}', [ExerciseLogController::class, 'update']);
    Route::delete('/exercise-logs/{id}', [ExerciseLogController::class, 'destroy']);

});


// ========================================
// مسیرهای اختصاصی پنل مدیریت
// ========================================

Route::middleware(['auth:sanctum', 'admin'])
    ->prefix('admin')
    ->group(function () {

        // بررسی دسترسی مدیر
        Route::get('/check', function (Request $request) {
            return response()->json([
                'success' => true,
                'message' => 'دسترسی مدیر تأیید شد.',
                'admin' => [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    'role' => $request->user()->role,
                ],
            ]);
        });

    });
