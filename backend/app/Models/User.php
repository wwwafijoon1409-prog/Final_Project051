<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    /**
     * User profile relationship
     */
    public function profile()
    {
        return $this->hasOne(UserProfile::class);
    }

    /**
     * User meal logs relationship
     */
    public function mealLogs()
    {
        return $this->hasMany(MealLog::class);
    }

    /**
     * User daily goals relationship
     */
    public function dailyGoals()
    {
        return $this->hasMany(DailyGoal::class);
    }

    /**
     * User body measurements relationship
     */
    public function bodyMeasurements()
    {
        return $this->hasMany(BodyMeasurement::class);
    }

    /**
     * User exercise logs relationship
     */
    public function exerciseLogs()
    {
        return $this->hasMany(ExerciseLog::class);
    }
}
