<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Issue;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    private const RELATIONS = ['user:id,name,username'];

    public function index(Request $request, int $issueId)
    {
        $issue = $this->findIssue($request, $issueId);

        $comments = Comment::where('issue_id', $issue->id)
            ->with(self::RELATIONS)
            ->orderBy('id')
            ->get();

        return response()->json(['comments' => $comments]);
    }

    public function store(Request $request, int $issueId)
    {
        $issue = $this->findIssue($request, $issueId);
        $data = $request->validate(['content' => ['required', 'string', 'max:2000']]);

        $comment = Comment::create([
            'issue_id' => $issue->id,
            'user_id' => $request->user()->id,
            'content' => $data['content'],
        ]);

        return response()->json([
            'message' => 'Komentar berhasil ditambahkan!',
            'comment' => $comment->refresh()->load(self::RELATIONS),
        ], 201);
    }

    public function destroy(Request $request, int $id)
    {
        $comment = Comment::findOrFail($id);
        $member = $this->membership($request, $comment->issue->project_id);
        $allowed = $member && ($comment->user_id === $request->user()->id || $member->role === 'project_manager');
        abort_unless($allowed, 403, 'Anda tidak dapat menghapus komentar ini.');

        $comment->delete();

        return response()->json(['message' => 'Komentar berhasil dihapus.']);
    }

    private function findIssue(Request $request, int $issueId): Issue
    {
        $issue = Issue::findOrFail($issueId);
        abort_unless($this->membership($request, $issue->project_id), 403, 'Anda bukan anggota project ini.');

        return $issue;
    }
}
