/* Project identifier pairs from GitHub Result CSV; category coverage uses a separate index. */
(function(global){
  const PROTEOME_URL='data/organ-proteome.json';
  const PROJECT_PROTEINS_URL='data/project-proteins/';
  const PROJECT_PROTEINS_VERSION='20261217';
  const projectRequests=new Map();
  const MAX_COMPARE_PROJECTS=10;
  const MAX_LIST=100;

  let PROTEOME=null;
  let ID_MAP={};
  let ready=false;

  function parseProteinCount(s){
    if(!s) return null;
    const m=String(s).replace(/,/g,'').match(/(\d{2,6})/);
    return m?parseInt(m[1],10):null;
  }

  function parseResultFiles(s){
    if(!s) return [];
    return String(s).split(/[\n\r]+/)
      .map(x=>x.replace(/^[\s•\-]+/,'').trim())
      .filter(x=>x&&x.length<220&&!/^count\s/i.test(x)&&!x.includes('→'));
  }

  function uniprotLink(id){
    return `https://www.uniprot.org/uniprotkb/${encodeURIComponent(id)}`;
  }

  function uniprotSearchLink(q){
    return `https://www.uniprot.org/uniprotkb?query=${encodeURIComponent(q)}&fil=organism_id:9606`;
  }

  function compareKey(item){
    return (item.u||item.g||'').toUpperCase();
  }

  function toEntry(item){
    const u=item.u||'';
    const g=item.g||'';
    const display=g||u||'?';
    const idType=u?'uniprot':(g?'gene':'other');
    const needsMap=!u&&!!g;
    return {raw:g||u,display,gene:g,protein:'',uniprot:u,idType,key:compareKey(item),needsMap};
  }

  function escHtml(s){
    return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function proteinRowHtml(p){
    const link=p.uniprot?uniprotLink(p.uniprot):uniprotSearchLink(p.gene||p.display);
    const tag=`<span class="pid-tag">${escHtml(p.idType)}</span>`;
    const mapNote=p.needsMap?`<span class="pid-tag" title="data/id-map.csv">→ UniProt?</span>`:'';
    const sub=[p.gene&&p.gene!==p.display?p.gene:'',p.uniprot||''].filter(Boolean).join(' · ');
    return `<div class="prow">
      <a class="pname" href="${escHtml(link)}" target="_blank" rel="noopener">${escHtml(p.display)}</a>${tag}${mapNote}
      ${sub?`<div class="psub">${escHtml(sub)}</div>`:''}
    </div>`;
  }

  function anatomyIndexCompatible(){
    return !!global.ProjectAnatomySHA && PROTEOME?.anatomy_sha256===global.ProjectAnatomySHA && PROTEOME?.scope==='complete_project_matrices';
  }
  function organData(organ){
    if(!anatomyIndexCompatible()) return null;
    return PROTEOME?.organs?.[organ]||null;
  }

  function projectMeta(pid){
    return PROTEOME?.projects?.[pid]||null;
  }

  function proteinsForProject(pid){
    const exact=projectMeta(pid)?.proteins;
    if(Array.isArray(exact)) return exact.map(toEntry);
    if(!PROTEOME) return [];
    const seen=new Map();
    Object.values(PROTEOME.organs||{}).forEach(od=>{
      (od.proteins||[]).forEach(item=>{
        if(!item.p||!item.p.includes(pid)) return;
        const k=compareKey(item);
        if(!seen.has(k)) seen.set(k,toEntry(item));
      });
    });
    return [...seen.values()];
  }

  async function loadProjectProteins(r){
    const pid=r.pid;
    if(!/^[A-Za-z0-9_-]+$/.test(pid)) throw new Error('Invalid project ID');
    if(!projectRequests.has(pid)){
      const request=(async()=>{
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),30000);
        try{
          const response=await fetch(PROJECT_PROTEINS_URL+encodeURIComponent(pid)+'.json?v='+PROJECT_PROTEINS_VERSION,{signal:controller.signal,cache:'no-store'});
          if(!response.ok) throw new Error('Project identifiers unavailable');
          const data=await response.json();
          if(data.schema!==1||data.project_id!==pid||!Array.isArray(data.proteins)||!data.proteins.every(p=>typeof p.u==='string'&&typeof p.g==='string'&&(p.u||p.g))) throw new Error('Invalid project identifiers');
          return {status:data.proteins.length?'ok':'missing',proteins:data.proteins.map(toEntry),source:data.source};
        }finally{clearTimeout(timer);}
      })().catch(error=>{projectRequests.delete(pid);throw error;});
      projectRequests.set(pid,request);
    }
    return projectRequests.get(pid);
  }

  function loadSummaryHtml(r,hit){
    const t=global.t||((k)=>k);
    const meta=projectMeta(r.pid);
    const sheet=hit.sheetCount??parseProteinCount(r.proteins);
    const n=hit.proteins?.length||hit.fileCount||0;
    const uni=hit.proteins?.filter(p=>p.uniprot).length||0;
    const gene=hit.proteins?.filter(p=>!p.uniprot&&p.gene).length||0;
    return `<div class="prot-load-meta">
      <span class="meta-pill">${t('fromSheet')}: <strong>${sheet!=null?sheet.toLocaleString():'—'}</strong></span>
      <span class="meta-pill">${t('fromIndex')}: <strong>${n.toLocaleString()}</strong></span>
      <span class="meta-pill">UniProt: ${uni} · ${t('geneIds')}: ${gene}</span>
      <span class="meta-pill">FASTA: ${escHtml(meta?.fasta||r.fastaDb||'—')}</span>
      ${meta?.src?`<span class="meta-pill">${escHtml(meta.src)}</span>`:''}
      ${meta?.result?`<span class="meta-pill" title="${escHtml(meta.result)}">${t('resultFile')}</span>`:''}
      ${!n?`<span class="meta-pill warn">${t('rebuildHint')}</span>`:''}
    </div>`;
  }

  function organSheetProteinStats(rows,organ){
    const byPid=new Map();
    rows.forEach(r=>{
      if(!byPid.has(r.pid)) byPid.set(r.pid,{pid:r.pid,count:parseProteinCount(r.proteins)});
    });
    let total=0,known=0;
    byPid.forEach(x=>{if(x.count){total+=x.count;known++;}});
    const od=organData(organ);
    return {projects:byPid.size,withCount:known,totalSheet:total,indexUnique:od?.unique||0};
  }

  function organProteinsSummaryHtml(organ,rows){
    if(!PROTEOME) return '<div class="ccard protein-summary"><p class="prot-hint">'+(global.t||((k)=>k))('wholeOrganIndex')+'</p><button type="button" class="tbtn" onclick="loadCategoryProteinIndex(\''+escHtml(organ)+'\')">'+(global.L?global.L('Загрузить белковое покрытие','Load protein coverage'):'Load protein coverage')+'</button><div id="proteinIndexStatus"></div></div>';
    if(!anatomyIndexCompatible()) return '<p class="prot-hint">'+(global.L?global.L('Белковый индекс обновлённых категорий пока недоступен. Данные отдельных проектов сохранены.','The protein index for the revised categories is not yet available. Individual project data remain available.'):'Category protein index unavailable.')+'</p>';
    const od=organData(organ);
    const st=organSheetProteinStats(rows,organ);
    const t=global.t||((k)=>k);
    return `<div class="ccard protein-summary">
      <h4 class="sec-h">${t('protSummary')}</h4>
      <p class="prot-hint">${t('protIndexHint')} ${t('wholeOrganIndex')}</p>
      <div class="mstats prot-mini">
        <div class="ms"><div class="v">${st.projects}</div><div class="l">${t('projects')}</div></div>
        <div class="ms"><div class="v">${od?.with_uniprot||0}</div><div class="l">UniProt</div></div>
        <div class="ms"><div class="v">${od?.unique||0}</div><div class="l">${t('inIndex')}</div></div>
        <div class="ms"><div class="v">${st.totalSheet?st.totalSheet.toLocaleString():'—'}</div><div class="l">${t('sheetTotal')}</div></div>
      </div>
      <button type="button" class="tbtn primary" onclick="showOrganProteins('${escHtml(organ)}')">${t('showOrganProt')}</button>
      <div id="organProtList"></div>
    </div>`;
  }

  function showOrganProteins(organ){
    const el=document.getElementById('organProtList');
    const od=organData(organ);
    const t=global.t||((k)=>k);
    if(!el) return;
    if(!od||!od.proteins?.length){
      el.innerHTML=`<p class="prot-hint">${t('noIndexOrgan')}</p>`;
      return;
    }
    const list=od.proteins.map(toEntry);
    el.innerHTML=`<p class="prot-hint">${t('inIndex')}: ${od.unique} (${od.with_uniprot} UniProt, ${od.gene_only} ${t('geneOnly')}) · ${t('built')} ${PROTEOME?.built||''}</p>
      <div class="prot-list">${list.slice(0,200).map(proteinRowHtml).join('')}</div>
      ${list.length>200?`<p class="prot-hint">+${list.length-200} …</p>`:''}`;
  }

  function proteinBadgesHtml(r){
    const t=global.t||((k)=>k);
    const sheet=r.proteinCount??parseProteinCount(r.proteins);
    const parts=[];
    if(sheet) parts.push(`<span class="meta-pill">${sheet.toLocaleString()} ${t('proteins')}</span>`);
    return parts.join('');
  }

  function projectProteinBlock(r){
    return `<div class="prot-card-foot">
      <button type="button" class="tbtn prot-btn" aria-expanded="false" aria-controls="prot-${escHtml(r.pid)}" onclick="toggleProjectProteins('${escHtml(r.pid)}')">UniProt IDs and gene names</button>
      <div id="prot-${escHtml(r.pid)}" class="prot-panel" hidden></div>
    </div>`;
  }

  function projectIdentifierRow(p){
    const missing='<span class="identifier-missing">Not reported</span>';
    const singleId=/^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})(?:-[0-9]+)?$/.test(p.uniprot);
    const accession=p.uniprot?(singleId?`<a href="${uniprotLink(p.uniprot)}" target="_blank" rel="noopener">${escHtml(p.uniprot)}</a>`:escHtml(p.uniprot)):missing;
    return `<tr><td>${accession}</td><td>${p.gene?escHtml(p.gene):missing}</td></tr>`;
  }

  function renderProjectIdentifiers(el,hit){
    el.innerHTML=`<p class="prot-hint">Identifier pairs from the project Result table. Missing identifiers are shown as Not reported.</p>
      <label class="identifier-search">Search UniProt ID or gene name<input type="search" data-protein-search autocomplete="off" placeholder="UniProt ID or gene name"></label>
      <div class="identifier-table-wrap"><table class="identifier-table"><thead><tr><th scope="col">UniProt ID</th><th scope="col">Gene name</th></tr></thead><tbody></tbody></table></div>
      <div class="identifier-pages"><button type="button" class="tbtn" data-protein-prev>Previous</button><span role="status" aria-live="polite" data-protein-count></span><button type="button" class="tbtn" data-protein-next>Next</button></div>`;
    const input=el.querySelector('[data-protein-search]');
    const body=el.querySelector('tbody');
    const count=el.querySelector('[data-protein-count]');
    const prev=el.querySelector('[data-protein-prev]');
    const next=el.querySelector('[data-protein-next]');
    let page=0;
    function render(){
      const query=input.value.trim().toUpperCase();
      const rows=hit.proteins.filter(p=>!query||p.uniprot.toUpperCase().includes(query)||p.gene.toUpperCase().includes(query));
      const pages=Math.max(1,Math.ceil(rows.length/MAX_LIST));
      page=Math.min(page,pages-1);
      const start=page*MAX_LIST,end=Math.min(start+MAX_LIST,rows.length);
      body.innerHTML=rows.length?rows.slice(start,end).map(projectIdentifierRow).join(''):'<tr><td colspan="2">No matching identifiers</td></tr>';
      count.textContent=rows.length?`${start+1}-${end} of ${rows.length.toLocaleString()} entries`:'0 entries';
      prev.disabled=page===0;next.disabled=page>=pages-1;
    }
    input.addEventListener('input',()=>{page=0;render();});
    prev.addEventListener('click',()=>{page--;render();});
    next.addEventListener('click',()=>{page++;render();});
    render();
  }

  async function toggleProjectProteins(pid){
    const el=document.getElementById('prot-'+pid);
    if(!el) return;
    const button=el.parentElement.querySelector('.prot-btn');
    if(!el.hidden&&el.innerHTML){el.hidden=true;button?.setAttribute('aria-expanded','false');return;}
    el.hidden=false;
    button?.setAttribute('aria-expanded','true');
    if(el.dataset.loaded==='true') return;
    const r=global.getAtlasProject?global.getAtlasProject(pid):(global.D||[]).find(x=>x.pid===pid);
    if(!r){el.textContent='Project not found.';return;}
    el.innerHTML='<p class="prot-hint" role="status">Loading identifiers...</p>';
    let hit;
    try {hit=await loadProjectProteins(r);} catch(e) {el.textContent='Could not load identifiers. Close and reopen this panel to retry.';return;}
    renderProjectIdentifiers(el,hit);
    el.dataset.loaded='true';
  }

  function organProteinKeys(organ){
    const od=organData(organ);
    const keys=new Map();
    (od?.proteins||[]).forEach(item=>{
      const k=compareKey(item);
      if(k) keys.set(k,toEntry(item));
    });
    return keys;
  }

  async function runProteinCompare(){
    try {await initProteome();} catch(e){const out=document.getElementById('cmpProtOut');if(out) out.textContent='Protein index unavailable. Please retry.';return;}
    const a=document.getElementById('cmpA')?.value;
    const b=document.getElementById('cmpB')?.value;
    const out=document.getElementById('cmpProtOut');
    if(!a||!b||!out||a===b) return;
    const t=global.t||((k)=>k);
    if(!anatomyIndexCompatible()){out.textContent=global.L?global.L('Индекс не соответствует текущим категориям. Сравнение недоступно.','The index does not match the current categories. Comparison is unavailable.'):'Category index unavailable.';return;}
    if(!PROTEOME){out.innerHTML=`<p class="prot-hint">${t('indexLoading')}</p>`;return;}
    const ka=organProteinKeys(a),kb=organProteinKeys(b);
    const shared=[],onlyA=[],onlyB=[];
    ka.forEach((p,k)=>{if(kb.has(k)) shared.push(p);else onlyA.push(p);});
    kb.forEach((p,k)=>{if(!ka.has(k)) onlyB.push(p);});
    shared.sort((x,y)=>x.display.localeCompare(y.display));
    onlyA.sort((x,y)=>x.display.localeCompare(y.display));
    onlyB.sort((x,y)=>x.display.localeCompare(y.display));
    const list=(title,arr)=>`<div class="compare-col"><h5>${escHtml(title)} (${arr.length})</h5>
      <div class="prot-list compact">${arr.slice(0,60).map(proteinRowHtml).join('')||'—'}</div></div>`;
    out.innerHTML=`<div class="prot-compare-stats">
      <span class="meta-pill">${t('shared')}: <strong>${shared.length}</strong> (${t('compareBy')})</span>
      <span class="meta-pill">${a.replace(/_/g,' ')}: <strong>${ka.size}</strong></span>
      <span class="meta-pill">${b.replace(/_/g,' ')}: <strong>${kb.size}</strong></span>
    </div>
    <div class="compare-grid">${list(t('shared'),shared)}${list(a.replace(/_/g,' '),onlyA)}${list(b.replace(/_/g,' '),onlyB)}</div>`;
  }

  function renderVennCompare(a,b){
    if(!anatomyIndexCompatible()) return '<p class="prot-hint">'+(global.L?global.L('Индекс не соответствует текущим категориям. Сравнение недоступно.','The index does not match the current categories. Comparison is unavailable.'):'Category index unavailable.')+'</p>';
    const aa=organProteinKeys(a),bb=organProteinKeys(b);
    const shared=[...aa.keys()].filter(k=>bb.has(k)).length;
    const label=global.organDisplayName||((k)=>k.replace(/_/g,' '));
    const t=global.t||((k)=>k);
    return '<div class="prot-hint">'+escHtml(t('wholeOrganIndex'))+'</div><div class="mstats">'+
      '<div class="ms"><div class="v">'+(aa.size-shared)+'</div><div class="l">'+escHtml(label(a))+' '+escHtml(global.L?global.L('только','only'):'only')+'</div></div>'+
      '<div class="ms"><div class="v">'+shared+'</div><div class="l">'+escHtml(t('shared'))+'</div></div>'+
      '<div class="ms"><div class="v">'+(bb.size-shared)+'</div><div class="l">'+escHtml(label(b))+' '+escHtml(global.L?global.L('только','only'):'only')+'</div></div></div>';
  }
  function proteinCompareBar(){
    const t=global.t||((k)=>k);
    return `<div class="compare-bar prot-compare-bar">
      <button type="button" class="tbtn primary" onclick="runProteinCompare()">${t('compareProt')}</button>
    </div><div id="cmpProtOut"></div>`;
  }

  let indexPromise=null;
  async function fetchProteomeIndex(){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),60000);
    try {
    if(typeof DecompressionStream!=='undefined'){
      try {
        const packed=await fetch(PROTEOME_URL+'.gz',{cache:'no-store',signal:controller.signal});
        if(packed.ok&&packed.body){
          if((packed.headers.get('content-encoding')||'').includes('gzip')) return await packed.json();
          return await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).json();
        }
      } catch(e) {console.warn('Compressed protein index unavailable; trying JSON.',e);}
    }
    const response=await fetch(PROTEOME_URL,{cache:'no-store',signal:controller.signal});
    if(!response.ok) throw new Error('Protein index unavailable');
    return await response.json();
    } finally {clearTimeout(timer);}
  }
  function initProteome(){
    if(ready) return Promise.resolve();
    if(!indexPromise) indexPromise=fetchProteomeIndex().then(data=>{
      if(!data||!data.organs||!data.projects) throw new Error('Invalid protein index');
      PROTEOME=data;ready=true;
    }).catch(error=>{indexPromise=null;throw error;});
    return indexPromise;
  }
  async function loadCategoryProteinIndex(category){
    const status=document.getElementById('proteinIndexStatus');
    if(status) status.textContent=(global.t||((k)=>k))('loadingProt');
    try {await initProteome();if(global.sel&&status===document.getElementById('proteinIndexStatus')) global.sel(category);}
    catch(e){if(status) status.textContent=global.L?global.L('Не удалось загрузить белковый индекс. Повторите попытку.','Could not load the protein index. Please retry.'):'Protein index unavailable.';}
  }
  global.loadCategoryProteinIndex=loadCategoryProteinIndex;

  global.ProteinAtlas={
    parseProteinCount,parseResultFiles,initIdMap:()=>Promise.resolve(),ensureIndex:initProteome,loadProjectProteins,
    proteinBadgesHtml,organProteinsSummaryHtml,projectProteinBlock,proteinCompareBar,renderVennCompare
  };
  global.loadOrganProteins=showOrganProteins;
  global.showOrganProteins=showOrganProteins;
  global.toggleProjectProteins=toggleProjectProteins;
  global.runProteinCompare=runProteinCompare;

})(window);
