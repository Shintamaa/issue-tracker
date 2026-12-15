import { API_URL } from './config';

// ---------- Penyimpanan sesi (sessionStorage) ----------
export const getToken = () => sessionStorage.getItem('auth_token');

const readJson = (key, fallback) => {
  try {
    return JSON.parse(sessionStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

export const getUser = () => readJson('user', null);
export const getProjects = () => readJson('projects', []);
export const saveProjects = (projects) =>
  sessionStorage.setItem('projects', JSON.stringify(projects));

export const getActiveProjectId = () =>
  Number(sessionStorage.getItem('active_project_id')) || null;
export const setActiveProjectId = (id) =>
  sessionStorage.setItem('active_project_id', String(id));

export const clearSession = () => sessionStorage.clear();

// ---------- Fungsi pemanggil API ----------
// Contoh: apiFetch('/projects') atau
//         apiFetch('/issues/5', { method: 'PUT', body: { status: 'done' } })
export async function apiFetch(path, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    // respons tanpa isi
  }

  // Token tidak valid / kedaluwarsa: kembali ke halaman login
  if (response.status === 401) {
    clearSession();
    window.location.href = '/login';
    throw new Error('Sesi berakhir, silakan login kembali.');
  }

  if (!response.ok) {
    const message = data?.errors
      ? Object.values(data.errors).flat()[0]
      : data?.message;
    throw new Error(message || 'Terjadi kesalahan pada server.');
  }

  return data;
}
