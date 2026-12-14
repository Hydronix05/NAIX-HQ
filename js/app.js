import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
const $ = (s) => document.querySelector(s);
let supabase, isSignUp = false, busy = false, user = null, membership = null, unread = 0;
const authView=$("#auth-view"), workspaceView=$("#workspace-view"), welcomeView=$("#welcome-view"), dashboard=$("#dashboard-view"), footer=$("#public-footer");
const authForm=$("#auth-form"), authSubmit=$("#auth-submit"), authName=$("#display-name"), authEmail=$("#auth-email"), authPassword=$("#auth-password"), authFeedback=$("#auth-feedback");
const dashboardFeedback=$("#dashboard-feedback");
let moreOpen=false;
function closeMore(){moreOpen=false;const p=$("#downbar-more"),o=$("#downbar-overlay");if(p)p.classList.remove("open");if(o)o.classList.remove("show");}
function openMore(){moreOpen=true;const p=$("#downbar-more"),o=$("#downbar-overlay");if(p)p.classList.add("open");if(o)o.classList.add("show");}
function initShell(){const side=$("#sidebar");if(localStorage.getItem("naix-hq-sidebar-expanded")==="true")side?.classList.add("expanded");document.documentElement.dataset.theme=localStorage.getItem("naix-hq-theme")==="light"?"light":"dark";$("#theme-toggle")?.addEventListener("click",()=>{const t=document.documentElement.dataset.theme==="light"?"dark":"light";document.documentElement.dataset.theme=t;localStorage.setItem("naix-hq-theme",t);});$("#sidebar-toggle")?.addEventListener("click",()=>{side.classList.toggle("expanded");localStorage.setItem("naix-hq-sidebar-expanded",side.classList.contains("expanded")?"true":"false");});$("#profile-toggle")?.addEventListener("click",()=>{$("#profile-dropdown").hidden=!$("#profile-dropdown").hidden;});$("#header-notifications")?.addEventListener("click",()=>setPage("notifications"));$("#more-toggle")?.addEventListener("click",()=>moreOpen?closeMore():openMore());$("#more-handle")?.addEventListener("click",closeMore);$("#downbar-overlay")?.addEventListener("click",closeMore);$("#more-sign-out")?.addEventListener("click",signOut);document.querySelectorAll(".downbar-item[data-page],.downbar-more-item[data-page]").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page)));document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMore();$("#profile-dropdown").hidden=true;}});}
function status(state, heading, detail){$("#status-panel").dataset.state=state;$("#status-title").textContent=heading;$("#status-message").textContent=detail;}
function feedback(el,msg,kind){el.textContent=msg||"";el.dataset.kind=kind||"info";el.hidden=!msg;}
function showAuth(){welcomeView.hidden=false;authView.hidden=false;workspaceView.hidden=true;dashboard.hidden=true;footer.hidden=false;$(".header-actions").hidden=true;}
function showAccount(){welcomeView.hidden=false;authView.hidden=true;workspaceView.hidden=false;dashboard.hidden=true;footer.hidden=false;$(".header-actions").hidden=true;}
function showDashboard(){welcomeView.hidden=true;dashboard.hidden=false;footer.hidden=true;$(".header-actions").hidden=false;}
function updateMode(){ $("#auth-heading").textContent=isSignUp?"Join NAIX HQ":"Welcome back.";$("#auth-description").textContent=isSignUp?"Create your account. HQ access will be reviewed by an administrator.":"Sign in to your NAIX Studio workspace.";$("#auth-name-field").hidden=!isSignUp;authName.required=isSignUp;authSubmit.textContent=busy?"Please wait…":(isSignUp?"Create account":"Sign in");$("#auth-mode-label").textContent=isSignUp?"Already registered?":"New to NAIX HQ?";$("#auth-mode-toggle").textContent=isSignUp?"Sign in":"Create an account";}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function replace(target,items){target.replaceChildren(...items);}
function date(value){return value?new Intl.DateTimeFormat(undefined,{dateStyle:"medium"}).format(new Date(value)):"—";}
function nice(value){return String(value||"").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());}
function unreadBadge(){const b=$("#nav-unread");b.textContent=String(unread);b.hidden=!unread;for(const x of [$("#header-unread"),$("#downbar-unread")])if(x){x.textContent=unread>99?"99+":String(unread);x.hidden=!unread;}}
function setPage(page){
 document.querySelectorAll(".nav-link,.downbar-item[data-page],.downbar-more-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 document.querySelectorAll(".page-content").forEach(s=>s.hidden=s.id!=="page-"+page);
 const labels={overview:["Overview","Your workspace at a glance."],members:["Members","The people behind NAIX Studio."],projects:["Projects","A view of the work across NAIX."],products:["Products","The products and teams across NAIX Studio."],notifications:["Notifications","Updates and alerts for your account."]};
 $("#dashboard-title").textContent=labels[page][0];$("#dashboard-subtitle").textContent=labels[page][1];$("#header-page-title").textContent=labels[page][0];
 closeMore();if(page==="members")loadMembers();if(page==="projects")loadProjects();if(page==="products")loadProducts();if(page==="notifications")loadNotifications();
}
function renderProducts(rows){
 const box=$("#overview-products");
 if(!rows.length){replace(box,[el("p","empty-state","No products are available yet.")]);return;}
 replace(box,rows.map(p=>{const row=el("div","product-row"),mark=el("span","product-mark",p.name.slice(0,1).toUpperCase()),copy=el("div","product-copy");copy.append(el("strong","",p.name),el("small","",p.description||p.slug));row.append(mark,copy,el("span",p.is_active?"state-tag state-active":"state-tag",p.is_active?"Active":"Paused"));return row;}));
}
function renderActivity(rows){
 const box=$("#overview-activity");
 if(!rows.length){replace(box,[el("p","empty-state","No activity has been recorded yet.")]);return;}
 replace(box,rows.map(a=>{const row=el("div","activity-row"),copy=el("div","activity-copy");copy.append(el("strong","",nice(a.event_type)),el("small","",nice(a.entity_type)+" · "+date(a.created_at)));row.append(el("span","activity-dot"),copy);return row;}));
}
async function loadOverview(){
 const admin=["owner","admin"].includes(membership.role);
 const tasks=[
  supabase.from("projects").select("id,title,status,completion_percent").order("updated_at",{ascending:false}).limit(100),
  supabase.from("products").select("id,slug,name,description,is_active").order("name"),
  supabase.from("notifications").select("id",{count:"exact",head:true}).is("read_at",null),
  supabase.from("activity_events").select("id,event_type,entity_type,created_at").order("created_at",{ascending:false}).limit(6)
 ];
 if(admin)tasks.push(supabase.from("hq_memberships").select("id",{count:"exact",head:true}));
 const r=await Promise.all(tasks),[projects,products,notices,activity,members]=r;
 const failed=r.find(x=>x.error);if(failed)feedback(dashboardFeedback,failed.error.message,"error");
 unread=notices.count||0;unreadBadge();
 const metrics=[["Projects you can access",projects.data?.length??"—"],["Unread notifications",unread]];
 if(admin)metrics.push(["HQ memberships",members?.count??"—"]);
 replace($("#overview-metrics"),metrics.map(([label,value])=>{const card=el("article","metric-card");card.append(el("span","metric-label",label),el("strong","metric-value",String(value)));return card;}));
 renderProducts(products.data||[]);renderActivity(activity.data||[]);
}
async function loadProducts(){
 const box=$("#product-directory");replace(box,[el("p","empty-state","Loading product directory…")]);
 const admin=["owner","admin"].includes(membership.role);
 const [p,m,pr]=await Promise.all([
  supabase.from("products").select("id,slug,name,description,is_active").order("name"),
  admin
   ? supabase.from("product_memberships").select("product_id,user_id,role,status").eq("status","active")
   : supabase.from("product_memberships").select("product_id,role,status").eq("user_id",user.id).eq("status","active"),
  supabase.from("projects").select("id,product_id")
 ]);
 const failed=[p,m,pr].find(x=>x.error);
 if(failed){replace(box,[el("p","empty-state","The product directory could not be loaded.")]);feedback(dashboardFeedback,failed.error.message,"error");return;}
 const products=p.data||[], memberships=m.data||[], projects=pr.data||[];
 const links={
  "cesc-hub":{site:"https://cesc-hub.vercel.app",repo:"https://github.com/Hydronix05/CESC-hub"},
  "naixbox":{site:"https://naixbox.oneapp.dev",repo:"https://github.com/Hydronix05/NAIXBOX"}
 };
 if(!products.length){replace(box,[el("p","empty-state","No products have been registered yet.")]);return;}
 replace(box,products.map(product=>{
  const card=el("article","product-directory-card"),top=el("div","product-directory-top"),copy=el("div","product-directory-copy");
  const mark=el("span","product-directory-mark",product.name.slice(0,1).toUpperCase());
  copy.append(el("strong","",product.name),el("p","",product.description||"NAIX Studio product"));
  top.append(mark,copy,el("span",product.is_active?"state-tag state-active":"state-tag",product.is_active?"Active":"Paused"));
  const stats=el("div","product-directory-stats");
  const projectCount=projects.filter(x=>x.product_id===product.id).length;
  stats.append(el("span","",projectCount+" accessible project"+(projectCount===1?"":"s")));
  if(admin){
   const count=memberships.filter(x=>x.product_id===product.id).length;
   stats.append(el("span","",count+" active team member"+(count===1?"":"s")));
  }else{
   const own=memberships.find(x=>x.product_id===product.id);
   stats.append(el("span","",own?"Your access: "+nice(own.role):"No product access assigned"));
  }
  const actions=el("div","product-directory-actions"),known=links[product.slug];
  if(known){
   const site=el("a","product-action","Open product");site.href=known.site;site.target="_blank";site.rel="noopener noreferrer";actions.append(site);
   if(known.repo){const repo=el("a","product-action secondary","Repository");repo.href=known.repo;repo.target="_blank";repo.rel="noopener noreferrer";actions.append(repo);}
  }else actions.append(el("span","product-link-pending","Product link not configured"));
  card.append(top,stats,actions);return card;
 }));
}
async function loadMembers(){
 const box=$("#member-list");replace(box,[el("p","empty-state","Loading members…")]);
 const p=await supabase.from("profiles").select("id,display_name,bio,skills,created_at").order("display_name");
 if(p.error){replace(box,[el("p","empty-state","The member directory could not be loaded.")]);feedback(dashboardFeedback,p.error.message,"error");return;}
 let memberships=[];
 if(["owner","admin"].includes(membership.role)){const m=await supabase.from("hq_memberships").select("user_id,role,status");if(m.error)feedback(dashboardFeedback,m.error.message,"error");memberships=m.data||[];}
 const map=new Map(memberships.map(m=>[m.user_id,m]));
 if(!p.data?.length){replace(box,[el("p","empty-state","No member profiles found.")]);return;}
 replace(box,p.data.map(profile=>{
  const m=map.get(profile.id),row=el("div","member-row"),copy=el("div","member-copy"),meta=el("div","member-meta");
  copy.append(el("strong","",profile.display_name||"NAIX member"),el("small","",profile.skills?.length?profile.skills.join(" · "):(profile.bio||"NAIX HQ member")));
  if(m){meta.append(el("span","state-tag",nice(m.role)),el("span",m.status==="active"?"state-tag state-active":"state-tag",nice(m.status)));}else meta.append(el("span","state-tag","HQ profile"));
  row.append(el("span","member-avatar",(profile.display_name||"N").slice(0,1).toUpperCase()),copy,meta);return row;
 }));
}
async function loadProjects(){
 const box=$("#project-list");replace(box,[el("p","empty-state","Loading projects…")]);
 const r=await supabase.from("projects").select("id,title,description,project_type,status,completion_percent,updated_at,product_id,products(name)").order("updated_at",{ascending:false});
 if(r.error){replace(box,[el("p","empty-state","Projects could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 if(!r.data?.length){replace(box,[el("p","empty-state","No projects are visible to your account yet.")]);return;}
 replace(box,r.data.map(p=>{
  const card=el("article","project-card"),top=el("div","project-card-top"),copy=el("div","project-copy");
  copy.append(el("strong","",p.title),el("small","",nice(p.project_type)+" · "+(p.products?.name||"Unassigned product")+" · Updated "+date(p.updated_at)));top.append(copy,el("span","state-tag",nice(p.status)));card.append(top);
  if(p.description)card.append(el("p","project-description",p.description));
  const track=el("div","progress-track"),fill=el("span","progress-fill");fill.style.width=Math.max(0,Math.min(100,Number(p.completion_percent)||0))+"%";track.append(fill);
  const foot=el("div","project-progress-label");foot.append(el("span","","Completion"),el("strong","",Math.round(Number(p.completion_percent)||0)+"%"));card.append(track,foot);return card;
 }));
}
async function loadNotifications(){
 const box=$("#notification-list");replace(box,[el("p","empty-state","Loading notifications…")]);
 const r=await supabase.from("notifications").select("id,title,body,target_url,read_at,created_at").order("created_at",{ascending:false}).limit(50);
 if(r.error){replace(box,[el("p","empty-state","Notifications could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 unread=(r.data||[]).filter(n=>!n.read_at).length;unreadBadge();
 if(!r.data?.length){replace(box,[el("p","empty-state","You're all caught up. No notifications yet.")]);return;}
 replace(box,r.data.map(n=>{
  const card=el("article",n.read_at?"notification-row":"notification-row notification-unread"),copy=el("div","notification-copy"),actions=el("div","notification-actions");
  copy.append(el("strong","",n.title),el("p","",n.body||"You have a new update."),el("small","",date(n.created_at)));
  if(!n.read_at){const b=el("button","text-button","Mark read");b.type="button";b.addEventListener("click",async()=>{b.disabled=true;const u=await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",n.id);if(u.error){b.disabled=false;feedback(dashboardFeedback,u.error.message,"error");return;}loadNotifications();});actions.append(b);}else actions.append(el("span","read-label","Read"));
  if(n.target_url){try{const u=new URL(n.target_url,location.href);if(["https:","http:"].includes(u.protocol)){const a=el("a","notification-link","Open");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";actions.append(a);}}catch{}}
  card.append(copy,actions);return card;
 }));
}
async function loadMember(account){
 user=account;
 const [p,m]=await Promise.all([
  supabase.from("profiles").select("display_name").eq("id",account.id).maybeSingle(),
  supabase.from("hq_memberships").select("role,status").eq("user_id",account.id).maybeSingle()
 ]);
 if(p.error||m.error){showAuth();status("error","Could not load your membership","Please refresh and try again.");feedback(authFeedback,p.error?.message||m.error?.message,"error");return;}
 if(!m.data){showAccount();$("#workspace-heading").textContent="Membership not found";$("#workspace-message").textContent="Your account exists, but no HQ membership record was found. Contact the HQ owner.";$("#member-name").textContent=account.email||"—";$("#member-role").textContent="—";$("#member-status").textContent="Not assigned";status("pending","Membership setup incomplete","An HQ owner needs to review your account.");return;}
 membership=m.data;
 const name=p.data?.display_name&&p.data.display_name!=="New member"?p.data.display_name:(account.user_metadata?.display_name||account.email?.split("@")[0]||"NAIX member");
 $("#member-name").textContent=name;$("#member-role").textContent=membership.role;$("#member-status").textContent=membership.status;
 if(membership.status!=="active"){showAccount();$("#workspace-heading").textContent=membership.status==="suspended"?"Access suspended":"Access pending";$("#workspace-message").textContent=membership.status==="suspended"?"Your HQ access is currently suspended. Contact the HQ owner if you believe this is a mistake.":"Your account was created successfully. An HQ administrator must approve your membership.";status("pending","Account verified",membership.status==="suspended"?"Your membership is suspended.":"Your membership is awaiting approval.");return;}
 $("#sidebar-role").textContent=membership.role.toUpperCase();$("#sidebar-name").textContent=name;$("#sidebar-email").textContent=account.email||"";$("#header-name").textContent=name;$("#header-avatar").textContent=(name[0]||"N").toUpperCase();$("#dropdown-name").textContent=name;$("#dropdown-email").textContent=account.email||"";$("#dropdown-role").textContent=membership.role.toUpperCase()+" · ACTIVE";
 status("ready","Membership active","Your account is authenticated and your HQ access is active.");showDashboard();await loadOverview();setPage("overview");
}
async function signOut(){
 const r=await supabase.auth.signOut();if(r.error){feedback(authFeedback,r.error.message,"error");feedback(dashboardFeedback,r.error.message,"error");return;}
 user=null;membership=null;showAuth();authForm.reset();feedback(authFeedback,"You have been signed out.","success");status("setup","Signed out","Sign in to continue to NAIX HQ.");
}
$("#auth-mode-toggle").addEventListener("click",()=>{if(busy)return;isSignUp=!isSignUp;feedback(authFeedback,"","info");updateMode();});
authForm.addEventListener("submit",async e=>{
 e.preventDefault();if(busy||!supabase)return;busy=true;authSubmit.disabled=true;updateMode();feedback(authFeedback,"","info");
 try{
  if(isSignUp){const r=await supabase.auth.signUp({email:authEmail.value.trim(),password:authPassword.value,options:{data:{display_name:authName.value.trim()}}});if(r.error)throw r.error;
   if(r.data.session)await loadMember(r.data.user);else{feedback(authFeedback,"Account created. Check your email for the confirmation link, then return here to sign in.","success");isSignUp=false;updateMode();}
  }else{const r=await supabase.auth.signInWithPassword({email:authEmail.value.trim(),password:authPassword.value});if(r.error)throw r.error;await loadMember(r.data.user);}
 }catch(error){feedback(authFeedback,error.message||"Something went wrong. Please try again.","error");}
 finally{busy=false;authSubmit.disabled=false;updateMode();}
});
$("#sign-out").addEventListener("click",signOut);$("#dashboard-sign-out").addEventListener("click",signOut);
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page)));
async function start(){
 try{
  const {config}=await import("./config.js");if(!config?.supabaseUrl||!config?.supabasePublishableKey)throw new Error("Supabase configuration is missing.");
  supabase=createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  status("ready","Connected to NAIX HQ","Checking your account…");
  const r=await supabase.auth.getSession();if(r.error)throw r.error;
  if(r.data.session?.user)await loadMember(r.data.session.user);else{showAuth();status("setup","Sign in required","Your workspace is ready for authentication.");}
  supabase.auth.onAuthStateChange((event,s)=>{if(event==="SIGNED_OUT"){user=null;membership=null;showAuth();status("setup","Signed out","Sign in to continue to NAIX HQ.");}else if(event==="SIGNED_IN"&&s?.user)queueMicrotask(()=>loadMember(s.user));});
 }catch(error){showAuth();status("error","Setup could not finish",error.message||"Check your connection and refresh.");feedback(authFeedback,"NAIX HQ could not connect to Supabase. Please try again later.","error");}
}
updateMode();initShell();start();