<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Issue extends Model
{
    use HasFactory;

    // Nama kolom mengikuti tabel issues di Supabase (lihat ERD)
    protected $fillable = [
        'project_id',
        'sprint_id',
        'title',
        'description',
        'type',
        'status',
        'priority',
        'points',
        'labels',
        'assignee_id',
        'created_by',
    ];

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function sprint()
    {
        return $this->belongsTo(Sprint::class);
    }

    public function comments()
    {
        return $this->hasMany(Comment::class);
    }

    // User yang ditugaskan (kolom assignee_id)
    public function assignee()
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    // User yang membuat issue (kolom created_by)
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
