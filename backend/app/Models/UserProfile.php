<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'gender',
        'birth_date',
        'height_cm',
        'activity_level',
        'goal_type',
    ];

    protected $casts = [
        'birth_date' => 'date',
        'height_cm' => 'decimal:2',
    ];

    /**
     * هر پروفایل متعلق به یک کاربر است.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
