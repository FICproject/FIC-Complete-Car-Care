const API_BASE = 'http://localhost:5000/api/v1';

export async function fetchFranchiseDashboard(token: string) {
  const res = await fetch(`${API_BASE}/franchise/dashboard`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}
