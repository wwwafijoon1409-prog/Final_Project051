<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BodyMeasurement extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'weight_kg',
        'body_fat_percentage',
        'measured_at',
        'notes',
    ];

    protected $casts = [
        'weight_kg' => 'decimal:2',
        'body_fat_percentage' => 'decimal:2',
        'measured_at' => 'datetime',
    ];

    /**
     * A body measurement belongs to one user.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
