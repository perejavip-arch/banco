import React,{useEffect,useState,useRef} from 'react'
import {Search,House,Dumbbell,ArrowLeftRight,Plus,ArrowDownToLine,Info,MoreHorizontal} from 'lucide-react'
import {Send,CreditCard} from 'lucide-react'
import './home.css'

function Op({useAction,reload,fn,args,label,children}){
 const a=useAction(reload)
 return <form onChange={a.reset} onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(confirm(`¿${label}?`))a.run(fn,args(f),e.target)}}>{children}<button disabled={a.busy}>{label}</button><output>{a.msg}</output></form>
}
export default function Home({me,db,useAction,eur,toCents,onAdmin}){
 const [d,setD]=useState(null),[q,setQ]=useState(''),[sheet,setSheet]=useState(''),[all,setAll]=useState(false),[err,setErr]=useState(''),ref=useRef()
 async function load(){
  const r=await Promise.all([db.from('accounts').select('id,name').eq('user_id',me.id),db.from('balances').select('*').eq('user_id',me.id),
   db.from('account_transactions').select('*,accounts!inner(user_id)').eq('accounts.user_id',me.id).order('id',{ascending:false}).limit(500),db.from('cards_demo').select('*').eq('user_id',me.id).maybeSingle()])
  const e=r.find(x=>x.error);if(e)return setErr(e.error.message);setErr('')
  const [ac,b,tx,card]=r.map(x=>x.data)
  setD({tx,card,acc:ac.map(x=>({...x,cents:b.find(y=>y.account_id===x.id)?.cents||0}))})}
 useEffect(()=>{load()
  const ch=db.channel('home').on('postgres_changes',{event:'*',schema:'public',table:'account_transactions'},load).on('postgres_changes',{event:'*',schema:'public',table:'cards_demo'},load).subscribe()
  window.addEventListener('focus',load);return()=>{db.removeChannel(ch);window.removeEventListener('focus',load)}},[])
 useEffect(()=>{sheet?ref.current.showModal():ref.current.close()},[sheet])
 const main=d?.acc.find(a=>a.name==='Cuenta principal'),[int,dec]=main?eur(main.cents).split(','):['…']
 const found=(d?.tx||[]).filter(t=>(t.concept+t.category).toLowerCase().includes(q.toLowerCase()))
 const rpc=async(fn,args)=>{const {error}=await db.rpc(fn,args);error?setErr(error.message):load()}
 const month=(d?.tx||[]).filter(t=>t.concept!=='Entre cuentas'&&new Date(t.created_at).toISOString().slice(0,7)===new Date().toISOString().slice(0,7))
 const sum=l=>l.reduce((s,t)=>s+Math.abs(t.amount_cents),0),out=month.filter(t=>t.amount_cents<0)
 const op={useAction,reload:load},amount=<input name="amount" inputMode="decimal" placeholder="Importe (€)" required/>
 const options=d?.acc.map(a=><option key={a.id} value={a.id}>{a.name}</option>)
 return <div className="home">
  <header className="top"><button className="glass" aria-label="Perfil" onClick={()=>setSheet('Perfil')}>{(me.full_name||me.email)[0].toUpperCase()}</button>
   <input type="search" aria-label="Buscar movimientos" placeholder="" value={q} onChange={e=>setQ(e.target.value)}/>
   <button className="glass" aria-label="Estadísticas" onClick={()=>setSheet('Este mes')}><svg width="52%" aria-hidden="true" height="52%" viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h4v9H3zM10 2h4v20h-4zM17 9h4v13h-4z"/></svg></button><button className="glass" aria-label="Tarjetas" onClick={()=>setSheet('Tarjetas')}><svg width="52%" aria-hidden="true" height="52%" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M2 4h20v16H2zM2 8v3h20V8zM5 15v2h6v-2z"/></svg></button></header>
  <section className="hero"><p>Cuenta principal</p><h1>{int}{dec&&<><small>,{dec.replace(/\s*€/,'')}</small><em>€</em></>}</h1><button onClick={()=>setSheet('Cuentas')}>Cuentas</button></section>
  <nav className="acts" style={{position:'static',width:'auto',background:'none',border:0,padding:0,flexDirection:'row'}}>{[['Enviar',Send,'Enviar'],['Recibir',ArrowDownToLine,'Recibir'],['Tarjeta',CreditCard,'Tarjetas'],['Más',MoreHorizontal,'Perfil']].map(([l,I,k])=><button key={l} onClick={()=>setSheet(k)}><i><I size={22}/></i>{l}</button>)}</nav>
  <section className="panel">{err&&<p role="alert">{err}</p>}{d&&!found.length&&<p>{q?'Sin resultados.':'Aún no hay movimientos.'}</p>}
   {(all||q?found:found.slice(0,2)).map(t=><div className="mv" key={t.id}><i className={t.category}>{t.category==='Facturas'?<House size="52%"/>:t.category==='Salud'?<Dumbbell size="52%"/>:<ArrowLeftRight size="52%"/>}</i><span>{t.concept}<small>{new Date(t.created_at).toLocaleString('es-ES',new Date(t.created_at).toDateString()===new Date().toDateString()?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short'})}</small></span><b className={t.amount_cents>0?'in':''}>{t.amount_cents>0&&'+'}{eur(t.amount_cents).replace(',00','')}</b></div>)}
   <button className="all" onClick={()=>setAll(!all)}>{all?'Ver menos':'Ver todos'}</button></section>
  <p className="note">Demostración: el dinero y las tarjetas no son reales.</p>
  <dialog ref={ref} onClose={()=>setSheet('')}>{sheet&&d&&<div key={sheet}><h2>{sheet}</h2>
   {sheet==='Recibir'&&<p>Titular: {me.full_name||me.email}<br/>Correo para recibir dinero: {me.email}<br/>Moneda: euro. Cuenta de demostración sin IBAN.</p>}
   {sheet==='Enviar'&&<Op {...op} fn="transfer" label="Enviar dinero" args={f=>({p_email:f.email,p_cents:toCents(f.amount),p_concept:f.concept})}><input name="email" type="email" placeholder="Correo del destinatario" required/>{amount}<input name="concept" placeholder="Concepto" required/></Op>}
   {sheet==='Cuentas'&&<>{d.acc.map(a=><p key={a.id}>{a.name}: <b>{eur(a.cents)}</b></p>)}
    <Op {...op} fn="move_funds" label="Mover dinero" args={f=>({p_from:f.from,p_to:f.to,p_cents:toCents(f.amount)})}><select name="from" aria-label="Desde">{options}</select><select name="to" aria-label="Hacia">{options}</select>{amount}</Op>
    <form onSubmit={e=>{e.preventDefault();rpc('create_space',{p_name:e.target.n.value});e.target.reset()}}><input name="n" placeholder="Nombre del nuevo espacio" maxLength="30" required/><button>Crear espacio</button></form></>}
   {sheet==='Tarjetas'&&(d.card?<><div className={'card'+(d.card.frozen?' off':'')} onClick={e=>e.currentTarget.classList.toggle('flip')}><img src="/logo.png" alt="Nubo"/><b>Virtual de demostración</b><span>•••• {d.card.last4}</span></div><button className="big" onClick={()=>rpc('freeze_card',{p_frozen:!d.card.frozen})}>{d.card.frozen?'Descongelar':'Congelar'}</button></>:<button className="big" onClick={()=>rpc('demo_card')}>Crear tarjeta de demostración</button>)}
   {sheet==='Este mes'&&<><p>Ingresos: {eur(sum(month.filter(t=>t.amount_cents>0)))}<br/>Gastos: {eur(sum(out))}</p>{[...new Set(out.map(t=>t.category))].map(c=><p key={c}>{c}: {eur(sum(out.filter(t=>t.category===c)))}</p>)}</>}
   {sheet==='Perfil'&&<><p>{me.full_name}<br/>{me.email}</p>{me.role==='admin'&&<button className="quiet" onClick={onAdmin}>Gestión</button>}<button className="big" onClick={()=>db.auth.signOut()}>Cerrar sesión</button></>}
   {err&&<p role="alert">{err}</p>}<button className="all" onClick={()=>setSheet('')}>Cerrar</button></div>}</dialog>
 </div>
}
