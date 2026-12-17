import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';
import { createRoot } from 'react-dom/client';
import { Sprout, LayoutDashboard, LogOut, Store, ChartNoAxesCombined, Handshake, Bell, Settings, Search, Plus, MapPin, Clock3, TrendingUp, TrendingDown, Leaf, ShieldCheck, Menu, X, ChevronRight, Languages, Package, ShoppingBasket, CircleHelp, CheckCircle2, AlertTriangle, Info, ArrowUpRight, Wheat, Building2, Hotel, Factory, ShoppingCart } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';
import './style.css';

const languages = ['English','മലയാളം','हिन्दी','தமிழ்','ಕನ್ನಡ','తెలుగు'];
const roles = ['Farmer','Food Processing Company','Wholesaler / Trader','Retailer / Supermarket','Hotel / Restaurant'];
const initialCrops = [
  {id:1,name:'Tomato',farmer:'Anil Kumar',location:'Palakkad, Kerala',qty:500,unit:'kg',price:22,harvest:'2026-12-09',quality:'Grade A',perish:'High',shelf:4,storage:'Cool, ventilated place; avoid direct sunlight',image:'🍅',market:21,bids:[{buyer:'FreshMart Retail',price:25,qty:300,valid:'Today, 6:00 PM'},{buyer:'Green Basket Traders',price:23,qty:500,valid:'Tomorrow, 12:00 PM'},{buyer:'City Foods',price:21,qty:200,valid:'Tomorrow, 4:00 PM'}],history:[{day:'Mon',price:19},{day:'Tue',price:20},{day:'Wed',price:22},{day:'Thu',price:21},{day:'Fri',price:23},{day:'Sat',price:22},{day:'Sun',price:21}]},
  {id:2,name:'Onion',farmer:'Meera Devi',location:'Nashik, Maharashtra',qty:1200,unit:'kg',price:28,harvest:'2026-12-05',quality:'Grade A',perish:'Low',shelf:75,storage:'Dry, cool, well-ventilated storage',image:'🧅',market:30,bids:[{buyer:'Metro Wholesale',price:26,qty:1000,valid:'Tomorrow, 2:00 PM'},{buyer:'Hotel Supply Co.',price:27,qty:400,valid:'Today, 8:00 PM'}],history:[{day:'Mon',price:31},{day:'Tue',price:30},{day:'Wed',price:29},{day:'Thu',price:28},{day:'Fri',price:29},{day:'Sat',price:30},{day:'Sun',price:30}]},
  {id:3,name:'Banana',farmer:'Ravi P.',location:'Wayanad, Kerala',qty:350,unit:'kg',price:32,harvest:'2026-12-10',quality:'Grade A',perish:'High',shelf:5,storage:'Cool, shaded area with good airflow',image:'🍌',market:34,bids:[{buyer:'Sunrise Foods',price:35,qty:200,valid:'Today, 5:00 PM'},{buyer:'Local Supermarket',price:32,qty:350,valid:'Tomorrow, 10:00 AM'}],history:[{day:'Mon',price:30},{day:'Tue',price:31},{day:'Wed',price:32},{day:'Thu',price:33},{day:'Fri',price:34},{day:'Sat',price:33},{day:'Sun',price:34}]},
  {id:4,name:'Potato',farmer:'Joseph Mathew',location:'Idukki, Kerala',qty:800,unit:'kg',price:24,harvest:'2026-12-01',quality:'Grade B',perish:'Medium',shelf:30,storage:'Dark, cool and ventilated storage',image:'🥔',market:23,bids:[{buyer:'Value Foods',price:25,qty:600,valid:'Tomorrow, 1:00 PM'}],history:[{day:'Mon',price:22},{day:'Tue',price:22},{day:'Wed',price:23},{day:'Thu',price:23},{day:'Fri',price:24},{day:'Sat',price:23},{day:'Sun',price:23}]}
];
const currency = n => `₹${Number(n).toFixed(0)}`;
function recommendation(crop, storageCost = 2, futurePrice = null) {
  const best = crop.bids.length
    ? Math.max(...crop.bids.map(b => Number(b.price)))
    : 0;

  const avgBid = crop.bids.length
    ? crop.bids.reduce((s, b) => s + Number(b.price), 0) / crop.bids.length
    : 0;

  const topBid = crop.bids.find(b => Number(b.price) === best) || null;
  const premium = best - crop.market;
  const storageAvailable = crop.perish !== 'High';
  const expected = futurePrice ?? crop.market * 1.08;
  const netStore = expected - storageCost;
  const reasons = [];

  if (crop.perish === 'High') {
    reasons.push(`This crop is highly perishable (estimated shelf life: ${crop.shelf} days). Delaying sale may increase spoilage risk.`);
  } else if (crop.perish === 'Medium') {
    reasons.push(`This crop has moderate perishability (estimated shelf life: ${crop.shelf} days), depending on storage conditions.`);
  } else {
    reasons.push(`This crop is less perishable (estimated shelf life: ${crop.shelf} days) when stored correctly.`);
  }

  if (crop.bids.length > 0) {
    reasons.push(`The highest current buyer bid is ${currency(best)}/kg, compared with the sample market average of ${currency(crop.market)}/kg.`);
    if (premium > 0) {
      reasons.push(`The best bid is ${currency(premium)}/kg above the displayed market average.`);
    }
  } else {
    reasons.push('No buyer bids have been submitted for this crop yet.');
  }

  if (!storageAvailable) {
    reasons.push('Storage is not recommended by this demo rule for highly perishable produce without verified cold-storage facilities.');
  }

  let action = 'WAIT FOR BUYER BIDS';
  let tone = 'calm';

  if (crop.bids.length > 0) {
    action = 'COMPARE BIDS / CONSIDER SELLING';
    tone = 'good';

    if (crop.perish === 'High' && best >= crop.market) {
      action = 'SELL SOON – COMPARE THE BEST BID';
    } else if (crop.perish !== 'High' && netStore > best && crop.shelf > 10) {
      action = 'CONSIDER STORAGE';
      tone = 'calm';
    } else if (crop.perish === 'High' && best < crop.market) {
      action = 'MONITOR BIDS – AVOID DELAYING';
      tone = 'warn';
    } else {
      action = 'COMPARE OFFERS AND STORAGE COSTS';
      tone = 'calm';
    }
  }

  return { best, avgBid, topBid, expected, netStore, action, tone, reasons };
}function App(){
  const [connectionStatus, setConnectionStatus] = useState('Checking...');

useEffect(() => {
  async function checkConnection() {
    const { error } = await supabase
      .from('crops')
      .select('id')
      .limit(1);

    setConnectionStatus(error ? 'Connection failed' : 'Connected');
  }

  checkConnection();
}, []);

useEffect(() => {
  async function loadCrops() {
    setCropsLoading(true);

    const { data: cropData, error: cropError } = await supabase
      .from('crops')
      .select('*')
      .order('created_at', { ascending: false });

    if (cropError) {
      setNotice(cropError.message);
      setCropsLoading(false);
      return;
    }

    const { data: bidData, error: bidError } = await supabase
      .from('bids')
      .select('*');

    if (bidError) {
      setNotice(bidError.message);
      setCropsLoading(false);
      return;
    }

    const loadedCrops = cropData.map(item => ({
      id: item.id,
      name: item.crop_name,
      farmer: 'Farmer',
      location: item.location,
      qty: Number(item.quantity),
      unit: item.unit,
      price: Number(item.price),
      harvest: item.harvest_date,
      quality: item.quality,
      perish: item.perishability,
      shelf: Number(item.shelf_life),
      storage: item.storage_requirements,
      image: '🌱',
      market: Number(item.market_price || 0),

      bids: bidData
        .filter(b => String(b.crop_id) === String(item.id))
        .map(b => ({
          id: b.id,
          buyer: b.buyer_name,
          price: Number(b.offered_price),
          qty: Number(b.quantity),
          valid: b.valid_until
        })),

      history: []
    }));

    setCrops(loadedCrops);

    if (loadedCrops.length > 0) {
      setSelected(loadedCrops[0].id);
    }

    setCropsLoading(false);
  }

  // Check whether a user is already logged in
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      setNotice(error.message);
      return;
    }

    if (data.session) {
      loadCrops();
    } else {
      setCropsLoading(false);
    }
  });

  // Load data after a successful login
  const { data: authListener } = supabase.auth.onAuthStateChange(
    (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setTimeout(() => loadCrops(), 0);
      }

      if (event === 'SIGNED_OUT') {
        setCrops([]);
        setCropsLoading(false);
      }
    }
  );

  return () => {
    authListener.subscription.unsubscribe();
  };
}, []);


const [language,setLanguage]=useState('English');
const [stage,setStage]=useState('splash');
const [role,setRole]=useState('Farmer');
const [name,setName]=useState('');
const [email,setEmail]=useState('');
const [password,setPassword]=useState('');
const [phone,setPhone]=useState('');
const [location,setLocation]=useState('');
const [authMode,setAuthMode]=useState('signup'); const [page,setPage]=useState('Overview'); const [crops, setCrops] = useState([]);
const [cropsLoading, setCropsLoading] = useState(true); const [selected,setSelected]=useState(initialCrops[0].id); const [query,setQuery]=useState(''); const [notice,setNotice]=useState(''); const [showAdd,setShowAdd]=useState(false);const [editingCrop, setEditingCrop] = useState(null); const [mobileOpen,setMobileOpen]=useState(false);
 const crop = crops.find(c => String(c.id) === String(selected)) || crops[0] || initialCrops[0]; const rec=recommendation(crop);
 const filtered=useMemo(()=>crops.filter(c=>c.name.toLowerCase().includes(query.toLowerCase())||c.location.toLowerCase().includes(query.toLowerCase())),[crops,query]);
 const nav=[{label:'Overview',icon:LayoutDashboard},{label:'Marketplace',icon:Store},{label:'Smart Insights',icon:ChartNoAxesCombined},{label:'Buyer Bids',icon:Handshake}];
 async function handleAuth(e) {
  e.preventDefault();
 
  setNotice('');

  const cleanEmail = email.trim().toLowerCase();

  if (authMode === 'signup') {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: name.trim(),
          role,
          phone,
          location,
          preferred_language: language
        }
      }
    });

    if (error) {
      setNotice(error.message);
      return;
    }

    if (!data.session) {
      setAuthMode('login');
      setNotice('Account created! Please confirm your email, then log in.');
      return;
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: data.user.id,
        full_name: name.trim(),
        email: cleanEmail,
        phone,
        location,
        role,
        preferred_language: language
      });

    if (profileError) {
      setNotice(profileError.message);
      return;
    }

    setStage('app');
    setNotice('Account created successfully!');
  } else {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    });

    if (error) {
      setNotice(error.message);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      setNotice(profileError.message);
      return;
    }

    if (profile) {
      setName(profile.full_name);
      setRole(profile.role);
      setLanguage(profile.preferred_language || 'English');
    } else {
      setNotice('Profile not found. Please contact support.');
      return;
    }

    setStage('app');
    setNotice('Welcome back!');
  }
}

async function handleLogout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    setNotice(error.message);
    return;
  }

  setStage('role');
setAuthMode('login');
  setName('');
  setEmail('');
  setPassword('');
  setRole('Farmer');
  setNotice('You have been logged out successfully!');
}

async function addCrop(e) {
  e.preventDefault();
  if (role !== 'Farmer') {
  setNotice('Only farmers can add crop listings.');
  return;
}

const form = e.currentTarget;
const fd = new FormData(form);
  const cropData = {
    farmer_id: (await supabase.auth.getUser()).data.user?.id,
    crop_name: fd.get('crop'),
    quantity: Number(fd.get('qty')),
    unit: 'kg',
    quality: fd.get('quality'),
    price: Number(fd.get('price')),
    location: fd.get('location'),
    harvest_date: fd.get('harvest') || null,
    shelf_life: String(fd.get('shelf') || ''),
    perishability: fd.get('perish'),
    storage_requirements: fd.get('storage'),
    market_price: Number(fd.get('market')) || null
  };

  if (!cropData.farmer_id) {
    setNotice('Please log in again before adding a crop.');
    return;
  }

  const { data, error } = await supabase
    .from('crops')
    .insert(cropData)
    .select()
    .single();

  if (error) {
    setNotice(error.message);
    return;
  }

  const item = {
    id: data.id,
    name: data.crop_name,
    farmer: name,
    location: data.location,
    qty: Number(data.quantity),
    unit: data.unit,
    price: Number(data.price),
    harvest: data.harvest_date,
    quality: data.quality,
    perish: data.perishability,
    shelf: Number(data.shelf_life),
    storage: data.storage_requirements,
    image: '🌱',
    market: Number(data.market_price || 0),
    bids: [],
    history: []
  };

  setCrops(old => [item, ...old]);
  setSelected(item.id);
  setShowAdd(false);
  setPage('Marketplace');
  setNotice('Crop listing saved successfully!');
}

async function sendBid(e) {
  e.preventDefault();
  if (role === 'Farmer') {
  setNotice('Only buyers can submit bids.');
  return;
}

  const form = e.currentTarget;
  const fd = new FormData(form);
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    setNotice('Please log in again before submitting a bid.');
    return;
  }

  const bidData = {
    crop_id: fd.get('crop'),
    buyer_id: user.id,
    buyer_name: fd.get('buyer'),
    offered_price: Number(fd.get('bidprice')),
    quantity: Number(fd.get('bidqty')),
    valid_until: fd.get('valid')
  ? new Date(fd.get('valid')).toISOString()
  : null
  };

  const { data, error } = await supabase
    .from('bids')
    .insert(bidData)
    .select()
    .single();

  if (error) {
    setNotice(error.message);
    return;
  }

  const newBid = {
    id: data.id,
    buyer: data.buyer_name,
    price: Number(data.offered_price),
    qty: Number(data.quantity),
    valid: data.valid_until
  };

  setCrops(old =>
    old.map(c =>
      String(c.id) === String(data.crop_id)
        ? { ...c, bids: [newBid, ...(c.bids || [])] }
        : c
    )
  );

  form.reset();
  setNotice('Buyer bid saved successfully!');
}
async function updateCrop(e) {
  e.preventDefault();

  if (!editingCrop) return;

  const form = e.currentTarget;
  const fd = new FormData(form);

  const updates = {
    quantity: Number(fd.get('qty')),
    price: Number(fd.get('price')),
    market_price: Number(fd.get('market')),
    location: fd.get('location'),
    harvest_date: fd.get('harvest'),
    shelf_life: Number(fd.get('shelf')),
    perishability: fd.get('perish'),
    quality: fd.get('quality'),
    storage_requirements: fd.get('storage')
  };

  const { error } = await supabase
    .from('crops')
    .update(updates)
    .eq('id', editingCrop.id)
    .eq('farmer_id', (await supabase.auth.getUser()).data.user.id);

  if (error) {
    setNotice(error.message);
    return;
  }

  setCrops(old =>
    old.map(c =>
      String(c.id) === String(editingCrop.id)
        ? {
            ...c,
            qty: updates.quantity,
            price: updates.price,
            market: updates.market_price,
            location: updates.location,
            harvest: updates.harvest_date,
            shelf: updates.shelf_life,
            perish: updates.perishability,
            quality: updates.quality,
            storage: updates.storage_requirements
          }
        : c
    )
  );

  setEditingCrop(null);
  setNotice('Crop listing updated successfully!');
}

async function deleteCrop(c) {
  const confirmed = window.confirm(
    `Are you sure you want to delete the ${c.name} listing?`
  );

  if (!confirmed) return;

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData.user) {
    setNotice('Please log in again.');
    return;
  }

  const { data, error } = await supabase
    .from('crops')
    .delete()
    .eq('id', c.id)
    .eq('farmer_id', userData.user.id)
    .select('id')
    .maybeSingle();

  if (error) {
    setNotice(error.message);
    return;
  }

  if (!data) {
    setNotice('Unable to delete this listing. Check your permissions.');
    return;
  }

  setCrops(old => old.filter(item => item.id !== c.id));
  setNotice('Crop listing deleted successfully!');
}

useEffect(() => {
  if (stage !== 'splash') return;

  const timer = setTimeout(() => {
    setStage('language');
  }, 3800);

  return () => clearTimeout(timer);
}, [stage]); 
if(stage === 'splash') return (
  <div className="farm-splash">

<div className="farm-scene" aria-hidden="true">
  <svg className="farm-landscape" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop offset="0%" stopColor="#79c9f5" />
      <stop offset="65%" stopColor="#e5f5d6" />
      <stop offset="100%" stopColor="#ffe6ad" />
    </linearGradient>
    <linearGradient id="field" x2="0" y2="1">
      <stop offset="0%" stopColor="#a5c96b" />
      <stop offset="100%" stopColor="#39733b" />
    </linearGradient>
  </defs>

  <rect width="1440" height="900" fill="url(#sky)" />
  <circle cx="1120" cy="175" r="75" fill="#f3f300" opacity=".9" />

  
{/* Distant rolling hills */}
<path
  d="M0 470 Q250 300 510 450 T1020 420 T1440 390 V900 H0Z"
  fill="#a8d58b"
/>
<path
  d="M0 540 Q300 390 620 520 T1200 470 T1440 500 V900 H0Z"
  fill="#82b85e"
/>

{/* Main paddy field */}
<path
  d="M0 600 Q350 490 720 590 T1440 550 V900 H0Z"
  fill="#a8d957"
/>
<path
  d="M0 690 Q350 590 720 680 T1440 650 V900 H0Z"
  fill="#83c94c"
/>
<path
  d="M0 780 Q350 680 720 770 T1440 740 V900 H0Z"
  fill="#64a83b"
/>
<path
  d="M0 820 Q350 730 720 820 T1440 780 V900 H0Z"
  fill="#478b38"
/>

{/* Natural grass highlights */}
<g fill="none" stroke="#e0f5a0" strokeWidth="3" opacity=".55">
  <path d="M120 760 q-12 -24 -5 -42 M130 760 q8 -30 22 -39 M260 700 q-5 -22 5 -35 M280 700 q10 -24 23 -30" />
  <path d="M520 810 q-8 -28 3 -45 M540 810 q12 -25 25 -32 M850 750 q-8 -25 0 -42 M870 750 q13 -23 25 -29" />
  <path d="M1100 820 q-10 -28 0 -45 M1120 820 q12 -25 24 -32 M1320 750 q-5 -22 5 -38" />
</g>

{/* Fine grass blades */}
<g fill="none" stroke="#edffb5" strokeWidth="2" opacity=".4">
  <path d="M80 850 l-8 -25 M95 850 l8 -30 M350 790 l-5 -28 M370 790 l12 -32" />
  <path d="M650 860 l-8 -30 M670 860 l10 -34 M980 820 l-7 -28 M1000 820 l12 -32" />
  <path d="M1230 870 l-8 -30 M1250 870 l12 -35 M1400 820 l-7 -25" />
</g>

</svg>
</div>
    <div className="farm-brand">
      <div className="farm-logo">eFarm</div>
      <h1>Growing Together.</h1>
      <p>Connecting Farmers. Empowering Markets.</p>
    </div>

    <button
      className="splash-skip"
      onClick={() => setStage('language')}
    >
      Skip intro →
    </button>
  </div>
);
if(stage==='language') return (

<div className="welcome"><div className="welcome-card"><div className="brand-mark"><Sprout size={30}/></div><p className="eyebrow">WELCOME TO eFARM</p><h1>Connecting farmers.<br/><em>Empowering markets.</em></h1><p className="muted">Choose your preferred language to continue.</p><div className="language-grid">{languages.map(l=><button className={language===l?'language selected':'language'} key={l} onClick={()=>setLanguage(l)}>{l}<ChevronRight size={16}/></button>)}</div><button className="primary full" onClick={()=>setStage('role')}>Continue <ArrowUpRight size={17}/></button><p className="tiny muted">You can change your language later in Settings.</p></div></div>);

if(stage==='role') return (
  <div className="welcome">
    <div className="welcome-card role-card">
      <div className="brand-mark"><Sprout size={30}/></div>

      <p className="eyebrow">WELCOME TO EFARM</p>
      <h1>{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted">
        {authMode === 'signup'
          ? 'Join the eFarm agricultural marketplace.'
          : 'Log in to continue to your workspace.'}
      </p>

      <form onSubmit={handleAuth}>
        {authMode === 'signup' && <>
          <p className="field-label">Choose your account type</p>

          <div className="role-list">
            {roles.map((r,i)=>{
              const icons=[Wheat,Factory,ShoppingCart,ShoppingBasket,Hotel];
              const I=icons[i];
              return (
                <button
                  type="button"
                  className={role===r?'role-option active':'role-option'}
                  key={r}
                  onClick={()=>setRole(r)}
                >
                  <I size={20}/>
                  <span>{r}</span>
                  {role===r&&<CheckCircle2 size={18}/>}
                </button>
              );
            })}
          </div>

          <label className="field-label">Full name</label>
          <input
            className="input"
            value={name}
            onChange={e=>setName(e.target.value)}
            placeholder="Enter your full name"
            required
          />

          <label className="field-label">Phone number</label>
          <input
            className="input"
            type="tel"
            value={phone}
            onChange={e=>setPhone(e.target.value)}
            placeholder="Enter phone number"
          />

          <label className="field-label">Location</label>
          <input
            className="input"
            value={location}
            onChange={e=>setLocation(e.target.value)}
            placeholder="District, State"
          />
        </>}

        <label className="field-label">Email address</label>
        <input
          className="input"
          type="email"
          value={email}
          onChange={e=>setEmail(e.target.value)}
          placeholder="Enter email address"
          required
        />

        <label className="field-label">Password</label>
        <input
          className="input"
          type="password"
          value={password}
          onChange={e=>setPassword(e.target.value)}
          placeholder="At least 6 characters"
          minLength={6}
          required
        />

        <button className="primary full" type="submit">
          {authMode === 'signup' ? 'Create account' : 'Log in'}
          <ArrowUpRight size={17}/>
        </button>
      </form>

      {notice && <p className="muted">{notice}</p>}

      <button
        className="text-button"
        onClick={()=>{
          setAuthMode(authMode==='signup'?'login':'signup');
          setNotice('');
        }}
      >
        {authMode==='signup'
          ? 'Already have an account? Log in'
          : "Don't have an account? Sign up"}
      </button>

      
    </div>
  </div>
);
 return <div className="app-shell"><aside className={mobileOpen?'sidebar open':'sidebar'}><div className="logo"><span className="logo-icon"><Sprout size={23}/></span><span>eFarm<small>MARKET INTELLIGENCE</small></span><button className="close-menu" onClick={()=>setMobileOpen(false)}><X/></button></div><div className="profile-mini"><div className="avatar">{name.charAt(0).toUpperCase()}</div><div><b>{name}</b><small>{role}</small></div></div><div className="nav-caption">WORKSPACE</div><nav>{nav.map(n=><button key={n.label} className={page===n.label?'nav-item active':'nav-item'} onClick={()=>{setPage(n.label);setMobileOpen(false)}}><n.icon size={18}/>{n.label}{n.label==='Buyer Bids'&&<span className="nav-count">{crops.reduce((s,c)=>s+c.bids.length,0)}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="eco-note"><Leaf size={18}/><b>Designed thoughtfully</b><p>Lightweight, accessible and built to reduce digital waste.</p></div><button className="nav-item" onClick={()=>setNotice('Settings demo: language is '+language+'.')}><Settings size={18}/>Settings</button><button className="nav-item" onClick={()=>setStage('language')}><Languages size={18}/>Change language</button>
<button className="nav-item" onClick={handleLogout}><LogOut size={18}/>Logout</button>
</div></aside>
 <main className="main"><header className="topbar"><button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><span className="demo-tag">DEMO DATA</span>
<span className="demo-tag">{connectionStatus}</span><button className="icon-button" onClick={()=>setNotice('You are all caught up.')}><Bell size={18}/><i/></button><div className="avatar small-avatar">{name.charAt(0).toUpperCase()}</div></div></header>
 {notice&&<div className="toast"><Info size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
 <div className="content"><div className="page-heading"><div><p className="eyebrow">
  {new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).toUpperCase()} · DEMONSTRATION
</p><h1>{page==='Overview'?`Good evening, ${name.split(' ')[0]}.`:page}</h1><p className="muted">{page==='Overview'?'Here is what is happening with your crops and the market today.':page==='Marketplace'?'Explore produce listings and compare available opportunities.':page==='Smart Insights'?'Understand crop risk, buyer offers and possible selling decisions.':'Review offers submitted by interested buyers.'}</p></div>{role === 'Farmer' && (
  <button className="primary" onClick={()=>setShowAdd(true)}>
    <Plus size={17}/> Add crop
  </button>
)}</div>
 {page==='Overview'&&<><div className="stats-grid"><Stat icon={Package} label="Active listings" value={crops.length} note="Across your marketplace"/><Stat icon={Handshake} label="Buyer bids" value={crops.reduce((s,c)=>s+c.bids.length,0)} note="Offers received in demo"/><Stat icon={TrendingUp} label="Best available bid" value={currency(rec.best)+'/kg'} note={`${crop.name} · illustrative`} /><Stat icon={Leaf} label="Crops to review" value={crops.filter(c=>c.perish==='High').length} note="Highly perishable listings"/></div><div className="section-title"><div><h2>Priority market insight</h2><p className="muted">A quick look at your selected crop</p></div><button className="link-button" onClick={()=>setPage('Smart Insights')}>View all insights <ChevronRight size={16}/></button></div><div className="insight-feature"><div className="insight-left"><div className="insight-top"><span className="soft-icon"><Leaf size={18}/></span><span className="pill warning">{crop.perish} perishability</span></div><p className="eyebrow">SELL-OR-STORE ASSISTANT</p><h2>{rec.action}</h2><p>{rec.reasons[0]}</p><button className="white-button" onClick={()=>setPage('Smart Insights')}>See full comparison <ArrowUpRight size={16}/></button></div><div className="insight-right"><div className="crop-emoji">{crop.image}</div><div><small>Selected crop</small><h3>{crop.name}</h3><p><MapPin size={13}/> {crop.location}</p></div><div className="vertical-line"/><div><small>Best buyer bid</small><h3>{currency(rec.best)}<small>/kg</small></h3><p className="positive">{rec.best>=crop.market?'Above':'Compared with'} market average</p></div></div></div><div className="two-col"><div className="panel"><div className="panel-heading"><div><h3>Your crop listings</h3><p className="muted">Recently listed produce</p></div><button className="link-button" onClick={()=>setPage('Marketplace')}>View all</button></div>{crops.slice(0,4).map(c=><button className="crop-row" key={c.id} onClick={()=>{setSelected(c.id);setPage('Smart Insights')}}><span className="crop-thumb">{c.image}</span><span className="crop-info"><b>{c.name}</b><small>{c.qty} kg · {c.location}</small></span><span className="crop-price">{currency(c.price)}<small>/kg asking</small></span><ChevronRight size={17} className="subtle-icon"/></button>)}</div><div className="panel"><div className="panel-heading"><div><h3>Market price movement</h3><p className="muted">{crop.name} · sample weekly data</p></div><span className="pill neutral">7 days</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height={205}><LineChart data={crop.history.length?crop.history:initialCrops[0].history} margin={{top:12,right:8,left:-22,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eee8"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#87938a'}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#87938a'}}/><Tooltip formatter={v=>[`₹${v}/kg`,'Price']}/><Line type="monotone" dataKey="price" stroke="#2d7950" strokeWidth={3} dot={{r:3,fill:'#2d7950'}}/></LineChart></ResponsiveContainer></div><p className="chart-foot"><Info size={13}/> Sample values only. Not live market data.</p></div></div></>}
 {page==='Marketplace'&&<><div className="toolbar"><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search crops or locations..."/></div><span className="muted small-text">{filtered.length} listings</span></div><div className="market-grid">{filtered.map(c=><div className="market-card" key={c.id}><div className="market-image"><span>{c.image}</span><span className={`pill ${c.perish==='High'?'danger':c.perish==='Medium'?'warning':'success'}`}>{c.perish} perishability</span></div><div className="market-body"><div className="market-title"><h3>{c.name}</h3><span className="price">{currency(c.price)}<small>/kg</small></span></div><p className="muted"><MapPin size={13}/> {c.location}</p><div className="market-meta"><span><Package size={14}/>{c.qty.toLocaleString()} kg</span><span><Clock3 size={14}/>{c.shelf} days est.</span></div><div className="market-bottom">
  <span className="muted">{c.bids.length} buyer bids</span>

  <button className="outline-button" onClick={()=>{setSelected(c.id);setPage('Smart Insights')}}>
    View insights <ChevronRight size={15}/>
  </button>

  {role === 'Farmer' && (
    <>
      <button className="outline-button" onClick={()=>{
  setEditingCrop(c);
  setSelected(c.id);
}}>
  Edit
</button>
      <button
  className="outline-button"
  onClick={() => deleteCrop(c)}
>
  Delete
</button>
    </>
  )}
</div></div></div>)}</div></>}
 {page==='Smart Insights'&&<><div className="selector-panel"><label htmlFor="cropselect">Select a crop listing</label><select
  id="cropselect"
  value={selected ?? ''}
  onChange={e => setSelected(e.target.value)}
>{crops.map(c=><option value={c.id} key={c.id}>{c.name} — {c.location}</option>)}</select><span className="pill neutral">Sample data · illustrative only</span></div><div className="detail-grid"><div className="panel crop-detail"><div className="detail-hero"><div className="big-emoji">{crop.image}</div><div><p className="eyebrow">CROP CONDITION & STORAGE</p><h2>{crop.name}</h2><p className="muted"><MapPin size={14}/> {crop.location}</p></div></div><div className="detail-stats"><div><small>Perishability</small><b className={crop.perish==='High'?'danger-text':crop.perish==='Medium'?'warning-text':'green-text'}>{crop.perish}</b></div><div><small>Estimated shelf life</small><b>{crop.shelf} days*</b></div><div><small>Available quantity</small><b>{crop.qty.toLocaleString()} kg</b></div></div><div className="storage-box"><h4><Leaf size={16}/> Suggested storage conditions</h4><p>{crop.storage}</p><small>*Indicative demo estimate only. Actual shelf life depends on variety, maturity, handling, temperature and humidity.</small></div><div className="panel-subhead"><h3>Market price trend</h3><span className="pill neutral">7 days · sample</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height={190}><LineChart data={crop.history.length?crop.history:initialCrops[0].history}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eee8"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:11}}/><Tooltip formatter={v=>[`₹${v}/kg`,'Price']}/><Line type="monotone" dataKey="price" stroke="#2d7950" strokeWidth={3}/></LineChart></ResponsiveContainer></div></div><div className="right-stack"><div className="recommend-card"><div className="recommend-header"><span className="recommend-icon"><ChartNoAxesCombined size={19}/></span><span className="pill warning">Decision support</span></div><p className="eyebrow">OUR SUGGESTION BASED ON DEMO RULES</p><h2>{rec.action}</h2><p className="muted">This is guidance, not a guaranteed prediction. Review the factors below before deciding.</p><ul className="reason-list">{rec.reasons.map((r,i)=><li key={i}><CheckCircle2 size={16}/><span>{r}</span></li>)}</ul><div className="recommend-caution"><ShieldCheck size={17}/><span>You remain in control. eFarm will never accept a bid or sell produce automatically.</span></div></div><div className="panel"><div className="panel-heading"><div><h3>Bid snapshot</h3><p className="muted">Offers submitted by buyers</p></div></div><div className="bid-metrics"><div><small>Highest bid</small><b className="green-text">{currency(rec.best)}/kg</b></div><div><small>Average bid</small><b>{currency(rec.avgBid)}/kg</b></div><div><small>Market average</small><b>{currency(crop.market)}/kg</b></div></div><p className="chart-foot"><Info size={13}/> Buyer bids shown here are demonstration records.</p></div></div></div><div className="panel comparison-panel"><div className="panel-heading"><div><h3>Sell now vs. store</h3><p className="muted">Compare estimated outcomes before making a decision.</p></div></div><div className="compare-grid"><div className="compare-option"><span className="compare-label">OPTION A</span><h3>Sell now</h3><div className="compare-price">{currency(rec.best)}<small>/kg</small></div><p>Best currently displayed buyer offer</p><ul><li>Uses an actual bid in this demo dataset</li><li>Avoids additional storage time and cost</li><li>Confirm buyer quantity and delivery terms</li></ul></div><div className="compare-option store-option"><span className="compare-label">OPTION B</span><h3>Store and sell later</h3><div className="compare-price">{currency(rec.expected)}<small>/kg*</small></div><p>Illustrative scenario, not a forecast</p><ul><li>Estimated storage cost: ₹2/kg (editable assumption)</li><li>Net scenario after storage: {currency(rec.netStore)}/kg*</li><li>May involve spoilage and price uncertainty</li></ul></div></div><div className="assumption-note"><AlertTriangle size={16}/><span>*Future price uses a simple illustrative assumption (+8%) solely to demonstrate the comparison. It is not a prediction or live market data. Real recommendations require verified market data, storage cost, crop condition and storage availability.</span></div></div></>}
 {page==='Buyer Bids'&&<><div className="panel"><div className="panel-heading"><div><h3>Buyer offers across your listings</h3><p className="muted">Compare bid prices, requested quantities and validity.</p></div><span className="pill neutral">Demo offers</span></div>{crops.flatMap(c=>c.bids.map((b,i)=>({...b,crop:c.name,cropId:c.id,key:`${c.id}-${i}`}))).sort((a,b)=>b.price-a.price).map(b=><div className="all-bid-row" key={b.key}><div className="bid-crop"><span className="crop-thumb">{crops.find(c=>c.id===b.cropId)?.image}</span><div><b>{b.crop}</b><small>{b.buyer}</small></div></div><div><small>Offer price</small><b className="green-text">{currency(b.price)}/kg</b></div><div><small>Quantity requested</small><b>{b.qty} kg</b></div><div><small>Valid until</small><b>{b.valid}</b></div><button className="outline-button" onClick={()=>{setSelected(b.cropId);setPage('Smart Insights')}}>Compare <ChevronRight size={14}/></button></div>)}</div>{role !== 'Farmer' && (
<div className="panel bid-form-panel"><div><h3>Try adding a buyer bid</h3><p className="muted">This adds a demonstration offer to the selected crop. No real buyer is contacted.</p></div><form className="bid-form" onSubmit={sendBid}><select
  name="crop"
  value={selected ?? ''}
  onChange={e => setSelected(e.target.value)}
  required
>{crops.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select><input name="buyer" required placeholder="Buyer / business name"/><input name="bidprice" type="number" min="1" step="0.5" required placeholder="Bid ₹ per kg"/><input name="bidqty" type="number" min="1" required placeholder="Quantity in kg"/><input name="valid" type="datetime-local" required /><button className="primary" type="submit">Add demo bid</button></form></div>
)}
</>}
 <footer className="footer"><span>© 2026 eFarm · Connecting Farmers. Empowering Markets.</span><span><ShieldCheck size={14}/> Privacy-first · Lightweight · Accessible</span></footer></div></main>
 {showAdd&&<div className="modal-backdrop" onClick={()=>setShowAdd(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><p className="eyebrow">MARKETPLACE</p><h2>Add a crop listing</h2></div><button className="icon-button" onClick={()=>setShowAdd(false)}><X/></button></div><form className="add-form" onSubmit={addCrop}><label>Crop name<input name="crop" required placeholder="e.g. Green chilli"/></label><div className="form-row"><label>Quantity (kg)<input name="qty" type="number" min="1" required/></label><label>Expected price (₹/kg)<input name="price" type="number" min="1" required/></label></div><div className="form-row"><label>Market average (₹/kg)<input name="market" type="number" min="1" required/></label><label>Harvest date<input name="harvest" type="date" required/></label></div><div className="form-row"><label>Perishability<select name="perish"><option>High</option><option>Medium</option><option>Low</option></select></label><label>Estimated shelf life (days)<input name="shelf" type="number" min="1" required/></label></div><label>Quality grade<select name="quality"><option>Grade A</option><option>Grade B</option><option>Grade C</option></select></label><label>Location<input name="location" required placeholder="District, State"/></label><label>Storage requirements<textarea name="storage" rows="2" placeholder="Describe suitable storage conditions"/></label><div className="modal-note"><Info size={15}/> Shelf life is an estimate. Add crop-specific and local storage guidance before using this for real decisions.</div><button className="primary full" type="submit">Save listing</button></form></div></div>}
{editingCrop && (
  <div className="modal-backdrop" onClick={() => setEditingCrop(null)}>
    <div className="modal" onClick={e => e.stopPropagation()}>
      <div className="modal-heading">
        <div>
          <p className="eyebrow">MARKETPLACE</p>
          <h2>Edit crop listing</h2>
        </div>
        <button className="icon-button" onClick={() => setEditingCrop(null)}>
          <X />
        </button>
      </div>

      <form className="add-form" onSubmit={updateCrop}>
        <label>
          Crop name
          <input value={editingCrop.name} disabled />
        </label>

        <div className="form-row">
          <label>
            Quantity (kg)
            <input name="qty" type="number" min="1" defaultValue={editingCrop.qty} required />
          </label>
          <label>
            Expected price (₹/kg)
            <input name="price" type="number" min="1" defaultValue={editingCrop.price} required />
          </label>
        </div>

        <div className="form-row">
          <label>
            Market average (₹/kg)
            <input name="market" type="number" min="1" defaultValue={editingCrop.market} required />
          </label>
          <label>
            Harvest date
            <input name="harvest" type="date" defaultValue={editingCrop.harvest || ''} />
          </label>
        </div>

        <div className="form-row">
          <label>
            Perishability
            <select name="perish" defaultValue={editingCrop.perish}>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </label>

          <label>
            Shelf life (days)
            <input name="shelf" type="number" min="1" defaultValue={editingCrop.shelf} required />
          </label>
        </div>

        <label>
          Quality grade
          <select name="quality" defaultValue={editingCrop.quality}>
            <option>Grade A</option>
            <option>Grade B</option>
            <option>Grade C</option>
          </select>
        </label>

        <label>
          Location
          <input name="location" defaultValue={editingCrop.location} required />
        </label>

        <label>
          Storage requirements
          <textarea name="storage" rows="2" defaultValue={editingCrop.storage || ''} />
        </label>

        <button className="primary full" type="submit">
          Save changes
        </button>

        <button
          className="outline-button"
          type="button"
          onClick={() => setEditingCrop(null)}
        >
          Cancel
        </button>
      </form>
    </div>
  </div>
)}
 </div>
}
function Stat({icon:Icon,label,value,note}){return <div className="stat-card"><span className="stat-icon"><Icon size={19}/></span><p>{label}</p><h2>{value}</h2><small>{note}</small></div>}

createRoot(document.getElementById('root')).render(<App/>);
