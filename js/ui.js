const $ = (sel) => document.querySelector(sel);

function esc(text) {
  const d = document.createElement("div");
  d.textContent = text == null ? "" : String(text);
  return d.innerHTML;
}

// Guards the page, themes it by role, and wires the header. Returns the session or null.
function initPage(allowed) {
  const s = requireRole(allowed);
  if (!s) return null;
  document.body.classList.add("role-" + s.role);
  $("#who-name").textContent = s.name;
  $("#who-role").textContent = ROLE_LABELS[s.role];
  $("#logout").addEventListener("click", () => { logout(); location.href = "../index.html"; });
  return s;
}

function flash(el, result, okText) {
  el.className = "note " + (result.ok ? "ok" : "bad");
  el.textContent = result.ok ? okText : result.error;
}

function renderAnnouncements(el, canDelete) {
  const list = getAnnouncements();
  el.innerHTML = list.length ? list.map(a => `
    <article class="post">
      <div><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p>
      <small>${esc(a.by)} on ${esc(a.at)}</small></div>
      ${canDelete ? `<button class="btn danger" data-ann-del="${a.id}">Delete</button>` : ""}
    </article>`).join("") : `<p class="muted">No announcements yet.</p>`;
}

function renderPermissions(el, role) {
  el.innerHTML = PERMISSIONS[role].map(p => `<li>${esc(p.replace(/_/g, " "))}</li>`).join("");
}
