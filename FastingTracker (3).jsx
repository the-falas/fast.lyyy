import { useState, useEffect, useRef } from "react";

const PROTOCOLS = [
  { id:'12:12', label:'12 : 12', fast:12, eat:12, tag:'Beginner-friendly', color:'#185FA5', bg:'#E6F1FB', text:'#042C53' },
  { id:'16:8',  label:'16 : 8', fast:16, eat:8,  tag:'Most popular',      color:'#1D9E75', bg:'#E1F5EE', text:'#04342C' },
  { id:'18:6',  label:'18 : 6', fast:18, eat:6,  tag:'Enhanced fat-burning', color:'#534AB7', bg:'#EEEDFE', text:'#26215C' },
  { id:'20:4',  label:'20 : 4', fast:20, eat:4,  tag:'OMAD-adjacent',     color:'#BA7517', bg:'#FAEEDA', text:'#412402' },
  { id:'24h',   label:'24h',    fast:24, eat:0,  tag:'One meal only',     color:'#A32D2D', bg:'#FCEBEB', text:'#501313' },
];

const STAGES = [
  { h:0,  name:'Fed state',          desc:'Digesting — insulin elevated',    color:'#BA7517' },
  { h:4,  name:'Early fast',         desc:'Blood sugar stabilizing',         color:'#885F0B' },
  { h:8,  name:'Glycogen depleting', desc:'Switching to fat for fuel',       color:'#639922' },
  { h:12, name:'Fat burning',        desc:'Ketones beginning to rise',       color:'#1D9E75' },
  { h:16, name:'Deep fast',          desc:'Autophagy initiating',            color:'#5DCAA5' },
  { h:20, name:'Enhanced autophagy', desc:'Cellular repair accelerating',    color:'#534AB7' },
  { h:24, name:'Extended fast',      desc:'Deep cellular regeneration',      color:'#3C3489' },
];

function pad(n) { return String(Math.floor(n)).padStart(2,'0'); }
function fmtTime(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms/1000);
  return `${pad(s/3600)}:${pad((s%3600)/60)}:${pad(s%60)}`;
}
function fmtHour(h) {
  const hh = ((h % 24) + 24) % 24;
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const disp = hh % 12 === 0 ? 12 : hh % 12;
  return `${disp}:00 ${ampm}`;
}
function getStage(elapsedMs) {
  const h = elapsedMs / 3600000;
  let s = STAGES[0];
  for (const st of STAGES) { if (h >= st.h) s = st; else break; }
  return s;
}

const CIRC = 2 * Math.PI * 86;

function RingTimer({ proto, phase, fastStart, now }) {
  const elapsed = phase === 'fasting' && fastStart ? now - fastStart : 0;
  const target = proto.fast * 3600000;
  const remain = Math.max(0, target - elapsed);
  const prog = phase === 'fasting' ? Math.min(elapsed / target, 1) : 0;
  const stage = getStage(elapsed);

  return (
    <div style={{ position:'relative', width:210, height:210, margin:'0 auto' }}>
      <svg viewBox="0 0 200 200" style={{ width:210, height:210, transform:'rotate(-90deg)' }}>
        <circle cx="100" cy="100" r="86" fill="none" stroke="#f1efe8" strokeWidth="10"/>
        <circle cx="100" cy="100" r="86" fill="none"
          stroke={phase === 'fasting' ? stage.color : proto.color}
          strokeWidth="10" strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC * (1 - prog)}
          style={{ transition:'stroke-dashoffset 1s linear, stroke 0.5s' }}/>
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:3 }}>
        <div style={{ fontSize:11, color:'#888780', letterSpacing:'0.08em' }}>
          {phase === 'fasting' ? 'REMAINING' : 'READY TO FAST'}
        </div>
        <div style={{ fontSize:34, fontWeight:500, fontFamily:'monospace', lineHeight:1, letterSpacing:-1 }}>
          {phase === 'fasting' ? fmtTime(remain) : `${pad(proto.fast)}:00:00`}
        </div>
        <div style={{ fontSize:13, fontWeight:500, color: phase === 'fasting' ? stage.color : proto.color }}>
          {phase === 'fasting' ? stage.name : proto.label + ' Protocol'}
        </div>
        <div style={{ fontSize:11, color:'#888780' }}>
          {phase === 'fasting' ? stage.desc : 'Press Start to begin'}
        </div>
      </div>
    </div>
  );
}

function StageList({ proto, elapsed }) {
  const stages = STAGES.filter(s => s.h <= proto.fast);
  const h = elapsed / 3600000;
  return (
    <div>
      {stages.map(s => {
        const reached = h >= s.h;
        return (
          <div key={s.h} style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 0', opacity: reached ? 1 : 0.35, borderBottom:'0.5px solid #d3d1c7' }}>
            <div style={{ width:10, height:10, borderRadius:'50%', background: reached ? s.color : 'transparent', border:`1.5px solid ${s.color}`, flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:500, color: reached ? s.color : '#888780' }}>{s.name}</div>
              <div style={{ fontSize:11, color:'#888780' }}>{s.desc}</div>
            </div>
            <div style={{ fontSize:11, fontFamily:'monospace', color:'#888780' }}>+{s.h}h</div>
            {reached && <span style={{ fontSize:12, color:s.color }}>✓</span>}
          </div>
        );
      })}
    </div>
  );
}

function HistoryDots({ history }) {
  const days = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  const todayStr = new Date().toDateString();
  return (
    <div style={{ display:'flex', gap:6, alignItems:'center' }}>
      {history.slice(-7).map((d, i) => {
        const date = new Date(d.date);
        const isToday = d.date === todayStr;
        return (
          <div key={i} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
            <div style={{
              width:34, height:34, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:12, fontWeight:500,
              background: d.completed ? '#1D9E75' : '#f1efe8',
              color: d.completed ? '#fff' : '#888780',
              border: isToday ? '2px solid #5DCAA5' : '0.5px solid #d3d1c7',
            }}>
              {d.completed ? '✓' : days[date.getDay()]}
            </div>
            <span style={{ fontSize:10, color:'#b4b2a9' }}>{days[date.getDay()]}</span>
          </div>
        );
      })}
    </div>
  );
}

function WaterTracker({ water, onAdd }) {
  return (
    <div>
      <div style={{ display:'flex', gap:5, marginBottom:10 }}>
        {Array.from({length:8}, (_,i) => (
          <div key={i} onClick={() => onAdd(i < water ? i : i+1)}
            style={{
              flex:1, height:32, borderRadius:6, cursor:'pointer', transition:'all 0.15s',
              background: i < water ? '#E6F1FB' : '#f1efe8',
              border: `0.5px solid ${i < water ? '#85B7EB' : '#d3d1c7'}`,
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:13,
            }}>
            💧
          </div>
        ))}
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span style={{ fontSize:13, color:'#888780' }}>{water} / 8 glasses</span>
        <div style={{ display:'flex', gap:6 }}>
          <button onClick={() => onAdd(Math.max(0, water-1))} style={btnStyle}>–</button>
          <button onClick={() => onAdd(Math.min(8, water+1))} style={{...btnStyle, background:'#1D9E75', color:'#fff', borderColor:'#1D9E75'}}>+ Glass</button>
        </div>
      </div>
    </div>
  );
}

const cardStyle = {
  background:'#fff', border:'0.5px solid #d3d1c7', borderRadius:12,
  padding:'14px 16px', marginBottom:10,
};
const btnStyle = {
  border:'0.5px solid #d3d1c7', background:'#fff', borderRadius:8,
  padding:'6px 14px', fontSize:13, fontWeight:500, cursor:'pointer',
  fontFamily:'inherit', color:'#2c2c2a', transition:'all 0.15s',
};
const sectionLabel = {
  fontSize:11, fontWeight:500, color:'#888780', letterSpacing:'0.08em',
  textTransform:'uppercase', marginBottom:10,
};

function WeightChart({ weights }) {
  if (weights.length < 2) return (
    <div style={{ textAlign:'center', padding:'2rem', color:'#888780', fontSize:13 }}>
      Log at least 2 entries to see your trend
    </div>
  );
  const vals = weights.map(w => w.v);
  const mn = Math.min(...vals) - 2, mx = Math.max(...vals) + 2;
  const W = 580, H = 140, p = 30;
  const xS = i => p + (i / (weights.length - 1)) * (W - 2*p);
  const yS = v => H - p - ((v - mn) / (mx - mn)) * (H - 2*p);
  const pathD = weights.map((w,i) => `${i===0?'M':'L'}${xS(i).toFixed(1)},${yS(w.v).toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width:'100%', display:'block' }}>
      <path d={pathD} fill="none" stroke="#1D9E75" strokeWidth="2"/>
      {weights.map((w,i) => (
        <g key={i}>
          <circle cx={xS(i)} cy={yS(w.v)} r="5" fill="#1D9E75"/>
          <text x={xS(i)} y={yS(w.v)-10} textAnchor="middle" fontSize="11" fill="#0F6E56" fontWeight="500">
            {w.v.toFixed(1)}
          </text>
          <text x={xS(i)} y={H-4} textAnchor="middle" fontSize="10" fill="#888780">
            {new Date(w.date).toLocaleDateString('en',{month:'short',day:'numeric'})}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function App() {
  const [tab, setTab] = useState('timer');
  const [protocol, setProtocol] = useState(PROTOCOLS[1]);
  const [phase, setPhase] = useState('idle');
  const [fastStart, setFastStart] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [eatStartHour, setEatStartHour] = useState(12);
  const [water, setWater] = useState(0);
  const [weights, setWeights] = useState([]);
  const [wtInput, setWtInput] = useState('');
  const [wtUnit, setWtUnit] = useState('lbs');
  const [goal, setGoal] = useState(null);
  const [goalInput, setGoalInput] = useState('');
  const [history, setHistory] = useState(() =>
    Array.from({length:7},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()-6+i); return {date:d.toDateString(),completed:i<3}; })
  );
  const [streak, setStreak] = useState(3);
  const [bestStreak, setBestStreak] = useState(3);
  const [totalFasts, setTotalFasts] = useState(3);
  const [logs, setLogs] = useState([]);
  const [energy, setEnergy] = useState(0);
  const [moods, setMoods] = useState([]);
  const [journalNote, setJournalNote] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = phase === 'fasting' && fastStart ? now - fastStart : 0;
  const target = protocol.fast * 3600000;

  useEffect(() => {
    if (phase === 'fasting' && elapsed >= target) {
      const today = new Date().toDateString();
      setHistory(h => {
        const existing = h.find(x => x.date === today && x.completed);
        if (!existing) return [...h.slice(-13), {date:today, completed:true}];
        return h;
      });
      setStreak(s => { const ns = s+1; setBestStreak(b => Math.max(b,ns)); return ns; });
      setTotalFasts(f => f+1);
      setPhase('idle');
      setFastStart(null);
    }
  }, [elapsed, target, phase]);

  function startFast() { setPhase('fasting'); setFastStart(Date.now()); }
  function stopFast() {
    if (elapsed >= target * 0.9) {
      const today = new Date().toDateString();
      setHistory(h => {
        if (!h.find(x => x.date === today && x.completed))
          return [...h.slice(-13), {date:today, completed:true}];
        return h;
      });
      setStreak(s => { const ns = s+1; setBestStreak(b => Math.max(b,ns)); return ns; });
      setTotalFasts(f => f+1);
    }
    setPhase('idle'); setFastStart(null);
  }

  function logWeight() {
    const v = parseFloat(wtInput);
    if (isNaN(v) || v <= 0) return;
    setWeights(w => [...w, {v, date:Date.now(), unit:wtUnit}]);
    setWtInput('');
  }

  function saveLog() {
    setLogs(l => [...l, {date:Date.now(), energy, moods:[...moods], note:journalNote, water}]);
    setEnergy(0); setMoods([]); setJournalNote('');
  }

  function toggleMood(m) {
    setMoods(ms => ms.includes(m) ? ms.filter(x=>x!==m) : [...ms, m]);
  }

  const eatCloseHour = (eatStartHour + protocol.eat) % 24;
  const current = weights.length ? weights[weights.length-1].v : null;
  const first = weights.length ? weights[0].v : null;
  const diff = current !== null && first !== null ? current - first : null;

  let goalPct = 0;
  if (goal && first !== null && current !== null && first !== goal) {
    goalPct = Math.min(100, Math.max(0, Math.abs((first - current) / (first - goal) * 100)));
  }

  const TABS = ['timer','protocol','weight','journal'];

  return (
    <div style={{ minHeight:'100vh', background:'#f1efe8', fontFamily:"'Segoe UI',system-ui,sans-serif", color:'#2c2c2a', paddingBottom:48 }}>
      <div style={{ maxWidth:480, margin:'0 auto', padding:'20px 16px 0' }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <div>
            <div style={{ fontSize:22, fontWeight:500, letterSpacing:-0.5 }}>
              fast<span style={{ color:'#1D9E75' }}>track</span>
            </div>
            <div style={{ fontSize:12, color:'#888780', marginTop:1 }}>{protocol.id} protocol</div>
          </div>
          <div style={{ display:'flex', gap:16, alignItems:'center' }}>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:22, fontWeight:500, fontFamily:'monospace', color:'#BA7517' }}>{streak}</div>
              <div style={{ fontSize:10, color:'#888780', letterSpacing:'0.07em' }}>STREAK</div>
            </div>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:22, fontWeight:500, fontFamily:'monospace', color:'#534AB7' }}>{totalFasts}</div>
              <div style={{ fontSize:10, color:'#888780', letterSpacing:'0.07em' }}>FASTS</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:3, background:'#d3d1c7', borderRadius:99, padding:3, marginBottom:20 }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex:1, padding:'7px 0', fontSize:13, fontWeight:500, border:'none',
              borderRadius:99, cursor:'pointer', transition:'all 0.15s', fontFamily:'inherit',
              background: tab === t ? '#fff' : 'transparent',
              color: tab === t ? '#2c2c2a' : '#888780',
              boxShadow: tab === t ? '0 0.5px 2px rgba(0,0,0,0.08)' : 'none',
            }}>
              {t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
        </div>

        {/* === TIMER TAB === */}
        {tab === 'timer' && (
          <div>
            <div style={cardStyle}>
              <RingTimer proto={protocol} phase={phase} fastStart={fastStart} now={now}/>
              <div style={{ display:'flex', gap:8, marginTop:18 }}>
                {phase === 'idle' ? (
                  <button onClick={startFast} style={{
                    ...btnStyle, flex:1, padding:'11px',
                    background: protocol.color, color:'#fff', borderColor: protocol.color, fontSize:15,
                  }}>
                    Start {protocol.fast}h Fast
                  </button>
                ) : (
                  <button onClick={stopFast} style={{
                    ...btnStyle, flex:1, padding:'11px',
                    background:'#E24B4A', color:'#fff', borderColor:'#E24B4A', fontSize:15,
                  }}>
                    End Fast
                  </button>
                )}
              </div>
            </div>

            {phase === 'fasting' && (
              <div style={cardStyle}>
                <div style={sectionLabel}>Metabolic stages</div>
                <StageList proto={protocol} elapsed={elapsed}/>
              </div>
            )}

            <div style={cardStyle}>
              <div style={sectionLabel}>Water intake</div>
              <WaterTracker water={water} onAdd={setWater}/>
            </div>

            <div style={cardStyle}>
              <div style={sectionLabel}>Last 7 fasts</div>
              <HistoryDots history={history}/>
            </div>
          </div>
        )}

        {/* === PROTOCOL TAB === */}
        {tab === 'protocol' && (
          <div>
            <div style={cardStyle}>
              <div style={sectionLabel}>Fasting protocol</div>
              {PROTOCOLS.map(p => (
                <div key={p.id} onClick={() => phase === 'idle' && setProtocol(p)}
                  style={{
                    display:'flex', alignItems:'center', justifyContent:'space-between',
                    padding:'11px 14px', borderRadius:8, marginBottom:6, cursor: phase==='idle' ? 'pointer' : 'not-allowed',
                    border:`0.5px solid ${protocol.id===p.id ? p.color : '#d3d1c7'}`,
                    background: protocol.id===p.id ? p.bg : '#fff',
                    opacity: phase !== 'idle' && protocol.id !== p.id ? 0.5 : 1,
                    transition:'all 0.15s',
                  }}>
                  <div>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ fontSize:15, fontWeight:500 }}>{p.label}</span>
                      <span style={{ fontSize:11, padding:'2px 8px', borderRadius:99, background: p.bg, color: p.text, fontWeight:500 }}>
                        {p.fast}h fast
                      </span>
                    </div>
                    <div style={{ fontSize:12, color:'#888780', marginTop:2 }}>{p.tag}</div>
                  </div>
                  {protocol.id===p.id && <span style={{ color:p.color, fontSize:16 }}>✓</span>}
                </div>
              ))}
              {phase !== 'idle' && (
                <div style={{ fontSize:12, color:'#888780', textAlign:'center', marginTop:6 }}>End your fast to change protocol</div>
              )}
            </div>

            {protocol.eat > 0 && (
              <div style={cardStyle}>
                <div style={sectionLabel}>Eating window</div>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
                  <select value={eatStartHour} onChange={e => setEatStartHour(+e.target.value)}
                    style={{ flex:1, background:'#f1efe8', border:'0.5px solid #d3d1c7', borderRadius:8, padding:'8px 12px', fontSize:13, fontFamily:'inherit', color:'#2c2c2a' }}>
                    {Array.from({length:24},(_,h) => (
                      <option key={h} value={h}>{fmtHour(h)}</option>
                    ))}
                  </select>
                  <span style={{ color:'#888780' }}>→</span>
                  <div style={{ fontSize:14, fontWeight:500, color: protocol.color }}>{fmtHour(eatCloseHour)}</div>
                </div>

                {/* 24h bar */}
                <div style={{ display:'flex', height:28, borderRadius:8, overflow:'hidden', border:'0.5px solid #d3d1c7' }}>
                  <div style={{ width:`${(eatStartHour/24)*100}%`, background:'#EEEDFE', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#534AB7', fontWeight:500 }}>
                    {eatStartHour > 3 ? 'FAST' : ''}
                  </div>
                  <div style={{ width:`${(protocol.eat/24)*100}%`, background:'#E1F5EE', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#0F6E56', fontWeight:500 }}>
                    EAT
                  </div>
                  <div style={{ flex:1, background:'#EEEDFE', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#534AB7', fontWeight:500 }}>
                    {(24 - eatStartHour - protocol.eat) > 3 ? 'FAST' : ''}
                  </div>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:4 }}>
                  {['12 AM','6 AM','12 PM','6 PM','12 AM'].map((l,i) => (
                    <span key={i} style={{ fontSize:10, color:'#888780' }}>{l}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* === WEIGHT TAB === */}
        {tab === 'weight' && (
          <div>
            <div style={cardStyle}>
              <div style={sectionLabel}>Log weight</div>
              <div style={{ display:'flex', gap:8 }}>
                <input type="number" value={wtInput} onChange={e => setWtInput(e.target.value)}
                  placeholder="e.g. 180.5" step="0.1"
                  style={{ flex:1, background:'#f1efe8', border:'0.5px solid #d3d1c7', borderRadius:8, padding:'8px 12px', fontSize:14, fontFamily:'inherit', color:'#2c2c2a', outline:'none' }}/>
                <select value={wtUnit} onChange={e => setWtUnit(e.target.value)}
                  style={{ width:70, background:'#f1efe8', border:'0.5px solid #d3d1c7', borderRadius:8, padding:'8px', fontSize:13, fontFamily:'inherit', color:'#2c2c2a' }}>
                  <option>lbs</option>
                  <option>kg</option>
                </select>
                <button onClick={logWeight} style={{...btnStyle, background:protocol.color, color:'#fff', borderColor:protocol.color, padding:'8px 16px', whiteSpace:'nowrap'}}>
                  Log
                </button>
              </div>
            </div>

            <div style={cardStyle}>
              <div style={sectionLabel}>Weight trend</div>
              <WeightChart weights={weights}/>
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, marginBottom:10 }}>
              {[
                { label:'Current', val: current ? `${current.toFixed(1)} ${wtUnit}` : '—', color: '#1D9E75' },
                { label:'Starting', val: first ? `${first.toFixed(1)} ${wtUnit}` : '—', color: '#2c2c2a' },
                { label:'Change', val: diff !== null ? `${diff > 0 ? '+' : ''}${diff.toFixed(1)}` : '—', color: diff < 0 ? '#1D9E75' : diff > 0 ? '#E24B4A' : '#2c2c2a' },
              ].map(s => (
                <div key={s.label} style={{ ...cardStyle, textAlign:'center', marginBottom:0 }}>
                  <div style={{ fontSize:11, color:'#888780', marginBottom:4 }}>{s.label}</div>
                  <div style={{ fontSize:20, fontWeight:500, color:s.color }}>{s.val}</div>
                </div>
              ))}
            </div>

            <div style={cardStyle}>
              <div style={sectionLabel}>Goal weight</div>
              <div style={{ display:'flex', gap:8, marginBottom: goal ? 12 : 0 }}>
                <input type="number" value={goalInput} onChange={e => setGoalInput(e.target.value)}
                  placeholder={`Target in ${wtUnit}`} step="0.1"
                  style={{ flex:1, background:'#f1efe8', border:'0.5px solid #d3d1c7', borderRadius:8, padding:'8px 12px', fontSize:14, fontFamily:'inherit', color:'#2c2c2a', outline:'none' }}/>
                <button onClick={() => { const v=parseFloat(goalInput); if(!isNaN(v)) setGoal(v); }}
                  style={{...btnStyle, padding:'8px 16px'}}>
                  Set goal
                </button>
              </div>
              {goal && (
                <div>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                    <span style={{ fontSize:12, color:'#888780' }}>Progress to {goal} {wtUnit}</span>
                    <span style={{ fontSize:12, fontWeight:500 }}>{Math.round(goalPct)}%</span>
                  </div>
                  <div style={{ height:6, borderRadius:99, background:'#d3d1c7', overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${goalPct}%`, background:'#1D9E75', borderRadius:99, transition:'width 0.5s' }}/>
                  </div>
                  {current !== null && (
                    <div style={{ fontSize:12, color:'#888780', marginTop:5 }}>
                      {Math.abs(current - goal).toFixed(1)} {wtUnit} to goal
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* === JOURNAL TAB === */}
        {tab === 'journal' && (
          <div>
            <div style={cardStyle}>
              <div style={sectionLabel}>Today's check-in</div>

              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:12, color:'#888780', marginBottom:6 }}>Energy level</div>
                <div style={{ display:'flex', gap:6 }}>
                  {[{n:1,l:'😴 Low'},{n:2,l:'😐 Okay'},{n:3,l:'⚡ High'}].map(({n,l}) => (
                    <button key={n} onClick={() => setEnergy(energy===n ? 0 : n)} style={{
                      ...btnStyle, flex:1, padding:'8px 0', fontSize:12,
                      background: energy===n ? '#E1F5EE' : '#fff',
                      borderColor: energy===n ? '#5DCAA5' : '#d3d1c7',
                      color: energy===n ? '#0F6E56' : '#2c2c2a',
                    }}>{l}</button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:12, color:'#888780', marginBottom:6 }}>How do you feel?</div>
                <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                  {['Focused','Hungry','Tired','Clear-headed','Bloated','Energized'].map(m => (
                    <button key={m} onClick={() => toggleMood(m)} style={{
                      ...btnStyle, fontSize:12, padding:'5px 12px',
                      background: moods.includes(m) ? '#E6F1FB' : '#fff',
                      borderColor: moods.includes(m) ? '#85B7EB' : '#d3d1c7',
                      color: moods.includes(m) ? '#185FA5' : '#2c2c2a',
                    }}>{m}</button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:12, color:'#888780', marginBottom:6 }}>Notes</div>
                <textarea value={journalNote} onChange={e => setJournalNote(e.target.value)}
                  placeholder="How are you feeling? Any observations…"
                  rows={3} style={{
                    width:'100%', background:'#f1efe8', border:'0.5px solid #d3d1c7',
                    borderRadius:8, padding:'8px 12px', fontSize:13, fontFamily:'inherit',
                    color:'#2c2c2a', resize:'none', outline:'none',
                  }}/>
              </div>

              <button onClick={saveLog} style={{
                ...btnStyle, width:'100%', padding:'11px',
                background: protocol.color, color:'#fff', borderColor: protocol.color, fontSize:14,
              }}>Save check-in</button>
            </div>

            <div style={cardStyle}>
              <div style={sectionLabel}>Recent entries</div>
              {logs.length === 0
                ? <div style={{ fontSize:13, color:'#888780', padding:'0.5rem 0' }}>No entries yet.</div>
                : logs.slice().reverse().slice(0,5).map((l, i) => {
                  const energyLabels = ['','Low','Okay','High'];
                  const energyColors = ['','#BA7517','#185FA5','#1D9E75'];
                  const energyBgs = ['','#FAEEDA','#E6F1FB','#E1F5EE'];
                  return (
                    <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'8px 0', borderBottom:'0.5px solid #d3d1c7' }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:13, fontWeight:500, marginBottom:2 }}>
                          {new Date(l.date).toLocaleDateString('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
                          {l.moods && l.moods.length > 0 && <span style={{ color:'#888780', fontWeight:400 }}> · {l.moods.join(', ')}</span>}
                        </div>
                        {l.note && <div style={{ fontSize:12, color:'#888780' }}>{l.note}</div>}
                      </div>
                      {l.energy > 0 && (
                        <span style={{ fontSize:11, padding:'2px 8px', borderRadius:99, fontWeight:500,
                          background: energyBgs[l.energy], color: energyColors[l.energy] }}>
                          {energyLabels[l.energy]}
                        </span>
                      )}
                    </div>
                  );
                })
              }
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {[
                { label:'Total fasts', val: totalFasts, color: protocol.color },
                { label:'Best streak', val: bestStreak + 'd', color: '#BA7517' },
                { label:'Avg energy', val: logs.filter(l=>l.energy>0).length ? (logs.filter(l=>l.energy>0).reduce((a,l)=>a+l.energy,0)/logs.filter(l=>l.energy>0).length).toFixed(1) : '—', color:'#534AB7' },
                { label:'Check-ins', val: logs.length, color:'#185FA5' },
              ].map(s => (
                <div key={s.label} style={{ ...cardStyle, textAlign:'center', marginBottom:0 }}>
                  <div style={{ fontSize:11, color:'#888780', marginBottom:4 }}>{s.label}</div>
                  <div style={{ fontSize:24, fontWeight:500, color:s.color }}>{s.val}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
