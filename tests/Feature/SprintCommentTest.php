<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SprintCommentTest extends TestCase
{
    use RefreshDatabase;

    public function test_alur_sprint_dan_komentar(): void
    {
        $pm = User::factory()->create(['username' => 'pm']);
        $lain = User::factory()->create(['username' => 'lain']);
        Sanctum::actingAs($pm);

        $pid = $this->postJson('/api/projects', ['name' => 'Demo App'])->assertCreated()->json('project.id');
        $body = ['name' => 'Sprint 1', 'start_date' => '2026-11-02', 'end_date' => '2026-11-13', 'status' => 'active'];
        $sid = $this->postJson("/api/projects/$pid/sprints", $body)->assertCreated()->json('sprint.id');
        $this->postJson("/api/projects/$pid/sprints", $body)->assertStatus(422);
        $this->putJson("/api/sprints/$sid", ['status' => 'completed'])->assertOk();

        $iid = $this->postJson("/api/projects/$pid/issues", ['title' => 'A', 'type' => 'task', 'sprint_id' => $sid])
            ->assertCreated()->assertJsonPath('issue.sprint.name', 'Sprint 1')->json('issue.id');

        $cid = $this->postJson("/api/issues/$iid/comments", ['content' => 'Halo'])->assertCreated()->json('comment.id');
        $this->getJson("/api/issues/$iid/comments")->assertOk()->assertJsonCount(1, 'comments');

        $this->postJson("/api/projects/$pid/issues", ['title' => 'B', 'type' => 'epic', 'priority' => 'urgent'])
            ->assertCreated();

        Sanctum::actingAs($lain);
        $this->getJson("/api/issues/$iid/comments")->assertForbidden();
        $this->deleteJson("/api/comments/$cid")->assertForbidden();
        $this->postJson("/api/projects/$pid/sprints", $body)->assertForbidden();

        Sanctum::actingAs($pm);
        $this->deleteJson("/api/comments/$cid")->assertOk();
        $this->deleteJson("/api/sprints/$sid")->assertOk();
        $this->assertDatabaseHas('issues', ['id' => $iid, 'sprint_id' => null]);
    }
}
