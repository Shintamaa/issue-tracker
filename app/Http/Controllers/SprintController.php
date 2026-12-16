<?php

namespace App\Http\Controllers;

use App\Models\Sprint;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SprintController extends Controller
{
    public function index(Request $request, int $projectId)
    {
        abort_unless($this->membership($request, $projectId), 404, 'Project tidak ditemukan.');

        $sprints = Sprint::where('project_id', $projectId)
            ->withCount('issues')
            ->orderBy('start_date')
            ->get();

        return response()->json(['sprints' => $sprints]);
    }

    public function store(Request $request, int $projectId)
    {
        $this->authorizeManager($request, $projectId);
        $data = $request->validate($this->rules(true));
        $this->ensureSingleActive($projectId, $data['status'] ?? null);

        $sprint = Sprint::create([...$data, 'project_id' => $projectId]);

        return response()->json(['message' => 'Sprint berhasil dibuat!', 'sprint' => $sprint->refresh()], 201);
    }

    public function update(Request $request, int $id)
    {
        $sprint = Sprint::findOrFail($id);
        $this->authorizeManager($request, $sprint->project_id);
        $data = $request->validate($this->rules(false));
        $this->ensureSingleActive($sprint->project_id, $data['status'] ?? null, $sprint->id);

        $sprint->update($data);

        return response()->json(['message' => 'Sprint berhasil diperbarui!', 'sprint' => $sprint]);
    }

    public function destroy(Request $request, int $id)
    {
        $sprint = Sprint::findOrFail($id);
        $this->authorizeManager($request, $sprint->project_id);
        $sprint->delete(); // issue di dalamnya kembali ke backlog (sprint_id = null)

        return response()->json(['message' => 'Sprint berhasil dihapus.']);
    }

    private function rules(bool $creating): array
    {
        $required = $creating ? ['required'] : ['sometimes', 'required'];
        // Saat update, tanggal harus dikirim berpasangan agar urutannya bisa dicek
        $date = $creating ? ['required'] : ['sometimes', 'required'];

        return [
            'name' => [...$required, 'string', 'max:255'],
            'goal' => ['nullable', 'string'],
            'start_date' => [...$date, 'required_with:end_date', 'date'],
            'end_date' => [...$date, 'required_with:start_date', 'date', 'after_or_equal:start_date'],
            'status' => ['sometimes', Rule::in(['planned', 'active', 'completed'])],
        ];
    }

    private function authorizeManager(Request $request, int $projectId): void
    {
        $member = $this->membership($request, $projectId);
        abort_unless($member?->role === 'project_manager', 403, 'Hanya Project Manager yang dapat mengelola sprint.');
    }

    private function ensureSingleActive(int $projectId, ?string $status, ?int $exceptId = null): void
    {
        if ($status !== 'active') {
            return;
        }

        $exists = Sprint::where('project_id', $projectId)
            ->where('status', 'active')
            ->when($exceptId, fn ($q) => $q->where('id', '!=', $exceptId))
            ->exists();

        abort_if($exists, 422, 'Masih ada sprint aktif di project ini.');
    }
}
