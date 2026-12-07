
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_goals', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->decimal('target_calories', 10, 2);

            $table->decimal('target_protein', 8, 2)->default(0);

            $table->decimal('target_carbohydrates', 8, 2)->default(0);

            $table->decimal('target_fat', 8, 2)->default(0);

            $table->date('start_date');

            $table->date('end_date')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'start_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_goals');
    }
};
