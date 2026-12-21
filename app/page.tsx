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
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
const [savingRecord, setSavingRecord] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [query, setQuery] = useState('');
  const [donorSearch, setDonorSearch] = useState('');
  const [purposeFilter, setPurposeFilter] = useState('All');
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

  async function loadAllDonations() {
    if (!supabase) return { data: [] as DonationRow[], error: null as any };

    const allRows: DonationRow[] = [];
    const pageSize = 1000;
    let from = 0;

    while (true) {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .order('donation_date', { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) return { data: allRows, error };
      const page = (data || []) as DonationRow[];
      allRows.push(...page);
      if (page.length < pageSize) break;
      from += pageSize;
    }

    return { data: allRows, error: null as any };
  }

  async function loadData() {
    if (!supabase) return;

    const [c, d, v, b, r, p] = await Promise.all([
      supabase.from('welfare_cases').select('*').order('created_at', { ascending: false }).limit(100),
      loadAllDonations(),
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
if (savingRecord) return;
setSavingRecord(true);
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
  const projectData = {
    project_name: form.project_name,
    description: form.description || null,
    target_amount: Number(form.target_amount || 0),
    amount_collected: Number(form.amount_collected || 0),
    status: form.status || 'Active',
    start_date: form.start_date || null,
    end_date: form.end_date || null
  };

  const res = editingProjectId
    ? await supabase.from('projects').update(projectData).eq('id', editingProjectId)
    : await supabase.from('projects').insert(projectData);

  error = res.error;
}

   if (error) {
  setNotice(error.message || 'Could not save record.');
  setSavingRecord(false);
  return;
}

    setNotice('Record saved successfully.');
    setModal(null);
    setEditingCaseId(null);
    setEditingDonationId(null);
    setEditingProjectId(null);
    setForm({});
    await loadData();
    setSavingRecord(false);
  }
    function openNew(sectionName: Section) {
    setEditingCaseId(null);
    setEditingDonationId(null);
    setEditingProjectId(null);
    setForm(
      sectionName === 'Donations'
        ? {
            donor_name: '',
            amount: '',
            reference_number: 'Donation',
            payment_method: '',
            donation_date: new Date().toISOString().slice(0, 10),
            phone: '',
            notes: ''
          }
        : {}
    );
    setModal(sectionName);
  }

  function openEditCase(item: CaseRow) {
    setEditingCaseId(item.id);
    setEditingDonationId(null);
    setForm({
      case_number: item.case_number || '',
      title: item.title || '',
      category: item.category || '',
      beneficiary_name: item.beneficiary_name || '',
      amount_required: String(item.amount_required || 0),
      amount_arranged: String(item.amount_arranged || 0),
      status: item.status || 'Pending'
    });
    setModal('Welfare Cases');
  }

  function openEditDonation(item: DonationRow) {
    setEditingDonationId(item.id);
    setEditingCaseId(null);
    setForm({
      donor_name: item.donor_name || '',
      amount: String(item.amount || 0),
      reference_number: item.reference_number || 'Donation',
      payment_method: item.payment_method || '',
      donation_date: item.donation_date || '',
      phone: '',
      notes: ''
    });
    setModal('Donations');
  }
function openEditProject(item: ProjectRow) {
  setEditingProjectId(item.id);
  setEditingCaseId(null);
  setEditingDonationId(null);

  setForm({
    project_name: item.project_name || '',
    target_amount: String(item.target_amount || 0),
    amount_collected: String(item.amount_collected || 0),
    status: item.status || 'Active'
  });

  setModal('Projects');
}
  async function deleteCase(id: string) {
    if (!supabase) return;
    if (!confirm('Are you sure you want to delete this welfare case?')) return;

    const { error } = await supabase.from('welfare_cases').delete().eq('id', id);
    if (error) {
      setNotice(error.message);
      return;
    }

    setNotice('Welfare case deleted.');
    await loadData();
  }

  async function deleteDonation(id: string) {
    if (!supabase) return;
    if (!confirm('Are you sure you want to delete this donation record?')) return;

    const { error } = await supabase.from('donations').delete().eq('id', id);
    if (error) {
      setNotice(error.message);
      return;
    }

    setNotice('Donation record deleted.');
    await loadData();
  }
async function deleteProject(id: string) {
  if (!supabase) return;

  if (!confirm('Are you sure you want to delete this project?')) return;

  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id);

  if (error) {
    setNotice(error.message);
    return;
  }

  setNotice('Project deleted successfully.');
  await loadData();
}
  async function createTeamUser(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;

    setCreatingUser(true);
    setTeamMessage('');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) {
        setTeamMessage('Your session has expired. Please log in again.');
        setCreatingUser(false);
        return;
      }

      const response = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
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
      } else {
        setTeamMessage('User created successfully!');
        setTeamFullName('');
        setTeamEmail('');
        setTeamPassword('');
        setTeamRole('volunteer');
        await loadTeamUsers();
      }
    } catch (err: any) {
      setTeamMessage(err.message || 'Something went wrong.');
    }

    setCreatingUser(false);
  }

  async function toggleTeamUser(item: TeamUser) {
    if (!supabase) return;
    setUpdatingTeamId(item.id);

    const { error } = await supabase
      .from('profiles')
      .update({ is_active: !item.is_active })
      .eq('id', item.id);

    if (error) {
      setTeamMessage(error.message);
    } else {
      setTeamMessage(item.is_active ? 'User deactivated.' : 'User activated.');
      await loadTeamUsers();
    }

    setUpdatingTeamId(null);
  }

  const filteredCases = useMemo(() => {
    const q = query.toLowerCase();
    return cases.filter(item =>
      `${item.case_number} ${item.title} ${item.category} ${item.beneficiary_name || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [cases, query]);

  const filteredDonations = useMemo(() => {
    const q = donorSearch.trim().toLowerCase();

    return donations.filter(item => {
      const purpose = item.reference_number || 'Donation';
      const matchesPurpose =
        purposeFilter === 'All' || purpose === purposeFilter;
      const matchesDonor =
        !q || (item.donor_name || '').toLowerCase().includes(q);

      return matchesPurpose && matchesDonor;
    });
  }, [donations, donorSearch, purposeFilter]);

  const filteredDonationTotal = useMemo(
    () => filteredDonations.reduce((total, item) => total + Number(item.amount || 0), 0),
    [filteredDonations]
  );

  const dashboardTotal = donations.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  if (!ready) {
    return (
      <main className="auth-shell">
        <div className="auth-card">
          <p className="muted">Loading BDAP Management Portal...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-shell">
        <form className="auth-card" onSubmit={signIn}>
          <div className="brand-mark">B<span>D</span></div>
          <p className="eyebrow">BLOOD DONORS ACROSS PAKISTAN</p>
          <h1>BDAP Management Portal</h1>
          <p className="muted">A central workspace for welfare, donations, projects and team management.</p>

          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          {authMessage && <p className="error-message">{authMessage}</p>}

          <button className="primary-button" type="submit">Sign In</button>
          <p className="login-footer">Private workspace for authorised BDAP team members.</p>
        </form>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark small">B<span>D</span></div>
          <div>
            <strong>BDAP</strong>
            <small>Management Portal</small>
          </div>
        </div>

        <nav className="side-nav">
          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={section === item.name ? 'nav-item active' : 'nav-item'}
                onClick={() => setSection(item.name)}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">{(user.email || 'B').slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{user.email}</strong>
              <small>Authorised User</small>
            </div>
          </div>
          <button
            className="logout-button"
            onClick={async () => {
              if (supabase) await supabase.auth.signOut();
              setUser(null);
            }}
          >
            <LogOut size={17} /> Sign Out
          </button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div>
            <p className="eyebrow">BLOOD DONORS ACROSS PAKISTAN</p>
            <h1>{section}</h1>
          </div>
          <div className="topbar-right">
            <span className="date-label">
              {new Date().toLocaleDateString('en-PK', {
                day: 'numeric', month: 'long', year: 'numeric'
              })}
            </span>
            <div className="avatar">{(user.email || 'B').slice(0, 1).toUpperCase()}</div>
          </div>
        </header>

        {notice && (
          <div className="notice">
            {notice}
            <button onClick={() => setNotice('')}><X size={15} /></button>
          </div>
        )}

        {section === 'Dashboard' && (
          <>
            <div className="welcome-row">
              <div>
                <h2>Welcome back</h2>
                <p>Here is an overview of your BDAP activities.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Welfare Cases')}>
                <Plus size={17} /> Add Welfare Case
              </button>
            </div>

            <div className="stats-grid">
              <StatCard title="Welfare Cases" value={cases.length} icon={<HandHeart />} />
              <StatCard title="Total Donations" value={money(dashboardTotal)} icon={<CircleDollarSign />} />
              <StatCard title="Volunteers" value={volunteers.length} icon={<Users />} />
              <StatCard title="Projects" value={projects.length} icon={<BriefcaseBusiness />} />
            </div>

            <div className="content-card">
              <div className="card-heading">
                <div>
                  <h2>Recent Welfare Cases</h2>
                  <p>Latest cases recorded in the portal.</p>
                </div>
                <button className="text-button" onClick={() => setSection('Welfare Cases')}>View all</button>
              </div>
              <CaseTable
                items={cases.slice(0, 5)}
                onEdit={openEditCase}
                onDelete={deleteCase}
              />
            </div>
          </>
        )}

        {section === 'Welfare Cases' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Welfare Cases</h2>
                <p>Manage and track BDAP welfare assistance cases.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Welfare Cases')}>
                <Plus size={17} /> Add Welfare Case
              </button>
            </div>

            <div className="toolbar-search">
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search case number, title or beneficiary..."
              />
            </div>

            <div className="content-card">
              <CaseTable
                items={filteredCases}
                onEdit={openEditCase}
                onDelete={deleteCase}
              />
            </div>
          </>
        )}
                {section === 'Donations' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Donations</h2>
                <p>Manage donor records and track donation history.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Donations')}>
                <Plus size={17} /> Add Donation
              </button>
            </div>

            <div className="stats-grid">
              <StatCard
                title="Filtered Donation Total"
                value={money(filteredDonationTotal)}
                icon={<CircleDollarSign />}
              />
              <StatCard
                title="Matching Records"
                value={filteredDonations.length}
                icon={<ClipboardList />}
              />
            </div>

            <div className="content-card">
              <div className="card-heading">
                <div>
                  <h2>Donation Records</h2>
                  <p>Search by donor name or filter by donation purpose.</p>
                </div>
              </div>

              <div className="filters-row">
                <input
                  value={donorSearch}
                  onChange={e => setDonorSearch(e.target.value)}
                  placeholder="Search donor name..."
                />

                <select
                  value={purposeFilter}
                  onChange={e => setPurposeFilter(e.target.value)}
                >
                  <option value="All">All Purposes</option>
                  <option value="Charity">Charity</option>
                  <option value="Zakaat">Zakaat</option>
                  <option value="Sadqa">Sadqa</option>
                  <option value="Donation">Donation</option>
                </select>
              </div>

              <DonationTable
                items={filteredDonations}
                onEdit={openEditDonation}
                onDelete={deleteDonation}
              />
            </div>
          </>
        )}

        {section === 'Volunteers' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Volunteers</h2>
                <p>Volunteer directory and participation status.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Volunteers')}>
                <Plus size={17} /> Add Volunteer
              </button>
            </div>
            <div className="content-card">
              <VolunteerTable items={volunteers} />
            </div>
          </>
        )}

        {section === 'Blood Donors' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Blood Donors</h2>
                <p>Manage registered blood donors.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Blood Donors')}>
                <Plus size={17} /> Add Blood Donor
              </button>
            </div>
            <div className="content-card">
              <BloodDonorTable items={donors} />
            </div>
          </>
        )}

        {section === 'Blood Requests' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Blood Requests</h2>
                <p>Track patient blood requirements.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Blood Requests')}>
                <Plus size={17} /> Add Blood Request
              </button>
            </div>
            <div className="content-card">
              <BloodRequestTable items={requests} />
            </div>
          </>
        )}

        {section === 'Projects' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Projects</h2>
                <p>Manage BDAP projects and funding progress.</p>
              </div>
              <button className="primary-button" onClick={() => openNew('Projects')}>
                <Plus size={17} /> Add Project
              </button>
            </div>
            <div className="content-card">
             <ProjectTable
  items={projects}
  onEdit={openEditProject}
  onDelete={deleteProject}
/>
            </div>
          </>
        )}

        {section === 'Team & Access' && (
          <>
            <div className="section-toolbar">
              <div>
                <h2>Team & Access</h2>
                <p>Create accounts and manage team access.</p>
              </div>
            </div>

            <div className="content-card">
              <h2>Create Team Account</h2>
              <form className="team-form" onSubmit={createTeamUser}>
                <label>Full Name</label>
                <input
                  value={teamFullName}
                  onChange={e => setTeamFullName(e.target.value)}
                  required
                />

                <label>Email Address</label>
                <input
                  type="email"
                  value={teamEmail}
                  onChange={e => setTeamEmail(e.target.value)}
                  required
                />

                <label>Password</label>
                <input
                  type="password"
                  value={teamPassword}
                  onChange={e => setTeamPassword(e.target.value)}
                  minLength={6}
                  required
                />

                <label>Role</label>
                <select
                  value={teamRole}
                  onChange={e => setTeamRole(e.target.value)}
                >
                  <option value="manager">Manager</option>
                  <option value="volunteer">Volunteer</option>
                  <option value="viewer">Viewer</option>
                </select>

                <button className="primary-button" type="submit" disabled={creatingUser}>
                  {creatingUser ? 'Creating...' : 'Create Account'}
                </button>

                {teamMessage && <p className="form-message">{teamMessage}</p>}
              </form>
            </div>

            <div className="content-card">
              <div className="card-heading">
                <div>
                  <h2>Team Members</h2>
                  <p>Activate or deactivate team access.</p>
                </div>
                <button className="text-button" onClick={loadTeamUsers}>Refresh</button>
              </div>

              {teamLoading ? (
                <p className="muted">Loading team members...</p>
              ) : (
                <TeamTable
                  items={teamUsers}
                  updatingId={updatingTeamId}
                  onToggle={toggleTeamUser}
                />
              )}
            </div>
          </>
        )}
      </section>

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <p className="eyebrow">BDAP MANAGEMENT PORTAL</p>
                <h2>
                  {editingCaseId || editingDonationId ? 'Edit' : 'Add'} {modal}
                </h2>
              </div>
              <button className="icon-button" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </div>

            <form className="record-form" onSubmit={saveRecord}>
              {modal === 'Welfare Cases' && (
                <>
                  <Field label="Case Number" name="case_number" form={form} setForm={setForm} required />
                  <Field label="Case Title" name="title" form={form} setForm={setForm} required />
                  <Field label="Category" name="category" form={form} setForm={setForm} required />
                  <Field label="Beneficiary Name" name="beneficiary_name" form={form} setForm={setForm} />
                  <Field label="Amount Required" name="amount_required" type="number" form={form} setForm={setForm} />
                  <Field label="Amount Arranged" name="amount_arranged" type="number" form={form} setForm={setForm} />
<label>Status</label>
<select
  value={form.status || 'Active'}
  onChange={e => setForm({ ...form, status: e.target.value })}
  required
>
  <option value="Active">Active</option>
  <option value="Pending">Pending</option>
  <option value="Completed">Completed</option>
</select>
                </>
              )}

              {modal === 'Donations' && (
                <>
                  <Field label="Donor Name" name="donor_name" form={form} setForm={setForm} required />
                  <Field label="Phone Number" name="phone" form={form} setForm={setForm} />
                  <Field label="Amount (PKR)" name="amount" type="number" form={form} setForm={setForm} required />

                  <label>Donation Purpose</label>
                  <select
                    value={form.reference_number || 'Donation'}
                    onChange={e => setForm({ ...form, reference_number: e.target.value })}
                    required
                  >
                    <option value="Charity">Charity</option>
                    <option value="Zakaat">Zakaat</option>
                    <option value="Sadqa">Sadqa</option>
                    <option value="Donation">Donation</option>
                  </select>

                  <Field label="Payment Method" name="payment_method" form={form} setForm={setForm} />
                  <Field label="Donation Date" name="donation_date" type="date" form={form} setForm={setForm} />
                  <Field label="Notes" name="notes" form={form} setForm={setForm} />
                </>
              )}

              {modal === 'Volunteers' && (
                <>
                  <Field label="Full Name" name="full_name" form={form} setForm={setForm} required />
                  <Field label="Phone" name="phone" form={form} setForm={setForm} />
                  <Field label="Email" name="email" type="email" form={form} setForm={setForm} />
                  <Field label="City" name="city" form={form} setForm={setForm} />
                  <Field label="Area" name="area" form={form} setForm={setForm} />
                  <Field label="Skills" name="skills" form={form} setForm={setForm} />
                  <Field label="Status" name="status" form={form} setForm={setForm} />
                </>
              )}

              {modal === 'Blood Donors' && (
                <>
                  <Field label="Full Name" name="full_name" form={form} setForm={setForm} required />
                  <Field label="Phone" name="phone" form={form} setForm={setForm} required />
                  <Field label="Blood Group" name="blood_group" form={form} setForm={setForm} required />
                  <Field label="City" name="city" form={form} setForm={setForm} />
                  <Field label="Area" name="area" form={form} setForm={setForm} />
                  <Field label="Last Donation Date" name="last_donation_date" type="date" form={form} setForm={setForm} />
                </>
              )}

              {modal === 'Blood Requests' && (
                <>
                  <Field label="Patient Name" name="patient_name" form={form} setForm={setForm} required />
                  <Field label="Contact Person" name="contact_person" form={form} setForm={setForm} />
                  <Field label="Contact Phone" name="contact_phone" form={form} setForm={setForm} required />
                  <Field label="Blood Group" name="blood_group" form={form} setForm={setForm} required />
                  <Field label="Units Required" name="units_required" type="number" form={form} setForm={setForm} />
                  <Field label="Hospital" name="hospital" form={form} setForm={setForm} />
                  <Field label="City" name="city" form={form} setForm={setForm} />
                  <Field label="Urgency" name="urgency" form={form} setForm={setForm} />
<label>Status</label>
<select
  value={form.status || 'Active'}
  onChange={e => setForm({ ...form, status: e.target.value })}
  required
>
  <option value="Active">Active</option>
  <option value="Pending">Pending</option>
  <option value="Completed">Completed</option>
</select>
                </>
              )}

              {modal === 'Projects' && (
                <>
                  <Field label="Project Name" name="project_name" form={form} setForm={setForm} required />
                  <Field label="Target Amount" name="target_amount" type="number" form={form} setForm={setForm} />
                  <Field label="Amount Collected" name="amount_collected" type="number" form={form} setForm={setForm} />
                  <Field label="Status" name="status" form={form} setForm={setForm} />
                  <Field label="Start Date" name="start_date" type="date" form={form} setForm={setForm} />
                  <Field label="End Date" name="end_date" type="date" form={form} setForm={setForm} />
                </>
              )}

              <div className="form-actions">
                <button type="button" className="secondary-button" onClick={() => setModal(null)}>
                  Cancel
                </button>
              <button type="submit" className="primary-button" disabled={savingRecord}>
  {savingRecord ? 'Saving...' : 'Save Record'}
</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({ title, value, icon }: { title: string; value: any; icon: any }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <p>{title}</p>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function Field({
  label, name, form, setForm, type = 'text', required = false
}: {
  label: string;
  name: string;
  form: Record<string, string>;
  setForm: (value: Record<string, string>) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <>
      <label>{label}</label>
      <input
        type={type}
        value={form[name] || ''}
        onChange={e => setForm({ ...form, [name]: e.target.value })}
        required={required}
      />
    </>
  );
}

function CaseTable({
  items, onEdit, onDelete
}: {
  items: CaseRow[];
  onEdit: (item: CaseRow) => void;
  onDelete: (id: string) => void;
}) {
  if (!items.length) return <p className="empty-state">No welfare cases found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Case Number</th>
            <th>Title</th>
            <th>Beneficiary</th>
            <th>Required</th>
            <th>Arranged</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.case_number}</td>
              <td>{item.title}</td>
              <td>{item.beneficiary_name || '—'}</td>
              <td>{money(item.amount_required)}</td>
              <td>{money(item.amount_arranged)}</td>
              <td><span className="status-pill">{item.status}</span></td>
              <td>
                <div className="action-buttons">
                  <button className="small-action" onClick={() => onEdit(item)}>Edit</button>
                  <button className="small-action danger" onClick={() => onDelete(item.id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DonationTable({
  items, onEdit, onDelete
}: {
  items: DonationRow[];
  onEdit: (item: DonationRow) => void;
  onDelete: (id: string) => void;
}) {
  if (!items.length) return <p className="empty-state">No donation records found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Donor Name</th>
            <th>Purpose</th>
            <th>Amount</th>
            <th>Payment Method</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.donor_name}</td>
              <td>{item.reference_number || 'Donation'}</td>
              <td>{money(item.amount)}</td>
              <td>{item.payment_method || '—'}</td>
              <td>{item.donation_date}</td>
              <td>
                <div className="action-buttons">
                  <button className="small-action" onClick={() => onEdit(item)}>Edit</button>
                  <button className="small-action danger" onClick={() => onDelete(item.id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VolunteerTable({ items }: { items: VolunteerRow[] }) {
  if (!items.length) return <p className="empty-state">No volunteers found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>City</th><th>Skills</th><th>Status</th></tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.full_name}</td>
              <td>{item.phone || '—'}</td>
              <td>{item.city || '—'}</td>
              <td>{item.skills || '—'}</td>
              <td><span className="status-pill">{item.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BloodDonorTable({ items }: { items: DonorRow[] }) {
  if (!items.length) return <p className="empty-state">No blood donors found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Name</th><th>Phone</th><th>Blood Group</th><th>City</th><th>Available</th></tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.full_name}</td>
              <td>{item.phone}</td>
              <td><strong>{item.blood_group}</strong></td>
              <td>{item.city || '—'}</td>
              <td><span className="status-pill">{item.available ? 'Yes' : 'No'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BloodRequestTable({ items }: { items: BloodRequestRow[] }) {
  if (!items.length) return <p className="empty-state">No blood requests found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Patient</th><th>Blood Group</th><th>Units</th><th>Hospital</th><th>City</th><th>Urgency</th><th>Status</th></tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.patient_name}</td>
              <td><strong>{item.blood_group}</strong></td>
              <td>{item.units_required}</td>
              <td>{item.hospital || '—'}</td>
              <td>{item.city || '—'}</td>
              <td>{item.urgency}</td>
              <td><span className="status-pill">{item.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProjectTable({
  items, onEdit, onDelete
}: {
  items: ProjectRow[];
  onEdit: (item: ProjectRow) => void;
  onDelete: (id: string) => void;
}) {
  if (!items.length) return <p className="empty-state">No projects found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
<tr>
  <th>Project</th>
  <th>Target</th>
  <th>Collected</th>
  <th>Status</th>
  <th>Actions</th>
</tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.project_name}</td>
              <td>{money(item.target_amount)}</td>
              <td>{money(item.amount_collected)}</td>
              <td><span className="status-pill">{item.status}</span></td>
              <td>
  <div className="action-buttons">
    <button className="small-action" onClick={() => onEdit(item)}>Edit</button>
    <button className="small-action danger" onClick={() => onDelete(item.id)}>Delete</button>
  </div>
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TeamTable({
  items, updatingId, onToggle
}: {
  items: TeamUser[];
  updatingId: string | null;
  onToggle: (item: TeamUser) => void;
}) {
  if (!items.length) return <p className="empty-state">No team members found.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td>{item.full_name}</td>
              <td>{item.email || '—'}</td>
              <td>{item.role}</td>
              <td>
                <span className="status-pill">
                  {item.is_active ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td>
                <button
                  className="small-action"
                  disabled={updatingId === item.id}
                  onClick={() => onToggle(item)}
                >
                  {updatingId === item.id
                    ? 'Updating...'
                    : item.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
