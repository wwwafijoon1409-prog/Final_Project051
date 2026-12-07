<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\FoodCategory;

class FoodCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name' => 'غلات و نان',
                'slug' => 'grains',
                'description' => 'انواع غلات، برنج، جو، گندم و نان',
            ],
            [
                'name' => 'میوه‌ها',
                'slug' => 'fruits',
                'description' => 'انواع میوه‌های تازه و خشک',
            ],
            [
                'name' => 'سبزیجات',
                'slug' => 'vegetables',
                'description' => 'انواع سبزیجات و صیفی‌جات',
            ],
            [
                'name' => 'گوشت و مرغ',
                'slug' => 'meat-poultry',
                'description' => 'انواع گوشت قرمز و گوشت سفید',
            ],
            [
                'name' => 'ماهی و غذاهای دریایی',
                'slug' => 'seafood',
                'description' => 'انواع ماهی و محصولات دریایی',
            ],
            [
                'name' => 'لبنیات',
                'slug' => 'dairy',
                'description' => 'شیر، ماست، پنیر و سایر فرآورده‌های لبنی',
            ],
            [
                'name' => 'حبوبات',
                'slug' => 'legumes',
                'description' => 'عدس، لوبیا، نخود و سایر حبوبات',
            ],
            [
                'name' => 'آجیل و دانه‌ها',
                'slug' => 'nuts-seeds',
                'description' => 'انواع مغزها و دانه‌های خوراکی',
            ],
            [
                'name' => 'تخم‌مرغ',
                'slug' => 'eggs',
                'description' => 'انواع تخم‌مرغ و فرآورده‌های آن',
            ],
            [
                'name' => 'نوشیدنی‌ها',
                'slug' => 'beverages',
                'description' => 'انواع نوشیدنی‌های سرد و گرم',
            ],
            [
                'name' => 'روغن‌ها و چربی‌ها',
                'slug' => 'oils-fats',
                'description' => 'انواع روغن و چربی‌های خوراکی',
            ],
            [
                'name' => 'تنقلات و شیرینی‌ها',
                'slug' => 'snacks-sweets',
                'description' => 'انواع تنقلات، شکلات و شیرینی',
            ],
        ];

        foreach ($categories as $category) {
            FoodCategory::updateOrCreate(
                ['slug' => $category['slug']],
                $category
            );
        }
    }
}
