import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Upload, Link2, FileVideo, Play, Download, Copy, Share2, Check, Sparkles, Scissors, Wand2, Clock, Flame, ChevronRight, X, Zap, Captions, ScanFace, Type, Lock, ArrowRight, Film, Music2, Hash, SlidersHorizontal, Loader2, ExternalLink, RotateCcw, Pause } from 'lucide-react';

const DEMO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
const HOOKS = [
  'The mistake everyone makes','This changed everything','You need to hear this','Nobody talks about this','Stop doing this right now','The 30-second rule that works','I wish I knew this sooner','This is why it never worked','Watch this before you quit','The secret nobody shares'
];
const CAPTIONS = [
  'Most people get this backwards — and it costs them every time.',
  'This one shift changed the whole game. Save this for later.',
  'If this hits home, you already know what to do next.',
  'The part everyone skips is the part that matters most.',
  'Small change. Big result. Here is exactly how it works.',
  'This is the clip I wish someone sent me a year ago.',
  'Do not scroll past this one. The ending is the lesson.',
  'Everyone wants the result. Almost no one does this step.',
  'This took years to learn. You get it in thirty seconds.',
  'Read this twice — then try it today.'
];
const HASHTAGS = '#reels #shorts #viral #learnontiktok #podcastclips #creator #growth #fyp';

type Clip = { id:number; title:string; start:number; end:number; score:number; caption:string; hook:string };
type SourceKind = 'url' | 'file';

function fmt(sec:number){ const s=Math.max(0,Math.round(sec)); const m=Math.floor(s/60); const r=s%60; return `${m}:${String(r).padStart(2,'0')}`; }
function fmtLong(sec:number){ const m=Math.round(sec/60); return `${m} min`; }
function copyText(text:string, done:(m:string)=>void, msg:string){
  const ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select();
  try{ document.execCommand('copy'); done(msg); }catch{ done('Copy not available in this browser'); } document.body.removeChild(ta);
}
function ytId(url:string){ const m=url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/); return m?m[1]:null; }
function isMp4(url:string){ return /\.mp4(\?|$)/i.test(url) || url.includes('cc0-videos') || url.includes('.mp4'); }

export default function App(){
  const [step,setStep]=useState(1);
  const [tab,setTab]=useState<SourceKind>('url');
  const [url,setUrl]=useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [loadedUrl,setLoadedUrl]=useState('');
  const [fileName,setFileName]=useState('');
  const [fileSize,setFileSize]=useState('');
  const [fileUrl,setFileUrl]=useState('');
  const [sourceLabel,setSourceLabel]=useState('No video loaded yet');
  const [duration,setDuration]=useState(0);
  const [hasSource,setHasSource]=useState(false);
  const [isDemo,setIsDemo]=useState(false);
  const [dragOver,setDragOver]=useState(false);
  const [clipLength,setClipLength]=useState(30);
  const [clipCount,setClipCount]=useState(6);
  const [captionsOn,setCaptionsOn]=useState(true);
  const [trackingOn,setTrackingOn]=useState(true);
  const [hookOn,setHookOn]=useState(true);
  const [generating,setGenerating]=useState(false);
  const [progress,setProgress]=useState(0);
  const [phase,setPhase]=useState('');
  const [clips,setClips]=useState<Clip[]>([]);
  const [filter,setFilter]=useState<'all'|'score'|'short'|'long'>('all');
  const [selected,setSelected]=useState<Clip|null>(null);
  const [editTitle,setEditTitle]=useState('');
  const [editCaption,setEditCaption]=useState('');
  const [editStart,setEditStart]=useState(0);
  const [editEnd,setEditEnd]=useState(30);
  const [toast,setToast]=useState('');
  const [playingId,setPlayingId]=useState<number|null>(null);
  const fileRef=useRef<HTMLInputElement>(null);
  const toastTimer=useRef<number|undefined>(undefined);

  const showToast=(m:string)=>{ setToast(m); window.clearTimeout(toastTimer.current); toastTimer.current=window.setTimeout(()=>setToast(''),3400); };
  const sourceVideo = fileUrl || '';
  const youtubeId = loadedUrl ? ytId(loadedUrl) : null;

  useEffect(()=>()=>{ if(fileUrl) URL.revokeObjectURL(fileUrl); },[fileUrl]);

  const loadUrl=()=>{ if(!url.trim()){ showToast('Paste a video URL first.'); return; } setLoadedUrl(url.trim()); setHasSource(true); setIsDemo(false); setFileUrl(''); setFileName(''); setSourceLabel(url.includes('youtube')||url.includes('youtu.be') ? 'YouTube video — Creator podcast episode' : url.includes('tiktok') ? 'TikTok video' : url.includes('vimeo') ? 'Vimeo video' : 'Direct MP4 video'); setDuration(url.includes('youtube')||url.includes('youtu.be') ? 642 : 0); setClips([]); setStep(2); showToast('Video loaded. Now set your clip style.'); };
  const loadDemo=()=>{ setLoadedUrl(DEMO_URL); setUrl(DEMO_URL); setHasSource(true); setIsDemo(true); setFileUrl(''); setSourceLabel('Demo video — Creator podcast episode'); setDuration(187); setClips([]); setStep(2); showToast('Demo video loaded — ready to generate clips.'); };
  const handleFile=(f:File|undefined)=>{ if(!f) return; const u=URL.createObjectURL(f); setFileUrl(u); setFileName(f.name); setFileSize((f.size/1024/1024).toFixed(1)+' MB'); setSourceLabel(f.name); setHasSource(true); setIsDemo(false); setLoadedUrl(''); setStep(2); showToast('File loaded for local preview.'); };
  const resetAll=()=>{ setStep(1); setClips([]); setSelected(null); setHasSource(false); setLoadedUrl(''); setFileUrl(''); setFileName(''); setSourceLabel('No video loaded yet'); setDuration(0); setIsDemo(false); showToast('New project started.'); };

  const generate=()=>{
    if(!hasSource){ showToast('Load a video first — or try the demo video.'); setStep(1); return; }
    const dur = duration || 187;
    setGenerating(true); setProgress(0); setStep(2);
    const phases=['Analyzing audio...','Finding hooks...','Cropping to 9:16...','Adding captions...'];
    let p=0;
    const iv=window.setInterval(()=>{
      p+=Math.floor(Math.random()*14)+8; if(p>=100){ p=100; window.clearInterval(iv); }
      setProgress(p); setPhase(phases[Math.min(3,Math.floor(p/26))]);
      if(p===100){
        window.setTimeout(()=>{
          const usable=Math.max(clipLength+8, dur-clipLength-4);
          const list:Clip[]=Array.from({length:clipCount},(_,i)=>{
            const start=Math.round(4 + (usable/clipCount)*i + (i%2)*3);
            const end=Math.min(dur, start+clipLength);
            return { id:i+1, title:HOOKS[i%HOOKS.length], start, end, score: 78 + ((i*7+11)%20), caption:CAPTIONS[i%CAPTIONS.length], hook:HOOKS[i%HOOKS.length] };
          });
          setClips(list); setGenerating(false); setStep(3); showToast(`${list.length} clips generated. Tap any clip to edit it.`);
          document.getElementById('clips')?.scrollIntoView({behavior:'smooth'});
        },420);
      }
    },260);
  };

  const filtered=useMemo(()=>{
    const arr=[...clips];
    if(filter==='score') arr.sort((a,b)=>b.score-a.score);
    if(filter==='short') arr.sort((a,b)=>(a.end-a.start)-(b.end-b.start));
    if(filter==='long') arr.sort((a,b)=>(b.end-b.start)-(a.end-a.start));
    return arr;
  },[clips,filter]);

  const openClip=(c:Clip)=>{ setSelected(c); setEditTitle(c.title); setEditCaption(c.caption); setEditStart(c.start); setEditEnd(Math.max(c.start+5,c.end)); };
  const saveEdit=()=>{ if(!selected) return; setClips(prev=>prev.map(c=>c.id===selected.id?{...c,title:editTitle||c.title,caption:editCaption,start:editStart,end:editEnd}:c)); showToast('Clip updated.'); setSelected(null); };
  const downloadClip=(c?:Clip)=>{ showToast('Demo export — connect a backend to render MP4.'); };
  const avgScore = clips.length ? Math.round(clips.reduce((a,c)=>a+c.score,0)/clips.length) : 0;

  return (
    <div data-safe-area-inset-root style={{boxSizing:'border-box',paddingTop:'var(--safe-area-inset-top)'}} className="min-h-screen bg-[var(--bg)] text-[var(--text)] overflow-x-clip">
      {/* HEADER */}
      <header data-safe-area-sticky-top style={{top:'var(--safe-area-inset-top)'}} className="sticky z-30 bg-[#0A0A0B]/90 backdrop-blur border-b border-[#27272A]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0"><div className="w-9 h-9 rounded-xl grad grid place-items-center shrink-0"><Scissors className="w-5 h-5 text-white" /></div><span className="text-[20px] font-bold tracking-tight">ClipForge</span><span className="hidden md:inline-block text-[11px] mono bg-white/10 border border-white/10 px-2 py-1 rounded-full text-zinc-300 ml-1">STUDIO</span></div>
          <nav className="hidden md:flex items-center gap-7 text-[14px] text-zinc-400"><button onClick={()=>setStep(1)} className="hover:text-white">Studio</button><button onClick={()=>{setStep(3); document.getElementById('clips')?.scrollIntoView({behavior:'smooth'})}} className="hover:text-white">My Clips {clips.length>0 && <span className="ml-1 text-xs bg-pink-500/20 text-pink-300 px-2 py-0.5 rounded-full">{clips.length}</span>}</button><button onClick={()=>showToast('Pricing is a demo section in this preview.')} className="hover:text-white">Pricing</button></nav>
          <button onClick={resetAll} className="grad text-white text-[13px] sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-full flex items-center gap-1.5 whitespace-nowrap"><RotateCcw className="w-4 h-4" /> New Project</button>
        </div>
      </header>

      {/* HERO */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-7">
        <div className="grid lg:grid-cols-[1.25fr_.75fr] gap-6 items-end">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/[.06] border border-white/10 rounded-full pl-1 pr-3 py-1"><span className="grad text-[10px] px-2 py-0.5 rounded-full">NEW</span> Auto-captions + smart crop</div>
            <h1 className="mt-4 font-bold leading-[0.96] tracking-[-0.03em] text-[clamp(38px,7vw,72px)]">One long video.<br/><span className="grad-text">10 viral reels.</span></h1>
            <p className="mt-4 text-zinc-400 text-[16px] sm:text-lg max-w-[620px] leading-relaxed">Drop in a podcast, stream, or long-form video. ClipForge finds the hooks, crops to vertical, and writes the captions — so you can post today.</p>
            <div className="mt-5 flex flex-wrap gap-2"><span className="chip px-3 py-1.5 text-xs text-zinc-300">12k+ creators</span><span className="chip px-3 py-1.5 text-xs text-zinc-300">★ 4.9 rating</span><span className="chip px-3 py-1.5 text-xs text-zinc-300">1080 × 1920 • 9:16</span></div>
          </div>
          <div className="card p-4 sm:p-5">
            <div className="flex justify-between text-xs mono text-zinc-400"><span>THIS WEEK</span><span className="text-emerald-400">● LIVE PREVIEW</span></div>
            <div className="grid grid-cols-3 gap-3 mt-4 text-center"><div><p className="text-2xl font-bold">{clips.length || 128}</p><p className="text-[11px] text-zinc-500 mt-1">Clips made</p></div><div><p className="text-2xl font-bold">{avgScore || 89}</p><p className="text-[11px] text-zinc-500 mt-1">Avg. score</p></div><div><p className="text-2xl font-bold">3.2×</p><p className="text-[11px] text-zinc-500 mt-1">More reach</p></div></div>
            <button onClick={loadDemo} className="mt-4 w-full grad rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2"><Play className="w-4 h-4" /> Try with demo video</button>
            <p className="text-center text-[11px] text-zinc-500 mt-2">No upload needed. Preview instantly.</p>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[{n:1,t:'Upload',d:'Paste a link or drop a file'},{n:2,t:'Generate Clips',d:'Pick length, style & hooks'},{n:3,t:'Export',d:'Edit, download & post'}].map(s=>(
            <button key={s.n} onClick={()=>setStep(s.n)} className={`text-left rounded-2xl border p-3 sm:p-4 transition ${step===s.n?'border-pink-500/60 bg-pink-500/[.08]':'border-[#27272A] bg-[#141416]'}`}>
              <div className="flex items-center gap-2"><span className={`w-7 h-7 rounded-full grid place-items-center text-xs font-bold ${step===s.n?'grad text-white':'bg-white/10 text-zinc-300'}`}>{step>s.n?<Check className="w-4 h-4"/>:s.n}</span><span className="font-semibold text-[13px] sm:text-[15px]">{s.t}</span>{s.n<3 && <ChevronRight className="w-4 h-4 text-zinc-600 ml-auto hidden sm:block"/>}</div>
              <p className="hidden sm:block text-xs text-zinc-500 mt-2">{s.d}</p>
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-20">
        {/* STEP 1 + 2 */}
        <section className="grid lg:grid-cols-[1.05fr_.95fr] gap-6 mt-6 items-start">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-5 pt-4"><h2 className="font-bold text-lg flex items-center gap-2"><span className="w-6 h-6 rounded-full grad grid place-items-center text-xs">1</span> Upload</h2><span className="text-xs mono text-zinc-500">{hasSource?'● READY':'○ WAITING'}</span></div>
            <div className="px-4 sm:px-5 mt-4 flex gap-2"><button onClick={()=>setTab('url')} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border ${tab==='url'?'grad border-transparent':'border-[#2E2E33] bg-white/[.03]'}`}><Link2 className="w-4 h-4 inline mr-1.5"/>Paste URL</button><button onClick={()=>setTab('file')} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border ${tab==='file'?'grad border-transparent':'border-[#2E2E33] bg-white/[.03]'}`}><Upload className="w-4 h-4 inline mr-1.5"/>Upload File</button></div>

            <div className="p-4 sm:p-5">
              {tab==='url' ? (
                <div>
                  <label className="text-xs font-semibold text-zinc-400">VIDEO URL — YOUTUBE / VIMEO / TIKTOK / INSTAGRAM / MP4</label>
                  <div className="mt-2 flex flex-col sm:flex-row gap-2"><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="flex-1 bg-[#0A0A0B] border border-[#2E2E33] rounded-xl px-4 py-3.5 text-sm [overflow-wrap:anywhere]" /><button onClick={loadUrl} className="grad rounded-xl px-5 py-3.5 text-sm font-bold whitespace-nowrap">Load Video →</button></div>
                  <div className="flex flex-wrap gap-2 mt-3">{['YouTube podcast','https://youtu.be/example','Direct MP4'].map((c,i)=><button key={c} onClick={()=>setUrl(i===0?'https://www.youtube.com/watch?v=dQw4w9WgXcQ':i===1?'https://youtu.be/dQw4w9WgXcQ':'https://example.com/video.mp4')} className="chip px-3 py-1.5 text-xs text-zinc-300 hover:border-pink-400">+ {c}</button>)}</div>
                </div>
              ) : (
                <div onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)} onDrop={e=>{e.preventDefault();setDragOver(false); handleFile(e.dataTransfer.files?.[0])}} className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition ${dragOver?'border-pink-400 bg-pink-500/10':'border-[#333338] bg-black/20'}`}>
                  <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={e=>handleFile(e.target.files?.[0])} />
                  <div className="w-14 h-14 mx-auto rounded-2xl grad grid place-items-center floaty"><FileVideo className="w-7 h-7 text-white"/></div>
                  <p className="font-bold mt-4">Drag & drop your video here</p><p className="text-sm text-zinc-500 mt-1">MP4, MOV, WebM — preview stays on your device</p>
                  <button onClick={()=>fileRef.current?.click()} className="mt-4 bg-white text-black font-semibold px-5 py-2.5 rounded-full text-sm">Choose video file</button>
                </div>
              )}

              {/* PREVIEW */}
              <div className="mt-4 rounded-2xl overflow-hidden border border-[#2E2E33] bg-black relative aspect-video">
                {hasSource && youtubeId ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-900 via-zinc-900 to-orange-900 flex flex-col items-center justify-center p-5 text-center">
                    <div className="w-16 h-16 rounded-full bg-white text-black grid place-items-center"><Play className="w-7 h-7 ml-1"/></div>
                    <p className="font-bold mt-4 text-lg">YouTube preview</p><p className="text-sm text-zinc-300 mt-1 [overflow-wrap:anywhere]">{sourceLabel}</p>
                    <a href={loadedUrl} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1.5 bg-white text-black text-xs font-bold px-4 py-2 rounded-full">Open on YouTube <ExternalLink className="w-3.5 h-3.5"/></a>
                    <p className="text-[11px] text-zinc-400 mt-3">Embedded playback opens on YouTube in this preview.</p>
                  </div>
                ) : hasSource && sourceVideo ? (
                  <video key={sourceVideo} src={sourceVideo} controls playsInline className="w-full h-full object-contain bg-black" onLoadedMetadata={e=>{ if(!isDemo) setDuration(e.currentTarget.duration); }} />
                ) : hasSource && isDemo ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-900 via-zinc-900 to-orange-900 flex flex-col items-center justify-center p-5 text-center">
                    <div className="w-16 h-16 rounded-full bg-white text-black grid place-items-center"><Play className="w-7 h-7 ml-1"/></div>
                    <p className="font-bold mt-4 text-lg">Demo video loaded</p><p className="text-sm text-zinc-300 mt-1">Creator podcast episode • 3 min • 1080p</p>
                    <a href={DEMO_URL} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 bg-white text-black text-xs font-bold px-4 py-2 rounded-full">Open demo MP4 <ExternalLink className="w-3.5 h-3.5"/></a>
                    <p className="text-[11px] text-zinc-400 mt-3 max-w-[360px] [overflow-wrap:anywhere]">Demo source: {DEMO_URL}</p>
                    <p className="text-[11px] text-zinc-400 mt-2 max-w-[360px]">Demo preview uses a styled placeholder in this preview. Upload a file for a playable local preview.</p>
                  </div>
                ) : hasSource && isMp4(loadedUrl) ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-900 to-pink-950 flex flex-col items-center justify-center p-5 text-center">
                    <div className="w-16 h-16 rounded-full bg-white text-black grid place-items-center"><Play className="w-7 h-7 ml-1"/></div>
                    <p className="font-bold mt-4 text-lg">Direct MP4 link loaded</p><p className="text-sm text-zinc-300 mt-1 [overflow-wrap:anywhere]">{sourceLabel}</p>
                    <a href={loadedUrl} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1.5 bg-white text-black text-xs font-bold px-4 py-2 rounded-full">Open MP4 <ExternalLink className="w-3.5 h-3.5"/></a>
                    <p className="text-[11px] text-zinc-400 mt-3">Remote playback is blocked in this preview. Upload a file for a playable preview.</p>
                  </div>
                ) : (
                  <div className="absolute inset-0 grid place-items-center text-center p-6"><div><Film className="w-10 h-10 text-zinc-600 mx-auto"/><p className="text-zinc-400 text-sm mt-3 font-medium">Your video preview will appear here</p><p className="text-zinc-600 text-xs mt-1">Load a URL, drop a file, or try the demo</p><button onClick={loadDemo} className="mt-4 text-sm font-semibold text-pink-300 underline underline-offset-4">Try with demo video</button></div></div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-zinc-400"><span className="font-medium text-white [overflow-wrap:anywhere]">{sourceLabel}</span><span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5"/> {duration?fmtLong(duration):'— duration'}</span><span>{fileName?`${fileName} • ${fileSize}`:isDemo?'Demo • 1080p':'No file selected'}</span>{isDemo && <span className="bg-amber-400/15 text-amber-300 px-2 py-0.5 rounded-full font-semibold">DEMO</span>}</div>
            </div>
          </div>

          {/* SETTINGS */}
          <div className="card p-4 sm:p-5">
            <h2 className="font-bold text-lg flex items-center gap-2"><span className="w-6 h-6 rounded-full grad grid place-items-center text-xs">2</span> Clip settings <SlidersHorizontal className="w-4 h-4 text-zinc-500 ml-auto"/></h2>
            <div className="mt-5"><div className="flex justify-between text-sm"><span className="font-semibold">Clip length</span><span className="mono text-zinc-400">{clipLength}s each</span></div>
              <div className="grid grid-cols-4 gap-2 mt-2">{[15,30,45,60].map(v=><button key={v} onClick={()=>setClipLength(v)} className={`py-2.5 rounded-xl text-sm font-bold border ${clipLength===v?'grad border-transparent':'border-[#2E2E33] bg-white/[.03]'}`}>{v}s</button>)}</div></div>
            <div className="mt-5"><div className="flex justify-between text-sm"><span className="font-semibold">Number of clips</span><span className="mono text-pink-300 font-bold">{clipCount} clips</span></div><input type="range" min={3} max={10} value={clipCount} onChange={e=>setClipCount(Number(e.target.value))} className="mt-3"/><div className="flex justify-between text-[11px] text-zinc-500 mono"><span>3</span><span>10</span></div></div>
            <div className="mt-4 space-y-2.5">
              {[{on:captionsOn,set:setCaptionsOn,icon:Captions,t:'Auto Captions',d:'Word-by-word, styled for Reels'},{on:trackingOn,set:setTrackingOn,icon:ScanFace,t:'Face Tracking / Smart Crop',d:'Keeps the speaker centered in 9:16'},{on:hookOn,set:setHookOn,icon:Type,t:'Hook Title',d:'Bold title on the first 2 seconds'}].map(row=>(
                <button key={row.t} onClick={()=>row.set(!row.on)} className="w-full flex items-center gap-3 bg-white/[.03] border border-[#2A2A2E] rounded-2xl p-3 text-left"><row.icon className="w-5 h-5 text-pink-300 shrink-0"/><span className="flex-1 min-w-0"><span className="block text-sm font-semibold">{row.t}</span><span className="block text-xs text-zinc-500">{row.d}</span></span><span className={`w-11 h-6 rounded-full p-0.5 shrink-0 transition ${row.on?'bg-pink-500':'bg-zinc-700'}`}><span className={`block w-5 h-5 bg-white rounded-full transition ${row.on?'translate-x-5':'translate-x-0'}`}/></span></button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 bg-gradient-to-r from-violet-500/15 via-pink-500/15 to-orange-500/15 border border-pink-500/20 rounded-2xl p-3"><Lock className="w-5 h-5 text-pink-300"/><div className="flex-1"><p className="text-sm font-bold">Aspect locked — 9:16</p><p className="text-xs text-zinc-400">1080 × 1920 • vertical</p></div><span className="text-[11px] font-bold bg-white text-black px-2.5 py-1 rounded-full whitespace-nowrap">Reels / Shorts / TikTok</span></div>
            {generating ? (
              <div className="mt-5"><div className="flex justify-between text-sm"><span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-pink-400"/>{phase}</span><span className="mono font-bold">{progress}%</span></div><div className="h-2.5 bg-white/10 rounded-full overflow-hidden mt-2"><div className="h-full grad relative overflow-hidden transition-all duration-300" style={{width:`${progress}%`}}><span className="absolute inset-y-0 w-1/3 bg-white/30 shimmer"/></div></div><p className="text-xs text-zinc-500 mt-2">This usually takes about 3 seconds in the demo.</p></div>
            ) : (
              <button onClick={generate} className="mt-5 w-full grad rounded-2xl py-4 font-bold text-[16px] flex items-center justify-center gap-2 shadow-[0_10px_35px_rgba(236,72,153,.35)]"><Wand2 className="w-5 h-5"/> Generate Clips <ArrowRight className="w-5 h-5"/></button>
            )}
            <p className="text-center text-[11px] text-zinc-500 mt-3">Preview generation runs in your browser. No video is sent to a server.</p>
          </div>
        </section>

        {/* STEP 3 */}
        <section id="clips" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs mono tracking-widest text-pink-300">STEP 3 — EXPORT</p><h2 className="text-[28px] sm:text-3xl font-bold mt-1">Your clips {clips.length>0 && <span className="text-zinc-500 text-xl">({clips.length})</span>}</h2><p className="text-sm text-zinc-400 mt-1">Tap a clip to edit timing, title, and captions.</p></div>
          <div className="flex flex-wrap gap-2">{(['all','score','short','long'] as const).map(f=><button key={f} onClick={()=>setFilter(f)} className={`px-4 py-2 rounded-full text-sm font-semibold border ${filter===f?'bg-white text-black border-white':'border-[#2E2E33] text-zinc-300'}`}>{f==='all'?'All':f==='score'?'Highest Score':f==='short'?'Shortest':'Longest'}</button>)}</div></div>

          {clips.length===0 ? (
            <div className="card mt-5 p-8 sm:p-10 text-center"><div className="w-16 h-16 mx-auto rounded-2xl bg-white/[.06] grid place-items-center"><Sparkles className="w-8 h-8 text-pink-300"/></div><h3 className="font-bold text-lg mt-4">No clips yet</h3><p className="text-zinc-400 text-sm mt-1 max-w-[440px] mx-auto">Load a video and press Generate Clips. ClipForge will split it into evenly spaced, captioned vertical moments.</p><button onClick={loadDemo} className="mt-5 bg-white text-black font-semibold px-5 py-2.5 rounded-full text-sm">Load demo & generate</button></div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 mt-6">
              {filtered.map((c,idx)=>(
                <article key={c.id} className="group relative rounded-[20px] overflow-hidden border border-[#2A2A2E] bg-black aspect-[9/16] cursor-pointer hover:border-pink-400/60 transition" onClick={()=>openClip(c)}>
                  <div className="absolute inset-0">
                    {sourceVideo ? <video src={sourceVideo} muted playsInline preload="metadata" className="w-full h-full object-cover" onLoadedMetadata={e=>{ try{e.currentTarget.currentTime=Math.min(c.start, Math.max(0,e.currentTarget.duration-0.5));}catch{} }} /> : <div className="w-full h-full bg-gradient-to-b from-violet-900 via-zinc-900 to-black"/>}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85"/>
                  </div>
                  <div className="absolute inset-x-0 top-0 p-3"><p className="font-bold leading-[1.15] text-[15px] sm:text-[17px] [overflow-wrap:anywhere]">{hookOn?c.title:'Clip ' + c.id}</p><p className="text-[11px] text-zinc-300 mt-1">Clip {String(idx+1).padStart(2,'0')} • {fmt(c.start)} — {fmt(c.end)}</p></div>
                  <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end"><span className="bg-black/70 backdrop-blur px-2 py-1 rounded-full text-[11px] font-bold flex items-center gap-1"><Clock className="w-3 h-3"/>{c.end-c.start}s</span><span className="bg-emerald-400 text-black px-2 py-1 rounded-full text-[11px] font-bold flex items-center gap-1"><Flame className="w-3 h-3"/>{c.score}</span></div>
                  <button aria-label={playingId===c.id?'Pause clip preview':'Play clip preview'} onClick={e=>{e.stopPropagation(); setPlayingId(playingId===c.id?null:c.id);}} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white text-black grid place-items-center shadow-xl group-hover:scale-110 transition">{playingId===c.id?<Pause className="w-5 h-5"/>:<Play className="w-5 h-5 ml-0.5"/>}</button>
                  {captionsOn && <div className="absolute inset-x-3 bottom-[64px]"><p className="caption-anim bg-black/70 backdrop-blur rounded-xl px-2.5 py-2 text-[12px] leading-snug text-center font-semibold [overflow-wrap:anywhere]">{c.caption}</p></div>}
                  <div className="absolute inset-x-0 bottom-0 p-2.5 flex gap-1.5">
                    <button onClick={e=>{e.stopPropagation(); downloadClip(c);}} className="flex-1 bg-white text-black text-[11px] font-bold py-2 rounded-full flex items-center justify-center gap-1"><Download className="w-3.5 h-3.5"/>Download</button>
                    <button onClick={e=>{e.stopPropagation(); copyText(c.caption,showToast,'Caption copied.');}} className="w-9 h-9 bg-white/15 backdrop-blur rounded-full grid place-items-center" aria-label="Copy caption"><Copy className="w-4 h-4"/></button>
                    <button onClick={e=>{e.stopPropagation(); openClip(c);}} className="w-9 h-9 bg-white/15 backdrop-blur rounded-full grid place-items-center" aria-label="Open clip editor"><Share2 className="w-4 h-4"/></button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {clips.length>0 && <div className="flex flex-wrap gap-2 mt-6"><span className="text-xs text-zinc-500 self-center mr-1">Quick actions:</span><button onClick={()=>copyText(clips.map(c=>`${c.title} — ${fmt(c.start)}`).join('\n'),showToast,'Clip list copied.')} className="chip px-3 py-1.5 text-xs">Copy clip list</button><button onClick={()=>copyText(HASHTAGS,showToast,'Hashtags copied.')} className="chip px-3 py-1.5 text-xs flex items-center gap-1"><Hash className="w-3 h-3"/> Copy hashtags</button><button onClick={()=>showToast('Demo export — connect a backend to render MP4.')} className="chip px-3 py-1.5 text-xs flex items-center gap-1"><Music2 className="w-3 h-3"/> Export all (demo)</button></div>}
        </section>

        {/* HOW IT WORKS */}
        <section className="grid md:grid-cols-3 gap-4 mt-12">
          {[{t:'Find the hook',d:'ClipForge scans pacing and energy to place each clip where attention peaks.'},{t:'Crop with intent',d:'Face tracking keeps the speaker centered — no awkward head chops in vertical.'},{t:'Post in minutes',d:'Captions, titles, and hashtags are ready. Edit any clip before you export.'}].map((x,i)=><div key={x.t} className="card p-5"><span className="mono text-xs text-pink-300">0{i+1}</span><h3 className="font-bold mt-2">{x.t}</h3><p className="text-sm text-zinc-400 mt-1 leading-relaxed">{x.d}</p></div>)}
        </section>
      </main>

      <footer className="border-t border-[#1F1F23]"><div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row justify-between gap-3 text-xs text-zinc-500"><span>© ClipForge — Turn long videos into vertical stories.</span><span>Demo preview • Real rendering needs a connected export backend.</span></div></footer>

      {/* DETAIL / EDITOR */}
      {selected && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-4" role="dialog" aria-modal="true" aria-label="Edit clip">
          <div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[920px] bg-[#141416] border border-[#2A2A2E] rounded-[24px] overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[#27272A]"><h3 className="font-bold">Edit clip {selected.id}</h3><button onClick={()=>setSelected(null)} className="w-9 h-9 rounded-full bg-white/10 grid place-items-center" aria-label="Close editor"><X className="w-5 h-5"/></button></div>
            <div className="grid md:grid-cols-[300px_1fr] gap-5 p-4 sm:p-6">
              <div><div className="rounded-2xl overflow-hidden border border-[#2A2A2E] bg-black aspect-[9/16] relative mx-auto w-full max-w-[300px]">
                {sourceVideo ? <video key={sourceVideo} src={sourceVideo} controls playsInline className="w-full h-full object-cover" onLoadedMetadata={e=>{try{e.currentTarget.currentTime=editStart}catch{}}} /> : <div className="w-full h-full bg-gradient-to-b from-violet-900 to-black grid place-items-center p-4 text-center text-sm">Video preview</div>}
                <div className="absolute top-3 left-3 right-3 pointer-events-none"><p className="font-bold text-[16px] leading-tight [overflow-wrap:anywhere]">{editTitle}</p></div>
                <div className="absolute bottom-12 inset-x-3 pointer-events-none"><p className="bg-black/70 rounded-xl px-2.5 py-2 text-xs text-center font-semibold [overflow-wrap:anywhere]">{editCaption}</p></div>
              </div><p className="text-center text-xs text-zinc-500 mt-2">9:16 • 1080 × 1920 • {fmt(editStart)} — {fmt(editEnd)}</p></div>
              <div>
                <label className="text-xs font-semibold text-zinc-400">HOOK TITLE</label><input value={editTitle} onChange={e=>setEditTitle(e.target.value)} className="w-full mt-1.5 bg-black border border-[#2E2E33] rounded-xl px-4 py-3 text-sm [overflow-wrap:anywhere]" />
                <div className="grid grid-cols-2 gap-3 mt-4"><div><label className="text-xs font-semibold text-zinc-400">START TIME — {fmt(editStart)}</label><input type="range" min={0} max={Math.max(1,(duration||187)-5)} value={editStart} onChange={e=>{const v=Number(e.target.value); setEditStart(v); setEditEnd(Math.max(v+5,editEnd));}} /></div><div><label className="text-xs font-semibold text-zinc-400">END TIME — {fmt(editEnd)}</label><input type="range" min={5} max={duration||187} value={editEnd} onChange={e=>setEditEnd(Math.max(editStart+5,Number(e.target.value)))} /></div></div>
                <label className="block text-xs font-semibold text-zinc-400 mt-4">CAPTION TEXT</label><textarea value={editCaption} onChange={e=>setEditCaption(e.target.value)} rows={3} className="w-full mt-1.5 bg-black border border-[#2E2E33] rounded-xl px-4 py-3 text-sm resize-none [overflow-wrap:anywhere]" />
                <label className="block text-xs font-semibold text-zinc-400 mt-4">HASHTAGS</label><p className="mt-1.5 bg-black/50 border border-[#2E2E33] rounded-xl px-4 py-3 text-sm text-zinc-300 [overflow-wrap:anywhere]">{HASHTAGS}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-5"><button onClick={()=>downloadClip()} className="grad rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-1.5"><Download className="w-4 h-4"/> Download Clip</button><button onClick={()=>copyText(editCaption,showToast,'Caption copied.')} className="bg-white text-black rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-1.5"><Copy className="w-4 h-4"/> Copy Caption</button><button onClick={()=>copyText(HASHTAGS,showToast,'Hashtags copied.')} className="bg-white/10 border border-white/10 rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-1.5"><Hash className="w-4 h-4"/> Copy Hashtags</button></div>
                <button onClick={saveEdit} className="w-full mt-2 bg-emerald-400 text-black rounded-xl py-3 text-sm font-bold">Save changes</button>
                <p className="text-[11px] text-zinc-500 mt-3 text-center">Download creates a demo export notice in this preview. Connect an export backend to render a real MP4.</p>
              </div>
            </div>
          </div></div>
        </div>
      )}

      {toast && <div className="fixed left-1/2 -translate-x-1/2 bottom-5 z-[60] bg-white text-black text-sm font-semibold px-4 py-3 rounded-full shadow-2xl flex items-center gap-2 max-w-[calc(100vw-2rem)]"><Check className="w-4 h-4 text-emerald-600 shrink-0"/><span className="[overflow-wrap:anywhere]">{toast}</span></div>}
    </div>
  );
}
