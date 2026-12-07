<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MealItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'meal_log_id',
        'food_id',
        'quantity_grams',
        'calories',
        'protein',
        'carbohydrates',
        'fat',
    ];

    protected $casts = [
        'quantity_grams' => 'decimal:2',
        'calories' => 'decimal:2',
        'protein' => 'decimal:2',
        'carbohydrates' => 'decimal:2',
        'fat' => 'decimal:2',
    ];

    /**
     * A meal item belongs to one meal log.
     */
    public function mealLog(): BelongsTo
    {
        return $this->belongsTo(MealLog::class);
    }

    /**
     * A meal item belongs to one food.
     */
    public function food(): BelongsTo
    {
        return $this->belongsTo(Food::class);
    }
}
