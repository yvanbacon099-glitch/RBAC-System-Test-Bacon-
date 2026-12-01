// ===== RBAC core (front-end demo only: real apps must enforce roles on a server) =====
const ROLE_LABELS = { user: "User", staff: "Staff (Faculty)", admin: "Admin (Super Admin)" };

const PERMISSIONS = {
  user:  ["view_profile", "view_announcements"],
  staff: ["view_profile", "view_announcements", "post_announcements", "view_students"],
  admin: ["view_profile", "view_announcements", "post_announcements", "view_students",
          "manage_users", "delete_announcements", "view_audit"]
};

const KEYS = { users: "rbac_users", session: "rbac_session", news: "rbac_announcements", audit: "rbac_audit" };

const DEFAULT_USERS = [
  { username: "admin", password: "admin123", name: "Ada Admin",   role: "admin" },
  { username: "staff", password: "staff123", name: "Sam Faculty", role: "staff" },
  { username: "user",  password: "user123",  name: "Uma Student", role: "user" }
];

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
}
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function getUsers() {
  let users = read(KEYS.users, null);
  if (!users) { users = DEFAULT_USERS; write(KEYS.users, users); }
  return users;
}

// ---- Session (cleared when the tab closes) ----
function getSession() {
  try { return JSON.parse(sessionStorage.getItem(KEYS.session)); } catch (e) { return null; }
}
function login(username, password) {
  const u = getUsers().find(x => x.username === username && x.password === password);
  if (!u) return null;
  const session = { username: u.username, name: u.name, role: u.role };
  sessionStorage.setItem(KEYS.session, JSON.stringify(session));
  logAudit(u.username, "Logged in");
  return session;
}
function logout() { sessionStorage.removeItem(KEYS.session); }

// ---- Routing ----
function dashboardUrl(role) { return "dashboard/" + (ROLE_LABELS[role] ? role : "user") + "-dashboard.html"; }

// Call at the top of every dashboard. Returns the session, or null after redirecting.
function requireRole(allowed) {
  const s = getSession();
  if (!s) { location.replace("../index.html"); return null; }
  if (!allowed.includes(s.role)) { location.replace(s.role + "-dashboard.html"); return null; }
  return s;
}

// ---- Permissions (checked again inside every action) ----
function hasPermission(perm) {
  const s = getSession();
  return !!s && (PERMISSIONS[s.role] || []).includes(perm);
}
function deny(perm) { return { ok: false, error: "Your role is not allowed to do that (" + perm + ")." }; }

// ---- Audit log ----
function logAudit(who, action) {
  const log = read(KEYS.audit, []);
  log.unshift({ who, action, at: new Date().toLocaleString() });
  write(KEYS.audit, log.slice(0, 50));
}

// ---- User management (admin) ----
function addUser(name, username, password, role) {
  if (!hasPermission("manage_users")) return deny("manage_users");
  if (!name || !username || !password) return { ok: false, error: "Fill in every field." };
  if (!ROLE_LABELS[role]) return { ok: false, error: "Pick a valid role." };
  const users = getUsers();
  if (users.some(u => u.username === username)) return { ok: false, error: "That username is taken." };
  users.push({ username, password, name, role });
  write(KEYS.users, users);
  logAudit(getSession().username, "Created " + username + " as " + role);
  return { ok: true };
}
function setUserRole(username, role) {
  if (!hasPermission("manage_users")) return deny("manage_users");
  if (username === getSession().username) return { ok: false, error: "You can't change your own role." };
  if (!ROLE_LABELS[role]) return { ok: false, error: "Pick a valid role." };
  const users = getUsers();
  const u = users.find(x => x.username === username);
  if (!u) return { ok: false, error: "User not found." };
  u.role = role;
  write(KEYS.users, users);
  logAudit(getSession().username, "Changed " + username + " to " + role);
  return { ok: true };
}
function deleteUser(username) {
  if (!hasPermission("manage_users")) return deny("manage_users");
  if (username === getSession().username) return { ok: false, error: "You can't delete yourself." };
  write(KEYS.users, getUsers().filter(u => u.username !== username));
  logAudit(getSession().username, "Deleted " + username);
  return { ok: true };
}

// ---- Announcements ----
function getAnnouncements() {
  return read(KEYS.news, [{ id: 1, title: "Welcome to the portal", body: "Your tools depend on your role.", by: "Ada Admin", at: "Today" }]);
}
function postAnnouncement(title, body) {
  if (!hasPermission("post_announcements")) return deny("post_announcements");
  if (!title || !body) return { ok: false, error: "Add a title and a message." };
  const s = getSession();
  const list = getAnnouncements();
  list.unshift({ id: Date.now(), title, body, by: s.name, at: new Date().toLocaleDateString() });
  write(KEYS.news, list);
  logAudit(s.username, "Posted announcement: " + title);
  return { ok: true };
}
function deleteAnnouncement(id) {
  if (!hasPermission("delete_announcements")) return deny("delete_announcements");
  write(KEYS.news, getAnnouncements().filter(a => a.id !== id));
  logAudit(getSession().username, "Deleted an announcement");
  return { ok: true };
}
