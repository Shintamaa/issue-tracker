<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'avatar',
        'project_key',
        'category',
        'default_sprint_duration',
        'default_issue_assignee_role',
        'default_board_view',
        'date_format',
        'timezone',
        'is_archived',
        'created_by',
    ];

    // Relasi ke User lewat tabel pivot project_members
    public function users()
    {
        return $this->belongsToMany(User::class, 'project_members')
            ->withPivot('role', 'added_by', 'joined_at');
    }

    public function issues()
    {
        return $this->hasMany(Issue::class);
    }
}
