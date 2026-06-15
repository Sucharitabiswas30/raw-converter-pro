import React, {useMemo, useRef, useState} from 'react';
import { createRoot } from 'react-dom/client';
import { Upload, FileImage, Download, Trash2, Settings, Moon, Sun } from 'lucide-react';
import './styles.css';

const API = location.origin.includes('5173') ? 'http://localhost:8080' : '';
const formats = ['jpeg','png','webp','avif','tiff'];

function App(){
  const [files,setFiles]=useState([]), [dark,setDark]=useState(true), [busy,setBusy]=useState(false);
  const [settings,setSettings]=useState({format:'jpeg',quality:90,scale:'1',width:'',height:'',keepMetadata:true,watermark:''});
  const inputRef=useRef(null);
  const completed=files.filter(f=>f.status==='done');
  const totalSize=useMemo(()=>files.reduce((a,f)=>a+f.size,0),[files]);

  function addFiles(list){
    const added=[...list].map(file=>({id:crypto.randomUUID(),file,name:file.name,size:file.size,status:'queued',progress:0,meta:null,out:null,error:null}));
    setFiles(prev=>[...prev,...added]);
  }
  async function convertOne(item,index){
    setFiles(p=>p.map(f=>f.id===item.id?{...f,status:'uploading',progress:15}:f));
    const fd=new FormData(); fd.append('file',item.file); fd.append('settings',JSON.stringify({...settings,index}));
    const res=await fetch(API+'/api/convert',{method:'POST',body:fd});
    const data=await res.json();
    if(!res.ok) throw new Error(data.error||'Conversion failed');
    setFiles(p=>p.map(f=>f.id===item.id?{...f,status:'done',progress:100,meta:data.metadata,out:data}:f));
  }
  async function convertAll(){
    setBusy(true);
    for(let i=0;i<files.length;i++){
      const item=files[i]; if(item.status==='done') continue;
      try{ await convertOne(item,i); }
      catch(e){ setFiles(p=>p.map(f=>f.id===item.id?{...f,status:'failed',error:e.message,progress:100}:f)); }
    }
    setBusy(false);
  }
  async function downloadZip(){ window.location.href=API+'/api/download-zip'; }
  function remove(id){ setFiles(p=>p.filter(f=>f.id!==id)); }
  function clear(){ setFiles([]); }

  return <div className={dark?'app dark':'app'}>
    <header><div><h1>Raw Converter Pro</h1><p>Free Node.js + LibRaw RAW to JPEG/PNG/WebP/AVIF converter</p></div><button onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button></header>
    <main>
      <aside className="panel">
        <h2><Settings/> Export Settings</h2>
        <label>Output Format<select value={settings.format} onChange={e=>setSettings({...settings,format:e.target.value})}>{formats.map(f=><option key={f}>{f}</option>)}</select></label>
        <label>Quality: {settings.quality}%<input type="range" min="20" max="100" value={settings.quality} onChange={e=>setSettings({...settings,quality:e.target.value})}/></label>
        <label>Resize Preset<select value={settings.scale} onChange={e=>setSettings({...settings,scale:e.target.value})}><option value="1">Original</option><option value="0.75">75%</option><option value="0.5">50%</option><option value="custom">Custom</option></select></label>
        {settings.scale==='custom'&&<div className="grid2"><input placeholder="Width" value={settings.width} onChange={e=>setSettings({...settings,width:e.target.value})}/><input placeholder="Height" value={settings.height} onChange={e=>setSettings({...settings,height:e.target.value})}/></div>}
        <label>Text Watermark<input placeholder="© Your Name" value={settings.watermark} onChange={e=>setSettings({...settings,watermark:e.target.value})}/></label>
        <label className="check"><input type="checkbox" checked={settings.keepMetadata} onChange={e=>setSettings({...settings,keepMetadata:e.target.checked})}/> Keep metadata where supported</label>
        <button className="primary" disabled={!files.length||busy} onClick={convertAll}>Convert All</button>
        <button disabled={!completed.length||busy} onClick={downloadZip}>Download ZIP</button>
        <button disabled={busy||!files.length} onClick={clear}>Clear Queue</button>
        <div className="stats"><b>{files.length}</b> files · <b>{completed.length}</b> done · <b>{bytes(totalSize)}</b></div>
      </aside>
      <section>
        <div className="drop" onDrop={e=>{e.preventDefault();addFiles(e.dataTransfer.files)}} onDragOver={e=>e.preventDefault()} onClick={()=>inputRef.current.click()}>
          <Upload size={42}/><h2>Drop RAW files here</h2><p>DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, PEF, TIFF</p><input hidden ref={inputRef} type="file" multiple onChange={e=>addFiles(e.target.files)}/>
        </div>
        <div className="queue">{files.map((f,i)=><div className="card" key={f.id}>
          <FileImage/><div className="info"><b>{f.name}</b><small>{bytes(f.size)} · {f.status}{f.error?' · '+f.error:''}</small><div className="bar"><span style={{width:f.progress+'%'}}/></div>{f.meta&&<small>{[f.meta.Make,f.meta.Model,f.meta.ISO&&'ISO '+f.meta.ISO].filter(Boolean).join(' · ')}</small>}</div>
          {f.out&&<a className="icon" href={API+f.out.downloadUrl} download><Download/></a>}<button className="icon" disabled={busy} onClick={()=>remove(f.id)}><Trash2/></button>
        </div>)}</div>
      </section>
    </main>
  </div>
}
function bytes(b){if(!b)return'0 B';const u=['B','KB','MB','GB'];let i=0;while(b>1024&&i<u.length-1){b/=1024;i++}return b.toFixed(1)+' '+u[i]}
createRoot(document.getElementById('root')).render(<App/>);
