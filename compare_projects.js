const http = require('http');
function fetch(path){
  return new Promise((res,rej)=>{
    const options = { hostname: '127.0.0.1', port: 3001, path, method: 'GET', headers:{'Content-Type':'application/json'} };
    const req = http.request(options, r=>{let b=''; r.on('data',c=>b+=c); r.on('end',()=>{ try{ res(JSON.parse(b)); }catch(e){ res(b); } }); });
    req.on('error', e=> rej(e)); req.end();
  });
}

(async ()=>{
  try{
    const a = await fetch('/api/projects?company_id=1');
    const b = await fetch('/api/projects/hierarchy?company_id=1');

    // Normalize projects from /api/projects
    const list = a.result?.projects || a.projects || a.result || a;
    const mapA = {};
    if (Array.isArray(list)){
      list.forEach(p=>{
        const id = String(p.id ?? p.project_id ?? p.project_id);
        mapA[id] = { id, name: p.name || p.project_name, tasks: p.task_count ?? p.tasks ?? 0, raw: p };
      });
    }

    // Normalize hierarchy
    const mapH = {};
    const hlist = b.result?.projects || [];
    hlist.forEach(mp=>{
      mapH[String(mp.id)] = { id: mp.id, name: mp.name, tasks: mp.task_count, type: 'main', raw: mp };
      (mp.subprojects||[]).forEach(sp=>{
        mapH[String(sp.id)] = { id: sp.id, name: sp.name, tasks: sp.task_count, parent_id: sp.parent_id, type: 'sub', raw: sp };
      });
    });

    console.log('\n--- Projects endpoint (/api/projects) summary ---');
    console.log(JSON.stringify(mapA, null, 2));
    console.log('\n--- Hierarchy endpoint (/api/projects/hierarchy) summary ---');
    console.log(JSON.stringify(mapH, null, 2));

    // Compare
    console.log('\n--- Comparison (project id -> projects.tasks vs hierarchy.tasks) ---');
    const ids = new Set([...Object.keys(mapA), ...Object.keys(mapH)]);
    const diffs = {};
    ids.forEach(id=>{
      const aEntry = mapA[id];
      const hEntry = mapH[id];
      diffs[id] = {
        id,
        name_projects: aEntry?.name,
        tasks_projects: aEntry?.tasks ?? null,
        name_hierarchy: hEntry?.name,
        tasks_hierarchy: hEntry?.tasks ?? null
      };
    });
    console.log(JSON.stringify(diffs, null, 2));
  }catch(e){
    console.error('ERROR', e.message || e);
  }
})();
