
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('food_nutrients', function (Blueprint $table) {
            $table->id();

            $table->foreignId('food_id')
                ->unique()
                ->constrained('foods')
                ->cascadeOnDelete();

            $table->decimal('calories', 8, 2)->default(0);

            $table->decimal('protein', 8, 2)->default(0);

            $table->decimal('carbohydrates', 8, 2)->default(0);

            $table->decimal('fat', 8, 2)->default(0);

            $table->decimal('fiber', 8, 2)->default(0);

            $table->decimal('sugar', 8, 2)->default(0);

            $table->decimal('sodium', 10, 2)->default(0);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('food_nutrients');
    }
};
