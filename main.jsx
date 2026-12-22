import React,{useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import './style.css'
import Home from './Home.jsx'
import Admin from './Admin.jsx'
const {VITE_SUPABASE_URL:url,VITE_SUPABASE_ANON_KEY:anon}=import.meta.env
const db=url&&anon?createClient(url,anon):null
const eur=c=>(c/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'})
const toCents=v=>Math.round(Number(String(v).replace(',','.'))*100)
const vals=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.target))}

function Auth({recovery,done}){
 const [mode,setMode]=useState('in'),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false)
 const m=recovery?'new':mode
 async function submit(e){const f=vals(e);setBusy(true)
  const r=m==='in'?await db.auth.signInWithPassword(f)
   :m==='up'?await db.auth.signUp({email:f.email,password:f.password,options:{data:{full_name:f.name},emailRedirectTo:location.origin}})
   :m==='reset'?await db.auth.resetPasswordForEmail(f.email,{redirectTo:location.origin})
   :await db.auth.updateUser({password:f.password})
  setBusy(false)
  if(r.error)return setMsg({'Invalid login credentials':'Correo o contraseña incorrectos.','Email not confirmed':'Confirma tu correo antes de entrar.','User already registered':'Ese correo ya tiene cuenta.'}[r.error.message]||r.error.message)
  if(m==='new')return done()
  setMsg(m==='in'?'':'Revisa tu correo para continuar.')}
 return <div className="auth-page"><form className="auth" onSubmit={submit}><img src="/logo.png" alt="Nubo"/>
  {m==='up'&&<input name="name" placeholder="Nombre" required/>}
  {m!=='new'&&<input name="email" type="email" placeholder="Correo" required/>}
  {m!=='reset'&&<input name="password" type="password" placeholder="Contraseña" minLength="8" required/>}
  <button disabled={busy}>{{in:'Iniciar sesión',up:'Crear cuenta',reset:'Enviar enlace',new:'Guardar contraseña'}[m]}</button>
  <output>{msg}</output>
  {!recovery&&[['in','Ya tengo cuenta'],['up','Crear cuenta'],['reset','He olvidado mi contraseña']].filter(x=>x[0]!==m).map(([k,l])=><button type="button" className="link" key={k} onClick={()=>{setMode(k);setMsg('')}}>{l}</button>)}
  <p>Demostración. No es un banco.</p></form></div>
}

function useAction(reload){
 const key=useRef(crypto.randomUUID()),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false)
 return {msg,busy,reset:()=>key.current=crypto.randomUUID(),run:async(fn,args,form)=>{
  setBusy(true);const {error}=await db.rpc(fn,{...args,p_key:key.current});setBusy(false)
  if(error)return setMsg(error.message)
  key.current=crypto.randomUUID();form.reset();setMsg('Operación realizada');reload()}}
}

function App(){
 const [s,setS]=useState(undefined),[me,setMe]=useState(null),[rec,setRec]=useState(false),[asClient,setAsClient]=useState(false)
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((ev,x)=>{if(ev==='PASSWORD_RECOVERY')setRec(true);setS(x)});return()=>data.subscription.unsubscribe()},[])
 useEffect(()=>{setMe(null);if(s)db.from('profiles').select('*').eq('id',s.user.id).single().then(r=>setMe(r.data))},[s?.user.id])
 if(s===undefined)return <p>Cargando…</p>
 if(!s||rec)return <Auth recovery={rec} done={()=>setRec(false)}/>
 if(!me)return <p>Cargando…</p>
 if(me.status!=='active')return <div className="auth-page"><p>Tu cuenta está bloqueada.</p><button onClick={()=>db.auth.signOut()}>Cerrar sesión</button></div>
 const p={me,db,useAction,eur,toCents}
 return me.role==='admin'&&!asClient?<Admin {...p} onClient={()=>setAsClient(true)}/>:<Home {...p} onAdmin={()=>setAsClient(false)}/>
}
createRoot(document.getElementById('root')).render(db?<App/>:<p>Faltan las variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.</p>)
