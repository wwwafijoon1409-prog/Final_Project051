
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meal_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('meal_log_id')
                ->constrained('meal_logs')
                ->cascadeOnDelete();

            $table->foreignId('food_id')
                ->constrained('foods')
                ->restrictOnDelete();

            $table->decimal('quantity_grams', 8, 2);

            // Nutritional values calculated at the time of consumption
            $table->decimal('calories', 10, 2)->default(0);
            $table->decimal('protein', 10, 2)->default(0);
            $table->decimal('carbohydrates', 10, 2)->default(0);
            $table->decimal('fat', 10, 2)->default(0);

            $table->timestamps();

            $table->index('meal_log_id');
            $table->index('food_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meal_items');
    }
};
