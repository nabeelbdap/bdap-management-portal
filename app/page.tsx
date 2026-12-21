'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  Activity, ArrowUpRight, Bell, BriefcaseBusiness, CheckCircle2,
  ChevronDown, CircleDollarSign, ClipboardList, Droplet, HandHeart,
  LayoutDashboard, LogOut, Plus, ShieldCheck, Users, X
} from 'lucide-react';

type Section = 'Dashboard' | 'Welfare Cases' | 'Donations' | 'Volunteers' | 'Blood Donors' | 'Blood Requests' | 'Projects' | 'Team & Access';

type CaseRow = {
  id: string; case_number: string; title: string; category: string;
  amount_required: number; amount_arranged: number; status: string;
  created_at: string; beneficiary_name: string | null;
};

type DonationRow = {
  id: string; donor_name: string; amount: number;
  reference_number: string | null; payment_method: string | null;
  donation_date: string;
};

type VolunteerRow = {
  id: string; full_name: string; phone: string | null;
  city: string | null; skills: string | null; status: string;
};

type DonorRow = {
  id: string; full_name: string; phone: string;
  blood_group: string; city: string; available: boolean;
};

type BloodRequestRow = {
  id: string; patient_name: string; blood_group: string;
  units_required: number; hospital: string; city: string;
  urgency: string; status: string;
};

type ProjectRow = {
  id: string; project_name: string; target_amount: number;
  amount_collected: number; status: string;
};

type TeamUser = {
  id: string;
  full_name: string;
  email: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
};

const nav: { name: Section; icon: any }[] = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Welfare Cases', icon: HandHeart },
  { name: 'Donations', icon: CircleDollarSign },
  { name: 'Volunteers', icon: Users },
  { name: 'Blood Donors', icon: Droplet },
  { name: 'Blood Requests', icon: Activity },
  { name: 'Projects', icon: BriefcaseBusiness },
  { name: 'Team & Access', icon: ShieldCheck }
];

const money = (n: number) =>
  new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0
  }).format(Number(n || 0));

export default function Home() {
  const [section, setSection] = useState<Section>('Dashboard');
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRow[]>([]);
  const [donors, setDonors] = useState<DonorRow[]>([]);
  const [requests, setRequests] = useState<BloodRequestRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);

  const [editingCaseId, setEditingCaseId] = useState<string | null>(null);
  const [editingDonationId, setEditingDonationId] = useState<string | null>(null);

  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState<Section | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');

  const [teamFullName, setTeamFullName] = useState('');
  const [teamEmail, setTeamEmail] = useState('');
  const [teamPassword, setTeamPassword] = useState('');
  const [teamRole, setTeamRole] = useState('volunteer');
  const [teamMessage, setTeamMessage] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);

  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [updatingTeamId, setUpdatingTeamId] = useState<string | null>(null);

  async function loadData() {
    if (!supabase) return;

    const [c, d, v, b, r, p] = await Promise.all([
      supabase.from('welfare_cases').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('donations').select('*').order('donation_date', { ascending: false }).limit(100),
      supabase.from('volunteers').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('blood_donors').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('blood_requests').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('projects').select('*').order('created_at', { ascending: false }).limit(100)
    ]);

    if (c.data) setCases(c.data as CaseRow[]);
    if (d.data) setDonations(d.data as DonationRow[]);
    if (v.data) setVolunteers(v.data as VolunteerRow[]);
    if (b.data) setDonors(b.data as DonorRow[]);
    if (r.data) setRequests(r.data as BloodRequestRow[]);
    if (p.data) setProjects(p.data as ProjectRow[]);

    const errors = [c.error, d.error, v.error, b.error, r.error, p.error].filter(Boolean);
    if (errors.length) setNotice(errors[0]?.message || 'Some records could not be loaded.');
  }

  async function loadTeamUsers() {
    if (!supabase) return;

    setTeamLoading(true);
    setTeamMessage('');

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, is_active, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      setTeamMessage(`Could not load team members: ${error.message}`);
    } else {
      setTeamUsers((data || []) as TeamUser[]);
    }

    setTeamLoading(false);
  }

  async function verifyAndSetSession(session: any) {
    if (!supabase || !session) {
      setUser(null);
      return;
    }

    // Only active profiles may enter the portal.
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('is_active')
      .eq('id', session.user.id)
      .maybeSingle();

    if (error || !profile || profile.is_active !== true) {
      setUser(null);
      setAuthMessage('Your account is inactive or not authorised. Please contact the BDAP administrator.');
      await supabase.auth.signOut();
      return;
    }

    setAuthMessage('');
    setUser(session.user);
    await loadData();
  }

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      void verifyAndSetSession(data.session);
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Run the profile lookup after the auth callback has completed.
      setTimeout(() => {
        if (mounted) void verifyAndSetSession(session);
      }, 0);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user && section === 'Team & Access') {
      loadTeamUsers();
    }
  }, [user, section]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthMessage('');
    if (!supabase) return;

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthMessage(error.message);
  }

  async function saveRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;

    let error: any = null;

    if (modal === 'Welfare Cases') {
      const caseData = {
        case_number: form.case_number,
        title: form.title,
        category: form.category,
        beneficiary_name: form.beneficiary_name,
        beneficiary_id: null,
        description: form.description || null,
        amount_required: Number(form.amount_required || 0),
        amount_arranged: Number(form.amount_arranged || 0),
        status: form.status || 'Pending',
        case_date: form.case_date || new Date().toISOString().slice(0, 10)
      };

      const res = editingCaseId
        ? await supabase.from('welfare_cases').update(caseData).eq('id', editingCaseId)
        : await supabase.from('welfare_cases').insert(caseData);

      error = res.error;
    } else if (modal === 'Donations') {
      const donationData = {
        donor_name: form.donor_name,
        phone: form.phone || null,
        amount: Number(form.amount || 0),
        payment_method: form.payment_method || null,
        reference_number: form.reference_number || null,
        donation_date: form.donation_date || new Date().toISOString().slice(0, 10),
        notes: form.notes || null
      };

      const res = editingDonationId
        ? await supabase.from('donations').update(donationData).eq('id', editingDonationId)
        : await supabase.from('donations').insert(donationData);

      error = res.error;
    } else if (modal === 'Volunteers') {
      const res = await supabase.from('volunteers').insert({
        full_name: form.full_name,
        phone: form.phone || null,
        email: form.email || null,
        city: form.city || null,
        area: form.area || null,
        skills: form.skills || null,
        status: form.status || 'Active',
        joining_date: form.joining_date || new Date().toISOString().slice(0, 10),
        notes: form.notes || null
      });
      error = res.error;
    } else if (modal === 'Blood Donors') {
      const res = await supabase.from('blood_donors').insert({
        full_name: form.full_name,
        phone: form.phone,
        blood_group: form.blood_group,
        city: form.city || null,
        area: form.area || null,
        available: form.available !== 'false',
        last_donation_date: form.last_donation_date || null,
        notes: form.notes || null
      });
      error = res.error;
    } else if (modal === 'Blood Requests') {
      const res = await supabase.from('blood_requests').insert({
        patient_name: form.patient_name,
        contact_person: form.contact_person,
        contact_phone: form.contact_phone,
        blood_group: form.blood_group,
        units_required: Number(form.units_required || 1),
        hospital: form.hospital || null,
        city: form.city || null,
        required_date: form.required_date || null,
        urgency: form.urgency || 'Normal',
        status: form.status || 'Open',
        notes: form.notes || null
      });
      error = res.error;
    } else if (modal === 'Projects') {
      const res = await supabase.from('projects').insert({
        project_name: form.project_name,
        description: form.description || null,
        target_amount: Number(form.target_amount || 0),
        amount_collected: Number(form.amount_collected || 0),
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        status: form.status || 'Active'
      });
      error = res.error;
    }

    if (error) {
      setNotice(error.message);
    } else {
      setNotice('Record saved successfully.');
      setModal(null);
      setForm({});
      await loadData();
    }

    setTimeout(() => setNotice(''), 6000);
  }

  const totalDonations = useMemo(
    () => donations.reduce((s, d) => s + Number(d.amount || 0), 0),
    [donations]
  );

  const totalRequired = cases.reduce((s, c) => s + Number(c.amount_required || 0), 0);
  const totalArranged = cases.reduce((s, c) => s + Number(c.amount_arranged || 0), 0);

  const filteredCases = cases.filter(c =>
    `${c.case_number} ${c.title} ${c.beneficiary_name || ''} ${c.category}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  if (!ready) return <div className="loading">Loading BDAP Portal…</div>;

  if (!supabase || !user) {
    return (
      <main className="auth-shell">
        <div className="auth-card">
          <div className="brand-mark">B<span>D</span></div>
          <p className="eyebrow">BLOOD DONORS ACROSS PAKISTAN</p>
          <h1>BDAP Management Portal</h1>
          <p className="muted">A central workspace for welfare, donations, volunteers and blood donation operations.</p>
          {!supabase && <div className="alert">Supabase connection is not configured. Follow the deployment setup steps.</div>}
          <form onSubmit={signIn}>
            <label>Email address</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Your registered email" />
            <label>Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" />
            <button className="primary full" type="submit" disabled={!supabase}>Sign in</button>
          </form>
          {authMessage && <div className="alert">{authMessage}</div>}
          <p className="tiny">Access is intended for authorised BDAP team members only. Accounts are created by an administrator.</p>
        </div>
      </main>
    );
  }
    const openModal = (s: Section) => {
    setModal(s);
    setForm({
      status: s === 'Welfare Cases' ? 'Pending' :
        s === 'Volunteers' ? 'Active' :
        s === 'Blood Requests' ? 'Open' :
        s === 'Projects' ? 'Active' : ''
    });
  };

  const createTeamUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamMessage('');
    setCreatingUser(true);

    try {
      if (!supabase) {
        setTeamMessage('Supabase connection is not available.');
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setTeamMessage('Please login again.');
        return;
      }

      const response = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          full_name: teamFullName,
          email: teamEmail,
          password: teamPassword,
          role: teamRole
        })
      });

      const result = await response.json();

      if (!response.ok) {
        setTeamMessage(result.error || 'Could not create user.');
        return;
      }

      setTeamFullName('');
      setTeamEmail('');
      setTeamPassword('');
      setTeamRole('volunteer');
      setTeamMessage('User created successfully!');
      await loadTeamUsers();
    } catch {
      setTeamMessage('Something went wrong. Please try again.');
    } finally {
      setCreatingUser(false);
    }
  };

  function startEditCase(id: string) {
    const r = cases.find(item => item.id === id);
    if (!r) return;

    setForm({
      case_number: r.case_number,
      title: r.title,
      category: r.category,
      beneficiary_name: r.beneficiary_name || '',
      amount_required: String(r.amount_required),
      amount_arranged: String(r.amount_arranged),
      status: r.status
    });

    setEditingCaseId(id);
    setModal('Welfare Cases');
  }

  function startEditDonation(id: string) {
    const r = donations.find(item => item.id === id);
    if (!r) return;

    setForm({
      donor_name: r.donor_name,
      amount: String(r.amount),
      reference_number: r.reference_number || '',
      payment_method: r.payment_method || '',
      donation_date: r.donation_date || ''
    });

    setEditingDonationId(id);
    setModal('Donations');
  }

  async function deleteDonation(id: string) {
    if (!window.confirm('Are you sure you want to delete this donation?')) return;
    if (!supabase) return;

    const { error } = await supabase.from('donations').delete().eq('id', id);

    if (error) setNotice(error.message);
    else {
      setNotice('Donation deleted successfully.');
      await loadData();
    }

    setTimeout(() => setNotice(''), 6000);
  }

  async function deleteCase(id: string) {
    if (!window.confirm('Are you sure you want to delete this welfare case?')) return;
    if (!supabase) return;

    const { error } = await supabase.from('welfare_cases').delete().eq('id', id);

    if (error) setNotice(error.message);
    else {
      setNotice('Case deleted successfully.');
      await loadData();
    }

    setTimeout(() => setNotice(''), 6000);
  }

  async function toggleTeamUser(member: TeamUser) {
    if (!supabase) return;

    if (member.id === user.id) {
      setTeamMessage('You cannot deactivate your own account.');
      return;
    }

    const action = member.is_active ? 'deactivate' : 'reactivate';

    if (!window.confirm(`Are you sure you want to ${action} ${member.full_name}?`)) return;

    setUpdatingTeamId(member.id);
    setTeamMessage('');

    const { error } = await supabase
      .from('profiles')
      .update({ is_active: !member.is_active })
      .eq('id', member.id);

    if (error) {
      setTeamMessage(`Could not update account: ${error.message}`);
    } else {
      setTeamMessage(`Account ${action}d successfully.`);
      await loadTeamUsers();
    }

    setUpdatingTeamId(null);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark small">B<span>D</span></div>
          <div><strong>BDAP</strong><small>Management Portal</small></div>
        </div>

        <div className="org-label">WORKSPACE</div>

        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.name} className={`nav-item ${section === item.name ? 'active' : ''}`} onClick={() => setSection(item.name)}>
                <Icon size={18} /><span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure-note"><ShieldCheck size={16} /><span>Private team workspace</span></div>
          <button className="nav-item" onClick={() => supabase?.auth.signOut()}>
            <LogOut size={18} /><span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <p className="eyebrow">BDAP / OPERATIONS</p>
            <h2>{section}</h2>
          </div>

          <div className="top-actions">
            <span className="date-label">{new Date().toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
            <div className="user-chip">
              <div className="avatar">{(user.email || 'B').slice(0, 1).toUpperCase()}</div>
              <div><strong>{user.email}</strong><small>Signed in</small></div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        {notice && <div className="toast"><CheckCircle2 size={17} />{notice}</div>}

        {section === 'Dashboard' && <>
          <div className="welcome-row">
            <div><h1>Good day, BDAP team</h1><p>Here is your organisation's activity overview.</p></div>
            <button className="primary" onClick={() => openModal('Welfare Cases')}><Plus size={17} /> Add welfare case</button>
          </div>

          <div className="stats-grid">
            <Stat icon={<HandHeart />} label="Welfare cases" value={cases.length.toString()} note="All recorded cases" />
            <Stat icon={<CircleDollarSign />} label="Donations recorded" value={money(totalDonations)} note={`${donations.length} donation entries`} />
            <Stat icon={<Users />} label="Volunteers" value={volunteers.length.toString()} note="Registered team members" />
            <Stat icon={<Activity />} label="Case funding progress" value={totalRequired ? `${Math.round(totalArranged / totalRequired * 100)}%` : '0%'} note={`${money(totalArranged)} arranged of ${money(totalRequired)}`} />
          </div>

          <div className="content-grid">
            <section className="panel">
              <div className="panel-head">
                <div><h3>Recent welfare cases</h3><p>Latest assistance requests.</p></div>
                <button className="text-button" onClick={() => setSection('Welfare Cases')}>View all <ArrowUpRight size={15} /></button>
              </div>
              <CaseTable rows={cases.slice(0, 5)} />
            </section>

            <section className="panel">
              <div className="panel-head"><div><h3>Quick actions</h3><p>Create an operational record.</p></div></div>
              <div className="quick-actions">
                <Quick icon={<HandHeart />} title="Register welfare case" desc="Medical, ration, tadfeen and more" onClick={() => openModal('Welfare Cases')} />
                <Quick icon={<CircleDollarSign />} title="Record donation" desc="Log a contribution" onClick={() => openModal('Donations')} />
                <Quick icon={<Users />} title="Add volunteer" desc="Register a team member" onClick={() => openModal('Volunteers')} />
                <Quick icon={<Droplet />} title="Add blood donor" desc="Register a blood donor" onClick={() => openModal('Blood Donors')} />
              </div>
            </section>
          </div>

          <section className="panel lower-panel">
            <div className="panel-head">
              <div><h3>Recent donations</h3><p>Latest recorded contributions.</p></div>
              <button className="text-button" onClick={() => setSection('Donations')}>View all <ArrowUpRight size={15} /></button>
            </div>
            <DonationTable rows={donations.slice(0, 5)} />
          </section>
        </>}

        {section === 'Welfare Cases' && <>
          <Toolbar title="Welfare Cases" desc="Manage and track welfare assistance cases." onAdd={() => openModal(section)} add="Add Case" />
          <div className="panel"><CaseTable rows={filteredCases} detailed onEdit={startEditCase} onDelete={deleteCase} /></div>
        </>}

        {section === 'Donations' && <>
          <Toolbar title="Donations register" desc="Record contributions and maintain a traceable donation history." onAdd={() => openModal(section)} add="Record donation" />
          <div className="stats-grid two">
            <Stat icon={<CircleDollarSign />} label="Total recorded" value={money(totalDonations)} note="Based on portal entries" />
            <Stat icon={<ClipboardList />} label="Donation entries" value={donations.length.toString()} note="All contributions" />
          </div>
          <div className="panel"><DonationTable rows={donations} detailed onEdit={startEditDonation} onDelete={deleteDonation} /></div>
        </>}

        {section === 'Volunteers' && <>
          <Toolbar title="Volunteer directory" desc="Maintain volunteer contacts, skills and city information." onAdd={() => openModal(section)} add="Add volunteer" />
          <div className="panel"><VolunteerTable rows={volunteers} /></div>
        </>}

        {section === 'Blood Donors' && <>
          <Toolbar title="Blood donor directory" desc="Find registered donors by blood group and city." onAdd={() => openModal(section)} add="Add donor" />
          <div className="panel"><DonorTable rows={donors} /></div>
        </>}

        {section === 'Blood Requests' && <>
          <Toolbar title="Blood requests" desc="Track urgent blood requirements and their progress." onAdd={() => openModal(section)} add="New request" />
          <div className="panel"><BloodRequestTable rows={requests} /></div>
        </>}

        {section === 'Projects' && <>
          <Toolbar title="Projects & campaigns" desc="Track project targets and funds collected." onAdd={() => openModal(section)} add="Add project" />
          <div className="panel"><ProjectTable rows={projects} /></div>
        </>}

        {section === 'Team & Access' && <div className="panel">
          <h2>Team & Access</h2>
          <p>Create accounts for your BDAP team members.</p>

          <form onSubmit={createTeamUser}>
            <div className="field-grid">
              <label className="form-field">Full Name
                <input type="text" value={teamFullName} onChange={e => setTeamFullName(e.target.value)} required />
              </label>

              <label className="form-field">Email Address
                <input type="email" value={teamEmail} onChange={e => setTeamEmail(e.target.value)} required />
              </label>

              <label className="form-field">Password (minimum 8 characters)
                <input type="password" value={teamPassword} onChange={e => setTeamPassword(e.target.value)} required minLength={8} />
              </label>

              <div className="form-field">
                <label>Role</label>
                <select value={teamRole} onChange={e => setTeamRole(e.target.value)}>
                  <option value="manager">Manager</option>
                  <option value="volunteer">Volunteer</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
            </div>

            <button className="primary" type="submit" disabled={creatingUser}>
              {creatingUser ? 'Creating...' : 'Create User'}
            </button>
          </form>

          {teamMessage && <p className="alert">{teamMessage}</p>}

          <div className="panel-head" style={{ marginTop: 30 }}>
            <div>
              <h3>Team Members</h3>
              <p>Accounts registered in your BDAP Management Portal.</p>
            </div>
            <button type="button" className="text-button" onClick={loadTeamUsers}>Refresh list</button>
          </div>

          {teamLoading ? <p>Loading team members...</p> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role / Access</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {teamUsers.length ? teamUsers.map(member => (
                    <tr key={member.id}>
                      <td><strong>{member.full_name || 'No name'}</strong></td>
                      <td>{member.email || '—'}</td>
                      <td>{member.role}</td>
                      <td>
                        <span className={`status-pill ${member.is_active ? 'good' : ''}`}>
                          {member.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={updatingTeamId === member.id || member.id === user.id}
                          onClick={() => toggleTeamUser(member)}
                        >
                          {updatingTeamId === member.id
                            ? 'Updating...'
                            : member.is_active ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="empty">No team members found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>}
                <footer>BDAP Management Portal <span>·</span> Internal use only <span>·</span> Blood Donors Across Pakistan</footer>
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null); }}>
        <div className="modal">
          <div className="modal-head">
            <div>
              <p className="eyebrow">NEW RECORD</p>
              <h2>{modal === 'Welfare Cases' ? 'Register welfare case' : modal === 'Donations' ? 'Record donation' : modal === 'Volunteers' ? 'Add volunteer' : modal === 'Blood Donors' ? 'Register blood donor' : modal === 'Blood Requests' ? 'Create blood request' : 'Add project'}</h2>
            </div>
            <button className="icon-button" onClick={() => setModal(null)}><X size={19} /></button>
          </div>

          <form onSubmit={saveRecord} className="modal-form">
            {modal === 'Welfare Cases' && <>
              <Field label="Case number" name="case_number" value={form.case_number || ''} set={setForm} placeholder="e.g. BDAP-433" required />
              <Field label="Case title" name="title" value={form.title || ''} set={setForm} required />
              <Field label="Beneficiary name" name="beneficiary_name" value={form.beneficiary_name || ''} set={setForm} required />
              <SelectField label="Category" name="category" value={form.category || 'Medical'} set={setForm} options={['Medical', 'Ration', 'Tadfeen', 'Education', 'Emergency', 'Other']} />
              <Field label="Description" name="description" value={form.description || ''} set={setForm} />
              <div className="field-grid">
                <Field label="Amount required (PKR)" name="amount_required" value={form.amount_required || ''} set={setForm} type="number" />
                <Field label="Amount arranged (PKR)" name="amount_arranged" value={form.amount_arranged || '0'} set={setForm} type="number" />
              </div>
              <SelectField label="Status" name="status" value={form.status || 'Pending'} set={setForm} options={['Pending', 'Under Verification', 'Approved', 'Fundraising', 'Partially Supported', 'Completed', 'Rejected']} />
              <Field label="Case date" name="case_date" value={form.case_date || new Date().toISOString().slice(0, 10)} set={setForm} type="date" />
            </>}

            {modal === 'Donations' && <>
              <Field label="Donor name" name="donor_name" value={form.donor_name || ''} set={setForm} required />
              <Field label="Phone" name="phone" value={form.phone || ''} set={setForm} />
              <Field label="Amount (PKR)" name="amount" value={form.amount || ''} set={setForm} type="number" required />
              <div className="field-grid">
                <SelectField label="Payment method" name="payment_method" value={form.payment_method || 'Bank Transfer'} set={setForm} options={['Bank Transfer', 'Cash', 'Easypaisa', 'JazzCash', 'Other']} />
                <Field label="Date" name="donation_date" value={form.donation_date || new Date().toISOString().slice(0, 10)} set={setForm} type="date" />
              </div>
              <Field label="Reference number / purpose" name="reference_number" value={form.reference_number || ''} set={setForm} />
              <Field label="Notes" name="notes" value={form.notes || ''} set={setForm} />
            </>}

            {modal === 'Volunteers' && <>
              <Field label="Full name" name="full_name" value={form.full_name || ''} set={setForm} required />
              <div className="field-grid">
                <Field label="Phone" name="phone" value={form.phone || ''} set={setForm} />
                <Field label="Email" name="email" value={form.email || ''} set={setForm} type="email" />
              </div>
              <div className="field-grid">
                <Field label="City" name="city" value={form.city || ''} set={setForm} />
                <Field label="Area" name="area" value={form.area || ''} set={setForm} />
              </div>
              <Field label="Skills / team" name="skills" value={form.skills || ''} set={setForm} />
              <SelectField label="Status" name="status" value={form.status || 'Active'} set={setForm} options={['Active', 'Inactive', 'On leave']} />
              <Field label="Joining date" name="joining_date" value={form.joining_date || new Date().toISOString().slice(0, 10)} set={setForm} type="date" />
            </>}

            {modal === 'Blood Donors' && <>
              <Field label="Full name" name="full_name" value={form.full_name || ''} set={setForm} required />
              <Field label="Phone" name="phone" value={form.phone || ''} set={setForm} required />
              <SelectField label="Blood group" name="blood_group" value={form.blood_group || 'O+'} set={setForm} options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
              <div className="field-grid">
                <Field label="City" name="city" value={form.city || ''} set={setForm} />
                <Field label="Area" name="area" value={form.area || ''} set={setForm} />
              </div>
              <SelectField label="Available for donation?" name="available" value={form.available || 'true'} set={setForm} options={['true', 'false']} />
              <Field label="Last donation date" name="last_donation_date" value={form.last_donation_date || ''} set={setForm} type="date" />
            </>}

            {modal === 'Blood Requests' && <>
              <Field label="Patient name" name="patient_name" value={form.patient_name || ''} set={setForm} required />
              <Field label="Contact person" name="contact_person" value={form.contact_person || ''} set={setForm} required />
              <Field label="Contact phone" name="contact_phone" value={form.contact_phone || ''} set={setForm} required />
              <SelectField label="Blood group" name="blood_group" value={form.blood_group || 'O+'} set={setForm} options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
              <div className="field-grid">
                <Field label="Units required" name="units_required" value={form.units_required || '1'} set={setForm} type="number" />
                <Field label="Hospital" name="hospital" value={form.hospital || ''} set={setForm} />
              </div>
              <Field label="City" name="city" value={form.city || ''} set={setForm} />
              <div className="field-grid">
                <SelectField label="Urgency" name="urgency" value={form.urgency || 'Normal'} set={setForm} options={['Normal', 'Urgent', 'Critical']} />
                <Field label="Required date" name="required_date" value={form.required_date || ''} set={setForm} type="date" />
              </div>
            </>}

            {modal === 'Projects' && <>
              <Field label="Project name" name="project_name" value={form.project_name || ''} set={setForm} required />
              <Field label="Description" name="description" value={form.description || ''} set={setForm} />
              <div className="field-grid">
                <Field label="Target amount (PKR)" name="target_amount" value={form.target_amount || '0'} set={setForm} type="number" />
                <Field label="Amount collected (PKR)" name="amount_collected" value={form.amount_collected || '0'} set={setForm} type="number" />
              </div>
              <div className="field-grid">
                <Field label="Start date" name="start_date" value={form.start_date || ''} set={setForm} type="date" />
                <Field label="End date" name="end_date" value={form.end_date || ''} set={setForm} type="date" />
              </div>
              <SelectField label="Status" name="status" value={form.status || 'Active'} set={setForm} options={['Active', 'Completed', 'Paused', 'Cancelled']} />
            </>}

            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="primary">Save record</button>
            </div>
          </form>
        </div>
      </div>}
    </div>
  );
}

function Stat({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-icon">{icon}</div></div><strong>{value}</strong><small>{note}</small></div>;
}

function Quick({ icon, title, desc, onClick }: { icon: React.ReactNode; title: string; desc: string; onClick: () => void }) {
  return <button className="quick-item" onClick={onClick}><div className="quick-icon">{icon}</div><div><strong>{title}</strong><small>{desc}</small></div><ArrowUpRight size={16} /></button>;
}

function Toolbar({ title, desc, onAdd, add }: { title: string; desc: string; onAdd: () => void; add: string }) {
  return <div className="section-toolbar"><div><h1>{title}</h1><p>{desc}</p></div><button className="primary" onClick={onAdd}><Plus size={17} />{add}</button></div>;
}

function Field({ label, name, value, set, type = 'text', placeholder = '', required = false }: { label: string; name: string; value: string; set: (v: any) => void; type?: string; placeholder?: string; required?: boolean }) {
  return <label className="form-field">{label}<input type={type} value={value} required={required} placeholder={placeholder} onChange={e => set((old: any) => ({ ...old, [name]: e.target.value }))} /></label>;
}

function SelectField({ label, name, value, set, options }: { label: string; name: string; value: string; set: (v: any) => void; options: string[] }) {
  return <label className="form-field">{label}<select value={value} onChange={e => set((old: any) => ({ ...old, [name]: e.target.value }))}>{options.map(o => <option key={o} value={o}>{o === 'true' ? 'Yes' : o === 'false' ? 'No' : o}</option>)}</select></label>;
}

function CaseTable({ rows, detailed = false, onEdit, onDelete }: { rows: CaseRow[]; detailed?: boolean; onEdit?: (id: string) => void; onDelete?: (id: string) => void }) {
  return <div className="table-wrap"><table><thead><tr><th>Case / beneficiary</th><th>Category</th><th>Funding</th><th>Status</th>{detailed && <th>Created</th>}{(onEdit || onDelete) && <th>Actions</th>}</tr></thead><tbody>{rows.length ? rows.map(r => <tr key={r.id}><td><strong>{r.case_number}</strong><small>{r.title} · {r.beneficiary_name || 'Beneficiary'}</small></td><td>{r.category}</td><td><strong>{money(r.amount_arranged)}</strong><small>of {money(r.amount_required)}</small></td><td><span className={`status-pill ${r.status === 'Completed' ? 'good' : ''}`}>{r.status}</span></td>{detailed && <td>{new Date(r.created_at).toLocaleDateString()}</td>}{(onEdit || onDelete) && <td><div className="flex gap-2">{onEdit && <button type="button" onClick={() => onEdit(r.id)}>Edit</button>}{onDelete && <button type="button" onClick={() => onDelete(r.id)}>Delete</button>}</div></td>}</tr>) : <Empty cols={(detailed ? 5 : 4) + (onEdit || onDelete ? 1 : 0)} />}</tbody></table></div>;
}

function DonationTable({ rows, detailed = false, onEdit, onDelete }: { rows: DonationRow[]; detailed?: boolean; onEdit?: (id: string) => void; onDelete?: (id: string) => void }) {
  return <div className="table-wrap"><table><thead><tr><th>Donor</th><th>Reference / purpose</th><th>Amount</th><th>Payment</th>{detailed && <th>Date</th>}{(onEdit || onDelete) && <th>Actions</th>}</tr></thead><tbody>{rows.length ? rows.map(r => <tr key={r.id}><td><strong>{r.donor_name}</strong></td><td>{r.reference_number || 'General donation'}</td><td><strong>{money(r.amount)}</strong></td><td>{r.payment_method || '—'}</td>{detailed && <td>{r.donation_date}</td>}{(onEdit || onDelete) && <td><div className="flex gap-2">{onEdit && <button type="button" onClick={() => onEdit(r.id)}>Edit</button>}{onDelete && <button type="button" onClick={() => onDelete(r.id)}>Delete</button>}</div></td>}</tr>) : <Empty cols={(detailed ? 5 : 4) + (onEdit || onDelete ? 1 : 0)} />}</tbody></table></div>;
}

function VolunteerTable({ rows }: { rows: VolunteerRow[] }) {
  return <div className="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>City</th><th>Skills / team</th><th>Status</th></tr></thead><tbody>{rows.length ? rows.map(r => <tr key={r.id}><td><strong>{r.full_name}</strong></td><td>{r.phone || '—'}</td><td>{r.city || '—'}</td><td>{r.skills || '—'}</td><td><span className="status-pill good">{r.status}</span></td></tr>) : <Empty cols={5} />}</tbody></table></div>;
}

function DonorTable({ rows }: { rows: DonorRow[] }) {
  return <div className="table-wrap"><table><thead><tr><th>Name</th><th>Blood group</th><th>Phone</th><th>City</th><th>Availability</th></tr></thead><tbody>{rows.length ? rows.map(r => <tr key={r.id}><td><strong>{r.full_name}</strong></td><td>{r.blood_group}</td><td>{r.phone}</td><td>{r.city || '—'}</td><td>{r.available ? 'Available' : 'Unavailable'}</td></tr>) : <Empty cols={5} />}</tbody></table></div>;
}

function BloodRequestTable({ rows }: { rows: BloodRequestRow[] }) {
  return <div className="table-wrap"><table><thead><tr><th>Patient</th><th>Blood group</th><th>Units</th><th>Hospital / city</th><th>Urgency</th><th>Status</th></tr></thead><tbody>{rows.length ? rows.map(r => <tr key={r.id}><td><strong>{r.patient_name}</strong></td><td>{r.blood_group}</td><td>{r.units_required}</td><td>{r.hospital || '—'} / {r.city || '—'}</td><td>{r.urgency}</td><td>{r.status}</td></tr>) : <Empty cols={6} />}</tbody></table></div>;
}

function ProjectTable({ rows }: { rows: ProjectRow[] }) {
  return <div className="table-wrap"><table><thead><tr><th>Project</th><th>Target</th><th>Collected</th><th>Status</th></tr></thead><tbody>{rows.length ? rows.map(r => <tr key={r.id}><td><strong>{r.project_name}</strong></td><td>{money(r.target_amount)}</td><td>{money(r.amount_collected)}</td><td>{r.status}</td></tr>) : <Empty cols={4} />}</tbody></table></div>;
}

function Empty({ cols }: { cols: number }) {
  return <tr><td colSpan={cols} className="empty">No records yet. Add your first record to get started.</td></tr>;
}
