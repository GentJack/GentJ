const APP_KEY = 'inf_fill_v1';
const app = document.getElementById('app');

const blankProfile = () => ({
  title: 'Default Profile',
  personal: { firstName: '', lastName: '', idNumber: '', dob: '', gender: '' },
  contact: { email: '', phone: '', address: '' },
  education: { school: '', qualification: '', year: '' },
  work: { company: '', role: '', start: '', end: '', description: '' },
  kin: { fullName: '', relationship: '', phone: '' },
});

const state = load();
render();

function load() {
  const saved = localStorage.getItem(APP_KEY);
  return saved ? JSON.parse(saved) : { users: [], session: null, route: 'auth', profileId: null };
}
function persist() { localStorage.setItem(APP_KEY, JSON.stringify(state)); }
function user() { return state.users.find(u => u.id === state.session); }
function currentProfile() {
  const u = user(); if (!u) return null;
  const id = state.profileId || u.profiles[0]?.id;
  return u.profiles.find(p => p.id === id) || u.profiles[0] || null;
}
function completion(p) {
  if (!p) return 0;
  const vals = [p.personal.firstName,p.personal.lastName,p.personal.idNumber,p.personal.dob,p.personal.gender,p.contact.email,p.contact.phone,p.contact.address,p.education.school,p.education.qualification,p.education.year,p.work.company,p.work.role,p.work.start,p.work.end,p.work.description,p.kin.fullName,p.kin.relationship,p.kin.phone];
  return Math.round((vals.filter(Boolean).length / vals.length) * 100);
}
function setRoute(route) { state.route = route; persist(); render(); }
function ensureAuth() { if (!state.session) state.route = 'auth'; }

function render() {
  ensureAuth();
  app.innerHTML = '';
  if (state.route === 'auth') return renderAuth();
  return renderAppShell();
}

function renderAuth() {
  app.innerHTML = `<div class="container"><div class="card"><div class="brand"><h1>INF Fill</h1><p>Fill once. Apply everywhere.</p></div>
  <div class="grid grid-2" style="margin-top:16px">
    <form id="signup" class="card"><h3>Sign up</h3><label>Email</label><input required type="email" name="email"/><label>Password</label><input required type="password" name="password"/><button>Create account</button></form>
    <form id="login" class="card"><h3>Log in</h3><label>Email</label><input required type="email" name="email"/><label>Password</label><input required type="password" name="password"/><button>Log in</button></form>
  </div></div></div>`;
  document.getElementById('signup').onsubmit = (e) => {
    e.preventDefault(); const fd = new FormData(e.target); const email = fd.get('email'); const password = fd.get('password');
    if (state.users.some(u => u.email === email)) return alert('Email exists');
    const id = crypto.randomUUID();
    state.users.push({ id, email, password, profiles: [{ id: crypto.randomUUID(), ...blankProfile() }] });
    state.session = id; state.profileId = state.users.at(-1).profiles[0].id; state.route = 'dashboard'; persist(); render();
  };
  document.getElementById('login').onsubmit = (e) => {
    e.preventDefault(); const fd = new FormData(e.target);
    const u = state.users.find(x => x.email === fd.get('email') && x.password === fd.get('password'));
    if (!u) return alert('Invalid credentials');
    state.session = u.id; state.profileId = u.profiles[0]?.id || null; state.route = 'dashboard'; persist(); render();
  };
}

function nav() {
  return `<div class="nav">
    ${['dashboard','profile','autofill','settings'].map(r => `<button class="secondary ${state.route===r?'active':''}" data-route="${r}">${r[0].toUpperCase()+r.slice(1)}</button>`).join('')}
    <button id="logout" class="secondary">Logout</button></div>`;
}

function renderAppShell() {
  const u = user();
  app.innerHTML = `<div class="container"><div class="header"><div class="brand"><h1>INF Fill</h1><p>Fill once. Apply everywhere.</p></div>${nav()}</div><div id="view"></div></div>`;
  document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>setRoute(b.dataset.route));
  document.getElementById('logout').onclick = () => { state.session = null; state.profileId = null; setRoute('auth'); };
  const view = document.getElementById('view');
  if (state.route === 'dashboard') {
    const p = currentProfile();
    view.innerHTML = `<div class="card"><h2>Dashboard</h2><p class="small">Welcome ${u.email}</p><div class="badge">${p?.title || 'No profile'}</div>
      <p class="small">Profile Completion: ${completion(p)}%</p><div class="progress-wrap"><div class="progress-bar" style="width:${completion(p)}%"></div></div>
      <div class="actions" style="margin-top:16px"><button id="edit">Edit Profile</button><button id="auto" class="secondary">Autofill Assistant</button><button id="newp" class="secondary">Create New Profile</button></div></div>`;
    document.getElementById('edit').onclick = ()=>setRoute('profile');
    document.getElementById('auto').onclick = ()=>setRoute('autofill');
    document.getElementById('newp').onclick = ()=>{u.profiles.push({id: crypto.randomUUID(), ...blankProfile(), title:`Profile ${u.profiles.length+1}`}); state.profileId=u.profiles.at(-1).id; persist(); render();};
  }
  if (state.route === 'profile') renderProfile(view);
  if (state.route === 'autofill') renderAutofill(view);
  if (state.route === 'settings') renderSettings(view);
}

function renderProfile(view) {
  const p = currentProfile();
  view.innerHTML = `<form id="profileForm" class="card"><h2>✏️ Edit Profile</h2><p class="small">Auto-saves while typing.</p>
  <label>Profile Name</label><input name="title" value="${p.title}" />
  <h3 class="section-title">👤 Personal Information</h3>${field('firstName','First Name',p.personal.firstName)}${field('lastName','Last Name',p.personal.lastName)}${field('idNumber','ID / Passport Number',p.personal.idNumber)}${field('dob','Date of Birth',p.personal.dob,'date')}
  <label>Gender</label><select name="gender"><option></option>${['Male','Female','Other'].map(x=>`<option ${p.personal.gender===x?'selected':''}>${x}</option>`).join('')}</select>
  <h3 class="section-title">📞 Contact Information</h3>${field('email','Email',p.contact.email,'email')}${field('phone','Phone Number',p.contact.phone)}${field('address','Address',p.contact.address)}
  <h3 class="section-title">🎓 Education</h3>${field('school','School Name',p.education.school)}${field('qualification','Qualification',p.education.qualification)}${field('year','Year Completed',p.education.year)}
  <h3 class="section-title">💼 Work Experience</h3>${field('company','Company Name',p.work.company)}${field('role','Role',p.work.role)}${field('start','Start Date',p.work.start,'date')}${field('end','End Date',p.work.end,'date')}
  <label>Description</label><textarea name="description">${p.work.description}</textarea>
  <h3 class="section-title">🧑‍🤝‍🧑 Next of Kin</h3>${field('kinName','Full Name',p.kin.fullName)}${field('kinRelation','Relationship',p.kin.relationship)}${field('kinPhone','Phone Number',p.kin.phone)}
  <div class="actions" style="margin-top:16px"><button>Save</button><span id="saved" class="success"></span></div></form>`;
  const form = document.getElementById('profileForm');
  const save = () => {
    const fd = new FormData(form);
    Object.assign(p, { title: fd.get('title'), personal: { firstName: fd.get('firstName'), lastName: fd.get('lastName'), idNumber: fd.get('idNumber'), dob: fd.get('dob'), gender: fd.get('gender') }, contact: { email: fd.get('email'), phone: fd.get('phone'), address: fd.get('address') }, education: { school: fd.get('school'), qualification: fd.get('qualification'), year: fd.get('year') }, work: { company: fd.get('company'), role: fd.get('role'), start: fd.get('start'), end: fd.get('end'), description: fd.get('description') }, kin: { fullName: fd.get('kinName'), relationship: fd.get('kinRelation'), phone: fd.get('kinPhone') } });
    persist(); const s=document.getElementById('saved'); s.textContent='Saved'; setTimeout(()=>s.textContent='',900);
  };
  form.oninput = save; form.onsubmit = (e)=>{e.preventDefault(); save();};
}
function field(name,label,val,type='text'){return `<label>${label}</label><input type="${type}" name="${name}" value="${val||''}"/>`;}

function renderAutofill(view){
  const p = currentProfile();
  const mapped = {
    'First Name': p.personal.firstName, 'Given Name': p.personal.firstName,
    'Last Name': p.personal.lastName, 'Surname': p.personal.lastName,
    'Email': p.contact.email, 'Phone Number': p.contact.phone, 'Address': p.contact.address,
    'Education': `${p.education.qualification} - ${p.education.school} (${p.education.year})`,
    'Next of Kin': `${p.kin.fullName} (${p.kin.relationship}) ${p.kin.phone}`,
    'Guardian': `${p.kin.fullName} (${p.kin.relationship}) ${p.kin.phone}`,
  };
  view.innerHTML = `<div class="card"><h2>⚡ Autofill Assistant</h2><p class="small">Click copy to reuse values instantly.</p>${Object.entries(mapped).map(([k,v])=>`<div class="row"><div><strong>${k}</strong><div class="small">${v||'-'}</div></div><button class="secondary" data-copy="${(v||'').replace(/"/g,'&quot;')}">Copy</button></div>`).join('')}</div>`;
  document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(b.dataset.copy); b.textContent='Copied'; setTimeout(()=>b.textContent='Copy',700);});
}

function renderSettings(view){
  const u = user();
  view.innerHTML = `<div class="grid grid-2"><form id="account" class="card"><h2>⚙️ Account</h2><label>Email</label><input type="email" name="email" value="${u.email}"/><button>Update account</button></form>
  <form id="password" class="card"><h2>🔒 Change Password</h2><label>New Password</label><input required type="password" name="password"/><button>Change password</button></form>
  <div class="card"><h2>Danger Zone</h2><p class="small">Delete account and all data.</p><button id="delete" class="secondary">Delete account</button></div></div>`;
  document.getElementById('account').onsubmit=(e)=>{e.preventDefault();u.email=new FormData(e.target).get('email');persist();alert('Updated');};
  document.getElementById('password').onsubmit=(e)=>{e.preventDefault();u.password=new FormData(e.target).get('password');persist();alert('Password changed');};
  document.getElementById('delete').onclick=()=>{if(confirm('Delete account?')){state.users=state.users.filter(x=>x.id!==u.id);state.session=null;persist();setRoute('auth');}};
}
