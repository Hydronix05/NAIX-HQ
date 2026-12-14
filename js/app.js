import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
const $ = (s) => document.querySelector(s);
let supabase, isSignUp = false, busy = false, user = null, membership = null, unread = 0, commRealtime = null, notificationRealtime = null, dashboardRealtime = null, notificationFilter = "all", activeComm = { kind: "channel", id: null };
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
function showDashboard(){welcomeView.hidden=true;dashboard.hidden=false;footer.hidden=true;$(".header-actions").hidden=false;syncFinanceAccess();}
function updateMode(){ $("#auth-heading").textContent=isSignUp?"Join NAIX HQ":"Welcome back.";$("#auth-description").textContent=isSignUp?"Create your account. HQ access will be reviewed by an administrator.":"Sign in to your NAIX Studio workspace.";$("#auth-name-field").hidden=!isSignUp;authName.required=isSignUp;authSubmit.textContent=busy?"Please wait…":(isSignUp?"Create account":"Sign in");$("#auth-mode-label").textContent=isSignUp?"Already registered?":"New to NAIX HQ?";$("#auth-mode-toggle").textContent=isSignUp?"Sign in":"Create an account";}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function replace(target,items){target.replaceChildren(...items);}
function date(value){return value?new Intl.DateTimeFormat(undefined,{dateStyle:"medium"}).format(new Date(value)):"—";}
function nice(value){return String(value||"").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());}
function unreadBadge(){const b=$("#nav-unread");b.textContent=String(unread);b.hidden=!unread;for(const x of [$("#header-unread"),$("#downbar-unread")])if(x){x.textContent=unread>99?"99+":String(unread);x.hidden=!unread;}}
function setPage(page){
 document.querySelectorAll(".nav-link,.downbar-item[data-page],.downbar-more-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 document.querySelectorAll(".page-content").forEach(s=>s.hidden=s.id!=="page-"+page);
 const labels={overview:["Overview","Your workspace at a glance."],members:["Employee Management","People, roles and team structure across NAIX Studio."],projects:["Projects","A view of the work across NAIX."],tasks:["Task Management","Assignments, deadlines and delivery across your projects."],attendance:["Attendance Management","Your daily attendance and team attendance history."],performance:["XP & Performance","Contribution points, completed work and performance history."],finance:["Financial Management","Private internal budgets, income, expenses and transaction records."],administration:["HQ Administration","Membership approvals, workspace settings and administrative audit history."],products:["Products","The products and teams across NAIX Studio."],communications:["Communications","Private conversations for the NAIX Studio team."],notifications:["Notifications","Updates and alerts for your account."],organization:["Organizational Tools","Departments, team structure, meetings and shared events."]};
 $("#dashboard-title").textContent=labels[page][0];$("#dashboard-subtitle").textContent=labels[page][1];$("#header-page-title").textContent=labels[page][0];
 closeMore();if(page==="administration"&&!isHQAdmin())page="overview";if(page==="finance"&&!isFinanceAdmin())page="overview";document.querySelectorAll(".page-content").forEach(s=>s.hidden=s.id!=="page-"+page);if(page==="overview")loadOverview();if(page==="members")loadMembers();if(page==="projects"){loadProjectCreateOptions();loadProjects();}if(page==="tasks")loadTaskMonitor();if(page==="attendance")loadAttendance();if(page==="performance")loadPerformance();if(page==="finance")loadFinance();if(page==="administration")loadHQAdministration();if(page==="products")loadProducts();if(page==="notifications")loadNotifications();if(page==="communications")loadCommunication();if(page==="organization")loadOrganization();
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
 const now=new Date().toISOString();
 const queries=[
  supabase.from("projects").select("id,title,status,completion_percent").order("updated_at",{ascending:false}).limit(100),
  supabase.from("products").select("id,slug,name,description,is_active").order("name"),
  supabase.from("notifications").select("id",{count:"exact",head:true}).is("read_at",null),
  supabase.from("activity_events").select("id,event_type,entity_type,created_at,metadata").order("created_at",{ascending:false}).limit(8),
  supabase.from("tasks").select("id",{count:"exact",head:true}).neq("status","completed"),
  supabase.from("tasks").select("id",{count:"exact",head:true}).neq("status","completed").lt("due_at",now).not("due_at","is",null),
  supabase.from("tasks").select("id",{count:"exact",head:true}).eq("status","completed")
 ];
 if(admin)queries.push(supabase.from("hq_memberships").select("id",{count:"exact",head:true}).eq("status","active"));
 const results=await Promise.all(queries);
 const [projects,products,notices,activity,openTasks,overdueTasks,completedTasks,members]=results;
 const failed=results.find(x=>x.error);if(failed)feedback(dashboardFeedback,failed.error.message,"error");
 unread=notices.count||0;unreadBadge();
 const metrics=[
  ["Projects",projects.data?.length??"—"],
  ["Open tasks",openTasks.count??"—"],
  ["Overdue tasks",overdueTasks.count??"—"],
  ["Completed tasks",completedTasks.count??"—"],
  ["Products",products.data?.length??"—"],
  ["Unread notifications",unread]
 ];
 if(admin)metrics.push(["Active HQ members",members?.count??"—"]);
 replace($("#overview-metrics"),metrics.map(([label,value])=>{const card=el("article","metric-card");card.append(el("span","metric-label",label),el("strong","metric-value",String(value)));return card;}));
 renderProducts(products.data||[]);renderActivity(activity.data||[]);
}

async function loadProducts(){
 const box=$("#product-directory"),adminBox=$("#product-admin-panel"),adminList=$("#product-admin-list"),admin=isHQAdmin();
 if(adminBox)adminBox.hidden=!admin;
 replace(box,[el("p","empty-state","Loading product directory…")]);
 if(adminList)replace(adminList,[el("p","empty-state","Loading product controls…")]);
 const queries=[
  supabase.from("products").select("id,slug,name,description,is_active,website_url,repository_url").order("name"),
  supabase.from("projects").select("id,product_id")
 ];
 if(admin)queries.push(supabase.from("product_memberships").select("id,product_id,user_id,role,status,created_at"));
 else queries.push(supabase.from("product_memberships").select("product_id,role,status").eq("user_id",user.id));
 if(admin)queries.push(supabase.from("hq_memberships").select("user_id,role,status").eq("status","active"),supabase.from("profiles").select("id,display_name"));
 const results=await Promise.all(queries),failed=results.find(x=>x.error);
 if(failed){replace(box,[el("p","empty-state","The product directory could not be loaded.")]);if(adminList)replace(adminList,[el("p","empty-state","Product controls could not be loaded.")]);feedback(dashboardFeedback,failed.error.message,"error");return;}
 const products=results[0].data||[],projects=results[1].data||[],memberships=results[2].data||[];
 const activeMembers=admin?results[3].data||[]:[],profiles=admin?results[4].data||[]:[];
 const names=new Map(profiles.map(p=>[p.id,p.display_name||"NAIX member"]));
 const fallbackLinks={"cesc-hub":{website_url:"https://cesc-hub.vercel.app",repository_url:"https://github.com/Hydronix05/CESC-hub"},"naixbox":{website_url:"https://naixbox.oneapp.dev",repository_url:"https://github.com/Hydronix05/NAIXBOX"}};
 if(!products.length)replace(box,[el("p","empty-state","No products have been registered yet.")]);
 else replace(box,products.map(product=>{
  const card=el("article","product-directory-card"),top=el("div","product-directory-top"),copy=el("div","product-directory-copy");
  copy.append(el("strong","",product.name),el("p","",product.description||"NAIX Studio product"));
  top.append(el("span","product-directory-mark",product.name.slice(0,1).toUpperCase()),copy,el("span",product.is_active?"state-tag state-active":"state-tag",product.is_active?"Active":"Paused"));
  const stats=el("div","product-directory-stats"),projectCount=projects.filter(x=>x.product_id===product.id).length;
  stats.append(el("span","",projectCount+" accessible project"+(projectCount===1?"":"s")));
  if(admin){const count=memberships.filter(x=>x.product_id===product.id&&x.status==="active").length;stats.append(el("span","",count+" active team member"+(count===1?"":"s")));}
  else{const own=memberships.find(x=>x.product_id===product.id);stats.append(el("span","",own?"Your access: "+nice(own.role):"No product access assigned"));}
  const actions=el("div","product-directory-actions"),links=product.website_url||product.repository_url?product:fallbackLinks[product.slug]||{};
  if(links.website_url){const site=el("a","product-action","Open product");site.href=links.website_url;site.target="_blank";site.rel="noopener noreferrer";actions.append(site);}
  if(links.repository_url){const repoLink=el("a","product-action secondary","Repository");repoLink.href=links.repository_url;repoLink.target="_blank";repoLink.rel="noopener noreferrer";actions.append(repoLink);}
  if(!actions.children.length)actions.append(el("span","product-link-pending","Links not configured"));
  card.append(top,stats,actions);return card;
 }));
 if(!admin||!adminList)return;
 if(!products.length){replace(adminList,[el("p","empty-state","Create the first product above.")]);return;}
 replace(adminList,products.map(product=>{
  const card=el("article","product-admin-card"),heading=el("div","product-admin-heading"),identity=el("div","product-admin-identity");
  identity.append(el("strong","",product.name),el("small","",product.slug+" · "+(product.is_active?"Active":"Paused")));
  heading.append(identity,el("span",product.is_active?"state-tag state-active":"state-tag",product.is_active?"Active":"Paused"));card.append(heading);
  const edit=el("form","product-admin-edit");
  const fields=[
   ["name","Product name",product.name],["slug","Slug",product.slug],["description","Description",product.description||""],["website_url","Website URL",product.website_url||""],["repository_url","Repository URL",product.repository_url||""]
  ];
  fields.forEach(([name,label,value])=>{const wrap=el("label","",label),input=name==="description"?el("textarea"):el("input");input.name=name;input.value=value;input.maxLength=name==="description"?1000:name==="slug"?80:name==="name"?100:500;if(name==="website_url"||name==="repository_url")input.type="url";if(name==="slug")input.pattern="[a-z0-9-]+";wrap.append(input);edit.append(wrap);});
  const activeLabel=el("label","product-active-toggle");const active=el("input");active.type="checkbox";active.name="is_active";active.checked=product.is_active;activeLabel.append(active,el("span","",product.is_active?"Product active":"Product paused"));edit.append(activeLabel);
  const save=el("button","primary-button","Save product changes");save.type="submit";edit.append(save);
  edit.addEventListener("submit",async event=>{
   event.preventDefault();if(!isHQAdmin())return;
   const data=Object.fromEntries(new FormData(edit).entries());data.is_active=active.checked;data.name=String(data.name||"").trim();data.slug=String(data.slug||"").trim();data.description=String(data.description||"").trim();data.website_url=String(data.website_url||"").trim()||null;data.repository_url=String(data.repository_url||"").trim()||null;
   if(!/^[a-z0-9-]+$/.test(data.slug)){feedback(dashboardFeedback,"Slug must use lowercase letters, numbers and hyphens.","error");return;}
   save.disabled=true;const result=await supabase.from("products").update(data).eq("id",product.id);save.disabled=false;
   if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
   feedback(dashboardFeedback,"Product updated and recorded in the audit log.","success");await loadProducts();
  });
  card.append(edit);
  const team=el("details","product-team-details"),summary=el("summary","","Manage product team");
  const teamRows=memberships.filter(m=>m.product_id===product.id),teamList=el("div","product-team-list");
  if(!teamRows.length)teamList.append(el("p","empty-state","No product members assigned yet."));
  else teamRows.forEach(member=>{
   const row=el("div","product-team-row"),copy=el("div","product-team-copy");
   copy.append(el("strong","",names.get(member.user_id)||"NAIX member"),el("small","",nice(member.role)+" · "+nice(member.status)));
   const controls=el("div","product-team-controls"),role=el("select"),status=el("select");
   [["viewer","Viewer"],["moderator","Moderator"],["admin","Administrator"]].forEach(([v,l])=>role.add(new Option(l,v)));
   [["active","Active"],["suspended","Suspended"]].forEach(([v,l])=>status.add(new Option(l,v)));
   role.value=member.role;status.value=member.status;
   const update=el("button","secondary-button","Update");update.type="button";update.addEventListener("click",async()=>{
    if(!isHQAdmin())return;update.disabled=true;
    const result=await supabase.from("product_memberships").update({role:role.value,status:status.value}).eq("id",member.id);
    update.disabled=false;if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
    feedback(dashboardFeedback,"Product access updated and recorded.","success");await loadProducts();
   });
   controls.append(role,status,update);row.append(copy,controls);teamList.append(row);
  });
  const assign=el("form","product-team-assign"),memberSelect=el("select");memberSelect.name="user_id";memberSelect.required=true;memberSelect.add(new Option("Choose an active HQ member",""));
  activeMembers.forEach(m=>memberSelect.add(new Option(names.get(m.user_id)||"NAIX member",m.user_id)));
  const roleSelect=el("select");roleSelect.name="role";[["viewer","Viewer"],["moderator","Moderator"],["admin","Administrator"]].forEach(([v,l])=>roleSelect.add(new Option(l,v)));
  const add=el("button","secondary-button","Assign access");add.type="submit";assign.append(memberSelect,roleSelect,add);
  assign.addEventListener("submit",async event=>{
   event.preventDefault();if(!isHQAdmin())return;add.disabled=true;
   const payload={product_id:product.id,user_id:memberSelect.value,role:roleSelect.value,status:"active"};
   const result=await supabase.from("product_memberships").upsert(payload,{onConflict:"product_id,user_id"});
   add.disabled=false;if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
   feedback(dashboardFeedback,"Product access assigned and recorded.","success");await loadProducts();
  });
  team.append(summary,teamList,assign);card.append(team);return card;
 }));
}
$("#product-create-form").addEventListener("submit",async event=>{
 event.preventDefault();if(!isHQAdmin())return;
 const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),data=Object.fromEntries(new FormData(form).entries());
 data.name=String(data.name||"").trim();data.slug=String(data.slug||"").trim();data.description=String(data.description||"").trim();data.website_url=String(data.website_url||"").trim()||null;data.repository_url=String(data.repository_url||"").trim()||null;
 if(!/^[a-z0-9-]+$/.test(data.slug)){feedback(dashboardFeedback,"Slug must use lowercase letters, numbers and hyphens.","error");return;}
 button.disabled=true;const result=await supabase.from("products").insert(data);button.disabled=false;
 if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
 form.reset();feedback(dashboardFeedback,"Product registered and recorded in the audit log.","success");await loadProducts();
});
async function loadMembers(){
 const box=$("#member-list"),admin=["owner","admin"].includes(membership.role),owner=membership.role==="owner";
 replace(box,[el("p","empty-state","Loading employee records…")]);
 const [p,m,records]=await Promise.all([
  supabase.from("profiles").select("id,display_name,bio,skills,created_at").order("display_name"),
  admin?supabase.from("hq_memberships").select("user_id,role,status,joined_at"):supabase.from("hq_memberships").select("user_id,role,status,joined_at").eq("user_id",user.id),
  supabase.from("hq_employee_records").select("user_id,department,job_title,employment_type,manager_id,start_date")
 ]);
 const failed=[p,m,records].find(x=>x.error);
 if(failed){replace(box,[el("p","empty-state","Employee records could not be loaded.")]);feedback(dashboardFeedback,failed.error.message,"error");return;}
 const memberships=m.data||[],profiles=p.data||[],map=new Map(memberships.map(x=>[x.user_id,x])),recordMap=new Map((records.data||[]).map(x=>[x.user_id,x]));
 const active=memberships.filter(x=>x.status==="active"),names=new Map(profiles.map(x=>[x.id,x.display_name||"NAIX member"]));
 const summary=$("#employee-summary");
 if(summary){summary.hidden=!admin;replace(summary,[
  ["Total accounts",memberships.length],
  ["Active",memberships.filter(x=>x.status==="active").length],
  ["Pending",memberships.filter(x=>x.status==="pending").length],
  ["Suspended",memberships.filter(x=>x.status==="suspended").length]
 ].map(([label,value])=>{const card=el("div","employee-stat");card.append(el("small","",label),el("strong","",String(value)));return card;}));}
 const search=$("#employee-search");const query=(search?.value||"").trim().toLowerCase();
 const filtered=profiles.filter(profile=>{
  const m=map.get(profile.id),record=recordMap.get(profile.id);
  return !query||[profile.display_name,profile.bio,(profile.skills||[]).join(" "),record?.department,record?.job_title,m?.role,m?.status].some(v=>String(v||"").toLowerCase().includes(query));
 });
 if(!filtered.length){replace(box,[el("p","empty-state",profiles.length?"No employees match that search.":"No employee profiles found.")]);return;}
 replace(box,filtered.map(profile=>{
  const m=map.get(profile.id),record=recordMap.get(profile.id)||{},isSelf=profile.id===user.id,isProtected=m?.role==="owner";
  const card=el("article","employee-card"),top=el("div","employee-card-top"),identity=el("div","employee-identity"),avatar=el("span","member-avatar",(profile.display_name||"N").slice(0,1).toUpperCase()),copy=el("div","member-copy"),badges=el("div","employee-badges");
  copy.append(el("strong","",profile.display_name||"NAIX member"),el("small","",record.job_title||"Role not assigned"));
  badges.append(el("span","state-tag",nice(m?.role||"unassigned")),el("span",m?.status==="active"?"state-tag state-active":"state-tag",nice(m?.status||"profile only")));
  identity.append(avatar,copy);top.append(identity,badges);card.append(top);
  const detail=el("div","employee-details");
  detail.append(el("span","",record.department||"Department not assigned"),el("span","",nice(record.employment_type||"core")),el("span","",record.start_date?"Since "+date(record.start_date):"Start date not set"));
  if(record.manager_id)detail.append(el("span","","Reports to "+(names.get(record.manager_id)||"HQ member")));
  card.append(detail);
  if(profile.skills?.length)card.append(el("p","employee-skills",profile.skills.join(" · ")));
  if(admin&&m){
   const canManage=owner?!isProtected:(!isProtected&&m.role==="member");
   if(canManage){
    const details=el("details","employee-admin-details"),summary=el("summary","","Manage employee");
    const profileForm=el("form","employee-record-form"),fields=el("div","employee-form-grid");
    const department=el("label","","Department"),deptInput=el("input");deptInput.name="department";deptInput.maxLength=80;deptInput.value=record.department||"";department.append(deptInput);
    const job=el("label","","Job title"),jobInput=el("input");jobInput.name="job_title";jobInput.maxLength=100;jobInput.value=record.job_title||"";job.append(jobInput);
    const type=el("label","","Employment type"),typeSelect=el("select");typeSelect.name="employment_type";[["core","Core team"],["volunteer","Volunteer"],["contractor","Contractor"]].forEach(([v,l])=>typeSelect.add(new Option(l,v)));typeSelect.value=record.employment_type||"core";type.append(typeSelect);
    const manager=el("label","","Reports to"),managerSelect=el("select");managerSelect.name="manager_id";managerSelect.add(new Option("No manager",""));active.filter(x=>x.user_id!==profile.id).forEach(x=>managerSelect.add(new Option(names.get(x.user_id)||"NAIX member",x.user_id)));managerSelect.value=record.manager_id||"";manager.append(managerSelect);
    const startDate=el("label","","Start date"),dateInput=el("input");dateInput.name="start_date";dateInput.type="date";dateInput.value=record.start_date||"";startDate.append(dateInput);
    fields.append(department,job,type,manager,startDate);const saveRecord=el("button","primary-button","Save employee record");saveRecord.type="submit";profileForm.append(fields,saveRecord);
    profileForm.addEventListener("submit",async e=>{
     e.preventDefault();saveRecord.disabled=true;
     const result=await supabase.from("hq_employee_records").upsert({user_id:profile.id,department:deptInput.value.trim(),job_title:jobInput.value.trim(),employment_type:typeSelect.value,manager_id:managerSelect.value||null,start_date:dateInput.value||null},{onConflict:"user_id"});
     saveRecord.disabled=false;if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
     feedback(dashboardFeedback,"Employee record saved.","success");await loadMembers();
    });
    details.append(summary,profileForm);
    const membershipForm=el("form","employee-membership-form"),roleLabel=el("label","","HQ role"),roleSelect=el("select");roleSelect.name="role";
    const roles=owner?[["member","Member"],["admin","Administrator"]]:[["member","Member"]];
    roles.forEach(([v,l])=>roleSelect.add(new Option(l,v)));roleSelect.value=m.role;
    if(!owner){roleSelect.disabled=true;roleSelect.value="member";}
    roleLabel.append(roleSelect);
    const statusLabel=el("label","","Membership status"),statusSelect=el("select");statusSelect.name="status";[["pending","Pending"],["active","Active"],["suspended","Suspended"]].forEach(([v,l])=>statusSelect.add(new Option(l,v)));statusSelect.value=m.status;statusLabel.append(statusSelect);
    const saveMembership=el("button","secondary-button","Update access");saveMembership.type="submit";membershipForm.append(roleLabel,statusLabel,saveMembership);
    membershipForm.addEventListener("submit",async e=>{
     e.preventDefault();saveMembership.disabled=true;
     const result=await supabase.rpc("admin_update_hq_membership",{target_user_id:profile.id,new_role:roleSelect.value,new_status:statusSelect.value});
     saveMembership.disabled=false;if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
     feedback(dashboardFeedback,"Membership updated.","success");await loadMembers();
    });
    details.append(membershipForm);card.append(details);
   }else if(isProtected)card.append(el("p","employee-protected-note","Protected owner account · ownership cannot be changed here."));
   else if(m.role==="admin")card.append(el("p","employee-protected-note","Administrator account · only the HQ owner can manage administrator access."));
  }else if(isSelf&&!admin){
   card.append(el("p","employee-self-note","Your employee record is visible to you. Contact an HQ administrator to update your role or employment details."));
  }
  return card;
 }));
}
$("#employee-search").addEventListener("input",()=>loadMembers());

async function loadProjectCreateOptions(){
 const select=$("#project-product");
 select.replaceChildren(new Option("No product association",""));
 const r=await supabase.from("products").select("id,name,is_active").eq("is_active",true).order("name");
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 (r.data||[]).forEach(p=>select.add(new Option(p.name,p.id)));
}
async function loadProjects(){
 const box=$("#project-list");replace(box,[el("p","empty-state","Loading projects…")]);
 const r=await supabase.from("projects").select("id,title,description,project_type,status,completion_percent,updated_at,product_id,owner_id,products(name)").order("updated_at",{ascending:false});
 if(r.error){replace(box,[el("p","empty-state","Projects could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 if(!r.data?.length){replace(box,[el("p","empty-state","No projects yet. Create the first one above.")]);return;}
 replace(box,r.data.map(p=>{
  const card=el("article","project-card"),top=el("div","project-card-top"),copy=el("div","project-copy");
  copy.append(el("strong","",p.title),el("small","",nice(p.project_type)+" · "+(p.products?.name||"Unassigned product")+" · Updated "+date(p.updated_at)));
  top.append(copy,el("span","state-tag",nice(p.status)));card.append(top);
  if(p.description)card.append(el("p","project-description",p.description));
  const track=el("div","progress-track"),fill=el("span","progress-fill");fill.style.width=Math.max(0,Math.min(100,Number(p.completion_percent)||0))+"%";track.append(fill);
  const foot=el("div","project-progress-label");foot.append(el("span","","Completion"),el("strong","",Math.round(Number(p.completion_percent)||0)+"%"));card.append(track,foot);
  const open=el("button","project-open-button","Open project");open.type="button";open.addEventListener("click",()=>openProject(p));card.append(open);return card;
 }));
}
$("#project-create-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,data=new FormData(form),button=form.querySelector('button[type="submit"]');
 const title=String(data.get("title")||"").trim(),description=String(data.get("description")||"").trim();
 if(!title)return;
 button.disabled=true;
 const payload={owner_id:user.id,title,description,project_type:String(data.get("project_type")),visibility:String(data.get("visibility")),status:"planning",product_id:String(data.get("product_id")||"")||null};
 const r=await supabase.from("projects").insert(payload).select("id,title,description,project_type,status,completion_percent,updated_at,product_id,owner_id,products(name)").single();
 button.disabled=false;
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 form.reset();feedback(dashboardFeedback,"Project created.","success");await loadProjects();await openProject(r.data);
});
async function openProject(project){
 const panel=$("#project-detail");panel.hidden=false;
 $("#project-detail-title").textContent=project.title;$("#project-detail-description").textContent=project.description||"No description provided.";
 replace($("#project-detail-meta"),[el("span","state-tag",nice(project.status)),el("span","state-tag",nice(project.project_type)),el("span","state-tag",Math.round(Number(project.completion_percent)||0)+"% complete")]);
 panel.dataset.projectId=project.id;
 const admin=["owner","admin"].includes(membership.role),isOwner=project.owner_id===user.id;
 const own=await supabase.from("project_members").select("permission_level").eq("project_id",project.id).eq("user_id",user.id).maybeSingle();
 if(own.error)feedback(dashboardFeedback,own.error.message,"error");
 const permission=isOwner?"owner":(own.data?.permission_level||"viewer");
 const canEdit=admin||permission==="owner"||permission==="editor";
 panel.dataset.canEdit=canEdit?"true":"false";
 $("#resource-form").hidden=!canEdit;
 $("#task-create-form").hidden=!canEdit;
 $("#project-comment-form").hidden=!(admin||permission==="owner"||["commenter","editor"].includes(permission));
 panel.scrollIntoView({behavior:"smooth",block:"start"});
 await Promise.all([loadProjectResources(project.id),loadProjectTeam(project.id),loadProjectComments(project.id),loadCollaboratorChoices(project.id),loadProjectTasks(project.id),loadProjectMilestones(project.id),loadProjectVersions(project.id)]);
}
async function loadProjectTasks(projectId){
 const box=$("#project-tasks");replace(box,[el("p","empty-state","Loading tasks…")]);
 const r=await supabase.from("tasks").select("id,title,description,status,priority,assigned_to,due_at,created_at").eq("project_id",projectId).order("created_at",{ascending:false});
 if(r.error){replace(box,[el("p","empty-state","Tasks could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 if(!r.data?.length){replace(box,[el("p","empty-state","No tasks yet. Add the first task below.")]);return;}
 const ids=[...new Set(r.data.map(x=>x.assigned_to).filter(Boolean))];
 const profiles=ids.length?await supabase.from("profiles").select("id,display_name").in("id",ids):{data:[]};
 const names=new Map((profiles.data||[]).map(x=>[x.id,x.display_name]));
 replace(box,r.data.map(task=>{
  const card=el("article","project-task-card"),top=el("div","project-task-top"),copy=el("div","project-task-copy");
  copy.append(el("strong","",task.title),el("p","",task.description||""));
  const status=el("select","task-status-select");
  status.disabled=$("#project-detail").dataset.canEdit!=="true";
  [["assigned","Assigned"],["accepted","Accepted"],["in_progress","In progress"],["under_review","Under review"],["completed","Completed"],["rejected","Rejected"],["cancelled","Cancelled"]].forEach(([v,l])=>status.add(new Option(l,v)));
  status.value=task.status;status.addEventListener("change",async()=>{
   status.disabled=true;const u=await supabase.from("tasks").update({status:status.value}).eq("id",task.id);
   status.disabled=false;if(u.error){status.value=task.status;feedback(dashboardFeedback,u.error.message,"error");return;}
   task.status=status.value;feedback(dashboardFeedback,"Task status updated.","success");await loadProjectTasks(projectId);await loadProjects();
  });
  top.append(copy,status);card.append(top);
  const meta=el("div","project-task-meta");
  meta.append(el("span","state-tag",nice(task.priority)),el("span","state-tag",task.assigned_to?(names.get(task.assigned_to)||"Assigned member"):"Unassigned"),el("span","state-tag",task.due_at?"Due "+date(task.due_at):"No due date"));
  card.append(meta);return card;
 }));
}
$("#task-create-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=$("#project-detail").dataset.projectId,data=new FormData(form),button=form.querySelector('button[type="submit"]');
 const title=String(data.get("title")||"").trim();if(!title)return;
 const due=String(data.get("due_at")||"");
 button.disabled=true;
 const r=await supabase.from("tasks").insert({
  project_id:id,title,description:String(data.get("description")||"").trim(),
  status:"assigned",priority:String(data.get("priority")||"normal"),
  assigned_to:String(data.get("assigned_to")||"")||null,created_by:user.id,
  due_at:due?new Date(due+"T23:59:59").toISOString():null
 });
 button.disabled=false;
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 form.reset();feedback(dashboardFeedback,"Task added.","success");await loadProjectTasks(id);await loadProjects();
});

async function loadTaskMonitor(){
 const box=$("#task-monitor-list"),summary=$("#task-monitor-summary");
 replace(box,[el("p","empty-state","Loading tasks…")]);
 const [t,p,m,profiles]=await Promise.all([
  supabase.from("tasks").select("id,project_id,title,description,status,priority,assigned_to,created_by,due_at,created_at,updated_at").order("due_at",{ascending:true,nullsFirst:false}).order("created_at",{ascending:false}).limit(300),
  supabase.from("projects").select("id,title,description,project_type,status,completion_percent,owner_id,product_id").order("title"),
  supabase.from("project_members").select("project_id,user_id,permission_level"),
  supabase.from("profiles").select("id,display_name")
 ]);
 const failed=[t,p,m,profiles].find(x=>x.error);
 if(failed){replace(box,[el("p","empty-state","Task monitoring could not be loaded.")]);feedback(dashboardFeedback,failed.error.message,"error");return;}
 const tasks=t.data||[],projects=p.data||[],members=m.data||[],people=profiles.data||[];
 const projectMap=new Map(projects.map(x=>[x.id,x]));
 const peopleMap=new Map(people.map(x=>[x.id,x.display_name||"HQ member"]));
 const memberMap=new Map(members.map(x=>[x.project_id+":"+x.user_id,x.permission_level]));
 const now=Date.now(),open=tasks.filter(x=>!["completed","cancelled"].includes(x.status)),overdue=tasks.filter(x=>x.due_at&&new Date(x.due_at).getTime()<now&&!["completed","cancelled"].includes(x.status)),completed=tasks.filter(x=>x.status==="completed"),mine=tasks.filter(x=>x.assigned_to===user.id);
 replace(summary,[
  ["Visible tasks",tasks.length,"All tasks you can access"],
  ["Open",open.length,"Not completed or cancelled"],
  ["Overdue",overdue.length,"Past deadline and still open"],
  ["Assigned to me",mine.length,"Your current assignments"]
 ].map(([label,value,detail])=>{const card=el("div","task-monitor-stat");card.append(el("small","",label),el("strong","",String(value)),el("span","",detail));return card;}));
 const filter=$("#task-monitor-filter").value,priority=$("#task-priority-filter").value,query=$("#task-monitor-search").value.trim().toLowerCase();
 const rows=tasks.filter(task=>{
  const project=projectMap.get(task.project_id),assignee=peopleMap.get(task.assigned_to)||"Unassigned";
  if(filter==="mine"&&task.assigned_to!==user.id)return false;
  if(filter==="overdue"&&!(task.due_at&&new Date(task.due_at).getTime()<now&&!["completed","cancelled"].includes(task.status)))return false;
  if(filter==="completed"&&task.status!=="completed")return false;
  if(priority!=="all"&&task.priority!==priority)return false;
  return !query||[task.title,task.description,project?.title,assignee,task.status,task.priority].some(v=>String(v||"").toLowerCase().includes(query));
 });
 if(!rows.length){replace(box,[el("p","empty-state",tasks.length?"No tasks match these filters.":"No tasks yet. Create a project and add its first task to start monitoring work.")]);return;}
 const canAdmin=["owner","admin"].includes(membership.role);
 replace(box,rows.map(task=>{
  const project=projectMap.get(task.project_id),card=el("article","task-monitor-card"),top=el("div","task-monitor-top"),copy=el("div","task-monitor-copy");
  copy.append(el("strong","",task.title));
  const projectButton=el("button","task-project-link",project?.title||"Project unavailable");projectButton.type="button";projectButton.disabled=!project;
  projectButton.addEventListener("click",async()=>{if(!project)return;setPage("projects");await openProject(project);});
  copy.append(projectButton);top.append(copy);
  const status=el("select","task-monitor-status");[["assigned","Assigned"],["accepted","Accepted"],["in_progress","In progress"],["under_review","Under review"],["completed","Completed"],["rejected","Rejected"],["cancelled","Cancelled"]].forEach(([v,l])=>status.add(new Option(l,v)));
  status.value=task.status;
  const permission=memberMap.get(task.project_id+":"+user.id);
  const canEdit=canAdmin||project?.owner_id===user.id||permission==="editor"||permission==="owner";
  status.disabled=!canEdit;
  status.addEventListener("change",async()=>{const next=status.value;status.disabled=true;const u=await supabase.from("tasks").update({status:next}).eq("id",task.id);if(u.error){status.value=task.status;status.disabled=!canEdit;feedback(dashboardFeedback,u.error.message,"error");return;}feedback(dashboardFeedback,"Task status updated.","success");await loadTaskMonitor();});
  top.append(status);card.append(top);
  if(task.description)card.append(el("p","task-monitor-description",task.description));
  const meta=el("div","task-monitor-meta");
  meta.append(el("span","state-tag",nice(task.priority)),el("span","state-tag",nice(task.status)),el("span","state-tag",task.assigned_to?(peopleMap.get(task.assigned_to)||"Assigned member"):"Unassigned"));
  if(task.due_at){const isLate=new Date(task.due_at).getTime()<now&&!["completed","cancelled"].includes(task.status);meta.append(el("span",isLate?"state-tag task-overdue":"state-tag",isLate?"Overdue · "+date(task.due_at):"Due "+date(task.due_at)));}
  else meta.append(el("span","state-tag","No deadline"));
  card.append(meta);
  return card;
 }));
}
$("#task-monitor-filter").addEventListener("change",loadTaskMonitor);
$("#task-priority-filter").addEventListener("change",loadTaskMonitor);
$("#task-monitor-search").addEventListener("input",loadTaskMonitor);

async function loadProjectMilestones(id){
 const box=$("#project-milestones");replace(box,[el("p","empty-state","Loading milestones…")]);
 const r=await supabase.from("project_milestones").select("id,title,description,status,due_at,created_at").eq("project_id",id).order("due_at",{ascending:true,nullsFirst:false}).order("created_at",{ascending:false});
 if(r.error){replace(box,[el("p","empty-state","Milestones could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 const rows=r.data||[],done=rows.filter(x=>x.status==="completed").length;
 $("#milestone-progress-label").textContent=rows.length?done+" of "+rows.length+" milestones completed":"No milestones yet";
 $("#milestone-progress-fill").style.width=rows.length?(done/rows.length*100)+"%":"0%";
 if(!rows.length){replace(box,[el("p","empty-state","No milestones yet. Add a project milestone below.")]);return;}
 const canEdit=$("#project-detail").dataset.canEdit==="true";
 replace(box,rows.map(m=>{
  const card=el("article","history-item"),copy=el("div","history-copy"),meta=el("div","history-meta");
  copy.append(el("strong","",m.title),el("p","",m.description||""));
  meta.append(el("small","",m.due_at?"Due "+date(m.due_at):"No due date"));
  const status=el("select","history-status");[["not_started","Not started"],["in_progress","In progress"],["completed","Completed"],["blocked","Blocked"]].forEach(([v,l])=>status.add(new Option(l,v)));
  status.value=m.status;status.disabled=!canEdit;
  status.addEventListener("change",async()=>{status.disabled=true;const u=await supabase.from("project_milestones").update({status:status.value}).eq("id",m.id);if(u.error){status.value=m.status;feedback(dashboardFeedback,u.error.message,"error");}else{m.status=status.value;feedback(dashboardFeedback,"Milestone updated.","success");await loadProjectMilestones(id);}status.disabled=!canEdit;});
  meta.append(status);card.append(copy,meta);return card;
 }));
}
async function loadProjectVersions(id){
 const box=$("#project-versions");replace(box,[el("p","empty-state","Loading version history…")]);
 const r=await supabase.from("project_versions").select("id,version_number,title,release_notes,released_at,created_at,created_by").eq("project_id",id).order("released_at",{ascending:false}).order("created_at",{ascending:false});
 if(r.error){replace(box,[el("p","empty-state","Version history could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 if(!r.data?.length){replace(box,[el("p","empty-state","No versions recorded yet.")]);return;}
 const ids=[...new Set(r.data.map(x=>x.created_by))],profiles=ids.length?await supabase.from("profiles").select("id,display_name").in("id",ids):{data:[]};
 const names=new Map((profiles.data||[]).map(x=>[x.id,x.display_name]));
 replace(box,r.data.map(v=>{const card=el("article","history-item"),copy=el("div","history-copy"),meta=el("div","history-meta");copy.append(el("strong","","v"+v.version_number+" · "+v.title),el("p","",v.release_notes||"No release notes."));meta.append(el("small","", "Released "+date(v.released_at)+" · "+(names.get(v.created_by)||"NAIX member")));card.append(copy,meta);return card;}));
}
$("#milestone-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=$("#project-detail").dataset.projectId,data=new FormData(form),title=String(data.get("title")||"").trim();if(!title)return;
 const due=String(data.get("due_at")||"");
 const button=form.querySelector('button[type="submit"]');button.disabled=true;
 const r=await supabase.from("project_milestones").insert({project_id:id,title,description:String(data.get("description")||"").trim(),due_at:due||null,created_by:user.id});
 button.disabled=false;if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 form.reset();feedback(dashboardFeedback,"Milestone added.","success");await loadProjectMilestones(id);
});
$("#version-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=$("#project-detail").dataset.projectId,data=new FormData(form),version=String(data.get("version_number")||"").trim(),title=String(data.get("title")||"").trim();if(!version||!title)return;
 const released=String(data.get("released_at")||"");
 const button=form.querySelector('button[type="submit"]');button.disabled=true;
 const r=await supabase.from("project_versions").insert({project_id:id,version_number:version,title,release_notes:String(data.get("release_notes")||"").trim(),released_at:released||new Date().toISOString().slice(0,10),created_by:user.id});
 button.disabled=false;if(r.error){feedback(dashboardFeedback,r.error.message.includes("project_versions_project_id_version_number_key")?"That version number already exists for this project.":r.error.message,"error");return;}
 form.reset();feedback(dashboardFeedback,"Version recorded.","success");await loadProjectVersions(id);
});
async function loadProjectResources(id){
 const box=$("#project-resources");replace(box,[el("p","empty-state","Loading resources…")]);
 const r=await supabase.from("project_links").select("id,label,url,resource_type,created_at").eq("project_id",id).order("created_at",{ascending:false});
 if(r.error){replace(box,[el("p","empty-state","Resources could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 if(!r.data?.length){replace(box,[el("p","empty-state","No resources shared yet.")]);return;}
 replace(box,r.data.map(x=>{const row=el("div","project-resource-row"),a=el("a","",x.label);a.href=x.url;a.target="_blank";a.rel="noopener noreferrer";row.append(a,el("small","",nice(x.resource_type)));return row;}));
}
async function loadProjectTeam(id){
 const box=$("#project-team");replace(box,[el("p","empty-state","Loading team…")]);
 const r=await supabase.from("project_members").select("id,user_id,permission_level").eq("project_id",id);
 if(r.error){replace(box,[el("p","empty-state","Team could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 const rows=r.data||[];
 const ids=rows.map(x=>x.user_id);
 const profiles=ids.length?await supabase.from("profiles").select("id,display_name").in("id",ids):{data:[]};
 const names=new Map((profiles.data||[]).map(x=>[x.id,x.display_name]));
 rows.forEach(x=>x.display_name=names.get(x.user_id)||"NAIX member");
 const owner=await supabase.from("projects").select("owner_id").eq("id",id).maybeSingle();
 if(owner.data)rows.unshift({user_id:owner.data.owner_id,permission_level:"owner",display_name:owner.data.owner_id===user.id?"You (owner)":"Project owner"});
 if(!rows.length){replace(box,[el("p","empty-state","No collaborators listed.")]);return;}
 replace(box,rows.map(m=>{const row=el("div","project-team-row");row.append(el("strong","",m.display_name||"NAIX member"),el("span","state-tag",nice(m.permission_level)));return row;}));
}
async function loadProjectComments(id){
 const box=$("#project-comments");replace(box,[el("p","empty-state","Loading discussion…")]);
 const r=await supabase.from("project_comments").select("id,author_id,body,created_at").eq("project_id",id).order("created_at",{ascending:true}).limit(100);
 if(r.error){replace(box,[el("p","empty-state","Discussion could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 if(!r.data?.length){replace(box,[el("p","empty-state","No discussion yet. Start the conversation.")]);return;}
 const ids=[...new Set(r.data.map(x=>x.author_id))];
 const profiles=ids.length?await supabase.from("profiles").select("id,display_name").in("id",ids):{data:[]};
 const names=new Map((profiles.data||[]).map(x=>[x.id,x.display_name]));
 replace(box,r.data.map(c=>{const item=el("article","project-comment"),head=el("div","project-comment-head");head.append(el("strong","",names.get(c.author_id)||"NAIX member"),el("small","",date(c.created_at)));item.append(head,el("p","",c.body));return item;}));
}
async function loadCollaboratorChoices(projectId){
 const form=$("#collaborator-form"),hint=$("#collaborator-hint"),admin=["owner","admin"].includes(membership.role);
 const owner=await supabase.from("projects").select("owner_id").eq("id",projectId).maybeSingle();
 if(owner.error){feedback(dashboardFeedback,owner.error.message,"error");return;}
 const canManage=admin||owner.data?.owner_id===user.id;
 form.hidden=!canManage;hint.hidden=canManage;
 const members=await supabase.from("project_members").select("user_id").eq("project_id",projectId);
 if(members.error){feedback(dashboardFeedback,members.error.message,"error");return;}
 const memberIds=[...new Set((members.data||[]).map(x=>x.user_id))];
 const profileIds=[...new Set([...memberIds,...(owner.data?.owner_id?[owner.data.owner_id]:[])])];
 const memberProfiles=profileIds.length?await supabase.from("profiles").select("id,display_name").in("id",profileIds):{data:[]};
 if(memberProfiles.error){feedback(dashboardFeedback,memberProfiles.error.message,"error");return;}
 const memberNames=new Map((memberProfiles.data||[]).map(x=>[x.id,x.display_name]));
 const assignee=$("#task-assignee"),current=assignee.value;
 assignee.replaceChildren(new Option("Unassigned",""));
 if(owner.data?.owner_id)assignee.add(new Option((memberNames.get(owner.data.owner_id)||"Project owner")+" (owner)",owner.data.owner_id));
 memberIds.filter(id=>id!==owner.data?.owner_id).forEach(id=>assignee.add(new Option(memberNames.get(id)||"NAIX member",id)));
 if([...assignee.options].some(o=>o.value===current))assignee.value=current;
 if(!canManage)return;
 const profiles=await supabase.from("profiles").select("id,display_name").order("display_name");
 if(profiles.error){feedback(dashboardFeedback,profiles.error.message,"error");return;}
 const existing=new Set([...memberIds,owner.data?.owner_id]);
 const choices=(profiles.data||[]).filter(x=>!existing.has(x.id));
 const select=form.elements.user_id;select.replaceChildren(new Option("Choose an HQ member",""));
 choices.forEach(x=>select.add(new Option(x.display_name||"NAIX member",x.id)));
}
$("#resource-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=$("#project-detail").dataset.projectId,data=new FormData(form);
 const raw=String(data.get("url")||"").trim();let url;
 try{url=new URL(raw);if(!["https:","http:"].includes(url.protocol))throw new Error();}catch{feedback(dashboardFeedback,"Enter a valid http or https resource link.","error");return;}
 const r=await supabase.from("project_links").insert({project_id:id,label:String(data.get("label")).trim(),url:url.href,resource_type:String(data.get("resource_type")),created_by:user.id});
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}form.reset();feedback(dashboardFeedback,"Resource added.","success");loadProjectResources(id);
});
$("#collaborator-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=$("#project-detail").dataset.projectId,data=new FormData(form);
 const r=await supabase.from("project_members").insert({project_id:id,user_id:String(data.get("user_id")),permission_level:String(data.get("permission_level")),invited_by:user.id});
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}form.reset();feedback(dashboardFeedback,"Collaborator added.","success");await Promise.all([loadProjectTeam(id),loadCollaboratorChoices(id)]);
});
$("#project-comment-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,id=$("#project-detail").dataset.projectId,body=String(new FormData(form).get("body")||"").trim();
 if(!body)return;
 const r=await supabase.from("project_comments").insert({project_id:id,author_id:user.id,body});
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}form.reset();feedback(dashboardFeedback,"Comment posted.","success");loadProjectComments(id);
});
$("#project-detail-close").addEventListener("click",()=>{$("#project-detail").hidden=true;});

function commTime(value){
 return new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(value));
}
function stopCommunicationRealtime(){
 if(commRealtime){supabase.removeChannel(commRealtime);commRealtime=null;}
}
function startCommunicationRealtime(){
 stopCommunicationRealtime();
 commRealtime=supabase.channel("naix-hq-communications")
  .on("postgres_changes",{event:"*",schema:"public",table:"hq_channel_messages"},payload=>{
   if(activeComm.kind==="channel"&&activeComm.id&&(payload.new?.channel_id===activeComm.id||payload.old?.channel_id===activeComm.id))loadCommunicationMessages();
   loadCommunicationLists();
  })
  .on("postgres_changes",{event:"*",schema:"public",table:"hq_direct_messages"},payload=>{
   if(activeComm.kind==="direct"&&activeComm.id&&(payload.new?.conversation_id===activeComm.id||payload.old?.conversation_id===activeComm.id))loadCommunicationMessages();
   loadCommunicationLists();
  })
  .subscribe();
}
async function loadCommunication(){
 $("#communication-channel-form").hidden=!["owner","admin"].includes(membership.role);
 const channels=await supabase.from("hq_channels").select("id,slug,name,description,channel_type,archived_at").is("archived_at",null).order("created_at");
 if(channels.error){feedback(dashboardFeedback,channels.error.message,"error");return;}
 if(!activeComm.id&&channels.data?.length)activeComm={kind:"channel",id:channels.data[0].id};
 await loadCommunicationLists(channels.data||[]);
 await loadCommunicationMembers();
 if(activeComm.id)await loadCommunicationMessages();
 else setCommunicationEmpty();
 startCommunicationRealtime();
}
async function loadCommunicationLists(channelRows){
 const channels=channelRows||((await supabase.from("hq_channels").select("id,slug,name,channel_type,archived_at").is("archived_at",null).order("created_at")).data||[]);
 const channelBox=$("#communication-channels");
 replace(channelBox,channels.length?channels.map(ch=>{
  const b=el("button", "comm-list-item"+(activeComm.kind==="channel"&&activeComm.id===ch.id?" active":""), "");
  b.type="button";b.append(el("strong","",ch.name),el("small","",ch.channel_type==="announcements"?"Official announcements":"Team channel"));
  b.addEventListener("click",async()=>{activeComm={kind:"channel",id:ch.id};await loadCommunicationLists();await loadCommunicationMessages();});
  return b;
 }):[el("p","empty-state","No channels are available.")]);
 const r=await supabase.from("hq_direct_conversations").select("id,user_one,user_two,last_message_at").order("last_message_at",{ascending:false});
 const dmBox=$("#communication-directs");
 if(r.error){replace(dmBox,[el("p","empty-state","Direct messages could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 const convs=r.data||[],ids=[...new Set(convs.map(x=>x.user_one===user.id?x.user_two:x.user_one))];
 const p=ids.length?await supabase.from("profiles").select("id,display_name").in("id",ids):{data:[]};
 const names=new Map((p.data||[]).map(x=>[x.id,x.display_name]));
 replace(dmBox,convs.length?convs.map(c=>{
  const other=c.user_one===user.id?c.user_two:c.user_one;
  const b=el("button","comm-list-item"+(activeComm.kind==="direct"&&activeComm.id===c.id?" active":""),"");
  b.type="button";b.append(el("strong","",names.get(other)||"NAIX member"),el("small","","Direct message · "+commTime(c.last_message_at)));
  b.addEventListener("click",async()=>{activeComm={kind:"direct",id:c.id};await loadCommunicationLists();await loadCommunicationMessages();});
  return b;
 }):[el("p","empty-state","No direct conversations yet.")]);
}
async function loadCommunicationMembers(){
 const select=$("#communication-member");select.replaceChildren(new Option("Start a conversation…",""));
 const r=await supabase.from("hq_memberships").select("user_id").eq("status","active").neq("user_id",user.id);
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 const ids=(r.data||[]).map(x=>x.user_id);
 if(!ids.length)return;
 const p=await supabase.from("profiles").select("id,display_name").in("id",ids).order("display_name");
 if(p.error){feedback(dashboardFeedback,p.error.message,"error");return;}
 p.data.forEach(x=>select.add(new Option(x.display_name||"NAIX member",x.id)));
}
function setCommunicationEmpty(){
 $("#communication-title").textContent="Choose a conversation";
 $("#communication-subtitle").textContent="Select a channel or start a direct message.";
 replace($("#communication-messages"),[el("p","empty-state","Your team conversations will appear here.")]);
 $("#communication-message-form").hidden=true;
}
async function loadCommunicationMessages(){
 if(!activeComm.id){setCommunicationEmpty();return;}
 const channelMode=activeComm.kind==="channel";
 let channelName="Conversation",isAnnouncements=false;
 if(channelMode){
  const c=await supabase.from("hq_channels").select("name,description,channel_type").eq("id",activeComm.id).maybeSingle();
  if(c.error||!c.data){setCommunicationEmpty();return;}
  channelName=c.data.name;isAnnouncements=c.data.channel_type==="announcements";
  $("#communication-subtitle").textContent=c.data.description||"NAIX Studio team channel";
 }else{
  const c=await supabase.from("hq_direct_conversations").select("user_one,user_two").eq("id",activeComm.id).maybeSingle();
  if(c.error||!c.data){setCommunicationEmpty();return;}
  const other=c.data.user_one===user.id?c.data.user_two:c.data.user_one;
  const p=await supabase.from("profiles").select("display_name").eq("id",other).maybeSingle();
  channelName=p.data?.display_name||"NAIX member";$("#communication-subtitle").textContent="Private direct conversation";
 }
 $("#communication-title").textContent=channelMode?(isAnnouncements?"▣ ":"# ")+channelName:channelName;
 const form=$("#communication-message-form");
 form.hidden=isAnnouncements&&!["owner","admin"].includes(membership.role);
 const r=channelMode
  ?await supabase.from("hq_channel_messages").select("id,sender_id,body,created_at").eq("channel_id",activeComm.id).order("created_at",{ascending:false}).limit(100)
  :await supabase.from("hq_direct_messages").select("id,sender_id,body,created_at").eq("conversation_id",activeComm.id).order("created_at",{ascending:false}).limit(100);
 if(r.error){replace($("#communication-messages"),[el("p","empty-state","Messages could not be loaded.")]);feedback(dashboardFeedback,r.error.message,"error");return;}
 const rows=(r.data||[]).reverse(),ids=[...new Set(rows.map(x=>x.sender_id))];
 const p=ids.length?await supabase.from("profiles").select("id,display_name").in("id",ids):{data:[]};
 const names=new Map((p.data||[]).map(x=>[x.id,x.display_name]));
 const box=$("#communication-messages"),wasNearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<100;
 if(!rows.length){replace(box,[el("p","empty-state","No messages yet. Start the conversation.")]);return;}
 replace(box,rows.map(m=>{
  const item=el("article","comm-message"+(m.sender_id===user.id?" comm-message-own":"")),head=el("div","comm-message-head");
  head.append(el("strong","",m.sender_id===user.id?"You":(names.get(m.sender_id)||"NAIX member")),el("time","",commTime(m.created_at)));
  item.append(head,el("p","",m.body));return item;
 }));
 if(wasNearBottom||rows.length)box.scrollTop=box.scrollHeight;
}
$("#communication-message-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,input=form.elements.body,body=input.value.trim();
 if(!body||!activeComm.id)return;
 const button=form.querySelector('button[type="submit"]');button.disabled=true;
 const table=activeComm.kind==="channel"?"hq_channel_messages":"hq_direct_messages";
 const payload=activeComm.kind==="channel"?{channel_id:activeComm.id,sender_id:user.id,body}:{conversation_id:activeComm.id,sender_id:user.id,body};
 const r=await supabase.from(table).insert(payload);
 button.disabled=false;
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 input.value="";await loadCommunicationMessages();await loadCommunicationLists();
});
$("#communication-new-dm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,other=form.elements.user_id.value;if(!other||other===user.id)return;
 const [one,two]=[user.id,other].sort();
 const r=await supabase.from("hq_direct_conversations").insert({user_one:one,user_two:two,created_by:user.id}).select("id").single();
 let id=r.data?.id;
 if(r.error?.code==="23505"){
  const existing=await supabase.from("hq_direct_conversations").select("id").eq("user_one",one).eq("user_two",two).single();
  if(existing.error){feedback(dashboardFeedback,existing.error.message,"error");return;}id=existing.data.id;
 }else if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 activeComm={kind:"direct",id};form.reset();await loadCommunicationLists();await loadCommunicationMessages();
});
$("#communication-channel-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!["owner","admin"].includes(membership.role))return;
 const form=e.currentTarget,data=new FormData(form),name=String(data.get("name")||"").trim(),description=String(data.get("description")||"").trim();
 const slug=name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
 if(!name||!slug)return;
 const r=await supabase.from("hq_channels").insert({name,slug,description,channel_type:String(data.get("channel_type")),created_by:user.id}).select("id").single();
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 form.reset();activeComm={kind:"channel",id:r.data.id};await loadCommunication();feedback(dashboardFeedback,"Channel created.","success");
});
function attendanceTime(value){return value?new Intl.DateTimeFormat("en-BD",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Dhaka"}).format(new Date(value)):"—";}
async function loadAttendance(){
 const self=$("#attendance-self-panel"),list=$("#attendance-list"),summary=$("#attendance-summary"),admin=["owner","admin"].includes(membership.role);
 replace(self,[el("p","empty-state","Loading today’s attendance…")]);replace(list,[el("p","empty-state","Loading attendance history…")]);
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const [mine,all,profiles]=await Promise.all([
  supabase.from("attendance_records").select("id,user_id,attendance_date,check_in_at,check_out_at,created_at").eq("attendance_date",today).maybeSingle(),
  admin?supabase.from("attendance_records").select("id,user_id,attendance_date,check_in_at,check_out_at,created_at").order("attendance_date",{ascending:false}).limit(500):Promise.resolve({data:[],error:null}),
  admin?supabase.from("profiles").select("id,display_name"):Promise.resolve({data:[],error:null})
 ]);
 if(mine.error||all.error||profiles.error){replace(self,[el("p","empty-state","Attendance could not be loaded.")]);replace(list,[]);feedback(dashboardFeedback,mine.error?.message||all.error?.message||profiles.error?.message,"error");return;}
 const record=mine.data;
 replace(self,[]);
 const panel=el("div","attendance-today-card");
 const title=el("div","attendance-today-title");title.append(el("div","", "Today · "+date(today)),el("span",record?(record.check_out_at?"state-tag":"state-tag state-active"):"state-tag",record?(record.check_out_at?"Completed":"Checked in"):"Not checked in"));panel.append(title);
 const times=el("div","attendance-time-grid");times.append(el("div","", "Check-in"),el("strong","",record?attendanceTime(record.check_in_at):"—"),el("div","", "Check-out"),el("strong","",record?.check_out_at?attendanceTime(record.check_out_at):"—"));panel.append(times);
 const actions=el("div","attendance-actions");
 if(!record){const btn=el("button","primary-button","Check in");btn.type="button";btn.addEventListener("click",async()=>{btn.disabled=true;const r=await supabase.from("attendance_records").insert({user_id:user.id});if(r.error){btn.disabled=false;feedback(dashboardFeedback,r.error.message,"error");return;}feedback(dashboardFeedback,"Check-in recorded by NAIX HQ.","success");await loadAttendance();});actions.append(btn);}
 else if(!record.check_out_at){const btn=el("button","primary-button","Check out");btn.type="button";btn.addEventListener("click",async()=>{btn.disabled=true;const r=await supabase.from("attendance_records").update({check_out_at:new Date().toISOString()}).eq("id",record.id).is("check_out_at",null);if(r.error){btn.disabled=false;feedback(dashboardFeedback,r.error.message,"error");return;}feedback(dashboardFeedback,"Check-out recorded by NAIX HQ.","success");await loadAttendance();});actions.append(btn);}
 else actions.append(el("p","attendance-finished-note","Your attendance for today is complete."));
 panel.append(actions);self.append(panel);
 const days=Number($("#attendance-range").value||30),cutoff=new Date();cutoff.setDate(cutoff.getDate()-days+1);const from=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(cutoff);
 const history=admin?all.data||[]:(await supabase.from("attendance_records").select("id,user_id,attendance_date,check_in_at,check_out_at,created_at").eq("user_id",user.id).gte("attendance_date",from).order("attendance_date",{ascending:false}).limit(100)).data||[];
 const profileMap=new Map((profiles.data||[]).map(p=>[p.id,p.display_name||"HQ member"]));
 const selected=admin?history.filter(x=>x.attendance_date>=from):history;
 const uniqueDays=new Set(selected.map(x=>x.attendance_date)).size,checkedOut=selected.filter(x=>x.check_out_at).length;
 replace(summary,[["Records",selected.length],["Days recorded",uniqueDays],["Completed",checkedOut],["Open sessions",selected.length-checkedOut]].map(([k,v])=>{const c=el("div","attendance-stat");c.append(el("small","",k),el("strong","",String(v)));return c;}));
 const q=$("#attendance-search").value.trim().toLowerCase();const rows=selected.filter(x=>!admin||!q||(profileMap.get(x.user_id)||"").toLowerCase().includes(q));
 if(!rows.length){replace(list,[el("p","empty-state",selected.length?"No records match that search.":"No attendance records in this period.")]);return;}
 replace(list,rows.map(row=>{const card=el("article","attendance-row"),left=el("div","attendance-row-person"),name=admin?(profileMap.get(row.user_id)||"HQ member"):"Your attendance";left.append(el("strong","",name),el("small","",date(row.attendance_date)));const right=el("div","attendance-row-times");right.append(el("span","", "In · "+attendanceTime(row.check_in_at)),el("span","", "Out · "+(row.check_out_at?attendanceTime(row.check_out_at):"Still checked in")));card.append(left,right);return card;}));
}
$("#attendance-range").addEventListener("change",loadAttendance);
$("#attendance-search").addEventListener("input",()=>{if(["owner","admin"].includes(membership.role))loadAttendance();});
async function loadPerformance(){
 const box=$("#xp-history"),summary=$("#xp-summary"),admin=["owner","admin"].includes(membership.role);
 replace(box,[el("p","empty-state","Loading XP history…")]);
 const monthStart=new Date();monthStart.setDate(1);monthStart.setHours(0,0,0,0);
 const [mine,month,taskStats]=await Promise.all([
  supabase.from("xp_ledger").select("id,user_id,amount,reason,reference_type,reference_id,awarded_by,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100),
  supabase.from("xp_ledger").select("amount").eq("user_id",user.id).gte("created_at",monthStart.toISOString()),
  supabase.from("tasks").select("id,status").eq("assigned_to",user.id)
 ]);
 const failed=[mine,month,taskStats].find(x=>x.error);
 if(failed){replace(box,[el("p","empty-state","Performance data could not be loaded.")]);feedback(dashboardFeedback,failed.error.message,"error");return;}
 const total=(mine.data||[]).reduce((n,x)=>n+x.amount,0),thisMonth=(month.data||[]).reduce((n,x)=>n+x.amount,0),completed=(taskStats.data||[]).filter(x=>x.status==="completed").length,assigned=(taskStats.data||[]).length;
 replace(summary,[
  ["Total XP",total,"Lifetime ledger balance"],
  ["This month",thisMonth,"XP recorded this month"],
  ["Tasks completed",completed,"Assigned tasks completed"],
  ["Assigned tasks",assigned,"Tasks assigned to you"]
 ].map(([label,value,detail])=>{const card=el("div","xp-stat");card.append(el("small","",label),el("strong","",String(value)),el("span","",detail));return card;}));
 const rows=mine.data||[];
 if(!rows.length)replace(box,[el("p","empty-state","No XP has been recorded yet. Complete an assigned task to earn your first contribution points.")]);
 else replace(box,rows.map(row=>{const card=el("article","xp-history-row"),left=el("div","xp-history-copy"),amount=el("strong",row.amount>=0?"xp-positive":"xp-negative",(row.amount>0?"+":"")+row.amount+" XP");left.append(el("strong","",row.reason),el("small","",date(row.created_at)+(row.reference_type?" · "+nice(row.reference_type):"")));card.append(left,amount);return card;}));
 const teamSection=$("#xp-team-section"),teamBox=$("#xp-team-list");
 teamSection.hidden=!admin;
 if(!admin)return;
 replace(teamBox,[el("p","empty-state","Loading team contribution…")]);
 const [members,profiles,ledger,tasks]=await Promise.all([
  supabase.from("hq_memberships").select("user_id,role,status").eq("status","active"),
  supabase.from("profiles").select("id,display_name"),
  supabase.from("xp_ledger").select("user_id,amount"),
  supabase.from("tasks").select("assigned_to,status").not("assigned_to","is",null)
 ]);
 const issue=[members,profiles,ledger,tasks].find(x=>x.error);
 if(issue){replace(teamBox,[el("p","empty-state","Team contribution could not be loaded.")]);feedback(dashboardFeedback,issue.error.message,"error");return;}
 const names=new Map((profiles.data||[]).map(p=>[p.id,p.display_name||"HQ member"]));
 const totals=new Map(),done=new Map(),assignedCount=new Map();
 (ledger.data||[]).forEach(x=>totals.set(x.user_id,(totals.get(x.user_id)||0)+x.amount));
 (tasks.data||[]).forEach(x=>{assignedCount.set(x.assigned_to,(assignedCount.get(x.assigned_to)||0)+1);if(x.status==="completed")done.set(x.assigned_to,(done.get(x.assigned_to)||0)+1);});
 const rowsTeam=(members.data||[]).map(m=>({id:m.user_id,name:names.get(m.user_id)||"HQ member",role:m.role,xp:totals.get(m.user_id)||0,done:done.get(m.user_id)||0,assigned:assignedCount.get(m.user_id)||0})).sort((a,b)=>b.xp-a.xp||a.name.localeCompare(b.name));
 if(!rowsTeam.length){replace(teamBox,[el("p","empty-state","No active HQ members.")]);return;}
 replace(teamBox,rowsTeam.map(m=>{const row=el("article","xp-team-row"),copy=el("div","xp-team-copy");copy.append(el("strong","",m.name),el("small","",nice(m.role)+" · "+m.done+" of "+m.assigned+" assigned tasks completed"));row.append(copy,el("strong","xp-team-points",m.xp+" XP"));return row;}));
}
function isFinanceAdmin(){return !!membership&&membership.status==="active"&&["owner","admin"].includes(membership.role);}
function formatMoney(value){return "৳"+Number(value||0).toLocaleString("en-BD",{minimumFractionDigits:2,maximumFractionDigits:2});}
function syncFinanceAccess(){document.querySelectorAll('[data-page="finance"]').forEach(node=>{node.hidden=!isFinanceAdmin();node.style.display=isFinanceAdmin()?"":"none";});document.querySelectorAll('[data-page="administration"]').forEach(node=>{node.hidden=!isHQAdmin();node.style.display=isHQAdmin()?"":"none";});}

function isHQAdmin(){return !!membership&&membership.status==="active"&&["owner","admin"].includes(membership.role);}
function isHQOwner(){return !!membership&&membership.status==="active"&&membership.role==="owner";}
async function loadHQAdministration(){
 if(!isHQAdmin()){setPage("overview");return;}
 const pendingBox=$("#hq-admin-pending"),adminsBox=$("#hq-admin-admins"),auditBox=$("#hq-admin-audit"),settingsForm=$("#hq-settings-form");
 [pendingBox,adminsBox,auditBox].forEach(box=>replace(box,[el("p","empty-state","Loading…")]));
 const [members,profiles,settingsResult,audit]=await Promise.all([
  supabase.from("hq_memberships").select("user_id,role,status,joined_at,created_at").order("created_at",{ascending:false}),
  supabase.from("profiles").select("id,display_name"),
  supabase.from("hq_settings").select("id,studio_name,description,timezone,updated_at").eq("id",1).maybeSingle(),
  supabase.from("hq_admin_audit").select("id,actor_id,target_user_id,action,old_values,new_values,created_at").order("created_at",{ascending:false}).limit(50)
 ]);
 const failed=[members,profiles,settingsResult,audit].find(x=>x.error);
 if(failed){feedback(dashboardFeedback,failed.error.message,"error");[pendingBox,adminsBox,auditBox].forEach(box=>replace(box,[el("p","empty-state","Administration data could not be loaded.")]));return;}
 const rows=members.data||[],names=new Map((profiles.data||[]).map(p=>[p.id,p.display_name||"NAIX member"]));
 const pending=rows.filter(x=>x.status==="pending"),admins=rows.filter(x=>x.role==="admin"&&x.status==="active"),active=rows.filter(x=>x.status==="active");
 replace($("#hq-admin-summary"),[["Total accounts",rows.length],["Active members",active.length],["Pending approvals",pending.length],["Administrators",admins.length]].map(([label,value])=>{const card=el("div","hq-admin-stat");card.append(el("small","",label),el("strong","",String(value)));return card;}));
 const updateAccess=async(target,role,status,button)=>{
  if(!isHQAdmin()||target===user.id)return;
  button.disabled=true;
  const result=await supabase.rpc("admin_update_hq_membership",{target_user_id:target,new_role:role,new_status:status});
  button.disabled=false;
  if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
  feedback(dashboardFeedback,"HQ membership updated. The change was added to the audit log.","success");
  await loadHQAdministration();
 };
 if(!pending.length)replace(pendingBox,[el("p","empty-state","No pending membership requests.")]);
 else replace(pendingBox,pending.map(m=>{
  const row=el("article","hq-admin-row"),copy=el("div","hq-admin-copy"),actions=el("div","hq-admin-actions");
  copy.append(el("strong","",names.get(m.user_id)||"NAIX member"),el("small","","Requested "+date(m.created_at)));
  const approve=el("button","primary-button","Approve");approve.type="button";approve.addEventListener("click",()=>updateAccess(m.user_id,"member","active",approve));
  const suspend=el("button","secondary-button","Suspend");suspend.type="button";suspend.addEventListener("click",()=>updateAccess(m.user_id,"member","suspended",suspend));
  actions.append(approve,suspend);row.append(copy,actions);return row;
 }));
 const privileged=rows.filter(m=>m.role==="admin"||m.role==="owner");
 if(!privileged.length)replace(adminsBox,[el("p","empty-state","No administrator accounts.")]);
 else replace(adminsBox,privileged.map(m=>{
  const row=el("article","hq-admin-row"),copy=el("div","hq-admin-copy"),actions=el("div","hq-admin-actions");
  copy.append(el("strong","",names.get(m.user_id)||"NAIX member"),el("small","",nice(m.role)+" · "+nice(m.status)+(m.role==="owner"?" · Protected owner":"")));
  if(isHQOwner()&&m.role==="admin"){
   const role=el("select","hq-admin-role");role.add(new Option("Administrator","admin"));role.add(new Option("Member","member"));
   const save=el("button","secondary-button","Update role");save.type="button";save.addEventListener("click",()=>updateAccess(m.user_id,role.value,m.status,save));
   actions.append(role,save);
  }
  row.append(copy,actions);return row;
 }));
 const settings=settingsResult.data;
 if(settings){settingsForm.elements.studio_name.value=settings.studio_name;settingsForm.elements.description.value=settings.description;settingsForm.elements.timezone.value=settings.timezone;}
 const owner=isHQOwner();
 Array.from(settingsForm.elements).forEach(control=>{if(control.name)control.disabled=!owner;});
 settingsForm.querySelector('button[type="submit"]').hidden=!owner;
 $("#hq-settings-permission").textContent=owner?"Owner access: you can update these internal workspace settings.":"Read-only: only the HQ owner can update workspace settings.";
 const auditRows=audit.data||[];
 if(!auditRows.length)replace(auditBox,[el("p","empty-state","No administrative changes have been recorded yet.")]);
 else replace(auditBox,auditRows.map(entry=>{
  const row=el("article","hq-admin-audit-row"),copy=el("div","hq-admin-copy"),actor=names.get(entry.actor_id)||"Former or unavailable member",target=entry.target_user_id?names.get(entry.target_user_id)||"Member":"HQ workspace";
  const detail=entry.action==="membership_updated"?"Access: "+(entry.old_values.role||"—")+"/"+(entry.old_values.status||"—")+" → "+(entry.new_values.role||"—")+"/"+(entry.new_values.status||"—"):entry.action==="hq_settings_updated"?"Workspace settings updated":"Administrative change";
  copy.append(el("strong","",nice(entry.action)),el("small","",actor+" · "+target+" · "+detail));
  row.append(copy,el("time","",date(entry.created_at)));return row;
 }));
}
$("#hq-settings-form").addEventListener("submit",async event=>{
 event.preventDefault();if(!isHQOwner())return;
 const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),data=Object.fromEntries(new FormData(form).entries());
 data.updated_by=user.id;data.updated_at=new Date().toISOString();button.disabled=true;
 const result=await supabase.from("hq_settings").update(data).eq("id",1);
 button.disabled=false;
 if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
 feedback(dashboardFeedback,"HQ settings saved and recorded in the audit log.","success");await loadHQAdministration();
});

async function loadFinance(){
 if(!isFinanceAdmin()){setPage("overview");return;}
 const summary=$("#finance-summary"),transactions=$("#finance-transactions"),budgets=$("#finance-budgets");
 replace(summary,[el("p","empty-state","Loading financial summary…")]);
 const [tx,bg]=await Promise.all([supabase.from("finance_transactions").select("id,transaction_type,category,description,amount,currency,transaction_date,reference_note,created_by,created_at").order("transaction_date",{ascending:false}).limit(500),supabase.from("finance_budgets").select("id,title,category,amount,currency,period_start,period_end,notes,created_at").order("period_start",{ascending:false}).limit(200)]);
 const error=tx.error||bg.error;if(error){replace(summary,[el("p","empty-state","Financial records could not be loaded.")]);feedback(dashboardFeedback,error.message,"error");return;}
 const rows=tx.data||[],budgetRows=bg.data||[],income=rows.filter(x=>x.transaction_type==="income").reduce((n,x)=>n+Number(x.amount),0),expenses=rows.filter(x=>x.transaction_type==="expense").reduce((n,x)=>n+Number(x.amount),0),planned=budgetRows.reduce((n,x)=>n+Number(x.amount),0);
 replace(summary,[[ "Income recorded",income ],[ "Expenses recorded",expenses ],[ "Net recorded",income-expenses ],[ "Planned budgets",planned ]].map(([label,value])=>{const card=el("div","finance-stat");card.append(el("small","",label),el("strong","",formatMoney(value)));return card;}));
 if(!budgetRows.length)replace(budgets,[el("p","empty-state","No budgets have been created.")]);else replace(budgets,budgetRows.map(x=>{const row=el("article","finance-record-row"),copy=el("div","finance-record-copy");copy.append(el("strong","",x.title),el("small","",nice(x.category)+" · "+date(x.period_start)+" – "+date(x.period_end)));row.append(copy,el("strong","finance-record-amount",formatMoney(x.amount)));return row;}));
 if(!rows.length)replace(transactions,[el("p","empty-state","No financial transactions have been recorded.")]);else replace(transactions,rows.map(x=>{const row=el("article","finance-record-row"),copy=el("div","finance-record-copy"),positive=x.transaction_type==="income";copy.append(el("strong","",x.description),el("small","",nice(x.category)+" · "+date(x.transaction_date)+(x.reference_note?" · "+x.reference_note:"")));row.append(copy,el("strong",positive?"finance-income":"finance-expense",(positive?"+":"−")+formatMoney(x.amount)));return row;}));
}
$("#finance-transaction-form").addEventListener("submit",async event=>{event.preventDefault();if(!isFinanceAdmin())return;const form=event.currentTarget,button=form.querySelector("button[type=submit]"),data=Object.fromEntries(new FormData(form).entries());data.amount=Number(data.amount);if(!Number.isFinite(data.amount)||data.amount<=0){feedback(dashboardFeedback,"Enter a valid positive amount.","error");return;}button.disabled=true;const result=await supabase.from("finance_transactions").insert(data);button.disabled=false;if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}form.reset();form.elements.transaction_date.value=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"});feedback(dashboardFeedback,"Transaction recorded.","success");await loadFinance();});
$("#finance-budget-form").addEventListener("submit",async event=>{event.preventDefault();if(!isFinanceAdmin())return;const form=event.currentTarget,button=form.querySelector("button[type=submit]"),data=Object.fromEntries(new FormData(form).entries());data.amount=Number(data.amount);if(!Number.isFinite(data.amount)||data.amount<=0||data.period_end<data.period_start){feedback(dashboardFeedback,"Check the amount and budget date range.","error");return;}button.disabled=true;const result=await supabase.from("finance_budgets").insert(data);button.disabled=false;if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}form.reset();feedback(dashboardFeedback,"Budget saved.","success");await loadFinance();});
$("#finance-transaction-form").elements.transaction_date.value=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"});
function stopDashboardRealtime(){
 if(dashboardRealtime){supabase.removeChannel(dashboardRealtime);dashboardRealtime=null;}
}
function startDashboardRealtime(){
 stopDashboardRealtime();
 dashboardRealtime=supabase.channel("naix-hq-dashboard-live")
  .on("postgres_changes",{event:"*",schema:"public",table:"tasks"},()=>{if(!$("#page-overview").hidden)loadOverview();if(!$("#page-tasks").hidden)loadTaskMonitor();})
  .on("postgres_changes",{event:"*",schema:"public",table:"projects"},()=>{if(!$("#page-overview").hidden)loadOverview();if(!$("#page-tasks").hidden)loadTaskMonitor();})
  .on("postgres_changes",{event:"*",schema:"public",table:"attendance_records"},()=>{if(!$("#page-attendance").hidden)loadAttendance();})
  .on("postgres_changes",{event:"*",schema:"public",table:"xp_ledger"},()=>{if(!$("#page-performance").hidden)loadPerformance();})
  .on("postgres_changes",{event:"*",schema:"public",table:"finance_transactions"},()=>{if(!$("#page-finance").hidden)loadFinance();})
  .on("postgres_changes",{event:"*",schema:"public",table:"finance_budgets"},()=>{if(!$("#page-finance").hidden)loadFinance();})
  .subscribe();
}
function stopNotificationRealtime(){
 if(notificationRealtime){supabase.removeChannel(notificationRealtime);notificationRealtime=null;}
}
function startNotificationRealtime(){
 stopNotificationRealtime();
 notificationRealtime=supabase.channel("naix-hq-notifications-"+user.id)
  .on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:"user_id=eq."+user.id},async()=>{
   const count=await supabase.from("notifications").select("id",{count:"exact",head:true}).is("read_at",null);
   if(!count.error){unread=count.count||0;unreadBadge();}
   if(!$("#page-notifications").hidden)loadNotifications();
   if(!$("#page-overview").hidden)loadOverview();
  }).subscribe();
}
async function loadNotifications(){
 const box=$("#notification-list");
 replace(box,[el("p","empty-state","Loading notifications…")]);
 const [r,count]=await Promise.all([
  supabase.from("notifications").select("id,title,body,target_url,read_at,created_at").order("created_at",{ascending:false}).limit(100),
  supabase.from("notifications").select("id",{count:"exact",head:true}).is("read_at",null)
 ]);
 if(r.error||count.error){feedback(dashboardFeedback,r.error?.message||count.error?.message,"error");replace(box,[el("p","empty-state","Notifications could not be loaded.")]);return;}
 unread=count.count||0;unreadBadge();
 const rows=r.data||[];
 const filtered=rows.filter(n=>notificationFilter==="all"||(notificationFilter==="unread"?!n.read_at:!!n.read_at));
 const countLabel=el("span","notification-count",unread+" unread");
 $("#notification-unread-summary").replaceChildren(countLabel);
 $("#notification-mark-all").disabled=!unread;
 if(!filtered.length){replace(box,[el("p","empty-state",rows.length?"No notifications match this filter.":"You're all caught up. No notifications yet.")]);return;}
 replace(box,filtered.map(n=>{
  const card=el("article",n.read_at?"notification-row":"notification-row notification-unread"),copy=el("div","notification-copy"),actions=el("div","notification-actions");
  copy.append(el("strong","",n.title),el("p","",n.body||"You have a new update."),el("small","",date(n.created_at)));
  if(!n.read_at){
   const b=el("button","text-button","Mark read");b.type="button";
   b.addEventListener("click",async()=>{b.disabled=true;const u=await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",n.id);if(u.error){b.disabled=false;feedback(dashboardFeedback,u.error.message,"error");return;}await loadNotifications();});
   actions.append(b);
  }else actions.append(el("span","read-label","Read"));
  if(n.target_url){try{const u=new URL(n.target_url,location.href);if(["https:","http:"].includes(u.protocol)){const link=el("a","notification-link","Open");link.href=u.href;link.target="_blank";link.rel="noopener noreferrer";actions.append(link);}}catch{}}
  card.append(copy,actions);return card;
 }));
}
$("#notification-filter").addEventListener("change",e=>{notificationFilter=e.target.value;loadNotifications();});
$("#notification-mark-all").addEventListener("click",async()=>{
 const button=$("#notification-mark-all");button.disabled=true;
 const r=await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).is("read_at",null);
 if(r.error){button.disabled=false;feedback(dashboardFeedback,r.error.message,"error");return;}
 await loadNotifications();
});


let organizationDepartments=[];
let organizationEvents=[];
let organizationMembers=[];
function organizationAdmin(){return isHQAdmin();}
function orgDate(value){return value?new Intl.DateTimeFormat("en-BD",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Dhaka"}).format(new Date(value)):"—";}
function orgOption(select,label,value){select.add(new Option(label,value));}
async function loadOrganization(){
 const deptBox=$("#organization-departments"),eventBox=$("#organization-events");
 replace(deptBox,[el("p","empty-state","Loading departments…")]);replace(eventBox,[el("p","empty-state","Loading events…")]);
 $("#department-create-form").hidden=!organizationAdmin();
 const [deps, memberships, profiles, events, attendees]=await Promise.all([
  supabase.from("hq_departments").select("id,name,description,color,is_active,created_at").order("name"),
  supabase.from("hq_department_members").select("id,department_id,user_id,department_role,joined_at"),
  supabase.from("profiles").select("id,display_name"),
  supabase.from("hq_events").select("id,title,description,event_type,status,starts_at,ends_at,location,meeting_url,department_id,created_by").order("starts_at",{ascending:true}).limit(250),
  supabase.from("hq_event_attendees").select("event_id,user_id,rsvp_status")
 ]);
 const failed=[deps,memberships,profiles,events,attendees].find(x=>x.error);
 if(failed){feedback(dashboardFeedback,failed.error.message,"error");replace(deptBox,[el("p","empty-state","Organizational data could not be loaded.")]);replace(eventBox,[el("p","empty-state","Events could not be loaded.")]);return;}
 organizationDepartments=deps.data||[];organizationMembers=memberships.data||[];organizationEvents=events.data||[];
 const names=new Map((profiles.data||[]).map(p=>[p.id,p.display_name||"NAIX member"]));
 const activeMembers=await supabase.from("hq_memberships").select("user_id,role").eq("status","active");
 if(activeMembers.error){feedback(dashboardFeedback,activeMembers.error.message,"error");return;}
 const memberRows=activeMembers.data||[];
 const memberName=new Map(memberRows.map(m=>[m.user_id,names.get(m.user_id)||"NAIX member"]));
 const attendeeRows=attendees.data||[];
 const ownAttendance=new Map(attendeeRows.filter(a=>a.user_id===user.id).map(a=>[a.event_id,a]));
 const deptSelect=$("#organization-event-department");deptSelect.replaceChildren(new Option("All HQ",""));
 organizationDepartments.filter(d=>d.is_active).forEach(d=>orgOption(deptSelect,d.name,d.id));
 const count=[organizationDepartments.filter(d=>d.is_active).length,organizationMembers.length,memberRows.length,organizationEvents.filter(e=>e.status==="scheduled"&&new Date(e.starts_at)>=new Date()).length];
 replace($("#organization-summary"),[["Active departments",count[0]],["Department assignments",count[1]],["Active HQ members",count[2]],["Upcoming events",count[3]]].map(([label,value])=>{const card=el("div","organization-stat");card.append(el("small","",label),el("strong","",String(value)));return card;}));
 if(!organizationDepartments.length)replace(deptBox,[el("p","empty-state","No departments yet. HQ administrators can create the first department.")]);
 else replace(deptBox,organizationDepartments.map(d=>{
  const card=el("article","organization-card"),head=el("div","organization-card-heading"),identity=el("div","organization-card-identity"),pill=el("span",d.is_active?"state-tag state-active":"state-tag",d.is_active?"Active":"Archived");
  const members=organizationMembers.filter(m=>m.department_id===d.id);
  identity.append(el("strong","",d.name),el("small","",d.description||"No department description"));
  const color=el("span","organization-color");color.style.backgroundColor=d.color;head.append(color,identity,pill);card.append(head);
  const team=el("div","organization-team");
  if(!members.length)team.append(el("p","empty-state","No members assigned yet."));
  else members.forEach(m=>{const row=el("div","organization-member-row"),left=el("div","organization-member-copy");left.append(el("strong","",memberName.get(m.user_id)||"NAIX member"),el("small","",m.department_role==="lead"?"Department lead":"Member"));row.append(left);if(organizationAdmin()){const remove=el("button","secondary-button","Remove");remove.type="button";remove.addEventListener("click",()=>removeDepartmentMember(m.id));row.append(remove);}team.append(row);});
  card.append(team);
  if(organizationAdmin()&&d.is_active){
   const form=el("form","organization-assign-form"),select=document.createElement("select"),role=document.createElement("select"),button=el("button","secondary-button","Add member");
   orgOption(select,"Choose active member","");
   memberRows.filter(m=>!members.some(x=>x.user_id===m.user_id)).forEach(m=>orgOption(select,memberName.get(m.user_id),m.user_id));
   orgOption(role,"Member","member");orgOption(role,"Lead","lead");
   select.required=true;button.type="submit";form.append(select,role,button);
   form.addEventListener("submit",async e=>{e.preventDefault();button.disabled=true;const r=await supabase.from("hq_department_members").insert({department_id:d.id,user_id:select.value,department_role:role.value,added_by:user.id});button.disabled=false;if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}feedback(dashboardFeedback,"Department membership saved.","success");await loadOrganization();});
   card.append(form);
  }
  if(organizationAdmin()){const controls=el("div","organization-card-actions");const archive=el("button","secondary-button",d.is_active?"Archive department":"Reactivate department");archive.type="button";archive.addEventListener("click",async()=>{const r=await supabase.from("hq_departments").update({is_active:!d.is_active}).eq("id",d.id);if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}await loadOrganization();});controls.append(archive);card.append(controls);}
  return card;
 }));
 const eventFilter=$("#organization-event-filter").value;
 const now=Date.now();
 const visible=organizationEvents.filter(e=>eventFilter==="all"||(eventFilter==="upcoming"?new Date(e.ends_at).getTime()>=now&&e.status==="scheduled":new Date(e.ends_at).getTime()<now));
 if(!visible.length)replace(eventBox,[el("p","empty-state","No events match this view.")]);
 else replace(eventBox,visible.map(e=>{
  const card=el("article","organization-event"),top=el("div","organization-event-top"),copy=el("div","organization-event-copy"),meta=el("div","organization-event-meta");
  const dept=organizationDepartments.find(d=>d.id===e.department_id);
  copy.append(el("strong","",e.title),el("small","",nice(e.event_type)+" · "+(dept?.name||"All HQ")));
  top.append(copy,el("span",e.status==="scheduled"?"state-tag state-active":"state-tag",nice(e.status)));
  meta.append(el("span","",orgDate(e.starts_at)+" – "+orgDate(e.ends_at)));
  if(e.location)meta.append(el("span","",e.location));
  if(e.meeting_url){const link=el("a","organization-link","Open meeting link");link.href=e.meeting_url;link.target="_blank";link.rel="noopener noreferrer";meta.append(link);}
  if(e.description)meta.append(el("p","organization-event-description",e.description));
  const mine=ownAttendance.get(e.id),rsvp=el("div","organization-rsvp"),status=el("small","",mine?"Your response: "+nice(mine.rsvp_status):"You have not responded");
  const btn=el("button","secondary-button",mine?.rsvp_status==="accepted"?"Leave event":"Attend");
  btn.type="button";btn.disabled=e.status!=="scheduled"||new Date(e.ends_at).getTime()<now;
  btn.addEventListener("click",()=>respondToEvent(e.id,mine?.rsvp_status==="accepted"?"declined":"accepted"));
  rsvp.append(status,btn);card.append(top,meta,rsvp);
  if(e.created_by===user.id||organizationAdmin()){
   const manage=el("div","organization-event-manage"),label=el("label","organization-event-status-label","Event status"),select=document.createElement("select");
   [["scheduled","Scheduled"],["completed","Completed"],["cancelled","Cancelled"]].forEach(([value,text])=>orgOption(select,text,value));
   select.value=e.status;select.setAttribute("aria-label","Event status");
   select.addEventListener("change",()=>updateOrganizationEventStatus(e.id,select.value));
   label.append(select);manage.append(label);card.append(manage);
  }
  const responses=attendeeRows.filter(a=>a.event_id===e.id);
  card.append(el("small","organization-response-count",responses.filter(a=>a.rsvp_status==="accepted").length+" attending · "+responses.filter(a=>a.rsvp_status==="invited").length+" invited"));
  return card;
 }));
}
async function removeDepartmentMember(id){
 if(!organizationAdmin())return;
 const r=await supabase.from("hq_department_members").delete().eq("id",id);
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 feedback(dashboardFeedback,"Department member removed.","success");await loadOrganization();
}
$("#department-create-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!organizationAdmin())return;
 const form=e.currentTarget,button=form.querySelector("button[type=submit]"),data=Object.fromEntries(new FormData(form).entries());
 data.name=data.name.trim();data.description=data.description.trim();data.created_by=user.id;button.disabled=true;
 const r=await supabase.from("hq_departments").insert(data);button.disabled=false;
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 form.reset();form.elements.color.value="#9b5149";feedback(dashboardFeedback,"Department created.","success");await loadOrganization();
});
$("#organization-event-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector("button[type=submit]"),data=Object.fromEntries(new FormData(form).entries());
 const start=new Date(data.starts_at),end=new Date(data.ends_at);
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start){feedback(dashboardFeedback,"The event end must be after its start.","error");return;}
 data.starts_at=start.toISOString();data.ends_at=end.toISOString();data.created_by=user.id;data.department_id=data.department_id||null;data.meeting_url=data.meeting_url.trim()||null;
 if(data.meeting_url&&!/^https?:\/\//i.test(data.meeting_url)){feedback(dashboardFeedback,"Meeting links must use HTTP or HTTPS.","error");return;}
 button.disabled=true;const r=await supabase.from("hq_events").insert(data).select("id").single();button.disabled=false;
 if(r.error){feedback(dashboardFeedback,r.error.message,"error");return;}
 await supabase.from("hq_event_attendees").insert({event_id:r.data.id,user_id:user.id,rsvp_status:"accepted",responded_at:new Date().toISOString()});
 form.reset();feedback(dashboardFeedback,"Event scheduled. You have been added as attending.","success");await loadOrganization();
});
async function updateOrganizationEventStatus(eventId,status){
 const event=organizationEvents.find(e=>e.id===eventId);
 if(!event||!(event.created_by===user.id||organizationAdmin()))return;
 const result=await supabase.from("hq_events").update({status}).eq("id",eventId);
 if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
 feedback(dashboardFeedback,"Event status updated.","success");await loadOrganization();
}
async function respondToEvent(eventId,response){
 const existing=await supabase.from("hq_event_attendees").select("id").eq("event_id",eventId).eq("user_id",user.id).maybeSingle();
 if(existing.error){feedback(dashboardFeedback,existing.error.message,"error");return;}
 const payload={rsvp_status:response,responded_at:new Date().toISOString()};
 const result=existing.data?await supabase.from("hq_event_attendees").update(payload).eq("id",existing.data.id):await supabase.from("hq_event_attendees").insert({event_id:eventId,user_id:user.id,...payload});
 if(result.error){feedback(dashboardFeedback,result.error.message,"error");return;}
 feedback(dashboardFeedback,"Your event response was saved.","success");await loadOrganization();
}
$("#organization-event-filter").addEventListener("change",loadOrganization);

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
 status("ready","Membership active","Your account is authenticated and your HQ access is active.");showDashboard();startNotificationRealtime();startDashboardRealtime();setPage("overview");
}
async function signOut(){
 const r=await supabase.auth.signOut();if(r.error){feedback(authFeedback,r.error.message,"error");feedback(dashboardFeedback,r.error.message,"error");return;}
 stopCommunicationRealtime();stopNotificationRealtime();stopDashboardRealtime();user=null;membership=null;activeComm={kind:"channel",id:null};showAuth();authForm.reset();feedback(authFeedback,"You have been signed out.","success");status("setup","Signed out","Sign in to continue to NAIX HQ.");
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
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page)));document.querySelectorAll(".shortcut-grid [data-page]").forEach(b=>b.addEventListener("click",()=>setPage(b.dataset.page)));
async function start(){
 try{
  const {config}=await import("./config.js");if(!config?.supabaseUrl||!config?.supabasePublishableKey)throw new Error("Supabase configuration is missing.");
  supabase=createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  status("ready","Connected to NAIX HQ","Checking your account…");
  const r=await supabase.auth.getSession();if(r.error)throw r.error;
  if(r.data.session?.user)await loadMember(r.data.session.user);else{showAuth();status("setup","Sign in required","Your workspace is ready for authentication.");}
  supabase.auth.onAuthStateChange((event,s)=>{if(event==="SIGNED_OUT"){stopCommunicationRealtime();stopNotificationRealtime();stopDashboardRealtime();user=null;membership=null;activeComm={kind:"channel",id:null};showAuth();status("setup","Signed out","Sign in to continue to NAIX HQ.");}else if(event==="SIGNED_IN"&&s?.user)queueMicrotask(()=>loadMember(s.user));});
 }catch(error){showAuth();status("error","Setup could not finish",error.message||"Check your connection and refresh.");feedback(authFeedback,"NAIX HQ could not connect to Supabase. Please try again later.","error");}
}
updateMode();initShell();start();