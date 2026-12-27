"""Tests automatisés KARMA VILLAGE : structure, PWA, fonctionnalités, schéma Supabase."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(p): return open(os.path.join(ROOT, p), encoding="utf-8").read()
fails = []
def check(name, cond):
    print(("OK  " if cond else "ÉCHEC ") + name)
    if not cond: fails.append(name)

for f in ["index.html","styles.css","app.js","config.js","manifest.webmanifest","sw.js","icon.svg","supabase/schema.sql"]:
    check(f"fichier {f}", os.path.exists(os.path.join(ROOT,f)))
manifest = json.loads(read("manifest.webmanifest"))
check("manifest installable (standalone + icônes 192/512)",
      manifest["display"]=="standalone" and any("192" in i["sizes"] for i in manifest["icons"]) and any("512" in i["sizes"] for i in manifest["icons"]))
html, js = read("index.html"), read("app.js")
check("manifest + service worker reliés", "manifest.webmanifest" in html and "serviceWorker" in js)
for feat in ["authModal","newProject","joinProject","newDiscussion","addComment","newDecision","vote(","newHelp","aiAnalyseProject","aiSummarize","simulateBudget","viewCitizens"]:
    check(f"fonctionnalité {feat}", feat in js)
for mod in ["KARMA WORK AI","KARMA MONEY AI","KARMA CONNECT","KARMA UNIVERSALIS XIII"]:
    check(f"module {mod}", mod in js)
sql = read("supabase/schema.sql")
for table in ["profiles","projects","project_members","discussions","comments","decisions","votes","help_posts"]:
    check(f"table Supabase {table}", f"create table if not exists public.{table}" in sql)
check("RLS activée", sql.count("enable row level security") >= 8)
check("une personne une voix", "primary key (decision_id, user_id)" in sql)
check("aucun secret dans le code", not re.search(r"(service_role|sk-[A-Za-z0-9]{20,}|password\s*=\s*['\"][^'\"]+['\"])", js+html))
sys.exit(1 if fails else 0)
