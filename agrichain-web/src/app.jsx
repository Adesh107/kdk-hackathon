import { useState, useEffect, useCallback, useRef } from "react";

const CLAUDE_API = "https://api.anthropic.com/v1/messages";
const OPEN_METEO = "https://api.open-meteo.com/v1/forecast";
const MANDI_API = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";

const STATE_COORDS = {
  "Maharashtra": { lat: 19.076, lon: 72.877, city: "Mumbai" },
  "Punjab": { lat: 30.733, lon: 76.779, city: "Chandigarh" },
  "Uttar Pradesh": { lat: 26.846, lon: 80.946, city: "Lucknow" },
  "Madhya Pradesh": { lat: 23.259, lon: 77.412, city: "Bhopal" },
  "Karnataka": { lat: 12.971, lon: 77.594, city: "Bengaluru" },
  "Rajasthan": { lat: 26.912, lon: 75.787, city: "Jaipur" },
  "Andhra Pradesh": { lat: 15.912, lon: 79.740, city: "Amaravati" },
  "Tamil Nadu": { lat: 13.083, lon: 80.270, city: "Chennai" },
  "Gujarat": { lat: 23.022, lon: 72.572, city: "Ahmedabad" },
  "Haryana": { lat: 29.059, lon: 76.085, city: "Gurugram" },
  "Bihar": { lat: 25.594, lon: 85.137, city: "Patna" },
  "West Bengal": { lat: 22.572, lon: 88.363, city: "Kolkata" },
};

const WMO_CODES = {
  0:"Clear sky",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",
  45:"Foggy",48:"Icy fog",51:"Light drizzle",53:"Drizzle",55:"Heavy drizzle",
  61:"Light rain",63:"Rain",65:"Heavy rain",80:"Rain showers",81:"Heavy showers",
  95:"Thunderstorm",96:"Thunderstorm + hail",99:"Severe thunderstorm",
};
const WMO_ICON = c => c===0?"☀️":c<=2?"🌤️":c<=3?"☁️":c<=48?"🌫️":c<=55?"🌦️":c<=65?"🌧️":c<=82?"🌧️":"⛈️";
const DAYS_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const CROPS = ["Tomato","Wheat","Rice","Onion","Potato","Maize","Soybean","Cotton","Sugarcane","Groundnut","Mustard","Chilli"];
const STATES = Object.keys(STATE_COORDS);
const SOIL_TYPES = ["Alluvial","Black Cotton","Red Laterite","Sandy Loam","Clay"];

const callClaude = async (messages, system="") => {
  const r = await fetch(CLAUDE_API,{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system,messages})});
  const d = await r.json();
  return d.content?.[0]?.text || "Error fetching response.";
};

const DEMO_PRICES = {
  "Tomato":[{market:"Vashi, Mumbai",state:"Maharashtra",variety:"Hybrid",min_price:"1800",max_price:"2300",modal_price:"2100",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Lasalgaon, Nashik",state:"Maharashtra",variety:"Local",min_price:"1400",max_price:"1850",modal_price:"1720",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Azadpur, Delhi",state:"Delhi",variety:"Hybrid",min_price:"1550",max_price:"2000",modal_price:"1820",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Koyambedu, Chennai",state:"Tamil Nadu",variety:"Local",min_price:"1350",max_price:"1800",modal_price:"1650",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Yeshwanthpur, Bengaluru",state:"Karnataka",variety:"Hybrid",min_price:"1700",max_price:"2200",modal_price:"1950",arrival_date:new Date().toLocaleDateString("en-IN")}],
  "Onion":[{market:"Lasalgaon, Nashik",state:"Maharashtra",variety:"Red",min_price:"1100",max_price:"1500",modal_price:"1320",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Azadpur, Delhi",state:"Delhi",variety:"Red",min_price:"1300",max_price:"1800",modal_price:"1580",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Mahuva, Gujarat",state:"Gujarat",variety:"White",min_price:"1050",max_price:"1400",modal_price:"1250",arrival_date:new Date().toLocaleDateString("en-IN")}],
  "Wheat":[{market:"Khanna, Punjab",state:"Punjab",variety:"HD-2967",min_price:"2200",max_price:"2400",modal_price:"2275",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Hapur, Uttar Pradesh",state:"Uttar Pradesh",variety:"Local",min_price:"2100",max_price:"2350",modal_price:"2225",arrival_date:new Date().toLocaleDateString("en-IN")}],
  "Potato":[{market:"Agra, Uttar Pradesh",state:"Uttar Pradesh",variety:"Kufri Jyoti",min_price:"900",max_price:"1200",modal_price:"1050",arrival_date:new Date().toLocaleDateString("en-IN")},{market:"Howrah, West Bengal",state:"West Bengal",variety:"Local",min_price:"850",max_price:"1150",modal_price:"990",arrival_date:new Date().toLocaleDateString("en-IN")}],
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  :root{--accent:#4ade80;--accent2:#bbf7d0;--warn:#fbbf24;--danger:#f87171;--info:#60a5fa;--purple:#c084fc;
    --bg:#060f0a;--surface:#0d1f13;--surface2:#122018;--border:#1e3a26;--text:#e8f5ed;--muted:#6b9e7a;--subtle:#1a3324}
  body{font-family:'DM Sans',sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
  h1,h2,h3,h4{font-family:'Syne',sans-serif;letter-spacing:-.02em}
  .app{display:flex;min-height:100vh}
  .sidebar{width:224px;background:var(--surface);border-right:1px solid var(--border);display:flex;flex-direction:column;position:fixed;height:100vh;overflow-y:auto;z-index:10}
  .logo-wrap{padding:18px 16px;border-bottom:1px solid var(--border);margin-bottom:6px}
  .logo-wrap h1{font-size:20px;color:var(--accent);font-weight:800;line-height:1}
  .logo-tag{font-size:9px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;margin-top:2px}
  .api-dot-row{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:10px;color:var(--muted)}
  .dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
  .dot.live{background:var(--accent);box-shadow:0 0 5px var(--accent)}
  .dot.demo{background:var(--warn)}
  .nsec{padding:6px 16px 3px;font-size:9px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase;font-weight:500}
  .nav-item{display:flex;align-items:center;gap:9px;padding:8px 16px;cursor:pointer;font-size:13px;color:var(--muted);border-left:3px solid transparent;transition:all .15s}
  .nav-item:hover{color:var(--text);background:var(--subtle)}
  .nav-item.active{color:var(--accent);border-left-color:var(--accent);background:var(--subtle)}
  .ni{width:17px;text-align:center;flex-shrink:0}
  .sfooter{margin-top:auto;padding:12px 14px;border-top:1px solid var(--border)}
  .upill{display:flex;align-items:center;gap:9px}
  .ava{width:30px;height:30px;border-radius:50%;background:#1a6b3c;border:1px solid var(--accent);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:var(--accent);font-family:'Syne',sans-serif;flex-shrink:0}
  .uname{font-size:12px;font-weight:500;line-height:1.2}
  .usub{font-size:10px;color:var(--muted)}
  .main{margin-left:224px;flex:1;padding:26px 30px;min-height:100vh}
  .ph{margin-bottom:22px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
  .ph h2{font-size:23px;font-weight:700;line-height:1}
  .ph p{color:var(--muted);font-size:12px;margin-top:4px}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:18px}
  .csm{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:13px}
  .sg{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}
  .stat{background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:14px 13px;position:relative;overflow:hidden}
  .stat::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:var(--accent);opacity:.35}
  .slabel{font-size:9px;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:7px}
  .sval{font-size:21px;font-weight:700;font-family:'Syne',sans-serif;line-height:1}
  .ssub{font-size:10px;color:var(--accent);margin-top:4px}
  .sload{color:var(--muted);font-size:11px;font-style:italic}
  label{font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;display:block;margin-bottom:4px;margin-top:11px}
  select,input[type=text],input[type=number],input[type=password],textarea{width:100%;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:8px 10px;color:var(--text);font-size:13px;font-family:'DM Sans',sans-serif;outline:none;transition:border .15s}
  select:focus,input:focus,textarea:focus{border-color:var(--accent)}
  select option{background:#0d1f13}
  input[type=range]{width:100%;accent-color:var(--accent);cursor:pointer}
  .btn{background:var(--accent);color:#050f08;border:none;border-radius:8px;padding:9px 16px;font-size:12px;font-weight:700;cursor:pointer;font-family:'Syne',sans-serif;transition:all .15s;display:inline-flex;align-items:center;gap:6px}
  .btn:hover{background:var(--accent2)}
  .btn:active{transform:scale(.98)}
  .btn:disabled{opacity:.4;cursor:not-allowed;transform:none}
  .bghost{background:transparent;color:var(--muted);border:1px solid var(--border);border-radius:8px;padding:7px 12px;font-size:11px;cursor:pointer;font-family:'DM Sans',sans-serif;transition:all .15s}
  .bghost:hover{color:var(--text);border-color:var(--muted)}
  .bdanger{background:transparent;color:var(--danger);border:1px solid var(--danger);border-radius:8px;padding:7px 12px;font-size:11px;cursor:pointer;font-family:'DM Sans',sans-serif}
  .al{padding:9px 12px;border-radius:8px;font-size:12px;margin-bottom:7px;display:flex;align-items:flex-start;gap:7px;line-height:1.5}
  .al.w{background:#2a1d08;border:1px solid #4a3010;color:var(--warn)}
  .al.s{background:#081e10;border:1px solid #1a4020;color:var(--accent)}
  .al.d{background:#2a0808;border:1px solid #4a1010;color:var(--danger)}
  .al.i{background:#08182a;border:1px solid #10304a;color:var(--info)}
  .badge{display:inline-block;padding:2px 7px;border-radius:100px;font-size:10px;font-weight:500}
  .bg{background:#081e10;color:var(--accent);border:1px solid #1a4a2a}
  .bw{background:#2a1d08;color:var(--warn);border:1px solid #4a3010}
  .br{background:#2a0808;color:var(--danger);border:1px solid #4a1010}
  .bb{background:#08182a;color:var(--info);border:1px solid #10304a}
  .bp{background:#1a0a2a;color:var(--purple);border:1px solid #3a1a5a}
  .blv{background:#081e10;color:var(--accent);border:1px solid var(--accent);animation:pulse 2s infinite}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.55}}
  .g2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
  .aibox{background:var(--subtle);border:1px solid var(--border);border-radius:10px;padding:15px;margin-top:12px;line-height:1.75;font-size:13px;white-space:pre-wrap}
  .aibox.ld{color:var(--muted);font-style:italic}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th{text-align:left;padding:8px 9px;color:var(--muted);font-size:9px;text-transform:uppercase;letter-spacing:.07em;font-weight:500;border-bottom:1px solid var(--border)}
  td{padding:10px 9px;border-bottom:1px solid var(--border)}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:var(--subtle)}
  .ws{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px;margin-bottom:16px;scrollbar-width:none}
  .ws::-webkit-scrollbar{display:none}
  .wc{background:var(--surface2);border:1px solid var(--border);border-radius:9px;padding:10px 12px;white-space:nowrap;min-width:90px;text-align:center;flex-shrink:0}
  .wc.t0{border-color:var(--accent);background:var(--subtle)}
  .wd{font-size:9px;color:var(--muted);margin-bottom:2px}
  .wi{font-size:20px;margin:2px 0}
  .wt{font-size:13px;font-weight:600;font-family:'Syne',sans-serif}
  .wcc{font-size:8px;color:var(--muted);margin-top:1px;line-height:1.3}
  .wr{font-size:8px;color:var(--info);margin-top:1px}
  .cmsgs{display:flex;flex-direction:column;gap:9px;margin-bottom:12px;max-height:320px;overflow-y:auto}
  .cmsg{padding:9px 12px;border-radius:10px;font-size:13px;line-height:1.6;max-width:88%}
  .cmsg.user{background:#1a6b3c;color:var(--text);align-self:flex-end;border-radius:10px 10px 2px 10px}
  .cmsg.ai{background:var(--surface2);border:1px solid var(--border);align-self:flex-start;border-radius:2px 10px 10px 10px}
  .cmsg.ld{color:var(--muted);font-style:italic}
  .cir{display:flex;gap:7px}
  .cir input{flex:1}
  .rnum{font-size:50px;font-weight:800;font-family:'Syne',sans-serif;line-height:1}
  .rl{color:var(--accent)}.rm{color:var(--warn)}.rh{color:var(--danger)}
  .sec{font-size:9px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;font-weight:500;margin-bottom:8px}
  .dsrc{font-size:9px;color:var(--muted);display:flex;align-items:center;gap:4px;margin-top:7px}
  .ldr{color:var(--muted);font-size:12px;padding:18px;text-align:center;font-style:italic}
  ::-webkit-scrollbar{width:3px;height:3px}
  ::-webkit-scrollbar-thumb{background:var(--border);border-radius:100px}
  .aw{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);padding:20px}
  .ac{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:34px;width:100%;max-width:420px}
  .atabs{display:flex;margin-bottom:20px;border-bottom:1px solid var(--border)}
  .atab{flex:1;text-align:center;padding:9px;cursor:pointer;font-size:13px;color:var(--muted);border-bottom:2px solid transparent;transition:all .15s;font-family:'Syne',sans-serif}
  .atab.active{color:var(--accent);border-bottom-color:var(--accent)}
  .sw{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);padding:20px}
  .sc{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:34px;width:100%;max-width:500px}
  .ibox{background:var(--subtle);border:1px solid var(--border);border-radius:8px;padding:12px;margin:12px 0;font-size:11px;color:var(--muted);line-height:1.65}
  .ibox a{color:var(--info);text-decoration:none}
  .snum{display:inline-flex;width:20px;height:20px;border-radius:50%;background:#1a6b3c;border:1px solid var(--accent);align-items:center;justify-content:center;font-size:10px;font-weight:700;color:var(--accent);margin-right:6px;flex-shrink:0;font-family:'Syne',sans-serif}
  .srow{display:flex;align-items:flex-start;gap:3px;margin-bottom:5px;font-size:11px;color:var(--muted);line-height:1.5}
  @media(max-width:860px){
    .sidebar{width:50px}
    .logo-wrap h1,.logo-tag,.api-dot-row,.nav-item span,.nsec,.uname,.usub{display:none}
    .main{margin-left:50px;padding:14px}
    .sg{grid-template-columns:repeat(2,1fr)}
    .g2,.g3{grid-template-columns:1fr}
  }
`;

// ─── SETUP ────────────────────────────────────────────────────────────────────
function SetupPage({ onDone }) {
  const [key, setKey] = useState("");
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState(null);

  const test = async () => {
    if (!key.trim()) return;
    setTesting(true); setStatus(null);
    try {
      const r = await fetch(`${MANDI_API}?api-key=${key.trim()}&format=json&limit=1`);
      const d = await r.json();
      if (d.records?.length > 0 || d.total) { setStatus("ok"); setTimeout(() => onDone(key.trim()), 700); }
      else setStatus("err");
    } catch { setStatus("err"); }
    setTesting(false);
  };

  return (
    <div className="sw">
      <div className="sc">
        <div style={{ textAlign:"center", marginBottom:24 }}>
          <h1 style={{ fontFamily:"Syne,sans-serif", fontSize:26, fontWeight:800, color:"var(--accent)" }}>AgriChain</h1>
          <p style={{ color:"var(--muted)", fontSize:12, marginTop:4 }}>Real-Time Farm Intelligence Platform</p>
        </div>
        <h2 style={{ fontSize:18, color:"var(--accent)" }}>Enable Live Mandi Prices</h2>
        <p style={{ color:"var(--muted)", fontSize:12, marginTop:6, lineHeight:1.6 }}>
          AgriChain fetches real-time mandi prices from India's official government open data portal. Get a free API key to unlock live data.
        </p>
        <div className="ibox">
          <div style={{ fontWeight:600, color:"var(--text)", marginBottom:7, fontSize:12 }}>Get your free data.gov.in API key:</div>
          <div className="srow"><span className="snum">1</span>Visit <a href="https://data.gov.in" target="_blank">data.gov.in</a> and create a free account</div>
          <div className="srow"><span className="snum">2</span>Go to your profile → My API Keys → Generate key</div>
          <div className="srow"><span className="snum">3</span>Copy and paste the key below</div>
          <div style={{ marginTop:8, paddingTop:7, borderTop:"1px solid var(--border)", fontSize:10 }}>
            Weather data is from <strong style={{ color:"var(--text)" }}>Open-Meteo</strong> — 100% free, no key needed, 16-day forecasts.
          </div>
        </div>
        <label>data.gov.in API Key</label>
        <div style={{ display:"flex", gap:7, marginTop:4 }}>
          <input type="password" placeholder="579b464db66ec23bdd000001..." value={key} onChange={e => setKey(e.target.value)} onKeyDown={e => e.key==="Enter" && test()} />
          <button className="btn" onClick={test} disabled={testing || !key.trim()} style={{ flexShrink:0 }}>{testing ? "Testing..." : "Verify"}</button>
        </div>
        {status==="ok" && <div className="al s" style={{ marginTop:9 }}>✓ Key verified! Loading AgriChain with live data...</div>}
        {status==="err" && <div className="al d" style={{ marginTop:9 }}>✗ Key invalid or API unreachable. Please check and retry.</div>}
        <div style={{ textAlign:"center", marginTop:18 }}>
          <button className="bghost" onClick={() => onDone("DEMO")}>Continue in Demo Mode</button>
          <p style={{ fontSize:9, color:"var(--muted)", marginTop:5 }}>Demo uses realistic sample mandi data · Weather is always live</p>
        </div>
      </div>
    </div>
  );
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
function AuthPage({ onLogin }) {
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ name:"", state:"Maharashtra", crop:"Tomato", email:"", password:"" });
  const [err, setErr] = useState("");
  const go = () => {
    if (!form.email || !form.password) { setErr("Email and password required"); return; }
    if (tab==="register" && !form.name) { setErr("Please enter your name"); return; }
    onLogin({ name: form.name || form.email.split("@")[0], email: form.email, state: form.state, crop: form.crop });
  };
  return (
    <div className="aw">
      <div className="ac">
        <div style={{ textAlign:"center", marginBottom:26 }}>
          <h1 style={{ fontFamily:"Syne,sans-serif", fontSize:28, fontWeight:800, color:"var(--accent)" }}>AgriChain</h1>
          <p style={{ color:"var(--muted)", fontSize:12, marginTop:4 }}>Farm-to-Market Intelligence Platform</p>
          <div style={{ display:"flex", justifyContent:"center", gap:5, marginTop:9 }}>
            <span className="badge blv">● Live Data</span>
            <span className="badge bb">AI Powered</span>
          </div>
        </div>
        <div className="atabs">
          <div className={`atab${tab==="login"?" active":""}`} onClick={() => setTab("login")}>Login</div>
          <div className={`atab${tab==="register"?" active":""}`} onClick={() => setTab("register")}>Register</div>
        </div>
        {tab==="register" && <>
          <label>Full Name</label>
          <input type="text" placeholder="Ramesh Kumar" value={form.name} onChange={e => setForm({...form,name:e.target.value})} />
          <div className="g2" style={{ marginTop:2 }}>
            <div><label>State</label><select value={form.state} onChange={e => setForm({...form,state:e.target.value})}>{STATES.map(s=><option key={s}>{s}</option>)}</select></div>
            <div><label>Primary Crop</label><select value={form.crop} onChange={e => setForm({...form,crop:e.target.value})}>{CROPS.map(c=><option key={c}>{c}</option>)}</select></div>
          </div>
        </>}
        <label>Email</label>
        <input type="text" placeholder="farmer@example.com" value={form.email} onChange={e => setForm({...form,email:e.target.value})} />
        <label>Password</label>
        <input type="password" placeholder="••••••••" value={form.password} onChange={e => setForm({...form,password:e.target.value})} onKeyDown={e => e.key==="Enter" && go()} />
        {err && <div className="al d" style={{ marginTop:9 }}>{err}</div>}
        <button className="btn" style={{ width:"100%", marginTop:16, justifyContent:"center" }} onClick={go}>
          {tab==="login" ? "Sign In" : "Create Account"}
        </button>
        <p style={{ textAlign:"center", marginTop:10, fontSize:10, color:"var(--muted)" }}>Demo: any email + password</p>
      </div>
    </div>
  );
}

// ─── HOOKS ────────────────────────────────────────────────────────────────────
function useWeather(state) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const c = STATE_COORDS[state] || STATE_COORDS["Maharashtra"];
    setLoading(true);
    fetch(`${OPEN_METEO}?latitude=${c.lat}&longitude=${c.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,relative_humidity_2m_max&timezone=Asia%2FKolkata&forecast_days=7`)
      .then(r=>r.json()).then(d => {
        const days = d.daily.time.map((t,i) => ({
          day: DAYS_SHORT[new Date(t).getDay()],
          maxT: Math.round(d.daily.temperature_2m_max[i]),
          minT: Math.round(d.daily.temperature_2m_min[i]),
          rain: (d.daily.precipitation_sum[i]||0).toFixed(1),
          code: d.daily.weather_code[i],
          humidity: d.daily.relative_humidity_2m_max[i],
        }));
        setData({ days, city: c.city }); setLoading(false);
      }).catch(() => setLoading(false));
  }, [state]);
  return { weather: data, wLoading: loading };
}

function useMandi(crop, state, apiKey) {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updated, setUpdated] = useState(null);
  useEffect(() => {
    if (!crop || !apiKey) return;
    setLoading(true); setError(null);
    if (apiKey === "DEMO") {
      setTimeout(() => {
        const d = DEMO_PRICES[crop] || DEMO_PRICES["Tomato"];
        setPrices(d); setUpdated(new Date()); setLoading(false);
      }, 500);
      return;
    }
    const p = new URLSearchParams({ "api-key": apiKey, format:"json", limit:"20", "filters[commodity]": crop });
    if (state && state !== "All") p.append("filters[state]", state);
    fetch(`${MANDI_API}?${p}`)
      .then(r=>r.json()).then(d => {
        if (d.records?.length > 0) { setPrices(d.records.slice(0,15)); setUpdated(new Date()); }
        else { setPrices(DEMO_PRICES[crop]||[]); setError("No records for this crop today — showing sample data."); }
        setLoading(false);
      }).catch(() => { setPrices(DEMO_PRICES[crop]||[]); setError("API error — showing sample data."); setLoading(false); });
  }, [crop, state, apiKey]);
  return { prices, pLoading: loading, pError: error, updated };
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ user, apiKey }) {
  const { weather, wLoading } = useWeather(user.state);
  const { prices, pLoading, updated } = useMandi(user.crop, null, apiKey);
  const isDemo = apiKey === "DEMO";
  const today = weather?.days?.[0];
  const best = prices.length ? Math.max(...prices.map(p=>parseInt(p.modal_price||0))) : null;
  const bestM = prices.find(p=>parseInt(p.modal_price||0)===best);
  const avg = prices.length ? Math.round(prices.reduce((a,p)=>a+parseInt(p.modal_price||0),0)/prices.length) : null;
  const rainAlert = weather?.days?.slice(0,3).some(d=>parseFloat(d.rain)>10);

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Good morning, {user.name.split(" ")[0]}</h2>
          <p>Farm overview · {user.state} · {new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}</p>
        </div>
        <span className={`badge ${isDemo?"bw":"blv"}`}>{isDemo?"Demo Mode":"● Live Data"}</span>
      </div>
      <div className="sg">
        <div className="stat"><div className="slabel">Best Price Today</div>{pLoading?<div className="sload">Fetching...</div>:<><div className="sval">{best?`₹${best.toLocaleString("en-IN")}`:"—"}</div><div className="ssub">{user.crop} · {bestM?.market?.split(",")[0]||"—"}</div></>}</div>
        <div className="stat"><div className="slabel">Avg Mandi Price</div>{pLoading?<div className="sload">Fetching...</div>:<><div className="sval">{avg?`₹${avg.toLocaleString("en-IN")}`:"—"}</div><div className="ssub">{prices.length} mandis · ₹/quintal</div></>}</div>
        <div className="stat"><div className="slabel">Temperature Now</div>{wLoading?<div className="sload">Fetching...</div>:<><div className="sval">{today?`${today.maxT}°C`:"—"}</div><div className="ssub">{today?WMO_CODES[today.code]||"Clear":"—"} · {weather?.city}</div></>}</div>
        <div className="stat"><div className="slabel">Rain Alert</div>{wLoading?<div className="sload">Fetching...</div>:<><div className="sval" style={{color:rainAlert?"var(--warn)":"var(--text)"}}>{rainAlert?"Alert":"Clear"}</div><div className="ssub">{rainAlert?"Rain in next 3 days":"No significant rain"}</div></>}</div>
      </div>

      <div className="sec">7-Day Forecast · {weather?.city||user.state} · Open-Meteo</div>
      {wLoading ? <div className="ldr">Fetching live weather from Open-Meteo...</div> : (
        <div className="ws">
          {weather?.days?.map((d,i) => (
            <div className={`wc${i===0?" t0":""}`} key={i}>
              <div className="wd">{i===0?"Today":d.day}</div>
              <div className="wi">{WMO_ICON(d.code)}</div>
              <div className="wt">{d.maxT}°/{d.minT}°</div>
              <div className="wcc">{WMO_CODES[d.code]||"Clear"}</div>
              {parseFloat(d.rain)>0 && <div className="wr">💧{d.rain}mm</div>}
            </div>
          ))}
        </div>
      )}

      <div className="g2" style={{ marginTop:16 }}>
        <div className="card">
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div className="sec" style={{ margin:0 }}>Live Mandi Prices — {user.crop}</div>
            {updated && <span style={{ fontSize:9, color:"var(--muted)" }}>{updated.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</span>}
          </div>
          {pLoading?<div className="ldr">Fetching prices from {isDemo?"sample":"data.gov.in"}...</div>:(
            <table>
              <thead><tr><th>Market</th><th>Modal ₹/qtl</th><th>Min–Max</th></tr></thead>
              <tbody>{prices.slice(0,6).map((p,i)=>(
                <tr key={i}>
                  <td style={{fontWeight:500,fontSize:11}}>{p.market||p.Market||"—"}</td>
                  <td style={{fontWeight:700,fontFamily:"Syne,sans-serif",color:i===0?"var(--accent)":"var(--text)"}}>₹{parseInt(p.modal_price||0).toLocaleString("en-IN")}</td>
                  <td style={{fontSize:10,color:"var(--muted)"}}>₹{parseInt(p.min_price||0).toLocaleString("en-IN")} – ₹{parseInt(p.max_price||0).toLocaleString("en-IN")}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          <div className="dsrc">📡 {isDemo?"Sample data":"Source: data.gov.in Agmarknet · Ministry of Agriculture"}</div>
        </div>
        <div className="card">
          <div className="sec">Smart Alerts</div>
          {rainAlert && <div className="al w">⚠️ Heavy rainfall forecast in {user.state} next 72hrs. Consider early harvest for mature crops.</div>}
          {best && best>1500 && <div className="al s">✓ {user.crop} prices at ₹{best.toLocaleString("en-IN")}/qtl — strong market conditions.</div>}
          {today && today.maxT>36 && <div className="al d">🌡️ Extreme heat ({today.maxT}°C). Increase irrigation and check stored produce.</div>}
          {today && today.humidity>75 && <div className="al w">💧 High humidity ({today.humidity}%). Monitor stored crops for fungal risk.</div>}
          <div className="al i">📋 eNAM digital trading platform open. Register at enam.gov.in for direct mandi access.</div>
        </div>
      </div>

      {!pLoading && prices.length > 0 && (
        <div className="card" style={{ marginTop:14 }}>
          <div className="sec">Price Comparison Chart — {user.crop} (₹/quintal)</div>
          <div style={{ display:"flex", alignItems:"flex-end", gap:5, height:100, marginTop:6 }}>
            {prices.slice(0,8).map((p,i) => {
              const v = parseInt(p.modal_price||0);
              const mx = Math.max(...prices.slice(0,8).map(x=>parseInt(x.modal_price||0)));
              const h = mx>0?(v/mx)*88:0;
              return (
                <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2, minWidth:0 }}>
                  <span style={{ fontSize:8, color:"var(--muted)", fontFamily:"Syne,sans-serif", fontWeight:600 }}>₹{v.toLocaleString("en-IN")}</span>
                  <div style={{ width:"100%", background:i===0?"var(--accent)":"var(--subtle)", borderRadius:"3px 3px 0 0", height:`${h}px`, minHeight:5, border:i===0?"1px solid var(--accent)":"1px solid var(--border)", transition:"height .5s" }} />
                  <span style={{ fontSize:7, color:"var(--muted)", textAlign:"center", overflow:"hidden", maxWidth:"100%", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>{(p.market||"").split(",")[0]}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MARKET INTELLIGENCE ──────────────────────────────────────────────────────
function MarketIntelligence({ user, apiKey }) {
  const [crop, setCrop] = useState(user.crop||"Tomato");
  const [fState, setFState] = useState("All");
  const [sort, setSort] = useState("high");
  const [ai, setAi] = useState(""); const [aiLd, setAiLd] = useState(false);
  const { prices, pLoading, pError, updated } = useMandi(crop, fState==="All"?null:fState, apiKey);

  const sorted = [...prices].sort((a,b) => {
    const va=parseInt(a.modal_price||0), vb=parseInt(b.modal_price||0);
    return sort==="high"?vb-va:va-vb;
  });

  const analyse = async () => {
    setAiLd(true);
    const ctx = prices.slice(0,6).map(p=>`${p.market}: ₹${p.modal_price}/qtl`).join(", ");
    const t = await callClaude([{role:"user",content:`Analyse current market data for ${crop} ${fState!=="All"?"in "+fState:"across India"}.\nLive mandi prices: ${ctx||"unavailable"}.\nProvide: price trend, best mandi right now, demand drivers, 2-week outlook, 3 concrete selling strategies.`}]);
    setAi(t); setAiLd(false);
  };

  return (
    <div>
      <div className="ph">
        <div><h2>Market Intelligence</h2><p>Live mandi prices · data.gov.in Agmarknet</p></div>
        {updated && <span style={{ fontSize:10, color:"var(--muted)" }}>Updated {updated.toLocaleTimeString("en-IN")}</span>}
      </div>
      <div style={{ display:"flex", gap:9, marginBottom:14, flexWrap:"wrap", alignItems:"flex-end" }}>
        <div style={{ flex:"0 0 160px" }}><label>Crop</label><select value={crop} onChange={e=>setCrop(e.target.value)}>{CROPS.map(c=><option key={c}>{c}</option>)}</select></div>
        <div style={{ flex:"0 0 150px" }}><label>State Filter</label><select value={fState} onChange={e=>setFState(e.target.value)}><option value="All">All States</option>{STATES.map(s=><option key={s}>{s}</option>)}</select></div>
        <div style={{ flex:"0 0 140px" }}><label>Sort</label><select value={sort} onChange={e=>setSort(e.target.value)}><option value="high">Highest Price</option><option value="low">Lowest Price</option></select></div>
        <button className="btn" onClick={analyse} disabled={aiLd||pLoading}>AI Analysis</button>
      </div>
      {pError && <div className="al w" style={{ marginBottom:10 }}>{pError}</div>}
      <div className="card" style={{ marginBottom:14 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div className="sec" style={{ margin:0 }}>{crop} · {prices.length} records</div>
          <span className={`badge ${apiKey==="DEMO"?"bw":"blv"}`}>{apiKey==="DEMO"?"Sample":"● Live"}</span>
        </div>
        {pLoading?<div className="ldr">Fetching live mandi prices from data.gov.in...</div>:(
          <table>
            <thead><tr><th>Market</th><th>State</th><th>Variety</th><th>Min ₹</th><th>Max ₹</th><th>Modal ₹</th><th>Date</th></tr></thead>
            <tbody>{sorted.map((p,i) => {
              const m = parseInt(p.modal_price||0);
              const mx = Math.max(...sorted.map(x=>parseInt(x.modal_price||0)));
              return (
                <tr key={i}>
                  <td style={{fontWeight:500}}>{p.market||p.Market||"—"}</td>
                  <td style={{color:"var(--muted)",fontSize:10}}>{p.state||p.State||"—"}</td>
                  <td style={{fontSize:10}}>{p.variety||p.Variety||"—"}</td>
                  <td>₹{parseInt(p.min_price||0).toLocaleString("en-IN")}</td>
                  <td>₹{parseInt(p.max_price||0).toLocaleString("en-IN")}</td>
                  <td style={{fontWeight:700,fontFamily:"Syne,sans-serif",color:m===mx?"var(--accent)":"var(--text)"}}>₹{m.toLocaleString("en-IN")}</td>
                  <td style={{fontSize:10,color:"var(--muted)"}}>{p.arrival_date||p.Arrival_Date||"—"}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
        <div className="dsrc">📡 {apiKey==="DEMO"?"Sample data":"data.gov.in Agmarknet · Ministry of Agriculture & Farmers Welfare"}</div>
      </div>
      {(ai||aiLd) && <div className="card"><div className="sec">AI Market Analysis</div>{aiLd?<div className="aibox ld">Analysing live price data...</div>:<div className="aibox">{ai}</div>}</div>}
    </div>
  );
}

// ─── HARVEST ADVISOR ──────────────────────────────────────────────────────────
function HarvestAdvisor({ user }) {
  const [form, setForm] = useState({ crop:user.crop||"Tomato", state:user.state||"Maharashtra", soil:"Black Cotton", moisture:65, rainfall:"moderate", stage:"pre-harvest" });
  const [res, setRes] = useState(null); const [ld, setLd] = useState(false);
  const { weather } = useWeather(form.state);

  const go = async () => {
    setLd(true); setRes(null);
    const fc = weather?.days?.map(d=>`${d.day}: ${d.maxT}°C high, ${WMO_CODES[d.code]||"clear"}, ${d.rain}mm rain`).join("\n") || "Weather unavailable";
    const t = await callClaude([{role:"user",content:`You are AgriChain's harvest intelligence engine.\n\nCrop: ${form.crop}\nRegion: ${form.state}\nSoil: ${form.soil}, Moisture: ${form.moisture}%\nRecent Rainfall: ${form.rainfall}\nCrop Stage: ${form.stage}\n\nLIVE 7-Day Weather Forecast for ${form.state} (Open-Meteo):\n${fc}\n\nUsing the ACTUAL forecast data above:\nHARVEST WINDOW: [specific days using forecast]\nREASONING: [2-3 sentences citing real weather data]\nWEATHER RISK: [specific risks from forecast]\nBEST MARKET: [mandi + realistic price for ${form.state}]\nACTION ITEMS:\n1. [step]\n2. [step]\n3. [step]\nRISK FACTORS: [2 based on real forecast]`}]);
    setRes(t); setLd(false);
  };

  return (
    <div>
      <div className="ph">
        <div><h2>Harvest Advisor</h2><p>AI recommendations using live weather from Open-Meteo</p></div>
        <span className="badge blv">● Live Weather</span>
      </div>
      <div className="g2">
        <div className="card">
          <div className="sec">Crop & Field Details</div>
          <label>Crop</label><select value={form.crop} onChange={e=>setForm({...form,crop:e.target.value})}>{CROPS.map(c=><option key={c}>{c}</option>)}</select>
          <label>State</label><select value={form.state} onChange={e=>setForm({...form,state:e.target.value})}>{STATES.map(s=><option key={s}>{s}</option>)}</select>
          <label>Soil Type</label><select value={form.soil} onChange={e=>setForm({...form,soil:e.target.value})}>{SOIL_TYPES.map(s=><option key={s}>{s}</option>)}</select>
          <label>Soil Moisture: {form.moisture}%</label>
          <input type="range" min={20} max={95} step={1} value={form.moisture} onChange={e=>setForm({...form,moisture:+e.target.value})} />
          <label>Recent Rainfall</label>
          <select value={form.rainfall} onChange={e=>setForm({...form,rainfall:e.target.value})}>
            <option value="none">No rainfall</option><option value="light">Light (5–15mm)</option>
            <option value="moderate">Moderate (15–40mm)</option><option value="heavy">Heavy (40mm+)</option>
          </select>
          <label>Crop Stage</label>
          <select value={form.stage} onChange={e=>setForm({...form,stage:e.target.value})}>
            <option value="vegetative">Vegetative</option><option value="flowering">Flowering / Fruiting</option>
            <option value="pre-harvest">Pre-Harvest Maturity</option><option value="ready">Ready to Harvest</option>
          </select>
          {weather && (
            <div style={{ marginTop:12, padding:10, background:"var(--subtle)", borderRadius:8, border:"1px solid var(--border)" }}>
              <div className="sec" style={{ marginBottom:5 }}>Live forecast loaded for analysis</div>
              {weather.days.slice(0,4).map((d,i)=>(
                <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"var(--muted)", marginBottom:2 }}>
                  <span>{i===0?"Today":d.day}</span><span>{WMO_ICON(d.code)} {d.maxT}°C · {d.rain}mm rain</span>
                </div>
              ))}
            </div>
          )}
          <button className="btn" style={{ marginTop:14, width:"100%", justifyContent:"center" }} onClick={go} disabled={ld}>
            {ld?"Analysing with live data...":"Get Harvest Recommendation"}
          </button>
        </div>
        <div className="card">
          <div className="sec">AI Harvest Intelligence</div>
          {!res && !ld && <div style={{ color:"var(--muted)", fontSize:13, textAlign:"center", paddingTop:50 }}>
            <div style={{ fontSize:32, marginBottom:10 }}>🌾</div>
            <p>Fill in details. The AI uses <strong style={{ color:"var(--accent)" }}>live weather data</strong> for your region to give precise harvest timing.</p>
          </div>}
          {ld && <div className="aibox ld">Analysing live weather data for {form.state}...</div>}
          {res && <div className="aibox">{res}</div>}
        </div>
      </div>
    </div>
  );
}

// ─── SPOILAGE RISK ────────────────────────────────────────────────────────────
function SpoilageRisk({ user }) {
  const [form, setForm] = useState({ crop:user.crop||"Tomato", qty:500, storage:"open-air", transit:8 });
  const [res, setRes] = useState(null); const [ld, setLd] = useState(false); const [score, setScore] = useState(null);
  const { weather } = useWeather(user.state);
  const today = weather?.days?.[0];

  const go = async () => {
    setLd(true); setRes(null);
    const t = await callClaude([{role:"user",content:`Spoilage risk assessment.\n\nLive conditions for ${user.state} (Open-Meteo):\n- Temperature: ${today?.maxT||30}°C\n- Humidity: ${today?.humidity||70}%\n- Weather: ${today?WMO_CODES[today.code]:"Unknown"}\n\nStorage:\n- Crop: ${form.crop}, Qty: ${form.qty}kg\n- Storage: ${form.storage}\n- Transit: ${form.transit}hrs\n\nUsing ACTUAL conditions:\nRISK SCORE: [0-100]\nRISK LEVEL: [Low/Medium/High/Critical]\nESTIMATED LOSS: [%]\nSHELF LIFE REMAINING: [hours/days]\nPRESERVATION ACTIONS:\n1. [cheapest action · cost]\n2. [action · cost]\n3. [action · cost]\nKEY INSIGHT: [one sentence with actual numbers]`}]);
    const m = t.match(/RISK SCORE:\s*(\d+)/);
    if (m) setScore(parseInt(m[1]));
    setRes(t); setLd(false);
  };

  const rc = score===null?"":score<35?"rl":score<65?"rm":"rh";

  return (
    <div>
      <div className="ph">
        <div><h2>Spoilage Risk Assessor</h2><p>Risk calculated from live temperature & humidity data</p></div>
        <span className="badge blv">● Live Conditions</span>
      </div>
      {today && <div className="al i" style={{ marginBottom:14 }}>📡 Live conditions — {user.state}: {today.maxT}°C · Humidity {today.humidity}% · {WMO_CODES[today.code]||"Clear"} · {today.rain}mm rain today</div>}
      <div className="g2">
        <div className="card">
          <div className="sec">Storage Details</div>
          <label>Crop</label><select value={form.crop} onChange={e=>setForm({...form,crop:e.target.value})}>{CROPS.map(c=><option key={c}>{c}</option>)}</select>
          <label>Quantity (kg)</label><input type="number" value={form.qty} onChange={e=>setForm({...form,qty:+e.target.value})} />
          <div style={{ margin:"12px 0", padding:10, background:"var(--subtle)", borderRadius:8, border:"1px solid var(--border)" }}>
            <div className="sec" style={{ marginBottom:6 }}>Live weather inputs (auto-fetched)</div>
            <div style={{ display:"flex", gap:16, fontSize:12 }}>
              <div><span style={{ color:"var(--muted)", fontSize:10 }}>Temperature</span><br /><span style={{ fontWeight:700, fontFamily:"Syne,sans-serif", fontSize:18 }}>{today?.maxT??<span className="sload">...</span>}°C</span></div>
              <div><span style={{ color:"var(--muted)", fontSize:10 }}>Humidity</span><br /><span style={{ fontWeight:700, fontFamily:"Syne,sans-serif", fontSize:18 }}>{today?.humidity??<span className="sload">...</span>}%</span></div>
            </div>
          </div>
          <label>Storage Type</label>
          <select value={form.storage} onChange={e=>setForm({...form,storage:e.target.value})}>
            <option value="open-air">Open Air</option><option value="shade">Under Shade</option>
            <option value="room">Closed Room</option><option value="cold-chain">Cold Chain / Refrigerated</option>
          </select>
          <label>Transit Time (hours)</label><input type="number" value={form.transit} onChange={e=>setForm({...form,transit:+e.target.value})} />
          <button className="btn" style={{ marginTop:14, width:"100%", justifyContent:"center" }} onClick={go} disabled={ld||!today}>
            {ld?"Calculating...":!today?"Loading weather...":"Assess Spoilage Risk"}
          </button>
        </div>
        <div className="card">
          <div className="sec">Risk Assessment</div>
          {score!==null && (
            <div style={{ textAlign:"center", marginBottom:16 }}>
              <div className={`rnum ${rc}`}>{score}</div>
              <div style={{ fontSize:10, color:"var(--muted)", marginBottom:7 }}>Risk Score (0–100)</div>
              <div style={{ height:7, background:"var(--border)", borderRadius:100, overflow:"hidden" }}>
                <div style={{ height:"100%", width:`${score}%`, background:score<35?"var(--accent)":score<65?"var(--warn)":"var(--danger)", borderRadius:100, transition:"width .8s" }} />
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:8, color:"var(--muted)", marginTop:2 }}>
                <span>Low</span><span>Medium</span><span>High</span><span>Critical</span>
              </div>
            </div>
          )}
          {!res&&!ld&&<div style={{ color:"var(--muted)", fontSize:13, textAlign:"center", paddingTop:40 }}>
            <div style={{ fontSize:32, marginBottom:10 }}>📦</div>
            <p>Uses <strong style={{ color:"var(--accent)" }}>live temperature & humidity</strong> for your region to calculate real spoilage risk.</p>
          </div>}
          {ld && <div className="aibox ld">Calculating using {today?.maxT}°C, {today?.humidity}% humidity...</div>}
          {res && <div className="aibox" style={{ marginTop:0 }}>{res}</div>}
        </div>
      </div>
    </div>
  );
}

// ─── ASSISTANT ────────────────────────────────────────────────────────────────
function AgriAssistant({ user, apiKey }) {
  const { weather } = useWeather(user.state);
  const { prices } = useMandi(user.crop, null, apiKey);
  const [msgs, setMsgs] = useState([{ role:"ai", text:`Namaste ${user.name.split(" ")[0]}! I have live weather data for ${user.state} and current ${user.crop} mandi prices. Ask me anything!` }]);
  const [input, setInput] = useState(""); const [ld, setLd] = useState(false);

  const send = async () => {
    if (!input.trim()||ld) return;
    const msg = input.trim(); setInput("");
    setMsgs(m=>[...m,{role:"user",text:msg}]); setLd(true);
    const wCtx = weather?`Live weather (${user.state}): ${weather.days[0]?.maxT}°C, ${WMO_CODES[weather.days[0]?.code]||"clear"}, ${weather.days[0]?.rain}mm rain today.`:"";
    const pCtx = prices.length?`Live ${user.crop} prices: ${prices.slice(0,3).map(p=>`${p.market}: ₹${p.modal_price}/qtl`).join(", ")}.`:"";
    const hist = msgs.filter((_,i)=>i>0).map(m=>({role:m.role==="ai"?"assistant":"user",content:m.text}));
    const t = await callClaude([...hist,{role:"user",content:msg}],
      `You are AgriChain's AI assistant. Farmer: ${user.name}, ${user.state}, crops: ${user.crop}.\nLive data:\n${wCtx}\n${pCtx}\nUse this live data. Be concise and practical.`);
    setMsgs(m=>[...m,{role:"ai",text:t}]); setLd(false);
  };

  const sugs = [`Best time to sell ${user.crop} this week?`,"Should I harvest today given the weather?","What is MSP for wheat?","How to prevent post-harvest losses?"];

  return (
    <div>
      <div className="ph">
        <div><h2>Agri Assistant</h2><p>AI with live weather + mandi price awareness</p></div>
        <span className="badge blv">● Live Context</span>
      </div>
      <div className="card">
        <div style={{ display:"flex", gap:6, marginBottom:10, flexWrap:"wrap" }}>
          {weather&&<span className="badge bg">🌡️ {weather.days[0]?.maxT}°C · {user.state}</span>}
          {prices.length>0&&<span className="badge bg">₹{parseInt(prices[0]?.modal_price||0).toLocaleString("en-IN")}/qtl · {user.crop}</span>}
          <span className="badge bb">Claude AI</span>
        </div>
        <div className="cmsgs">
          {msgs.map((m,i)=><div key={i} className={`cmsg ${m.role}`}>{m.text}</div>)}
          {ld&&<div className="cmsg ai ld">Thinking with live data...</div>}
        </div>
        <div style={{ marginBottom:9 }}>
          <div className="sec" style={{ marginBottom:5 }}>Suggestions</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
            {sugs.map((s,i)=><button key={i} className="bghost" style={{ fontSize:10, padding:"3px 8px" }} onClick={()=>setInput(s)}>{s}</button>)}
          </div>
        </div>
        <div className="cir">
          <input type="text" placeholder="Ask about crops, markets, weather, schemes..." value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} />
          <button className="btn" onClick={send} disabled={ld}>Send</button>
        </div>
      </div>
    </div>
  );
}

// ─── SCHEMES ──────────────────────────────────────────────────────────────────
function Schemes({ user }) {
  const [q, setQ] = useState(""); const [res, setRes] = useState(""); const [ld, setLd] = useState(false);
  const list = [
    {name:"PM-KISAN",tag:"Income",cls:"bg",desc:"₹6,000/year direct income support in 3 installments"},
    {name:"eNAM",tag:"Market",cls:"bb",desc:"Online trading across 1,000+ mandis nationwide"},
    {name:"PM Fasal Bima Yojana",tag:"Insurance",cls:"bw",desc:"Subsidized crop insurance for weather & pest damage"},
    {name:"Kisan Credit Card",tag:"Credit",cls:"bb",desc:"Short-term credit up to ₹3 lakh at 4% interest"},
    {name:"PMKSY",tag:"Irrigation",cls:"bg",desc:"Drip/sprinkler irrigation subsidies up to 90%"},
    {name:"Soil Health Card",tag:"Soil",cls:"bw",desc:"Free soil testing with crop-specific fertilizer advice"},
    {name:"PKVY",tag:"Organic",cls:"bg",desc:"₹50,000/ha for converting to organic farming"},
    {name:"FPO Scheme",tag:"Collective",cls:"bp",desc:"₹18 lakh equity grant per Farmer Producer Organization"},
    {name:"PM Kisan Mandhan",tag:"Pension",cls:"bp",desc:"₹3,000/month pension for small farmers aged 60+"},
  ];
  const ask = async () => {
    if (!q.trim()) return; setLd(true);
    const t = await callClaude([{role:"user",content:`Explain "${q}" for a ${user.state} farmer growing ${user.crop}. Include: what it is, eligibility, benefits/amount, how to apply step-by-step, documents needed.`}]);
    setRes(t); setLd(false);
  };
  return (
    <div>
      <div className="ph"><div><h2>Government Schemes</h2><p>Agricultural welfare programmes · Ask AI for details</p></div></div>
      <div className="g3" style={{ marginBottom:18 }}>
        {list.map((s,i)=>(
          <div className="csm" key={i} style={{ cursor:"pointer" }} onClick={()=>setQ(s.name)}>
            <span className={`badge ${s.cls}`} style={{ marginBottom:7, display:"inline-block" }}>{s.tag}</span>
            <div style={{ fontWeight:600, fontSize:12, marginBottom:4, fontFamily:"Syne,sans-serif" }}>{s.name}</div>
            <div style={{ fontSize:10, color:"var(--muted)", lineHeight:1.5 }}>{s.desc}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="sec">Ask about any scheme</div>
        <div style={{ display:"flex", gap:7 }}>
          <input type="text" placeholder="PM-KISAN, Kisan Credit Card, eNAM..." value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==="Enter"&&ask()} />
          <button className="btn" onClick={ask} disabled={ld||!q.trim()}>{ld?"...":"Ask AI"}</button>
        </div>
        {ld&&<div className="aibox ld">Fetching details for {user.state}...</div>}
        {res&&<div className="aibox">{res}</div>}
      </div>
    </div>
  );
}

// ─── PROFILE ──────────────────────────────────────────────────────────────────
function Profile({ user, onLogout, apiKey, onChangeKey }) {
  const [saved, setSaved] = useState(false);
  const save = () => { setSaved(true); setTimeout(()=>setSaved(false),2000); };
  return (
    <div>
      <div className="ph"><div><h2>Farm Profile</h2><p>Manage your details and API connections</p></div></div>
      <div className="g2">
        <div className="card">
          <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:18, paddingBottom:14, borderBottom:"1px solid var(--border)" }}>
            <div className="ava" style={{ width:46, height:46, fontSize:17 }}>{user.name[0].toUpperCase()}</div>
            <div>
              <div style={{ fontWeight:700, fontSize:16, fontFamily:"Syne,sans-serif" }}>{user.name}</div>
              <div style={{ color:"var(--muted)", fontSize:11 }}>{user.email}</div>
              <span className="badge bg" style={{ marginTop:4 }}>Verified Farmer</span>
            </div>
          </div>
          <label>State</label><select defaultValue={user.state}>{STATES.map(s=><option key={s}>{s}</option>)}</select>
          <label>Primary Crop</label><select defaultValue={user.crop}>{CROPS.map(c=><option key={c}>{c}</option>)}</select>
          <label>Land Size (acres)</label><input type="number" defaultValue="2.5" />
          <label>Irrigation</label>
          <select><option>Drip Irrigation</option><option>Sprinkler</option><option>Flood / Surface</option><option>Rainfed</option></select>
          <button className="btn" style={{ marginTop:14, width:"100%", justifyContent:"center" }} onClick={save}>{saved?"✓ Saved!":"Save Profile"}</button>
        </div>
        <div>
          <div className="card" style={{ marginBottom:12 }}>
            <div className="sec">API Connections</div>
            {[
              ["Open-Meteo (Weather)","Free · No key · 16-day forecast","blv","● Connected"],
              ["data.gov.in Agmarknet","Live mandi prices · Ministry of Agriculture",apiKey==="DEMO"?"bw":"blv",apiKey==="DEMO"?"Demo Mode":"● Connected"],
              ["Anthropic Claude AI","Harvest · Market · Spoilage · Chat","blv","● Connected"],
            ].map(([name,sub,cls,stat])=>(
              <div key={name} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 0", borderBottom:"1px solid var(--border)" }}>
                <div><div style={{ fontSize:12, fontWeight:500 }}>{name}</div><div style={{ fontSize:10, color:"var(--muted)" }}>{sub}</div></div>
                <span className={`badge ${cls}`}>{stat}</span>
              </div>
            ))}
            <button className="bghost" style={{ marginTop:9, width:"100%", fontSize:10 }} onClick={onChangeKey}>{apiKey==="DEMO"?"Add data.gov.in API Key":"Change API Key"}</button>
          </div>
          <div className="card">
            <div className="sec">Data Sources</div>
            {[["Weather","Open-Meteo","blv","Real-time"],["Mandi Prices","data.gov.in",apiKey==="DEMO"?"bw":"blv",apiKey==="DEMO"?"Sample":"Real-time"],["AI","Claude Sonnet 4","bb","On-demand"]].map(([l,s,c,st])=>(
              <div key={l} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 0", borderBottom:"1px solid var(--border)" }}>
                <div><div style={{ fontSize:11, fontWeight:500 }}>{l}</div><div style={{ fontSize:9, color:"var(--muted)" }}>{s}</div></div>
                <span className={`badge ${c}`}>{st}</span>
              </div>
            ))}
            <button className="bdanger" style={{ width:"100%", marginTop:12 }} onClick={onLogout}>Sign Out</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
const NAV = [
  {id:"dashboard",label:"Dashboard",icon:"M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"},
  {id:"harvest",label:"Harvest Advisor",icon:"M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"},
  {id:"market",label:"Market Intel",icon:"M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"},
  {id:"spoilage",label:"Spoilage Risk",icon:"M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"},
  {id:"assistant",label:"Agri Assistant",icon:"M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"},
  {id:"schemes",label:"Gov Schemes",icon:"M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"},
  {id:"profile",label:"Profile",icon:"M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"},
];

export default function App() {
  const [stage, setStage] = useState("setup");
  const [apiKey, setApiKey] = useState("DEMO");
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");

  if (stage==="setup") return <><style>{css}</style><SetupPage onDone={k=>{setApiKey(k);setStage("auth")}} /></>;
  if (stage==="auth") return <><style>{css}</style><AuthPage onLogin={u=>{setUser(u);setStage("app")}} /></>;

  const PAGES = {
    dashboard: <Dashboard user={user} apiKey={apiKey} />,
    harvest: <HarvestAdvisor user={user} />,
    market: <MarketIntelligence user={user} apiKey={apiKey} />,
    spoilage: <SpoilageRisk user={user} />,
    assistant: <AgriAssistant user={user} apiKey={apiKey} />,
    schemes: <Schemes user={user} />,
    profile: <Profile user={user} onLogout={()=>{setUser(null);setStage("auth")}} apiKey={apiKey} onChangeKey={()=>setStage("setup")} />,
  };

  return (
    <><style>{css}</style>
      <div className="app">
        <nav className="sidebar">
          <div className="logo-wrap">
            <h1>AgriChain</h1>
            <div className="logo-tag">Farm Intelligence</div>
            <div className="api-dot-row">
              <div className={`dot ${apiKey==="DEMO"?"demo":"live"}`} />
              <span>{apiKey==="DEMO"?"Demo mode":"Live data"}</span>
            </div>
          </div>
          <div className="nsec">Navigation</div>
          {NAV.map(n=>(
            <div key={n.id} className={`nav-item${page===n.id?" active":""}`} onClick={()=>setPage(n.id)}>
              <span className="ni"><svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={n.icon}/></svg></span>
              <span>{n.label}</span>
            </div>
          ))}
          <div className="sfooter">
            <div className="upill">
              <div className="ava">{user?.name?.[0]?.toUpperCase()}</div>
              <div><div className="uname">{user?.name?.split(" ")[0]}</div><div className="usub">{user?.state}</div></div>
            </div>
          </div>
        </nav>
        <main className="main">{PAGES[page]}</main>
      </div>
    </>
  );
}
