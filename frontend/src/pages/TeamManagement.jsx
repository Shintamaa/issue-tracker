import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  SquareUserRound, UserRound, Code, Palette, Search, Settings,
  MoreHorizontal, SquarePen, Trash2, ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import "../styles/TeamManagement.css";

const ROLES = {
  "Project Manager": { icon: UserRound, tone: "green", badge: "blue" },
  Developer: { icon: Code, tone: "purple", badge: "purple" },
  Designer: { icon: Palette, tone: "yellow", badge: "yellow" },
};

const AVATAR_COLORS = ["#5340ff", "#4b3cf0", "#526581", "#9b4dff", "#ff4d9a", "#45bd84"];

// Data contoh. Ganti dengan data dari API jika backend sudah siap.
const INITIAL_MEMBERS = [
  ["Jane Smith", "Project Manager", "Active"],
  ["John Doe", "Developer", "Active"],
  ["David Lee", "Developer", "Active"],
  ["Emily Wong", "Designer", "Active"],
  ["Michael Chen", "Developer", "Active"],
  ["Sarah Lee", "Designer", "Inactive"],
].map(([name, role, status], i) => ({
  id: i + 1,
  name,
  role,
  status,
  email: `${name.toLowerCase().replace(" ", ".")}@projecthub.com`,
  color: AVATAR_COLORS[i],
  message: "",
}));

const EMPTY = { name: "", email: "", role: "Developer", message: "" };

const getInitials = (name) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default function TeamManagement() {
  const navigate = useNavigate();
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(null); // { member, top, left }
  const [form, setForm] = useState(null); // null = modal tertutup
  const [roleOpen, setRoleOpen] = useState(false);

  const countRole = (role) => members.filter((m) => m.role === role).length;

  const stats = [
    { label: "Total Members", value: members.length, icon: SquareUserRound, tone: "blue" },
    { label: "Project Managers", value: countRole("Project Manager"), icon: UserRound, tone: "green" },
    { label: "Developers", value: countRole("Developer"), icon: Code, tone: "purple" },
    { label: "Designers", value: countRole("Designer"), icon: Palette, tone: "yellow" },
  ];

  const keyword = search.trim().toLowerCase();
  const filtered = members.filter((m) =>
    `${m.name} ${m.email} ${m.role}`.toLowerCase().includes(keyword)
  );

  const openMenu = (e, member) => {
    const r = e.currentTarget.getBoundingClientRect();
    const top = r.bottom + 100 > window.innerHeight ? r.top - 92 : r.bottom + 4;
    setMenu({ member, top, left: r.right - 150 });
  };

  const openForm = (data) => {
    setForm({ ...data });
    setRoleOpen(false);
    setMenu(null);
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form, name: form.name.trim(), email: form.email.trim() };

    if (!data.name) return toast.error("Nama wajib diisi.");
    if (members.some((m) => m.id !== data.id && m.email.toLowerCase() === data.email.toLowerCase()))
      return toast.error("Email sudah dipakai anggota lain.");

    if (data.id) {
      setMembers((list) => list.map((m) => (m.id === data.id ? data : m)));
      toast.success("Data anggota disimpan.");
    } else {
      const id = Date.now();
      const color = AVATAR_COLORS[members.length % AVATAR_COLORS.length];
      setMembers((list) => [...list, { ...data, id, color, status: "Active" }]);
      toast.success("Anggota ditambahkan.");
    }
    setForm(null);
  };

  const handleDelete = (member) => {
    setMenu(null);
    if (!window.confirm(`Hapus ${member.name} dari tim?`)) return;
    setMembers((list) => list.filter((m) => m.id !== member.id));
    toast.success("Anggota dihapus.");
  };

  const RoleIcon = ({ role }) => {
    const { icon: Icon, tone } = ROLES[role];
    return <span className={`tm-icon tm-icon-sm tm-${tone}`}><Icon size={17} /></span>;
  };

  return (
    <div className="tm-page">
      <div className="tm-header">
        <div>
          <h1>Team</h1>
          <p>Manage your team members, roles and permissions.</p>
        </div>
        <div className="tm-header-actions">
          <button type="button" className="tm-add" onClick={() => openForm(EMPTY)}>
            + Add Members
          </button>
          <button type="button" className="tm-gear" aria-label="Settings" onClick={() => navigate("/settings")}>
            <Settings size={18} />
          </button>
        </div>
      </div>

      <div className="tm-stats">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div className="tm-card" key={label}>
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
            <span className={`tm-icon tm-${tone}`}><Icon size={24} /></span>
          </div>
        ))}
      </div>

      <div className="tm-toolbar">
        <span className="tm-tab">All Members</span>
        <label className="tm-search">
          <Search size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" />
        </label>
      </div>

      <div className="tm-table-wrap">
        <table className="tm-table">
          <thead>
            <tr>
              <th>#</th><th>Member</th><th>Role</th><th>Email</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m, i) => (
              <tr key={m.id}>
                <td>{i + 1}</td>
                <td>
                  <div className="tm-member">
                    <span className="tm-avatar" style={{ background: m.color }}>{getInitials(m.name)}</span>
                    <b>{m.name}</b>
                  </div>
                </td>
                <td><span className={`tm-badge tm-${ROLES[m.role].badge}`}>{m.role}</span></td>
                <td>{m.email}</td>
                <td>
                  <span className={`tm-badge tm-${m.status === "Active" ? "green" : "red"}`}>{m.status}</span>
                </td>
                <td>
                  <button type="button" className="tm-more" aria-label={`Aksi ${m.name}`} onClick={(e) => openMenu(e, m)}>
                    <MoreHorizontal size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6}>Tidak ada anggota yang cocok.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {menu && (
        <>
          <div className="tm-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="tm-menu" style={{ top: menu.top, left: menu.left }}>
            <button type="button" onClick={() => openForm(menu.member)}>
              <SquarePen size={16} /> Edit
            </button>
            <button type="button" className="tm-danger" onClick={() => handleDelete(menu.member)}>
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </>
      )}

      {form && (
        <div className="tm-overlay">
          <form className="tm-modal" onSubmit={handleSubmit}>
            <div className="tm-modal-head">
              <h2>{form.id ? "Edit Member" : "Add Member"}</h2>
              <p>{form.id ? "Update member details." : "Invite a new member to join your team."}</p>
            </div>

            <div className="tm-modal-body">
              <label className="tm-field">
                <span>Nama <em>*</em></span>
                <input required autoFocus value={form.name} onChange={(e) => setField("name", e.target.value)} />
              </label>
              <label className="tm-field">
                <span>Email <em>*</em></span>
                <input required type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} />
              </label>

              <div className="tm-field">
                <span>Role <em>*</em></span>
                <div className="tm-select">
                  <button type="button" className="tm-select-btn" aria-expanded={roleOpen} onClick={() => setRoleOpen(!roleOpen)}>
                    <RoleIcon role={form.role} />
                    {form.role}
                    <ChevronDown className="tm-chevron" size={20} />
                  </button>
                  {roleOpen && (
                    <div className="tm-options">
                      {Object.keys(ROLES).map((role) => (
                        <button type="button" key={role} onClick={() => { setField("role", role); setRoleOpen(false); }}>
                          <RoleIcon role={role} />
                          {role}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <label className="tm-field tm-full">
                <span>Message (Optional)</span>
                <textarea maxLength={200} rows={5} value={form.message} onChange={(e) => setField("message", e.target.value)} />
                <small>{form.message.length}/200</small>
              </label>
            </div>

            <div className="tm-modal-foot">
              <button type="button" className="tm-cancel" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="tm-save">{form.id ? "Save" : "Add Member"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
