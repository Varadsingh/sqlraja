import { lessonIds } from './curriculum.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
const jwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const hash = async value => b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))));
const cookie = (name,value,maxAge,secure) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;
const cookies = request => Object.fromEntries((request.headers.get('Cookie')||'').split(';').map(x=>x.trim().split('=')));
const json = (body,status=200,headers={}) => Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
const redirect = (url,headers={}) => new Response(null,{status:302,headers:{Location:url,'Cache-Control':'no-store',...Object.fromEntries(headers)}});
async function userFor(request,env) { const token=cookies(request).session; if(!token)return null; return env.DB.prepare('SELECT u.id,u.name,u.email,u.picture FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id_hash=? AND s.expires_at>?').bind(await hash(token),Math.floor(Date.now()/1000)).first(); }
function sameOrigin(request,env){return request.headers.get('Origin')===new URL(env.APP_URL).origin;}
export default {async fetch(request,env){
 const url=new URL(request.url), path=url.pathname, secure=new URL(env.APP_URL).protocol==='https:';
 try {
 if(path==='/api/auth/google' && request.method==='GET'){
  if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET) return json({error:'Google sign-in is not configured yet.'},503);
  const state=random(), verifier=random(), nonce=random(), destination=url.searchParams.get('return')==='dashboard'?'dashboard':'lesson';
  const params=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:env.APP_URL+'/api/auth/callback/google',response_type:'code',scope:'openid email profile',state,nonce,code_challenge:await hash(verifier),code_challenge_method:'S256'});
  const h=new Headers({Location:'https://accounts.google.com/o/oauth2/v2/auth?'+params,'Cache-Control':'no-store'}); h.append('Set-Cookie',cookie('oauth_state',state,600,secure));h.append('Set-Cookie',cookie('oauth_verifier',verifier,600,secure));h.append('Set-Cookie',cookie('oauth_nonce',nonce,600,secure));h.append('Set-Cookie',cookie('oauth_destination',destination,600,secure));return new Response(null,{status:302,headers:h});
 }
 if(path==='/api/auth/callback/google' && request.method==='GET'){
  const c=cookies(request); if(!c.oauth_state||c.oauth_state!==url.searchParams.get('state')||!c.oauth_verifier||!c.oauth_nonce||!url.searchParams.get('code')) return json({error:'Invalid sign-in request.'},400);
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:url.searchParams.get('code'),client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,redirect_uri:env.APP_URL+'/api/auth/callback/google',grant_type:'authorization_code',code_verifier:c.oauth_verifier})});
  if(!response.ok)return json({error:'Sign-in failed.'},401); const tokens=await response.json();
  const {payload}=await jwtVerify(tokens.id_token,jwks,{issuer:['https://accounts.google.com','accounts.google.com'],audience:env.GOOGLE_CLIENT_ID}); if(payload.nonce!==c.oauth_nonce||!payload.email_verified)return json({error:'Could not verify Google account.'},401);
  const id=crypto.randomUUID(); await env.DB.prepare('INSERT INTO users (id,google_sub,email,name,picture) VALUES (?,?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name,picture=excluded.picture').bind(id,payload.sub,payload.email,payload.name||'Learner',payload.picture||null).run();
  const user=await env.DB.prepare('SELECT id FROM users WHERE google_sub=?').bind(payload.sub).first(); const session=random();await env.DB.prepare('INSERT INTO sessions (id_hash,user_id,expires_at) VALUES (?,?,?)').bind(await hash(session),user.id,Math.floor(Date.now()/1000)+2592000).run();
  const h=new Headers({Location:c.oauth_destination==='dashboard'?'/dashboard/':'/learn/sql/select/','Cache-Control':'no-store'});h.append('Set-Cookie',cookie('session',session,2592000,secure));for(const n of ['oauth_state','oauth_verifier','oauth_nonce','oauth_destination'])h.append('Set-Cookie',cookie(n,'',0,secure));return new Response(null,{status:302,headers:h});
 }
 if(path==='/api/me'&&request.method==='GET'){const user=await userFor(request,env); if(!user)return json({user:null,progress:[]});const rows=await env.DB.prepare('SELECT lesson_id FROM progress WHERE user_id=?').bind(user.id).all();return json({user,progress:rows.results.map(x=>x.lesson_id)});}
 if(path==='/api/logout'&&request.method==='POST'){if(!sameOrigin(request,env))return json({error:'Forbidden'},403);const token=cookies(request).session;if(token)await env.DB.prepare('DELETE FROM sessions WHERE id_hash=?').bind(await hash(token)).run();return json({ok:true},200,{'Set-Cookie':cookie('session','',0,secure)});}
 if(path==='/api/progress'&&request.method==='POST'){if(!sameOrigin(request,env))return json({error:'Forbidden'},403);const user=await userFor(request,env);if(!user)return json({error:'Sign in to save progress.'},401);const data=await request.json();if(!lessonIds.has(data.lessonId))return json({error:'Unknown lesson.'},400);await env.DB.prepare('INSERT OR IGNORE INTO progress(user_id,lesson_id) VALUES (?,?)').bind(user.id,data.lessonId).run();return json({ok:true});}
 // Premium material must only be returned after checking entitlement, never stored as static assets.
 if(path.startsWith('/api/premium/')){const user=await userFor(request,env);if(!user)return json({error:'Sign in required.'},401);const entitlement=await env.DB.prepare('SELECT 1 FROM entitlements WHERE user_id=? AND product_id=?').bind(user.id,'sql-pro').first();if(!entitlement)return json({error:'Purchase required.'},403);return json({error:'Premium lessons are not available yet.'},404);}
 if(path.startsWith('/api/'))return json({error:'Not found'},404);return env.ASSETS.fetch(request);
 }catch(e){console.error(e);return json({error:'Something went wrong. Please try again.'},500);}
}};
