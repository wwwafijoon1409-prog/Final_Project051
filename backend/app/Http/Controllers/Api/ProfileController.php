<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    /**
     * دریافت اطلاعات پروفایل کاربر
     */
    public function show(Request $request)
    {
        $profile = $request->user()->profile;

        return response()->json([
            'success' => true,
            'message' => 'اطلاعات پروفایل دریافت شد.',
            'data' => $profile,
        ]);
    }

    /**
     * ثبت یا ویرایش اطلاعات پروفایل
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'gender' => [
                'nullable',
                Rule::in(['male', 'female']),
            ],

            'birth_date' => [
                'nullable',
                'date',
                'before:today',
            ],

            'height_cm' => [
                'nullable',
                'numeric',
                'between:50,250',
            ],

            'activity_level' => [
                'nullable',
                Rule::in([
                    'sedentary',
                    'light',
                    'moderate',
                    'active',
                    'very_active',
                ]),
            ],

            'goal_type' => [
                'nullable',
                Rule::in([
                    'lose_weight',
                    'maintain_weight',
                    'gain_weight',
                ]),
            ],
        ]);

        $profile = $request->user()->profile()->updateOrCreate(
            [
                'user_id' => $request->user()->id,
            ],
            $validated
        );

        return response()->json([
            'success' => true,
            'message' => 'پروفایل با موفقیت ذخیره شد.',
            'data' => $profile,
        ]);
    }
}
