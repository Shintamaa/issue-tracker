<?php

namespace App\Http\Controllers;

use App\Models\ProjectMember;
use Illuminate\Http\Request;

abstract class Controller
{
    // Mengambil data keanggotaan user yang sedang login pada sebuah project.
    // Mengembalikan null jika user bukan anggota project tersebut.
    protected function membership(Request $request, int $projectId): ?ProjectMember
    {
        return ProjectMember::where('project_id', $projectId)
            ->where('user_id', $request->user()->id)
            ->first();
    }
}
