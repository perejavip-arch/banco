import React,{useEffect,useState,useRef} from 'react'
export default function Admin({me,db,useAction,eur,toCents,onClient}){
 const [d,setD]=useState({u:[],b:[],log:[]}),[q,setQ]=useState(''),[id,setId]=useState(null),[shown,setShown]=useState(0),[err,setErr]=useState(''),ref=useRef()
 async function load(){const r=await Promise.all([db.from('profiles').select('*').order('created_at'),db.from('balances').select('*'),db.from('admin_audit_logs').select('*').order('id',{ascending:false}).limit(8)])
  setErr(r.find(x=>x.error)?.error.message||'');setD({u:r[0].data||[],b:r[1].data||[],log:r[2].data||[]})}
 useEffect(()=>{load()
  const ch=db.channel('adm').on('postgres_changes',{event:'*',schema:'public',table:'account_transactions'},load).subscribe();return()=>{db.removeChannel(ch)}},[])
 const a=useAction(load),bal=i=>d.b.filter(x=>x.user_id===i).reduce((s,x)=>s+x.cents,0),total=d.b.reduce((s,x)=>s+x.cents,0)
 useEffect(()=>{let f,start;const from=shown,step=t=>{start??=t;const k=Math.min((t-start)/700,1);setShown(Math.round(from+(total-from)*(1-(1-k)**3)));if(k<1)f=requestAnimationFrame(step)};f=requestAnimationFrame(step);return()=>cancelAnimationFrame(f)},[total])
 useEffect(()=>{id?ref.current.showModal():ref.current.close()},[id])
 const sel=d.u.find(u=>u.id===id),name=u=>u?.full_name||u?.email
 function adjust(e){e.preventDefault();const f=new FormData(e.target),sign=e.nativeEvent.submitter.value,c=Math.abs(toCents(f.get('amount')))*sign
  if(c&&confirm(`¿${sign>0?'Añadir':'Retirar'} ${eur(Math.abs(c))} ficticios a ${name(sel)}?`))a.run('admin_adjust',{p_user:id,p_cents:c,p_reason:f.get('reason')},e.target)}
 async function toggle(){const {error}=await db.rpc('admin_set_status',{p_user:id,p_status:sel.status==='active'?'blocked':'active'});error?setErr(error.message):load()}
 return <div className="home adm">
  <header className="top"><img src="/logo.png" alt="Nubo"/><button className="glass" onClick={onClient}>Mi cuenta</button></header>
  <section className="hero"><p>Saldo ficticio en circulación</p><h1>{eur(shown)}</h1><p>{d.u.length} usuarios, {d.u.filter(u=>u.status==='blocked').length} bloqueados</p></section>
  <section className="panel"><input aria-label="Buscar cliente" placeholder="Buscar cliente" value={q} onChange={e=>setQ(e.target.value)}/>{err&&<p>{err}</p>}
   {d.u.filter(u=>(u.full_name+u.email).toLowerCase().includes(q.toLowerCase())).map((u,i)=><button className="person" style={{animationDelay:i*60+'ms'}} key={u.id} onClick={()=>{a.reset();setId(u.id)}}><i>{name(u)[0].toUpperCase()}</i><span>{name(u)}<small>{u.status==='active'?u.email:'Bloqueado'}</small></span><b>{eur(bal(u.id))}</b></button>)}</section>
  <section className="panel"><h3>Actividad</h3>{d.log.map(l=><p key={l.id}>{name(d.u.find(u=>u.id===l.user_id))}: {l.amount_cents!=null?eur(l.amount_cents):l.action} {l.reason}</p>)}{!d.log.length&&<p>Toca un cliente para hacer el primer movimiento.</p>}</section>
  <button className="quiet" onClick={()=>db.auth.signOut()}>Cerrar sesión</button>
  <dialog ref={ref} onClose={()=>setId(null)}>{sel&&<><h2>{name(sel)}</h2><p>Saldo: {eur(bal(id))}</p>
   <form key={id} onSubmit={adjust} onChange={a.reset}><input name="amount" inputMode="decimal" placeholder="Importe (€)" required/><input name="reason" placeholder="Motivo" required/><button value="1" disabled={a.busy}>Añadir saldo ficticio</button><button value="-1" disabled={a.busy}>Retirar saldo ficticio</button><output>{a.msg}</output></form>
   {id!==me.id&&<button className="all" onClick={toggle}>{sel.status==='active'?'Bloquear usuario':'Desbloquear usuario'}</button>}<button className="all" onClick={()=>setId(null)}>Cerrar</button></>}</dialog>
 </div>
}
