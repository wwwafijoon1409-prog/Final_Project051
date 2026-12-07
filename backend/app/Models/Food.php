<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Food extends Model
{
    
    use HasFactory;
    protected $table = 'foods';
    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'image_path',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * A food belongs to one category.
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(FoodCategory::class, 'category_id');
    }

    /**
     * A food has one nutrient record.
     */
    public function nutrients(): HasOne
    {
        return $this->hasOne(FoodNutrient::class);
    }

    /**
     * A food can appear in multiple meal items.
     */
    public function mealItems(): HasMany
    {
        return $this->hasMany(MealItem::class);
    }
}
