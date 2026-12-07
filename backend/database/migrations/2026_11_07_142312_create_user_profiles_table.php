
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_profiles', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->cascadeOnDelete();

            $table->enum('gender', ['male', 'female'])
                ->nullable();

            $table->date('birth_date')->nullable();

            $table->decimal('height_cm', 5, 2)
                ->nullable();

            $table->enum('activity_level', [
                'sedentary',
                'light',
                'moderate',
                'active',
                'very_active'
            ])->nullable();

            $table->enum('goal_type', [
                'lose_weight',
                'maintain_weight',
                'gain_weight'
            ])->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_profiles');
    }
};
