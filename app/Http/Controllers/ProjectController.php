<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProjectController extends Controller
{
    // 1. Daftar project yang diikuti user yang sedang login
    public function index(Request $request)
    {
        $projects = $request->user()->projects()->withPivot('role', 'joined_at')->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar project',
            'projects' => $projects,
        ]);
    }

    // 2. Membuat project baru. Pembuatnya otomatis menjadi project_manager.
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'project_key' => ['nullable', 'string', 'max:10', 'unique:projects,project_key'],
        ]);

        $project = DB::transaction(function () use ($request, $data) {
            $project = Project::create([
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                // Kolom project_key wajib terisi dan unik: pakai input user, atau buat otomatis dari nama
                'project_key' => isset($data['project_key'])
                    ? strtoupper($data['project_key'])
                    : $this->generateProjectKey($data['name']),
                'created_by' => $request->user()->id,
            ]);

            // Role harus salah satu: project_manager / developer / designer (CHECK di database)
            $request->user()->projects()->attach($project->id, [
                'role' => 'project_manager',
                'added_by' => $request->user()->id,
            ]);

            return $project;
        });

        return response()->json([
            'message' => 'Project berhasil dibuat!',
            'project' => $project,
        ], 201);
    }

    // 3. Detail project beserta daftar anggotanya
    public function show(Request $request, int $id)
    {
        $project = $request->user()->projects()->where('projects.id', $id)->first();

        if (! $project) {
            return response()->json(['message' => 'Project tidak ditemukan atau Anda tidak memiliki akses.'], 404);
        }

        $members = $project->users()
            ->select('users.id', 'users.name', 'users.username', 'users.email', 'project_members.role')
            ->get();

        return response()->json([
            'project' => $project,
            'members' => $members,
        ]);
    }

    // 4. Mengubah project (hanya project_manager)
    public function update(Request $request, int $id)
    {
        $project = Project::find($id);

        if (! $project) {
            return response()->json(['message' => 'Project tidak ditemukan.'], 404);
        }

        $member = $this->membership($request, $id);
        if (! $member || $member->role !== 'project_manager') {
            return response()->json(['message' => 'Hanya Project Manager yang dapat mengubah project.'], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $project->update($data);

        return response()->json([
            'message' => 'Project berhasil diperbarui!',
            'project' => $project,
        ]);
    }

    // 5. Menghapus project (hanya project_manager)
    public function destroy(Request $request, int $id)
    {
        $project = Project::find($id);

        if (! $project) {
            return response()->json(['message' => 'Project tidak ditemukan.'], 404);
        }

        $member = $this->membership($request, $id);
        if (! $member || $member->role !== 'project_manager') {
            return response()->json(['message' => 'Hanya Project Manager yang dapat menghapus project.'], 403);
        }

        $project->delete();

        return response()->json(['message' => 'Project berhasil dihapus.']);
    }

    // Membuat kode project dari inisial nama (mis. "Issue Maker" -> "IM"), dijamin unik
    private function generateProjectKey(string $name): string
    {
        $words = preg_split('/\s+/', trim($name)) ?: [];
        $base = '';
        foreach ($words as $word) {
            $base .= substr(preg_replace('/[^A-Za-z0-9]/', '', $word), 0, 1);
        }
        if (strlen($base) < 2) {
            $base = substr(preg_replace('/[^A-Za-z0-9]/', '', $name), 0, 3);
        }
        $base = strtoupper(substr($base, 0, 6));
        if ($base === '') {
            $base = 'PRJ';
        }

        $key = $base;
        $i = 2;
        while (Project::where('project_key', $key)->exists()) {
            $key = substr($base, 0, 10 - strlen((string) $i)) . $i;
            $i++;
        }

        return $key;
    }
}
