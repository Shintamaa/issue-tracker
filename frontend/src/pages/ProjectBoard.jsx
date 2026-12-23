import { Bug, BookOpen, SquarePen, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
    Plus,
    RefreshCw,
    Settings,
    MoreHorizontal,
    Pencil,
    Trash2,
    X,
} from "lucide-react";
import toast from "react-hot-toast";
import "../styles/ProjectBoard.css";
import { apiFetch, getActiveProjectId, setActiveProjectId } from "../api";

// Pemetaan nilai tampilan (UI) <-> nilai di database (API)
const STATUS_TO_API = {
    "To Do": "todo",
    "In Progress": "in_progress",
    "In Review": "in_review",
    Done: "done",
};
const STATUS_FROM_API = Object.fromEntries(
    Object.entries(STATUS_TO_API).map(([label, value]) => [value, label]),
);

const columns = [
    { title: "To Do", color: "#8794df" },
    { title: "In Progress", color: "#e5a54b" },
    { title: "In Review", color: "#8b78d6" },
    { title: "Done", color: "#55ad82" },
];

const emptyForm = {
    title: "",
    description: "",
    type: "Task",
    priority: "Medium",
    assigneeId: "",
    status: "To Do",
    labels: "",
    points: 3,
};

const capitalize = (text) =>
    text ? text.charAt(0).toUpperCase() + text.slice(1) : "";

// Data dari API -> bentuk yang dipakai kartu di board
function fromApi(issue) {
    return {
        id: issue.id,
        title: issue.title,
        description: issue.description || "",
        type: capitalize(issue.type),
        priority: capitalize(issue.priority),
        status: STATUS_FROM_API[issue.status] || "To Do",
        assignee: issue.assignee?.name || "",
        assigneeId: issue.assignee_id ? String(issue.assignee_id) : "",
        labels: issue.labels || "",
        sprint: issue.sprint?.name || "",
        points: issue.points ?? 0,
    };
}

// Data form -> bentuk yang diterima API
function toApi(form) {
    return {
        title: form.title.trim(),
        description: form.description.trim() || null,
        type: form.type.toLowerCase(),
        priority: form.priority.toLowerCase(),
        status: STATUS_TO_API[form.status],
        points: Number(form.points) || 0,
        labels: form.labels?.trim() || null,
        assignee_id: form.assigneeId ? Number(form.assigneeId) : null,
    };
}

function getPriorityClass(priority) {
    const normalized = String(priority || "Medium").toLowerCase();
    return ["high", "medium", "low", "urgent"].includes(normalized)
        ? normalized
        : "medium";
}

export default function ProjectBoard() {
    const [issues, setIssues] = useState([]);
    const [members, setMembers] = useState([]);
    const [projectId, setProjectId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [newProjectName, setNewProjectName] = useState("");
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingIssueId, setEditingIssueId] = useState(null);
    const [activeMenuId, setActiveMenuId] = useState(null);
    const [draggedIssueId, setDraggedIssueId] = useState(null);
    const [form, setForm] = useState({ ...emptyForm });

    // Menaikkan reloadKey = memuat ulang data board dari backend
    const [reloadKey, setReloadKey] = useState(0);
    const reloadBoard = () => {
        setLoading(true);
        setReloadKey((key) => key + 1);
    };

    // Mengambil project aktif, anggota, dan issue dari backend
    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                let id = getActiveProjectId();

                if (!id) {
                    const { projects } = await apiFetch("/projects");
                    id = projects[0]?.id ?? null;
                    if (id) setActiveProjectId(id);
                }

                if (!id) {
                    if (cancelled) return;
                    setProjectId(null);
                    setIssues([]);
                    setMembers([]);
                    return;
                }

                const [issueRes, projectRes] = await Promise.all([
                    apiFetch(`/projects/${id}/issues`),
                    apiFetch(`/projects/${id}`),
                ]);

                if (cancelled) return;
                setProjectId(id);
                setIssues(issueRes.issues.map(fromApi));
                setMembers(projectRes.members);
            } catch (error) {
                if (!cancelled) toast.error(error.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        load();

        return () => {
            cancelled = true
        };
    }, [reloadKey]);

    const filteredIssues = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return issues;
        return issues.filter((issue) =>
            [
                issue.title,
                issue.description,
                issue.assignee,
                issue.type,
                issue.priority,
                issue.labels,
            ].some((value) =>
                String(value || "")
                    .toLowerCase()
                    .includes(keyword),
            ),
        );
    }, [issues, search]);

    const getCount = (status) =>
        issues.filter((issue) => issue.status === status).length;

    const openCreateForm = () => {
        setEditingIssueId(null);
        setForm({ ...emptyForm });
        setActiveMenuId(null);
        setShowForm(true);
    };

    const openEditForm = (issue) => {
        setEditingIssueId(issue.id);
        setForm({ ...emptyForm, ...issue });
        setActiveMenuId(null);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingIssueId(null);
        setForm({ ...emptyForm });
    };

    const handleSaveIssue = async (event) => {
        event.preventDefault();

        try {
            if (editingIssueId !== null) {
                const { issue } = await apiFetch(`/issues/${editingIssueId}`, {
                    method: "PUT",
                    body: toApi(form),
                });
                setIssues((current) =>
                    current.map((item) =>
                        item.id === editingIssueId ? fromApi(issue) : item,
                    ),
                );
                toast.success("Issue berhasil diperbarui!");
            } else {
                const { issue } = await apiFetch(
                    `/projects/${projectId}/issues`,
                    { method: "POST", body: toApi(form) },
                );
                setIssues((current) => [...current, fromApi(issue)]);
                toast.success("Issue berhasil ditambahkan!");
            }
            closeForm();
        } catch (error) {
            toast.error(error.message);
        }
    };

    const handleDeleteIssue = async (issue) => {
        if (!window.confirm(`Hapus issue "${issue.title}"?`)) return;

        try {
            await apiFetch(`/issues/${issue.id}`, { method: "DELETE" });
            setIssues((current) =>
                current.filter((item) => item.id !== issue.id),
            );
            setActiveMenuId(null);
            toast.success("Issue berhasil dihapus.");
        } catch (error) {
            toast.error(error.message);
        }
    };

    // Pindah kolom: tampilan diperbarui dulu, dikembalikan jika server menolak
    const moveIssue = async (issueId, newStatus) => {
        const previous = issues;
        setIssues((current) =>
            current.map((issue) =>
                issue.id === issueId ? { ...issue, status: newStatus } : issue,
            ),
        );
        setDraggedIssueId(null);

        try {
            await apiFetch(`/issues/${issueId}`, {
                method: "PUT",
                body: { status: STATUS_TO_API[newStatus] },
            });
            toast.success(`Issue dipindahkan ke ${newStatus}.`);
        } catch (error) {
            setIssues(previous);
            toast.error(error.message);
        }
    };

    const handleDrop = (event, status) => {
        event.preventDefault();
        const id =
            Number(event.dataTransfer.getData("text/plain")) || draggedIssueId;
        if (id === null || id === undefined) return;
        const issue = issues.find((item) => item.id === id);
        if (issue && issue.status !== status) moveIssue(id, status);
    };

    // User baru belum punya project: buat project pertama
    const handleCreateProject = async (event) => {
        event.preventDefault();
        try {
            const { project } = await apiFetch("/projects", {
                method: "POST",
                body: { name: newProjectName.trim() },
            });
            setActiveProjectId(project.id);
            setNewProjectName("");
            toast.success("Project berhasil dibuat!");
            reloadBoard();
        } catch (error) {
            toast.error(error.message);
        }
    };

    if (loading) {
        return (
            <section className="board-container">
                <p>Memuat board...</p>
            </section>
        );
    }

    if (!projectId) {
        return (
            <section className="board-container">
                <div className="board-heading">
                    <div>
                        <h2>Project Board</h2>
                        <p>
                            Anda belum tergabung di project manapun. Buat
                            project pertama Anda.
                        </p>
                    </div>
                </div>
                <form
                    onSubmit={handleCreateProject}
                    style={{ display: "flex", gap: "12px", maxWidth: "480px" }}
                >
                    <input
                        type="text"
                        required
                        maxLength={255}
                        placeholder="Nama project"
                        value={newProjectName}
                        onChange={(event) =>
                            setNewProjectName(event.target.value)
                        }
                        style={{ flex: 1, padding: "10px 12px" }}
                    />
                    <button type="submit" className="create-issue-button">
                        <Plus size={17} />
                        Create Project
                    </button>
                </form>
            </section>
        );
    }

    return (
        <section className="board-container">
            <div className="board-heading">
                <div>
                    <h2>Project Board</h2>
                    <p>Manage your project issues and track progress</p>
                </div>
                <div className="board-actions">
                    <button
                        type="button"
                        className="refresh-button"
                        onClick={() => {
                            setSearch("");
                            reloadBoard();
                        }}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                    <button
                        type="button"
                        className="create-issue-button"
                        onClick={openCreateForm}
                    >
                        <Plus size={17} />
                        Create Issue
                    </button>
                    <button
                        type="button"
                        className="settings-button"
                        aria-label="Board settings"
                        onClick={() =>
                            toast("Pengaturan board akan ditambahkan nanti.")
                        }
                    >
                        <Settings size={19} />
                    </button>
                </div>
            </div>

            <div className="board-summary">
                {columns.map((column, index) => (
                    <div
                        className={`summary-card ${index === 0 ? "summary-card-primary" : ""}`}
                        key={column.title}
                    >
                        <p>{column.title}</p>
                        <h3>{getCount(column.title)}</h3>
                        <small>
                            {column.title === "To Do"
                                ? "Tasks waiting to be started"
                                : column.title === "In Progress"
                                  ? "Tasks currently in progress"
                                  : column.title === "In Review"
                                    ? "Tasks waiting for review"
                                    : "Completed tasks"}
                        </small>
                    </div>
                ))}
            </div>

            <div className="kanban-board">
                {columns.map((column) => {
                    const columnIssues = filteredIssues.filter(
                        (issue) => issue.status === column.title,
                    );

                    return (
                        <div
                            className={`kanban-column ${draggedIssueId ? "kanban-column-drop-ready" : ""}`}
                            key={column.title}
                            onDragOver={(event) => event.preventDefault()}
                            onDrop={(event) => handleDrop(event, column.title)}
                        >
                            <div className="issue-list">
                                {columnIssues.map((issue) => {
                                    const priority = getPriorityClass(
                                        issue.priority,
                                    );
                                    return (
                                        <article
                                            className={`issue-card priority-border-${priority}`}
                                            key={issue.id}
                                            draggable
                                            onDragStart={(event) => {
                                                setDraggedIssueId(issue.id);
                                                event.dataTransfer.setData(
                                                    "text/plain",
                                                    String(issue.id),
                                                );
                                                event.dataTransfer.effectAllowed =
                                                    "move";
                                            }}
                                            onDragEnd={() =>
                                                setDraggedIssueId(null)
                                            }
                                        >
                                            <div className="issue-card-top">
                                                <span
                                                    className={`issue-type-icon type-${issue.type.toLowerCase().replace(/\s+/g, "-")}`}
                                                >
                                                    {issue.type === "Bug" ? (
                                                        <Bug size={28} />
                                                    ) : issue.type ===
                                                      "Story" ? (
                                                        <BookOpen size={28} />
                                                    ) : issue.type ===
                                                      "Feature" || issue.type === "Epic" ? (
                                                        <Sparkles size={28} />
                                                    ) : (
                                                        <SquarePen size={28} />
                                                    )}
                                                </span>

                                                <span className="issue-type-label">
                                                    {issue.type}
                                                </span>

                                                <div className="issue-menu-wrapper">
                                                    <button
                                                        type="button"
                                                        className="issue-menu-button"
                                                        aria-label={`Actions for ${issue.title}`}
                                                        aria-expanded={
                                                            activeMenuId ===
                                                            issue.id
                                                        }
                                                        onClick={() =>
                                                            setActiveMenuId(
                                                                activeMenuId ===
                                                                    issue.id
                                                                    ? null
                                                                    : issue.id,
                                                            )
                                                        }
                                                    >
                                                        <MoreHorizontal
                                                            size={19}
                                                        />
                                                    </button>

                                                    {activeMenuId ===
                                                        issue.id && (
                                                        <div
                                                            className="issue-action-menu"
                                                            onClick={(event) =>
                                                                event.stopPropagation()
                                                            }
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openEditForm(
                                                                        issue,
                                                                    )
                                                                }
                                                            >
                                                                <Pencil
                                                                    size={14}
                                                                />
                                                                Edit Issue
                                                            </button>
                                                            <label
                                                                className="menu-status-label"
                                                                htmlFor={`status-${issue.id}`}
                                                            >
                                                                Change Status
                                                            </label>
                                                            <select
                                                                id={`status-${issue.id}`}
                                                                value={
                                                                    issue.status
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) => {
                                                                    moveIssue(
                                                                        issue.id,
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    );
                                                                    setActiveMenuId(
                                                                        null,
                                                                    );
                                                                }}
                                                            >
                                                                {columns.map(
                                                                    (item) => (
                                                                        <option
                                                                            key={
                                                                                item.title
                                                                            }
                                                                            value={
                                                                                item.title
                                                                            }
                                                                        >
                                                                            {
                                                                                item.title
                                                                            }
                                                                        </option>
                                                                    ),
                                                                )}
                                                            </select>
                                                            <button
                                                                type="button"
                                                                className="delete-action"
                                                                onClick={() =>
                                                                    handleDeleteIssue(
                                                                        issue,
                                                                    )
                                                                }
                                                            >
                                                                <Trash2
                                                                    size={14}
                                                                />
                                                                Delete Issue
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <h4>{issue.title}</h4>
                                            {issue.description &&
                                                issue.description !==
                                                    issue.title && (
                                                    <p className="issue-description">
                                                        {issue.description}
                                                    </p>
                                                )}

                                            <div className="issue-card-meta">
                                                {issue.sprint && (
                                                    <span className="sprint-badge">
                                                        {issue.sprint}
                                                    </span>
                                                )}
                                                <span className="points-badge">
                                                    {issue.points} pts
                                                </span>
                                                {issue.labels && (
                                                    <span className="label-badge">
                                                        {issue.labels}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="issue-card-footer">
                                                <div
                                                    className="issue-assignee"
                                                    title={issue.assignee}
                                                >
                                                    <span className="assignee-avatar">
                                                        {(issue.assignee || "U")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </span>
                                                    <span className="assignee-name">
                                                        {issue.assignee ||
                                                            "Unassigned"}
                                                    </span>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}

                                {columnIssues.length === 0 && (
                                    <div className="empty-column">
                                        No issues
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {showForm && (
                <div className="issue-modal-overlay" onClick={closeForm}>
                    <form
                        className="issue-modal"
                        onSubmit={handleSaveIssue}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="issue-modal-header">
                            <div>
                                <h2>
                                    {editingIssueId !== null
                                        ? "Edit Issue"
                                        : "Create Issue"}
                                </h2>
                                <p>
                                    {editingIssueId !== null
                                        ? "Update issue details and save your changes."
                                        : "Create a new issue to track work and collaborate with your team."}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="modal-close-button"
                                onClick={closeForm}
                                aria-label="Close form"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="issue-modal-body">
                            <div className="form-field full-width">
                                <label htmlFor="issue-title">
                                    Title <span className="required">*</span>
                                </label>
                                <input
                                    id="issue-title"
                                    type="text"
                                    required
                                    autoFocus
                                    value={form.title}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            title: event.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="form-field full-width">
                                <label htmlFor="issue-description">
                                    Description
                                </label>
                                <textarea
                                    id="issue-description"
                                    maxLength={200}
                                    value={form.description}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            description: event.target.value,
                                        })
                                    }
                                />
                                <small className="character-count">
                                    {form.description.length}/200
                                </small>
                            </div>

                            <div className="form-field">
                                <label htmlFor="issue-type">
                                    Issue Type{" "}
                                    <span className="required">*</span>
                                </label>
                                <select
                                    id="issue-type"
                                    required
                                    value={form.type}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            type: event.target.value,
                                        })
                                    }
                                >
                                    <option value="Task">Task</option>
                                    <option value="Bug">Bug</option>
                                    <option value="Story">Story</option>
                                    <option value="Epic">Epic</option>
                                </select>
                            </div>

                            <div className="form-field">
                                <label htmlFor="issue-assignee">Assignee</label>
                                <select
                                    id="issue-assignee"
                                    value={form.assigneeId}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            assigneeId: event.target.value,
                                        })
                                    }
                                >
                                    <option value="">Unassigned</option>
                                    {members.map((member) => (
                                        <option
                                            key={member.id}
                                            value={String(member.id)}
                                        >
                                            {member.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-field">
                                <label htmlFor="issue-priority">
                                    Priority <span className="required">*</span>
                                </label>
                                <select
                                    id="issue-priority"
                                    required
                                    value={form.priority}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            priority: event.target.value,
                                        })
                                    }
                                >
                                    <option value="Urgent">Urgent</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                </select>
                            </div>

                            <div className="form-field">
                                <label htmlFor="issue-labels">Labels</label>
                                <input
                                    id="issue-labels"
                                    type="text"
                                    value={form.labels || ""}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            labels: event.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="issue-points">
                                    Story Points
                                </label>
                                <input
                                    id="issue-points"
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={form.points}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            points: event.target.value,
                                        })
                                    }
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="issue-status">Status</label>
                                <select
                                    id="issue-status"
                                    value={form.status}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            status: event.target.value,
                                        })
                                    }
                                >
                                    {columns.map((column) => (
                                        <option
                                            key={column.title}
                                            value={column.title}
                                        >
                                            {column.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="issue-modal-footer">
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={closeForm}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="submit-issue-button"
                            >
                                {editingIssueId !== null
                                    ? "Save Changes"
                                    : "Create"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
}

