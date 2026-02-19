import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * Rubik’s Cube Kids Tutor (Vite + React + Tailwind)
 * Features: 2D cube, move buttons, scramble, move player, simple lessons + quiz, stars.
 */

// ------------------- Cube helpers (facelets) -------------------
const FACES = ["U","R","F","D","L","B"];
const COLORS = { U:"#F9F6D2", D:"#F2D34F", F:"#56D36B", B:"#4AA3FF", R:"#FF5B5B", L:"#FF9B3D" };
const MOVE_SET = ["U","U'","U2","R","R'","R2","F","F'","F2","D","D'","D2","L","L'","L2","B","B'","B2"];
const BASE = ["U","R","F","D","L","B"];

const sleep = (ms)=>new Promise(r=>setTimeout(r, ms));

function solvedCube(){
  const c = {};
  for(const f of FACES) c[f] = Array(9).fill(f);
  return c;
}
function clone(c){ const o={}; for(const f of FACES) o[f]=[...c[f]]; return o; }
function rotCW(a){ return [a[6],a[3],a[0], a[7],a[4],a[1], a[8],a[5],a[2]]; }

function applyMove(cube, m){
  const c = clone(cube);
  const times = m.endsWith("2") ? 2 : 1;
  const dir = m.endsWith("'") ? -1 : 1;
  const face = m[0];

  const quarter = ()=>{
    const U=c.U,R=c.R,F=c.F,D=c.D,L=c.L,B=c.B;

    const cw = ()=>{
      if(face==="U"){
        c.U = rotCW(U);
        const t=[F[0],F[1],F[2]];
        [F[0],F[1],F[2]]=[R[0],R[1],R[2]];
        [R[0],R[1],R[2]]=[B[0],B[1],B[2]];
        [B[0],B[1],B[2]]=[L[0],L[1],L[2]];
        [L[0],L[1],L[2]]=t;
      } else if(face==="D"){
        c.D = rotCW(D);
        const t=[F[6],F[7],F[8]];
        [F[6],F[7],F[8]]=[L[6],L[7],L[8]];
        [L[6],L[7],L[8]]=[B[6],B[7],B[8]];
        [B[6],B[7],B[8]]=[R[6],R[7],R[8]];
        [R[6],R[7],R[8]]=t;
      } else if(face==="F"){
        c.F = rotCW(F);
        const t=[U[6],U[7],U[8]];
        [U[6],U[7],U[8]]=[L[8],L[5],L[2]];
        [L[8],L[5],L[2]]=[D[2],D[1],D[0]];
        [D[2],D[1],D[0]]=[R[0],R[3],R[6]];
        [R[0],R[3],R[6]]=t;
      } else if(face==="B"){
        c.B = rotCW(B);
        const t=[U[0],U[1],U[2]];
        [U[0],U[1],U[2]]=[R[2],R[5],R[8]];
        [R[2],R[5],R[8]]=[D[8],D[7],D[6]];
        [D[8],D[7],D[6]]=[L[6],L[3],L[0]];
        [L[6],L[3],L[0]]=t;
      } else if(face==="R"){
        c.R = rotCW(R);
        const t=[U[2],U[5],U[8]];
        [U[2],U[5],U[8]]=[F[2],F[5],F[8]];
        [F[2],F[5],F[8]]=[D[2],D[5],D[8]];
        [D[2],D[5],D[8]]=[B[6],B[3],B[0]];
        [B[6],B[3],B[0]]=t;
      } else if(face==="L"){
        c.L = rotCW(L);
        const t=[U[0],U[3],U[6]];
        [U[0],U[3],U[6]]=[B[8],B[5],B[2]];
        [B[8],B[5],B[2]]=[D[0],D[3],D[6]];
        [D[0],D[3],D[6]]=[F[0],F[3],F[6]];
        [F[0],F[3],F[6]]=t;
      }
    };

    const ccw = ()=>{ cw(); cw(); cw(); };
    dir===1 ? cw() : ccw();
  };

  for(let i=0;i<times;i++) quarter();
  return c;
}

function applyMoves(cube, seq){ let c=cube; for(const m of seq) c=applyMove(c,m); return c; }
function isSolved(c){ return FACES.every(f=>c[f].every(s=>s===f)); }

function parseMoves(str){
  return str.replace(/\s+/g," ").replace(/,/g," ").trim().split(" ").filter(Boolean);
}
function invMove(m){ if(m.endsWith("2")) return m; return m.endsWith("'") ? m[0] : m+"'"; }
function invert(seq){ return [...seq].reverse().map(invMove); }

function scramble(n=18){
  const out=[]; let last="";
  for(let i=0;i<n;i++){
    let f; do{ f=BASE[Math.floor(Math.random()*BASE.length)]; } while(f===last);
    last=f;
    out.push(f + ["","'","2"][Math.floor(Math.random()*3)]);
  }
  return out;
}

// ------------------- UI bits -------------------
function Pill({children}){ return <span className="inline-flex items-center rounded-full bg-black/5 px-3 py-1 text-sm">{children}</span>; }
function Btn({children,onClick,variant="primary",disabled}){
  const base="rounded-2xl px-4 py-2 font-semibold shadow-sm active:scale-[0.99] transition";
  const styles = variant==="primary" ? "bg-black text-white hover:bg-black/90"
    : variant==="danger" ? "bg-red-600 text-white hover:bg-red-700"
    : "bg-white border border-black/10 hover:bg-black/5";
  return <button disabled={disabled} onClick={onClick} className={`${base} ${styles} ${disabled?"opacity-50 cursor-not-allowed":""}`}>{children}</button>;
}
function Card({title,icon,right,children}){
  return <div className="rounded-3xl bg-white shadow-sm border border-black/5 p-5">
    {(title||right) && <div className="flex items-start justify-between gap-4 mb-3">
      <div className="flex items-center gap-2">{icon?<span className="text-xl">{icon}</span>:null}<h3 className="text-lg font-bold">{title}</h3></div>
      {right}
    </div>}
    {children}
  </div>;
}
function Face({stickers,label}){
  return <div className="flex flex-col items-center gap-2">
    <div className="grid grid-cols-3 gap-1">
      {stickers.map((s,i)=><div key={i} className="h-6 w-6 rounded-md border border-black/10" style={{background:COLORS[s]}} />)}
    </div>
    <div className="text-xs text-black/60">{label}</div>
  </div>;
}
function Cube2D({cube}){
  return <div className="select-none">
    <div className="flex justify-center mb-3"><Face stickers={cube.U} label="Up" /></div>
    <div className="flex items-start justify-center gap-3">
      <Face stickers={cube.L} label="Left" />
      <Face stickers={cube.F} label="Front" />
      <Face stickers={cube.R} label="Right" />
      <Face stickers={cube.B} label="Back" />
    </div>
    <div className="flex justify-center mt-3"><Face stickers={cube.D} label="Down" /></div>
  </div>;
}

const LESSONS = [
  { id:"intro", title:"Read moves", emoji:"🧠", text:"Letters tell you which face to turn: U,D,L,R,F,B.\n' means turn back. 2 means twice.", demo:"R U R' U'" },
  { id:"cross", title:"Step 1: White cross", emoji:"✚", text:"Make a white plus on top. Find white edges and bring them up." },
  { id:"corners", title:"Step 2: White corners", emoji:"🧩", text:"Use the chant R U R' U' to help place corners.", demo:"R U R' U'" },
  { id:"middle", title:"Step 3: Middle edges", emoji:"🏗️", text:"Insert edges without yellow into the middle layer.", demo:"U R U' R' U' F' U F" },
  { id:"yellow", title:"Step 4: Yellow cross", emoji:"🌟", text:"Algorithm: F R U R' U' F'. Do 1–3 times.", demo:"F R U R' U' F'" },
];

const QUIZ = [
  { q:"What does R mean?", choices:["Turn Right face","Turn Rear face","Reset"], a:0 },
  { q:"What does ' mean?", choices:["Turn twice","Turn back","Turn bottom"], a:1 },
  { q:"How many quarter turns is U2?", choices:["1","2","4"], a:1 },
];

const STORE="rubiks-kids-tutor-progress-v1";
function loadProgress(){
  try{ const r=localStorage.getItem(STORE); if(!r) return {stars:0, done:{}}; return JSON.parse(r); }catch{ return {stars:0, done:{}}; }
}

export default function App(){
  const [tab,setTab]=useState("home");
  const [cube,setCube]=useState(()=>solvedCube());
  const [scr,setScr]=useState(()=>scramble());
  const [toast,setToast]=useState("");
  const [progress,setProgress]=useState(()=> (typeof window!=="undefined" ? loadProgress() : {stars:0,done:{}}));
  const [seqText,setSeqText]=useState("R U R' U'");
  const [playing,setPlaying]=useState(false);
  const [speed,setSpeed]=useState(280);
  const abortRef=useRef({abort:false});

  useEffect(()=>{ try{ localStorage.setItem(STORE, JSON.stringify(progress)); }catch{} },[progress]);
  useEffect(()=>{ if(!toast) return; const t=setTimeout(()=>setToast(""), 2200); return ()=>clearTimeout(t); },[toast]);

  const seq = useMemo(()=>parseMoves(seqText),[seqText]);

  const doMove=(m)=>{ if(!MOVE_SET.includes(m)) return setToast("Invalid move."); setCube(c=>applyMove(c,m)); };
  const play = async(moves)=>{
    if(playing) return;
    setPlaying(true);
    abortRef.current.abort=false;
    try{
      for(const m of moves){
        if(abortRef.current.abort) break;
        doMove(m);
        await sleep(speed);
      }
    } finally { setPlaying(false); }
  };

  const reset=()=>{ setCube(solvedCube()); setToast("Reset ✅"); };
  const applyScramble=()=>{ setCube(applyMoves(solvedCube(), scr)); setToast("Scrambled 🎲"); };
  const newScramble=()=>{ setScr(scramble()); setToast("New scramble ready"); };

  const markDone=(id)=>{
    setProgress(p=>{
      if(p.done?.[id]) return p;
      return { ...p, stars:(p.stars||0)+1, done:{...(p.done||{}), [id]:true} };
    });
    setToast("Lesson complete ⭐");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-black/5 text-black">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm text-black/60">Rubik’s Cube Kids Tutor</div>
            <h1 className="text-2xl font-black tracking-tight">Learn. Practice. Solve. 🧊</h1>
          </div>
          <div className="flex items-center gap-2">
            <Pill>⭐ {progress.stars||0}</Pill>
            <Pill>{isSolved(cube) ? "Solved ✅" : "In progress"}</Pill>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl bg-black/5 p-1">
            {["home","learn","practice","quiz"].map(t=>(
              <button key={t} onClick={()=>setTab(t)}
                className={`px-3 py-1.5 rounded-2xl text-sm font-semibold transition ${tab===t?"bg-white shadow-sm":"text-black/70 hover:text-black"}`}>
                {t[0].toUpperCase()+t.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Btn onClick={reset}>Reset</Btn>
            <Btn onClick={applyScramble}>Scramble</Btn>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-1">
            <Card title="Your Cube" icon="🧊">
              <Cube2D cube={cube} />
              <div className="mt-4 flex flex-wrap gap-2">
                {MOVE_SET.map(m=>(
                  <button key={m} onClick={()=>doMove(m)} className="rounded-2xl border border-black/10 bg-white px-3 py-2 text-sm font-bold hover:bg-black/5">
                    {m}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2">
            {tab==="home" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card title="What to do first" icon="👣">
                  <div className="text-sm text-black/80 leading-relaxed">
                    1) Hit <b>Scramble</b> 🎲<br/>
                    2) Tap move buttons to explore<br/>
                    3) Go to <b>Learn</b> for kid-friendly steps<br/>
                    4) Use <b>Practice</b> to play algorithms
                  </div>
                </Card>
                <Card title="Stars" icon="⭐">
                  <div className="text-sm text-black/80">Finish lessons + quiz to earn stars. Saved on this device.</div>
                  <div className="mt-3"><Btn onClick={()=>{ setProgress({stars:0,done:{}}); setToast("Progress cleared"); }} variant="danger">Clear progress</Btn></div>
                </Card>
              </div>
            )}

            {tab==="learn" && (
              <div className="space-y-4">
                {LESSONS.map(l=>(
                  <Card key={l.id} title={l.title} icon={l.emoji}
                    right={<div className="flex items-center gap-2">
                      <Pill>{progress.done?.[l.id] ? "✅" : "⬜"}</Pill>
                      <Btn onClick={()=>markDone(l.id)} disabled={!!progress.done?.[l.id]}>Mark done</Btn>
                    </div>}
                  >
                    <div className="whitespace-pre-line text-sm text-black/80 leading-relaxed">{l.text}</div>
                    {l.demo && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Pill>{l.demo}</Pill>
                        <Btn onClick={()=>play(parseMoves(l.demo))} disabled={playing}>Play demo</Btn>
                        {playing ? <Btn variant="danger" onClick={()=>{ abortRef.current.abort=true; setPlaying(false); }}>Stop</Btn> : null}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}

            {tab==="practice" && (
              <div className="space-y-6">
                <Card title="Scramble" icon="🎲" right={<Pill>{scr.length} moves</Pill>}>
                  <div className="flex flex-wrap gap-2">{scr.map((m,i)=><Pill key={i}>{m}</Pill>)}</div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Btn onClick={newScramble}>New scramble</Btn>
                    <Btn onClick={applyScramble}>Apply scramble</Btn>
                    <Btn onClick={reset}>Solve/reset</Btn>
                  </div>
                </Card>

                <Card title="Move player" icon="▶️" right={<div className="flex items-center gap-2"><Pill>{speed}ms</Pill><input type="range" min={120} max={900} value={speed} onChange={e=>setSpeed(Number(e.target.value))} /></div>}>
                  <div className="text-sm text-black/70">Paste moves like: <b>R U R' U'</b></div>
                  <textarea className="mt-3 w-full rounded-2xl border border-black/10 p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-black"
                    rows={3} value={seqText} onChange={e=>setSeqText(e.target.value)} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Btn onClick={()=>{ if(!seq.length) return setToast("Add moves"); play(seq); }} disabled={playing}>Play</Btn>
                    <Btn onClick={()=>{ if(!seq.length) return setToast("Add moves"); setCube(c=>applyMoves(c,seq)); setToast("Applied"); }} disabled={playing}>Apply instantly</Btn>
                    <Btn onClick={()=>setSeqText(invert(seq).join(" "))}>Invert</Btn>
                    {playing ? <Btn variant="danger" onClick={()=>{ abortRef.current.abort=true; setPlaying(false); }}>Stop</Btn> : null}
                  </div>
                </Card>
              </div>
            )}

            {tab==="quiz" && <Quiz onWin={(pts)=>setProgress(p=>({ ...p, stars:(p.stars||0)+pts }))} setToast={setToast} />}
          </div>
        </div>
      </div>

      {toast ? <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-2xl bg-black text-white px-4 py-2 shadow-lg">{toast}</div> : null}
      <div className="max-w-6xl mx-auto px-4 pb-10 text-xs text-black/50">MVP starter — add full last-layer step checks + 3D view next.</div>
    </div>
  );
}

function Quiz({ onWin, setToast }){
  const [i,setI]=useState(0);
  const [score,setScore]=useState(0);
  const [done,setDone]=useState(false);
  const q = QUIZ[i];

  const pick=(idx)=>{
    const correct = idx===q.a;
    const nextScore = correct ? score+1 : score;
    setScore(nextScore);
    alert(correct ? "✅ Correct!" : "❌ Not quite.");
    if(i+1>=QUIZ.length){
      setDone(true);
      onWin(Math.max(1,nextScore));
      setToast("Quiz finished 🎉");
    } else setI(i+1);
  };

  return (
    <Card title="Quiz" icon="🧩" right={<Pill>Score: {score}</Pill>}>
      {!done ? (
        <>
          <div className="text-sm text-black/60">Question {i+1} / {QUIZ.length}</div>
          <div className="mt-2 text-xl font-black">{q.q}</div>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            {q.choices.map((c,idx)=>(
              <button key={idx} onClick={()=>pick(idx)} className="rounded-3xl border border-black/10 bg-white p-4 text-left hover:bg-black/5">
                <div className="font-bold">{c}</div>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="text-2xl font-black">All done! 🎉</div>
          <div className="mt-2 text-sm text-black/70">You scored <b>{score}</b> out of {QUIZ.length}.</div>
          <div className="mt-4"><Btn onClick={()=>{ setI(0); setScore(0); setDone(false); }}>Play again</Btn></div>
        </>
      )}
    </Card>
  );
}
