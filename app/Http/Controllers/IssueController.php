<?php

namespace App\Http\Controllers;

use App\Models\Issue;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class IssueController extends Controller
{
    // Relasi yang selalu dikirim bersama issue agar frontend bisa menampilkan nama assignee
    private const RELATIONS = ['assignee:id,name,username', 'creator:id,name,username', 'sprint:id,name'];

    // Aturan validasi. Nilai enum harus sama dengan CHECK constraint di Supabase.
    private function rules(int $projectId, bool $creating): array
    {
        $required = $creating ? ['required'] : ['sometimes', 'required'];

        return [
            'title' => [...$required, 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:200'],
            'type' => [...$required, Rule::in(['task', 'bug', 'story', 'epic'])],
            'status' => ['sometimes', Rule::in(['todo', 'in_progress', 'in_review', 'done'])],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high', 'urgent'])],
            'points' => ['nullable', 'integer', 'min:0', 'max:100'],
            'labels' => ['nullable', 'string', 'max:255'],
            // Sprint harus milik project yang sama (null = backlog)
            'sprint_id' => [
                'nullable',
                Rule::exists('sprints', 'id')->where('project_id', $projectId),
            ],
            // Assignee harus anggota project yang sama
            'assignee_id' => [
                'nullable',
                Rule::exists('project_members', 'user_id')->where('project_id', $projectId),
            ],
        ];
    }

    // 1. Semua issue dalam sebuah project
    public function index(Request $request, int $projectId)
    {
        if (! $this->membership($request, $projectId)) {
            return response()->json(['message' => 'Project tidak ditemukan atau Anda tidak memiliki akses.'], 404);
        }

        $issues = Issue::where('project_id', $projectId)
            ->with(self::RELATIONS)
            ->orderBy('id')
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar issue',
            'issues' => $issues,
        ]);
    }

    // 2. Membuat issue baru
    public function store(Request $request, int $projectId)
    {
        if (! $this->membership($request, $projectId)) {
            return response()->json(['message' => 'Project tidak ditemukan atau Anda tidak memiliki akses.'], 404);
        }

        $data = $request->validate($this->rules($projectId, true));

        $issue = Issue::create([
            'project_id' => $projectId,
            'sprint_id' => $data['sprint_id'] ?? null,
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'type' => $data['type'],
            'status' => $data['status'] ?? 'todo',
            'priority' => $data['priority'] ?? 'medium',
            'points' => $data['points'] ?? null,
            'labels' => $data['labels'] ?? null,
            'assignee_id' => $data['assignee_id'] ?? null,
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'message' => 'Issue berhasil dibuat!',
            'issue' => $issue->load(self::RELATIONS),
        ], 201);
    }

    // 3. Mengubah issue (termasuk pindah status di Kanban)
    public function update(Request $request, int $id)
    {
        $issue = Issue::find($id);

        if (! $issue) {
            return response()->json(['message' => 'Issue tidak ditemukan.'], 404);
        }

        if (! $this->membership($request, $issue->project_id)) {
            return response()->json(['message' => 'Anda bukan anggota project ini.'], 403);
        }

        $data = $request->validate($this->rules($issue->project_id, false));

        $issue->update($data);

        return response()->json([
            'message' => 'Issue berhasil diperbarui!',
            'issue' => $issue->load(self::RELATIONS),
        ]);
    }

    // 4. Menghapus issue
    public function destroy(Request $request, int $id)
    {
        $issue = Issue::find($id);

        if (! $issue) {
            return response()->json(['message' => 'Issue tidak ditemukan.'], 404);
        }

        if (! $this->membership($request, $issue->project_id)) {
            return response()->json(['message' => 'Anda bukan anggota project ini.'], 403);
        }

        $issue->delete();

        return response()->json(['message' => 'Issue berhasil dihapus.']);
    }
}
