<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Food;
use App\Models\FoodNutrient;
use App\Models\FoodCategory;

class FoodSeeder extends Seeder
{
    public function run(): void
    {
        $foods = [
            // غلات و نان
            [
                'name' => 'برنج سفید پخته',
                'slug' => 'cooked-white-rice',
                'category' => 'grains',
                'calories' => 130,
                'protein' => 2.69,
                'carbohydrates' => 28.17,
                'fat' => 0.28,
                'fiber' => 0.4,
                'sugar' => 0.05,
                'sodium' => 1,
            ],
            [
                'name' => 'جو دوسر خشک',
                'slug' => 'dry-oats',
                'category' => 'grains',
                'calories' => 389,
                'protein' => 16.89,
                'carbohydrates' => 66.27,
                'fat' => 6.90,
                'fiber' => 10.6,
                'sugar' => 0.99,
                'sodium' => 2,
            ],
            [
                'name' => 'نان سبوس‌دار',
                'slug' => 'whole-wheat-bread',
                'category' => 'grains',
                'calories' => 247,
                'protein' => 13,
                'carbohydrates' => 41,
                'fat' => 4.2,
                'fiber' => 7,
                'sugar' => 6,
                'sodium' => 400,
            ],

            // میوه‌ها
            [
                'name' => 'سیب',
                'slug' => 'apple',
                'category' => 'fruits',
                'calories' => 52,
                'protein' => 0.26,
                'carbohydrates' => 13.81,
                'fat' => 0.17,
                'fiber' => 2.4,
                'sugar' => 10.39,
                'sodium' => 1,
            ],
            [
                'name' => 'موز',
                'slug' => 'banana',
                'category' => 'fruits',
                'calories' => 89,
                'protein' => 1.09,
                'carbohydrates' => 22.84,
                'fat' => 0.33,
                'fiber' => 2.6,
                'sugar' => 12.23,
                'sodium' => 1,
            ],
            [
                'name' => 'پرتقال',
                'slug' => 'orange',
                'category' => 'fruits',
                'calories' => 47,
                'protein' => 0.94,
                'carbohydrates' => 11.75,
                'fat' => 0.12,
                'fiber' => 2.4,
                'sugar' => 9.35,
                'sodium' => 0,
            ],

            // سبزیجات
            [
                'name' => 'گوجه‌فرنگی',
                'slug' => 'tomato',
                'category' => 'vegetables',
                'calories' => 18,
                'protein' => 0.88,
                'carbohydrates' => 3.89,
                'fat' => 0.2,
                'fiber' => 1.2,
                'sugar' => 2.63,
                'sodium' => 5,
            ],
            [
                'name' => 'خیار',
                'slug' => 'cucumber',
                'category' => 'vegetables',
                'calories' => 15,
                'protein' => 0.65,
                'carbohydrates' => 3.63,
                'fat' => 0.11,
                'fiber' => 0.5,
                'sugar' => 1.67,
                'sodium' => 2,
            ],
            [
                'name' => 'سیب‌زمینی آب‌پز',
                'slug' => 'boiled-potato',
                'category' => 'vegetables',
                'calories' => 87,
                'protein' => 1.87,
                'carbohydrates' => 20.13,
                'fat' => 0.1,
                'fiber' => 1.8,
                'sugar' => 0.91,
                'sodium' => 4,
            ],

            // گوشت و مرغ
            [
                'name' => 'سینه مرغ پخته',
                'slug' => 'cooked-chicken-breast',
                'category' => 'meat-poultry',
                'calories' => 165,
                'protein' => 31.02,
                'carbohydrates' => 0,
                'fat' => 3.57,
                'fiber' => 0,
                'sugar' => 0,
                'sodium' => 74,
            ],

            // ماهی
            [
                'name' => 'ماهی سالمون پخته',
                'slug' => 'cooked-salmon',
                'category' => 'seafood',
                'calories' => 206,
                'protein' => 22.1,
                'carbohydrates' => 0,
                'fat' => 12.35,
                'fiber' => 0,
                'sugar' => 0,
                'sodium' => 61,
            ],

            // لبنیات
            [
                'name' => 'شیر کامل',
                'slug' => 'whole-milk',
                'category' => 'dairy',
                'calories' => 61,
                'protein' => 3.15,
                'carbohydrates' => 4.8,
                'fat' => 3.25,
                'fiber' => 0,
                'sugar' => 5.05,
                'sodium' => 43,
            ],
            [
                'name' => 'ماست ساده',
                'slug' => 'plain-yogurt',
                'category' => 'dairy',
                'calories' => 61,
                'protein' => 3.47,
                'carbohydrates' => 4.66,
                'fat' => 3.25,
                'fiber' => 0,
                'sugar' => 4.66,
                'sodium' => 46,
            ],

            // حبوبات
            [
                'name' => 'عدس پخته',
                'slug' => 'cooked-lentils',
                'category' => 'legumes',
                'calories' => 116,
                'protein' => 9.02,
                'carbohydrates' => 20.13,
                'fat' => 0.38,
                'fiber' => 7.9,
                'sugar' => 1.8,
                'sodium' => 2,
            ],
            [
                'name' => 'نخود پخته',
                'slug' => 'cooked-chickpeas',
                'category' => 'legumes',
                'calories' => 164,
                'protein' => 8.86,
                'carbohydrates' => 27.42,
                'fat' => 2.59,
                'fiber' => 7.6,
                'sugar' => 4.8,
                'sodium' => 7,
            ],

            // آجیل
            [
                'name' => 'بادام',
                'slug' => 'almond',
                'category' => 'nuts-seeds',
                'calories' => 579,
                'protein' => 21.15,
                'carbohydrates' => 21.55,
                'fat' => 49.93,
                'fiber' => 12.5,
                'sugar' => 4.35,
                'sodium' => 1,
            ],

            // تخم‌مرغ
            [
                'name' => 'تخم‌مرغ آب‌پز',
                'slug' => 'boiled-egg',
                'category' => 'eggs',
                'calories' => 155,
                'protein' => 12.58,
                'carbohydrates' => 1.12,
                'fat' => 10.61,
                'fiber' => 0,
                'sugar' => 1.12,
                'sodium' => 124,
            ],
        ];

        foreach ($foods as $item) {
            $category = FoodCategory::where(
                'slug',
                $item['category']
            )->firstOrFail();

            $food = Food::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'category_id' => $category->id,
                    'name' => $item['name'],
                    'is_active' => true,
                ]
            );

            FoodNutrient::updateOrCreate(
                ['food_id' => $food->id],
                [
                    'calories' => $item['calories'],
                    'protein' => $item['protein'],
                    'carbohydrates' => $item['carbohydrates'],
                    'fat' => $item['fat'],
                    'fiber' => $item['fiber'],
                    'sugar' => $item['sugar'],
                    'sodium' => $item['sodium'],
                ]
            );
        }
    }
}
