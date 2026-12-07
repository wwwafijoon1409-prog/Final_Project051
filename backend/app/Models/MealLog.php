<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MealLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'meal_type',
        'meal_date',
        'notes',
    ];

    protected $casts = [
        'meal_date' => 'date',
    ];

    /**
     * A meal log belongs to one user.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * A meal log contains multiple meal items.
     */
    public function items(): HasMany
    {
        return $this->hasMany(MealItem::class);
    }
}
