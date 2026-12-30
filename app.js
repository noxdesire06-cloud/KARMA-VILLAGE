"use strict";
/* KARMA VILLAGE — plateforme citoyenne participative (PWA, 0 €)
   Deux modes, même interface :
   1) Supabase (config.js rempli) : comptes et données partagés entre tous les citoyens.
   2) Hors connexion : lecture et fonctions locales, sans inscription par mot de passe. */
const GROUPES="https://karma-village.determinedyak2.chatgpt.site/";
const CFG = window.KARMA_CONFIG || {};

const SUPABASE_ON = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
const sb = SUPABASE_ON ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : null;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- Données de démarrage (exemples réels du projet KARMA) ---------- */
const SEED = {
  users: [], session: null,
  projects: [
    {id:"p1", title:"Écolieu & village d'artistes — La Bocca / Ranguin (Cannes)", cat:"Écolieu", city:"Cannes (06)",
     desc:"Créer un lieu de vie et de création : jardins partagés, ateliers, culture, entraide. Premier pas : un atelier chanson avec les habitants du quartier.",
     skills:["jardinage","construction","musique","animation","juridique"], team:[], votes:0, author:"KARMA VILLAGE", created:today(), status:"En constitution d'équipe"},
    {id:"p2", title:"Coopérative alimentaire de quartier", cat:"Économie équitable", city:"Antibes (06)",
     desc:"Acheter en circuit court, prix justes pour producteurs et habitants, décisions prises en assemblée des membres.",
     skills:["logistique","comptabilité","cuisine","communication"], team:[], votes:0, author:"KARMA VILLAGE", created:today(), status:"Idée à développer"},
    {id:"p3", title:"Ateliers compétences gratuits entre voisins", cat:"Entraide", city:"Partout en France",
     desc:"Chacun transmet ce qu'il sait : bricolage, informatique, langues, couture, musique. Un calendrier commun, zéro euro.",
     skills:["pédagogie","informatique","bricolage","langues"], team:[], votes:0, author:"KARMA VILLAGE", created:today(), status:"En constitution d'équipe"}
  ],
  discussions: [
    {id:"d1", title:"Quel modèle économique plus équitable voulons-nous construire ?", author:"KARMA VILLAGE", created:today(),
     body:"Coopératives, monnaie locale, partage des revenus, communs… Proposez, argumentez, respectez la charte non partisane.",
     comments:[]}
  ],
  decisions: [
    {id:"v1", title:"Priorité des 90 premiers jours de KARMA VILLAGE", author:"KARMA VILLAGE", created:today(),
     options:["Lancer l'écolieu pilote","Créer la coopérative alimentaire","Ouvrir les ateliers compétences","Tout en parallèle, petites équipes"],
     votes:{}}
  ],
  help: [
    {id:"h1", kind:"offre", title:"Je peux aider en musique et animation d'atelier", author:"KARMA VILLAGE", city:"Antibes (06)", created:today()},
    {id:"h2", kind:"demande", title:"Cherche aide pour comprendre les statuts d'association / coopérative", author:"KARMA VILLAGE", city:"En ligne", created:today()}
  ]
};

let DB;
try { DB = JSON.parse(localStorage.getItem("karmaVillage")) || structuredClone(SEED); }
catch { DB = structuredClone(SEED); }
const save = () => localStorage.setItem("karmaVillage", JSON.stringify(DB));
const me = () => DB.users.find(u => u.id === DB.session) || null;

function toast(msg){ const t=$("#toast"); t.textContent=msg; t.hidden=false; setTimeout(()=>t.hidden=true,3800); }
function modal(html){ $("#modalCard").innerHTML='<button class="btn small" style="float:right" onclick="closeModal()" aria-label="Fermer">✕ Fermer</button>'+html; $("#modal").hidden=false; window.scrollTo({top:0}); }
function closeModal(){ $("#modal").hidden=true; }
$("#modal").addEventListener("click", e => { if(e.target.id==="modal") closeModal(); });
document.addEventListener("keydown", e => { if(e.key==="Escape") closeModal(); });

/* ---------- Coordination IA locale (gratuite, prête pour KARMA WORK AI) ---------- */
const SKILL_WORDS = ["jardinage","construction","musique","animation","juridique","comptabilité","cuisine","communication","logistique","informatique","pédagogie","bricolage","langues","design","vidéo","agriculture","énergie","santé","transport","artisanat"];
function aiAnalyseProject(p){
  const text = (p.title+" "+p.desc).toLowerCase();
  const needed = [...new Set([...(p.skills||[]), ...SKILL_WORDS.filter(s=>text.includes(s))])];
  const matches = DB.users.filter(u => (u.skills||[]).some(s => needed.map(x=>x.toLowerCase()).includes(s.toLowerCase())));
  const steps = [
    "Clarifier l'objectif en une phrase et le bénéfice pour les habitants.",
    "Constituer une équipe de 3 à 5 personnes couvrant : " + (needed.slice(0,4).join(", ") || "les compétences clés") + ".",
    "Définir une première action réalisable en 14 jours, budget 0 €.",
    "Ouvrir une discussion publique et une décision participative sur les choix importants.",
    "Publier un bilan chaque mois : fait, appris, prochaine étape."
  ];
  return {needed, matches, steps};
}
function aiSummarize(d){
  const n = d.comments.length;
  if(!n) return "Aucune contribution pour l'instant. L'IA de coordination suggère : poser une question précise, proposer 2 ou 3 options, puis ouvrir un vote.";
  const words = {};
  d.comments.forEach(c => c.body.toLowerCase().replace(/[^a-zàâäéèêëîïôöùûüç\s]/g,"").split(/\s+/).forEach(w=>{ if(w.length>4) words[w]=(words[w]||0)+1; }));
  const top = Object.entries(words).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([w])=>w);
  return `${n} contribution(s). Thèmes qui reviennent : ${top.join(", ")||"—"}. Suggestion IA : transformer les points d'accord en décision participative votée par les membres.`;
}

/* ---------- Authentification ---------- */
function refreshAuthBtn(){
  const u = me();
  $("#authBtn").textContent = u ? `👤 ${u.name} · Mon profil` : "Compte projets";
  $("#modeInfo").textContent = SUPABASE_ON
    ? "Comptes des projets sur Supabase. L’inscription à un groupe local est privée et distincte de l’annuaire."
    : "Espace projets hors connexion. Les inscriptions locales ont leur propre formulaire.";
}
function authModal(){
  if(!SUPABASE_ON) return modal('<h2>Compte projets indisponible</h2><p>Vérifiez votre connexion Internet. Vous pouvez aussi rejoindre un groupe sans créer de compte.</p><a class="btn primary" href="'+GROUPES+'?via=application#participer">Groupe local</a>');
  const u = me();
  if(u) return profileModal(u);
  modal(`<h2>Compte public de projets</h2>
  <p>Pour rejoindre les voisins de votre secteur en privé, <a href="${GROUPES}?via=application#participer">utilisez le formulaire local sans compte</a>.</p>
  <p>Ce profil distinct est public. Choisissez un pseudonyme et ne publiez ni adresse, ni téléphone, ni e-mail dans le profil ou son texte.</p>
  <p class="muted">Gratuit, indépendant, non partisan. ${SUPABASE_ON?"Compte partagé sur toute la plateforme.":"Compte créé sur cet appareil (mode local)."}</p>
  <form id="authForm">
    <div class="field"><label>Pseudonyme public</label><input name="name" required maxlength="40" placeholder="Ex. JardinVert"></div>
    <div class="field"><label>E-mail</label><input name="email" type="email" required placeholder="vous@exemple.fr"></div>
    <div class="field"><label>Mot de passe</label><input name="password" type="password" required minlength="6"></div>
    <div class="field"><label>Ville / département</label><input name="city" maxlength="60" placeholder="Ex. Antibes (06)"></div>
    <div class="field"><label>Vos compétences et connaissances (séparées par des virgules)</label>
      <input name="skills" placeholder="jardinage, musique, comptabilité…"></div>
    <div class="field"><label>Ce que vous voulez construire</label><textarea name="bio" maxlength="400" placeholder="En quelques mots…"></textarea></div>
    <label class="row" style="font-weight:400"><input type="checkbox" required style="width:auto"> J'accepte la <a href="#charte" onclick="closeModal()">charte citoyenne</a> (respect, non-partisan, entraide).</label>
    <div class="row" style="margin-top:14px"><button class="btn primary" type="submit">Créer mon compte</button>
    <button class="btn" type="button" id="loginSwitch">J'ai déjà un compte</button></div>
  </form>`);
  $("#loginSwitch").onclick = loginModal;
  $("#authForm").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const data = {name:f.get("name").trim(), email:f.get("email").trim().toLowerCase(), city:f.get("city").trim(),
      skills:f.get("skills").split(",").map(s=>s.trim()).filter(Boolean), bio:f.get("bio").trim()};
    if(SUPABASE_ON){
      const {data:auth, error} = await sb.auth.signUp({email:data.email, password:f.get("password")});
      if(error) return toast("Erreur : " + error.message);
      if(auth.user && auth.session){
        const {error:pe}=await sb.from("profiles").upsert({id:auth.user.id,name:data.name,skills:data.skills,bio:data.bio,city:data.city});
        if(pe){toast("Compte créé. Le profil n’a pas été enregistré. Complétez-le après connexion.");return loginModal();}
      }
      toast("Compte créé ! Vérifiez votre e-mail si une confirmation est demandée, puis connectez-vous.");
      return loginModal();
    }
    return toast("Connexion nécessaire pour créer un compte.");
  };
}
function loginModal(){ if(!SUPABASE_ON)return authModal();
  modal(`<h2>Se connecter</h2><form id="loginForm">
    <div class="field"><label>E-mail</label><input name="email" type="email" required></div>
    <div class="field"><label>Mot de passe</label><input name="password" type="password" required></div>
    <div class="row"><button class="btn primary">Se connecter</button>
    <button class="btn" type="button" onclick="authModal()">Créer un compte</button></div></form>`);
  $("#loginForm").onsubmit = async e => {
    e.preventDefault(); const f=new FormData(e.target);
    if(SUPABASE_ON){
      const {data,error} = await sb.auth.signInWithPassword({email:f.get("email"), password:f.get("password")});
      if(error) return toast("Erreur : " + error.message);
      const {data:prof} = await sb.from("profiles").select("*").eq("id", data.user.id).single();
      const user = {id:data.user.id, name:prof?.name||"Membre", email:data.user.email, city:prof?.city||"", skills:prof?.skills||[], bio:prof?.bio||""};
      DB.users = DB.users.filter(x=>x.id!==user.id); DB.users.push(user); DB.session=user.id; save();
    } else return authModal();
    refreshAuthBtn(); closeModal(); render(); toast("Connecté. Bon retour !");
  };
}
function profileModal(u){
  modal(`<h2>Mon profil citoyen</h2><p>Annuaire public. Gardez vos coordonnées privées. <a href="${GROUPES}confidentialite#contact">Contact et demande de suppression</a></p>
  <form id="profForm">
    <div class="field"><label>Pseudonyme public</label><input name="name" value="${esc(u.name)}" required></div>
    <div class="field"><label>Ville / département</label><input name="city" value="${esc(u.city||"")}"></div>
    <div class="field"><label>Compétences (virgules)</label><input name="skills" value="${esc((u.skills||[]).join(", "))}"></div>
    <div class="field"><label>Ce que je veux construire</label><textarea name="bio">${esc(u.bio||"")}</textarea></div>
    <div class="row"><button class="btn primary">Enregistrer</button>
    <button class="btn" type="button" id="logoutBtn">Se déconnecter</button>
    <button class="btn" type="button" id="deleteBtn">Retirer ma session locale</button></div>
  </form>`);
  $("#profForm").onsubmit = async e => {
    e.preventDefault(); const f=new FormData(e.target);
    Object.assign(u,{name:f.get("name").trim(),city:f.get("city").trim(),bio:f.get("bio").trim(),
      skills:f.get("skills").split(",").map(s=>s.trim()).filter(Boolean)});
    if(SUPABASE_ON){
      const {error}=await sb.from("profiles").upsert({id:u.id,name:u.name,city:u.city,bio:u.bio,skills:u.skills});
      if(error)return toast("La mise à jour du profil a échoué. Vérifiez la connexion.");
    }
    save(); refreshAuthBtn(); closeModal(); render(); toast("Profil enregistré.");
  };
  $("#logoutBtn").onclick = async () => { if(SUPABASE_ON) await sb.auth.signOut(); DB.session=null; save(); refreshAuthBtn(); closeModal(); render(); };
  $("#deleteBtn").onclick = async () => { if(confirm("Retirer la session locale ? Pour demander la suppression des données en ligne, utilisez le contact privé.")){
    if(SUPABASE_ON)await sb.auth.signOut();DB.users=DB.users.filter(x=>x.id!==u.id); DB.session=null; save(); refreshAuthBtn(); closeModal(); render(); toast("Session retirée de cet appareil."); } };
}
$("#authBtn").onclick = authModal;
function requireUser(){ if(!SUPABASE_ON){authModal();return false;} if(me()) return true; toast("Créez votre compte gratuit pour participer."); authModal(); return false; }


/* ---------- LE VILLAGE VIVANT : jeu d'utilité (gamification éthique) ----------
   Boucle : une quête utile par jour -> des Graines -> ton arbre grandit ->
   le village collectif débloque de nouveaux lieux. On gagne en étant utile aux autres. */
DB.game = DB.game || {points:0, streak:0, lastDay:"", badges:[], thanks:0, questDone:""};
const LEVELS = [[0,"🌱 Graine"],[50,"🌿 Pousse"],[150,"🌳 Arbre"],[400,"🌲 Grand arbre"],[1000,"🌳🌳 Bosquet"],[2500,"🌲🌲🌲 Forêt"],[6000,"🏡 Village vivant"]];
const QUESTS = [
  "Propose une idée qui rendrait ton quartier plus juste ou plus vivant.",
  "Offre une compétence que tu sais transmettre en 30 minutes.",
  "Rejoins l'équipe d'un projet et présente-toi en une phrase.",
  "Réponds à une discussion avec une proposition concrète.",
  "Vote pour la décision qui te semble la plus utile.",
  "Publie une demande d'aide claire : laisser les autres être utiles, c'est aussi contribuer.",
  "Soutiens un projet qui te donne envie d'y croire."
];
const VILLAGE_STEPS = [[0,"Terrain vague"],[100,"Premier jardin partagé"],[300,"Atelier des compétences"],[700,"Maison commune"],[1500,"Coopérative du village"],[3000,"Écolieu vivant"]];
function levelOf(p){ let l=LEVELS[0]; for(const x of LEVELS) if(p>=x[0]) l=x; return l; }
function nextLevel(p){ return LEVELS.find(x=>x[0]>p) || null; }
function questOfDay(){ const d=new Date(); const n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5); return QUESTS[n%QUESTS.length]; }
function award(points, why){
  const g=DB.game, t=today();
  if(g.lastDay!==t){ const y=new Date(Date.now()-864e5).toISOString().slice(0,10); g.streak = (g.lastDay===y)? g.streak+1 : 1; g.lastDay=t; }
  g.points+=points;
  const badges=[[1,"Premier pas"],[100,"Main tendue"],[500,"Pilier du village"],[7,"7 jours de suite"]];
  badges.forEach(([n,name])=>{ const val = name.includes("jours")? g.streak : g.points;
    if(val>=n && !g.badges.includes(name)){ g.badges.push(name); setTimeout(()=>toast("🏅 Badge débloqué : "+name),600); } });
  save(); toast("+"+points+" Graines 🌱 — "+why);
}
function gamePanel(){
  const g=DB.game, lvl=levelOf(g.points), nxt=nextLevel(g.points);
  const pct = nxt? Math.min(100, Math.round(g.points/nxt[0]*100)) : 100;
  const village = [...VILLAGE_STEPS].reverse().find(s=>g.points>=s[0]) || VILLAGE_STEPS[0];
  const nextVillage = VILLAGE_STEPS.find(s=>s[0]>g.points);
  return `<section class="card" style="margin:18px 0;border:2px solid var(--lime)">
  <div class="row" style="justify-content:space-between"><h3 style="margin:0">🎮 Le Village vivant — ton jeu d'utilité</h3>
  <span class="tag amber">🔥 ${g.streak} jour(s) de suite</span></div>
  <p><strong>${lvl[1]}</strong> · ${g.points} Graines 🌱 ${nxt?`· encore ${nxt[0]-g.points} pour devenir ${nxt[1]}`:"· niveau maximum !"}</p>
  <div class="progress"><i style="width:${pct}%"></i></div>
  <p class="muted">🏡 Ton village : <strong>${village[1]}</strong>${nextVillage?` — prochain lieu à débloquer : ${nextVillage[1]} (${nextVillage[0]} Graines)`:""}</p>
  <div class="ai-box"><h4>⭐ Quête du jour</h4><p>${questOfDay()}</p>
  ${g.questDone===today()?'<p><strong>Quête accomplie pour aujourd’hui. Reviens demain, ton arbre t’attend.</strong></p>'
    :`<button class="btn small primary" onclick="completeQuest()">J’ai fait ma quête du jour (+20 Graines)</button>`}</div>
  ${g.badges.length?`<p>${g.badges.map(b=>`<span class="tag">🏅 ${esc(b)}</span>`).join("")}</p>`:""}
  <p class="muted">Ici, on ne gagne pas en consommant : on gagne en étant utile. Chaque projet, aide, vote et discussion fait pousser ton arbre… et le village de tout le monde.</p></section>`;
}
function completeQuest(){ if(!requireUser()) return; DB.game.questDone=today(); award(20,"quête du jour accomplie"); render(); }

/* ---------- Vues ---------- */
const tags = arr => (arr||[]).map(s=>`<span class="tag">${esc(s)}</span>`).join("");
function projetExemple(id){return SEED.projects.some(p=>p.id===id)}
function actionLocale(id){return GROUPES+'?via=application&theme='+({p1:5,p2:2,p3:1}[id]??0)+'#participer'}
function projectCard(p){
  const joined = me() && p.team.includes(me().id);
  return `<article class="card"><span class="tag amber">${esc(p.cat)}</span><span class="tag grey">${esc(p.city)}</span>
  <h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p><p>${tags(p.skills)}</p>
  <p class="muted">${projetExemple(p.id)?"Piste de départ · groupe à constituer":esc(p.author)+" · "+esc(p.status)+" · Équipe du projet : "+p.team.length}</p>
  <div class="row">
    ${projetExemple(p.id)?`<a class="btn small primary" href="${actionLocale(p.id)}">Participer près de chez moi</a>`:`<button class="btn small primary" onclick="joinProject('${p.id}')">${joined?"Quitter l'équipe":"Rejoindre cette équipe publique"}</button>`}
    <button class="btn small" onclick="supportProject('${p.id}')">Favori local</button>
    <button class="btn small" onclick="aiProject('${p.id}')">🤖 Coordination IA</button>
  </div></article>`;
}
function viewHome(){
  const u=me();
  return `<section class="hero">
  <h1>Entre voisins, on partage.</h1>
  <p>Emprunter un objet, apprendre à réparer ou rencontrer un producteur. Partout en France, les premiers groupes se forment là où les habitants se portent volontaires.</p>
  <form class="localjoin" action="${GROUPES}#participer" method="get" onsubmit="event.preventDefault();location.href=GROUPES+'?via=application&cp='+encodeURIComponent(this.elements.cp.value)+'#participer'">
    <input type="hidden" name="via" value="application">
    <label for="cp">Code postal du secteur (facultatif)</label>
    <div class="row"><input id="cp" name="cp" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" placeholder="5 chiffres">
    <button class="btn accent">Rejoindre mon secteur</button></div>
  </form>
  <p class="info">Gratuit · Inscription privée sans compte · Sans GPS</p>
  <div class="row"><a class="btn" href="${GROUPES}cagnotte">Cagnotte en préparation</a><a class="btn" href="${GROUPES}partager">Inviter des voisins</a><a class="btn" href="#projets">Les projets</a></div>
  </section>
  <section class="card launch"><h2>La première rencontre</h2><p>Proposons une rencontre dès que cinq personnes du secteur ont confirmé, dont un relais local. Chacun apporte un besoin ou un savoir-faire. L’objectif est de réussir un échange et de vérifier ensemble son utilité.</p>
  <div class="row"><a href="${GROUPES}?via=application#groupes">Voir les groupes locaux</a><a href="${GROUPES}confidentialite#contact">Écrire au collectif</a><a href="https://www.youtube.com/channel/UCo-n1hduBGRpGp8vkmh_zAQ">YouTube</a></div></section>
  <h2 class="section">Projets et pistes de départ</h2><p class="lead">Rejoignez une équipe ou proposez votre idée : l'IA de coordination aide à trouver les bonnes compétences et les prochaines étapes.</p>
  <div class="grid">${DB.projects.slice(0,6).map(projectCard).join("")}</div>
  <details class="launch"><summary>Mon jeu et mes contributions sur cet appareil</summary>${gamePanel()}</details>`;
}
function viewProjects(){
  return `<h2 class="section">Idées &amp; projets citoyens</h2>
  <p class="lead">Proposez un projet d'économie équitable, d'entraide ou d'écolieu, et constituez votre équipe.</p>
  <div class="searchbar"><input id="q" placeholder="Rechercher un projet, une ville, une compétence…" oninput="filterProjects()">
  <button class="btn primary" onclick="newProject()">+ Proposer une idée / un projet</button></div>
  <div class="grid" id="projectGrid">${DB.projects.map(projectCard).join("")}</div>`;
}
function filterProjects(){
  const q=$("#q").value.toLowerCase();
  $("#projectGrid").innerHTML = DB.projects.filter(p=>(p.title+p.desc+p.city+p.cat+(p.skills||[]).join(" ")).toLowerCase().includes(q)).map(projectCard).join("") || "<p>Aucun projet trouvé.</p>";
}
function newProject(){
  if(!requireUser()) return;
  modal(`<h2>Proposer une idée / un projet</h2><form id="npForm">
  <div class="field"><label>Titre</label><input name="title" required maxlength="120"></div>
  <div class="field"><label>Catégorie</label><select name="cat"><option>Économie équitable</option><option>Écolieu</option><option>Entraide</option><option>Alimentation</option><option>Énergie</option><option>Culture</option><option>Numérique libre</option><option>Autre</option></select></div>
  <div class="field"><label>Ville / territoire</label><input name="city" required maxlength="60"></div>
  <div class="field"><label>Description : le problème, la solution, le bénéfice pour les habitants</label><textarea name="desc" required maxlength="1200"></textarea></div>
  <div class="field"><label>Compétences recherchées (virgules)</label><input name="skills" placeholder="jardinage, comptabilité…"></div>
  <button class="btn primary">Publier le projet</button></form>`);
  $("#npForm").onsubmit = async e => { e.preventDefault(); const f=new FormData(e.target); const u=me();
    const p={id:uid(),title:f.get("title").trim(),cat:f.get("cat"),city:f.get("city").trim(),desc:f.get("desc").trim(),
      skills:f.get("skills").split(",").map(s=>s.trim()).filter(Boolean),team:[u.id],votes:0,author:u.name,created:today(),status:"En constitution d'équipe"};
    const {data:row,error}=await sb.from("projects").insert({title:p.title,category:p.cat,city:p.city,description:p.desc,skills:p.skills,author_id:u.id,author_name:u.name}).select("id").single();
    if(error||!row)return toast("Publication impossible. Vérifiez que le profil public est enregistré.");
    p.id=row.id;p.team=[];DB.projects.unshift(p);save();
    closeModal(); award(30,"projet proposé au village"); render(); toast("Projet publié ! L'IA de coordination peut vous aider à former l'équipe."); };
}
const pendingTeam=new Set();
async function joinProject(id){
  if(projetExemple(id)){location.href=actionLocale(id);return;}
  if(pendingTeam.has(id)||!requireUser())return;
  const p=DB.projects.find(x=>x.id===id),u=me();
  if(!p||!u)return;
  const joined=p.team.includes(u.id);
  if(!joined&&!confirm("Cette équipe est publique. Votre participation sera visible. Pour une inscription privée, utilisez les groupes locaux. Continuer ?"))return;
  pendingTeam.add(id);
  try{
    const result=await (joined?sb.from("project_members").delete().eq("project_id",id).eq("user_id",u.id):sb.from("project_members").insert({project_id:id,user_id:u.id})).select("user_id");
    if(result.error||result.data?.length!==1)throw Error();
    p.team=joined?p.team.filter(x=>x!==u.id):[...p.team,u.id];save();render();
    toast(joined?"Vous avez quitté l’équipe.":"Participation enregistrée.");
  }catch{toast("Aucune modification confirmée. Vérifiez la connexion et votre profil public.");}
  finally{pendingTeam.delete(id);}
}
function supportProject(id){ if(!requireUser()) return; const p=DB.projects.find(x=>x.id===id); p.favori=!p.favori; save(); toast(p.favori?"Favori sur cet appareil.":"Favori retiré."); }
function aiProject(id){ const p=DB.projects.find(x=>x.id===id); const a=aiAnalyseProject(p);
  modal(`<h2>🤖 Coordination IA — ${esc(p.title)}</h2>
  <div class="ai-box"><h4>Compétences utiles détectées</h4><p>${tags(a.needed)||"À préciser"}</p>
  <h4>Citoyens compatibles inscrits</h4><p>${a.matches.length?a.matches.map(u=>esc(u.name)+" ("+esc(u.city||"")+")").join(" · "):"Aucun profil compatible pour l'instant : invitez des citoyens à s'inscrire avec ces compétences."}</p>
  <h4>Plan d'action proposé</h4><ol>${a.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
  <p class="muted">Moteur de coordination local et gratuit. Il sera relié à KARMA WORK AI pour l'automatisation avancée (tâches, rappels, comptes rendus).</p></div>
  <button class="btn primary" onclick="closeModal()">Fermer</button>`); }

function viewCitizens(){
  return `<h2 class="section">Citoyens &amp; compétences</h2>
  <p class="lead">Le savoir de chacun est une richesse commune. Inscrivez-vous et partagez vos compétences et connaissances.</p>
  <div class="searchbar"><input id="q" placeholder="Rechercher une compétence, une ville…" oninput="filterCitizens()">
  ${me()?"":`<button class="btn primary" onclick="authModal()">+ Ajouter mon profil</button>`}</div>
  <div class="grid" id="citizenGrid">${DB.users.map(citizenCard).join("")||"<p>Aucun citoyen inscrit pour l'instant sur cet appareil. Soyez le premier !</p>"}</div>`;
}
function citizenCard(u){ return `<article class="card"><div class="row"><span class="avatar">${esc((u.name||"?")[0].toUpperCase())}</span>
  <div><h3 style="margin:0">${esc(u.name)}</h3><span class="muted">${esc(u.city||"France")}</span></div></div>
  <p>${esc(u.bio||"")}</p><p>${tags(u.skills)}</p></article>`; }
function filterCitizens(){ const q=$("#q").value.toLowerCase();
  $("#citizenGrid").innerHTML=DB.users.filter(u=>(u.name+(u.city||"")+(u.skills||[]).join(" ")).toLowerCase().includes(q)).map(citizenCard).join("")||"<p>Aucun profil trouvé.</p>"; }

function viewDiscussions(){
  return `<h2 class="section">Discussions participatives</h2>
  <p class="lead">Sujets publics, commentaires conservés sur cet appareil. Ne publiez aucune coordonnée.</p>
  <p><button class="btn primary" onclick="newDiscussion()">+ Ouvrir une discussion</button></p>
  ${DB.discussions.map(d=>`<article class="card" style="margin-bottom:14px"><h3>${esc(d.title)}</h3>
    <p class="muted">Par ${esc(d.author)} · ${esc(d.created)}</p><p>${esc(d.body)}</p>
    <div class="ai-box"><h4>🤖 Synthèse IA de la discussion</h4><p>${esc(aiSummarize(d))}</p></div>
    ${d.comments.map(c=>`<div class="comment"><strong>${esc(c.author)}</strong> <span class="muted">${esc(c.created)}</span><br>${esc(c.body)}</div>`).join("")}
    <form onsubmit="return addComment(event,'${d.id}')"><div class="field"><textarea name="body" required maxlength="1000" placeholder="Votre contribution…"></textarea></div>
    <button class="btn small primary">Publier ma contribution</button></form></article>`).join("")}`;
}
function newDiscussion(){ if(!requireUser()) return;
  modal(`<h2>Ouvrir une discussion</h2><form id="ndForm">
  <div class="field"><label>Titre</label><input name="title" required maxlength="140"></div>
  <div class="field"><label>Message d'ouverture</label><textarea name="body" required maxlength="1500"></textarea></div>
  <button class="btn primary">Publier</button></form>`);
  $("#ndForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),u=me();
    const d={id:uid(),title:f.get("title").trim(),body:f.get("body").trim(),author:u.name,created:today(),comments:[]};
    DB.discussions.unshift(d);save();
    if(SUPABASE_ON) await sb.from("discussions").insert({title:d.title,body:d.body,author_id:u.id,author_name:u.name});
    closeModal();render();toast("Discussion ouverte.");}; }
function addComment(e,id){ e.preventDefault(); if(!requireUser()) return false;
  const d=DB.discussions.find(x=>x.id===id);
  d.comments.push({author:me().name,body:new FormData(e.target).get("body").trim(),created:today()});
  save(); award(10,"contribution à la discussion"); render(); return false; }

function viewDecisions(){
  return `<h2 class="section">Décisions participatives</h2>
  <p class="lead">Consultation de démonstration sur cet appareil. Les réponses ne constituent pas une décision du collectif.</p>
  <p><button class="btn primary" onclick="newDecision()">+ Proposer un vote</button></p>
  ${DB.decisions.map(d=>{ const total=Object.values(d.votes).reduce((a,b)=>a+b,0);
    return `<article class="card" style="margin-bottom:14px"><h3>${esc(d.title)}</h3>
    <p class="muted">Proposé par ${esc(d.author)} · ${total} voix</p>
    ${d.options.map((o,i)=>{const n=d.votes[i]||0,pct=total?Math.round(n/total*100):0;
      return `<div class="vote-bar"><button class="btn small" onclick="vote('${d.id}',${i})">Voter</button>
      <div style="flex:1"><div class="row" style="justify-content:space-between"><span>${esc(o)}</span><strong>${n} voix · ${pct}%</strong></div>
      <div class="progress"><i style="width:${pct}%"></i></div></div></div>`;}).join("")}</article>`;}).join("")}`;
}
function newDecision(){ if(!requireUser()) return;
  modal(`<h2>Proposer une décision au vote</h2><form id="nvForm">
  <div class="field"><label>Question</label><input name="title" required maxlength="160"></div>
  <div class="field"><label>Options (une par ligne, 2 à 6)</label><textarea name="options" required placeholder="Option A&#10;Option B"></textarea></div>
  <button class="btn primary">Ouvrir le vote</button></form>`);
  $("#nvForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    const options=f.get("options").split("\n").map(s=>s.trim()).filter(Boolean).slice(0,6);
    if(options.length<2) return toast("Il faut au moins 2 options.");
    DB.decisions.unshift({id:uid(),title:f.get("title").trim(),options,votes:{},author:me().name,created:today()});
    save();closeModal();render();toast("Vote ouvert.");}; }
function vote(id,i){ if(!requireUser()) return; const d=DB.decisions.find(x=>x.id===id);
  const key="voted:"+id; if(localStorage.getItem(key)) return toast("Vous avez déjà voté sur cette décision.");
  d.votes[i]=(d.votes[i]||0)+1; localStorage.setItem(key,"1"); save(); award(10,"voix citoyenne comptée"); render(); toast("Votre voix est comptée. Merci !"); }

function viewHelp(){
  const card=h=>`<article class="card"><span class="tag ${h.kind==="offre"?"":"amber"}">${h.kind==="offre"?"🤝 Offre d'aide":"🙏 Demande d'aide"}</span>
    <h3>${esc(h.title)}</h3><p class="muted">${esc(h.author)} · ${esc(h.city)} · ${esc(h.created)}</p></article>`;
  return `<h2 class="section">Entraide &amp; collaboration</h2>
  <p class="lead">Essai sur cet appareil. <a href="${GROUPES}?via=application#participer">Rejoindre un vrai groupe local</a>.</p>
  <p><button class="btn primary" onclick="newHelp()">+ Publier une offre / demande</button></p>
  <div class="grid">${DB.help.map(card).join("")}</div>`;
}
function newHelp(){ if(!requireUser()) return;
  modal(`<h2>Entraide</h2><form id="nhForm">
  <div class="field"><label>Type</label><select name="kind"><option value="offre">J'offre mon aide</option><option value="demande">Je demande de l'aide</option></select></div>
  <div class="field"><label>Titre</label><input name="title" required maxlength="140"></div>
  <div class="field"><label>Ville</label><input name="city" maxlength="60"></div>
  <button class="btn primary">Publier</button></form>`);
  $("#nhForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
    DB.help.unshift({id:uid(),kind:f.get("kind"),title:f.get("title").trim(),city:f.get("city").trim()||"En ligne",author:me().name,created:today()});
    save();closeModal();render();toast("Publié dans l'entraide.");}; }

function viewModules(){
  return `<h2 class="section">Les modules KARMA</h2>
  <p class="lead">KARMA VILLAGE est le cœur citoyen. Les autres modules s'y branchent progressivement, toujours gratuits et ouverts.</p>
  <div class="grid">
    <div class="card"><h3>🤖 KARMA WORK AI</h3><p>Coordination des projets par intelligence artificielle : formation d'équipes, plans d'action, synthèses de discussions, suivi des tâches.</p>
    <p><span class="tag">Actif : coordination locale</span><span class="tag grey">À venir : automatisation complète</span></p>
    <a class="btn small" href="#projets">Essayer sur un projet</a></div>
    <div class="card"><h3>💶 KARMA MONEY AI</h3><p>Repenser l'argent au service des citoyens : budgets participatifs, coopératives, monnaies locales, partage équitable des revenus.</p>
    <div class="field"><label>Simulateur de budget participatif — enveloppe (€)</label><input id="budget" type="number" value="10000" min="0"></div>
    <div class="field"><label>Nombre de citoyens</label><input id="people" type="number" value="50" min="1"></div>
    <button class="btn small primary" onclick="simulateBudget()">Simuler la répartition équitable</button>
    <p id="budgetResult" class="muted"></p></div>
    <div class="card"><h3>🔗 KARMA CONNECT</h3><p>Relier les citoyens, les quartiers et les villages entre eux : annuaire des compétences, carte des initiatives, rencontres locales.</p>
    <p><span class="tag">Actif : annuaire citoyens</span><span class="tag grey">À venir : carte de France des villages</span></p>
    <a class="btn small" href="#citoyens">Voir l'annuaire</a></div>
    <div class="card"><h3>📖 KARMA UNIVERSALIS XIII</h3><p>Le socle de sagesse : 13 traditions croisées pour nourrir les valeurs du village — équité, entraide, respect du vivant.</p>
    <p>${tags(["Hindouisme","Bouddhisme","Judaïsme","Christianisme","Islam","Taoïsme","Confucianisme","Shinto","Sikhisme","Jaïnisme","Zoroastrisme","Traditions celtiques","Sagesses soufies"])}</p>
    <span class="tag grey">Ebook en préparation — intégration progressive</span></div>
  </div>`;
}
function simulateBudget(){
  const b=+$("#budget").value||0, n=Math.max(1,+$("#people").value||1);
  $("#budgetResult").textContent=`Répartition équitable : ${(b/n).toFixed(2)} € par citoyen, soit par exemple 40% projets communs (${(b*.4).toFixed(0)} €), 30% entraide directe (${(b*.3).toFixed(0)} €), 20% formation (${(b*.2).toFixed(0)} €), 10% réserve (${(b*.1).toFixed(0)} €). Décision finale au vote participatif.`;
}
function viewCharter(){
  return `<h2 class="section">Charte citoyenne KARMA VILLAGE</h2><div class="card">
  <ol>
  <li><strong>Non partisan</strong> : aucun parti, aucune étiquette. On juge les idées, pas les camps.</li>
  <li><strong>Libre et volontaire</strong> : chacun contribue à son rythme, sans obligation.</li>
  <li><strong>Équitable</strong> : une personne, une voix dans les décisions.</li>
  <li><strong>Respectueux</strong> : pas d'insultes, pas de discrimination, pas de désinformation volontaire.</li>
  <li><strong>Transparent</strong> : projets, votes et bilans sont publics pour les membres.</li>
  <li><strong>Sans argent imposé</strong> : la plateforme est gratuite ; aucun achat n'est requis pour participer.</li>
  <li><strong>Constructif</strong> : critiquer une idée est bienvenu si l'on propose mieux.</li>
  </ol><p class="muted">Tout contenu contraire à la charte peut être retiré par la modération citoyenne.</p></div>`;
}
function viewPrivacy(){
  return `<h2 class="section">Confidentialité (RGPD)</h2><div class="card">
  <p>KARMA VILLAGE ne vend aucune donnée et n'affiche aucune publicité.</p>
  <p><strong>Mode local :</strong> vos données (profil, projets, votes) restent dans le navigateur de votre appareil. Vous pouvez les effacer à tout moment en supprimant votre compte ou les données du site.</p>
  <p><strong>Mode Supabase :</strong> les données sont hébergées sur l'infrastructure Supabase du projet (base PostgreSQL, règles d'accès RLS). Seules les informations de profil que vous publiez sont visibles des autres citoyens ; votre e-mail ne sert qu'à la connexion.</p>
  <p>Vous disposez d'un droit d'accès, de rectification et d'effacement de vos données : utilisez « Mon profil » ou <a href="${GROUPES}confidentialite#contact">contactez la coordination</a>.</p></div>`;
}

/* ---------- Routeur ---------- */
const ROUTES = {accueil:viewHome, projets:viewProjects, citoyens:viewCitizens, discussions:viewDiscussions,
  decisions:viewDecisions, entraide:viewHelp, modules:viewModules, charte:viewCharter, confidentialite:viewPrivacy};
function render(){
  const route = (location.hash.replace("#","") || "accueil");
  $("#app").innerHTML = (ROUTES[route] || viewHome)();
  window.scrollTo({top:0});
}
window.addEventListener("hashchange", render);

/* ---------- PWA : installation + hors-ligne ---------- */
let deferredInstall=null;
window.addEventListener("beforeinstallprompt", e=>{ e.preventDefault(); deferredInstall=e; $("#installBtn").hidden=false; });
$("#installBtn").onclick = async ()=>{ if(!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall=null; $("#installBtn").hidden=true; };
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});

/* ---------- Démarrage : récupération des données partagées si Supabase actif ---------- */
async function syncFromSupabase(){
  if(!SUPABASE_ON) return;
  try{
    const [{data:projects},{data:profiles},{data:discussions},{data:members}] = await Promise.all([
      sb.from("projects").select("*").order("created_at",{ascending:false}).limit(100),
      sb.from("profiles").select("*").limit(200),
      sb.from("discussions").select("*").order("created_at",{ascending:false}).limit(50),
      sb.from("project_members").select("project_id,user_id").limit(1000)
    ]);
    if(projects?.length) DB.projects = projects.map(p=>({id:p.id,title:p.title,cat:p.category,city:p.city,desc:p.description,skills:p.skills||[],team:(members||[]).filter(m=>m.project_id===p.id).map(m=>m.user_id),votes:p.votes||0,author:p.author_name||"Citoyen",created:(p.created_at||"").slice(0,10),status:p.status||"En cours"}));
    if(profiles?.length){ const keep=me(); DB.users=profiles.map(p=>({id:p.id,name:p.name,city:p.city,skills:p.skills||[],bio:p.bio})); if(keep && !DB.users.some(u=>u.id===keep.id)) DB.users.push(keep); }
    if(discussions?.length) DB.discussions = discussions.map(d=>({id:d.id,title:d.title,body:d.body,author:d.author_name||"Citoyen",created:(d.created_at||"").slice(0,10),comments:[]}));
    save(); if(!document.activeElement?.matches("input,textarea,select")) render();
  }catch(e){ console.warn("Supabase sync:", e); }
}
refreshAuthBtn(); render(); syncFromSupabase();
