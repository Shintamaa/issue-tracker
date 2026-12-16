<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sprint extends Model
{
    // Tabel sprints hanya punya created_at
    const UPDATED_AT = null;

    protected $fillable = ['project_id', 'name', 'goal', 'start_date', 'end_date', 'status'];

    protected function casts(): array
    {
        return ['start_date' => 'date:Y-m-d', 'end_date' => 'date:Y-m-d'];
    }

    public function issues()
    {
        return $this->hasMany(Issue::class);
    }
}
