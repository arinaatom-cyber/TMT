/* Project identifier pairs from GitHub Result CSV; category coverage uses a separate index. */
(function(global){
  const PROTEOME_URL='data/organ-proteome.json';
  const PROJECT_PROTEINS_URL='data/project-proteins/';
  const PROJECT_PROTEINS_VERSION='20261217-uniprot';
  const projectRequests=new Map();
  const MAX_LIST=100;

  let PROTEOME=null;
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

  function escHtml(s){
    return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function anatomyIndexCompatible(){
    return !!global.ProjectAnatomySHA && PROTEOME?.anatomy_sha256===global.ProjectAnatomySHA && PROTEOME?.scope==='complete_project_matrices';
  }
  function organData(organ){
    if(!anatomyIndexCompatible()) return null;
    return PROTEOME?.organs?.[organ]||null;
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
          if(data.schema!==2||data.source?.gene_column!=='Gene UniProt'||data.source?.id_column!=='Protein IDs'||data.project_id!==pid||!Array.isArray(data.proteins)||!data.proteins.every(p=>typeof p.u==='string'&&typeof p.g==='string'&&p.u)) throw new Error('Invalid project identifiers');
          return {status:data.proteins.length?'ok':'missing',proteins:data.proteins,source:data.source};
        }finally{clearTimeout(timer);}
      })().catch(error=>{projectRequests.delete(pid);throw error;});
      projectRequests.set(pid,request);
    }
    return projectRequests.get(pid);
  }

  function organProteinsSummaryHtml(organ){
    const od=organData(organ);
    const t=global.t||((k)=>k);
    if(PROTEOME&&!od) return '<p class="prot-hint">Protein coverage is unavailable for this category.</p>';
    return `<div class="ccard protein-summary">
      <h4 class="sec-h">Protein coverage</h4>
      <p class="prot-hint">${escHtml(t('wholeOrganIndex'))}</p>
      <p class="prot-hint" data-coverage-count>${od?coverageCount(od):''}</p>
      <button type="button" class="tbtn" aria-expanded="false" aria-controls="organProtList"
        data-category="${escHtml(organ)}" onclick="loadCategoryProteinIndex(this)">${od?'UniProt IDs and gene names':'Load protein coverage'}</button>
      <div id="organProtList" class="prot-panel" hidden></div>
    </div>`;
  }

  function coverageCount(od){
    return `${od.unique.toLocaleString()} distinct UniProt base IDs in ${od.projects} ${od.projects===1?'project':'projects'}`;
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
    const singleId=/^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})(?:-[0-9]+)?$/.test(p.u);
    const accession=p.u?(singleId?`<a href="${uniprotLink(p.u)}" target="_blank" rel="noopener">${escHtml(p.u)}</a>`:escHtml(p.u)):missing;
    return `<tr><td>${accession}</td><td>${p.g?escHtml(p.g):missing}</td></tr>`;
  }

  function renderIdentifiers(el,proteins,hint){
    el.innerHTML=`<p class="prot-hint">${escHtml(hint)}</p>
      <label class="identifier-search">Search UniProt ID or gene name<input type="search" data-protein-search autocomplete="off" placeholder="UniProt ID or gene name"></label>
      <div class="identifier-table-wrap"><table class="identifier-table"><thead><tr><th scope="col">UniProt ID</th><th scope="col">Gene name (UniProt)</th></tr></thead><tbody></tbody></table></div>
      <div class="identifier-pages"><button type="button" class="tbtn" data-protein-prev>Previous</button><span role="status" aria-live="polite" data-protein-count></span><button type="button" class="tbtn" data-protein-next>Next</button></div>`;
    const input=el.querySelector('[data-protein-search]');
    const body=el.querySelector('tbody');
    const count=el.querySelector('[data-protein-count]');
    const prev=el.querySelector('[data-protein-prev]');
    const next=el.querySelector('[data-protein-next]');
    let page=0,rows=proteins;
    function render(){
      const pages=Math.max(1,Math.ceil(rows.length/MAX_LIST));
      page=Math.min(page,pages-1);
      const start=page*MAX_LIST,end=Math.min(start+MAX_LIST,rows.length);
      body.innerHTML=rows.length?rows.slice(start,end).map(projectIdentifierRow).join(''):'<tr><td colspan="2">No matching identifiers</td></tr>';
      count.textContent=rows.length?`${start+1}-${end} of ${rows.length.toLocaleString()} entries`:'0 entries';
      el.querySelector('.identifier-table-wrap').scrollTop=0;
      prev.disabled=page===0;next.disabled=page>=pages-1;
    }
    input.addEventListener('input',()=>{
      const q=input.value.trim().toUpperCase();
      rows=proteins;
      if(q){
        const exact=[],partial=[];
        for(const row of proteins){
          const id=row.u.toUpperCase(),genes=row.g.toUpperCase();
          if(id===q||genes===q||genes.split(';').some(name=>name.trim()===q)) exact.push(row);
          else if(id.includes(q)||genes.includes(q)) partial.push(row);
        }
        rows=exact.concat(partial);
      }
      page=0;
      render();
    });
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
    renderIdentifiers(el,hit.proteins,'Gene names are from the Gene UniProt column of the project Result table.');
    el.dataset.loaded='true';
  }

  function organProteinKeys(organ){
    return new Set(organData(organ).proteins.map(p=>p.u));
  }

  function renderVennCompare(a,b){
    if(!organData(a)||!organData(b)) return '<p class="prot-hint">'+(global.L?global.L('Индекс не соответствует текущим категориям. Сравнение недоступно.','The index does not match the current categories. Comparison is unavailable.'):'Category index unavailable.')+'</p>';
    const aa=organProteinKeys(a),bb=organProteinKeys(b);
    const shared=[...aa.keys()].filter(k=>bb.has(k)).length;
    const label=global.organDisplayName||((k)=>k.replace(/_/g,' '));
    const t=global.t||((k)=>k);
    return '<div class="prot-hint">'+escHtml(t('wholeOrganIndex'))+'</div><div class="mstats">'+
      '<div class="ms"><div class="v">'+(aa.size-shared)+'</div><div class="l">'+escHtml(label(a))+' '+escHtml(global.L?global.L('только','only'):'only')+'</div></div>'+
      '<div class="ms"><div class="v">'+shared+'</div><div class="l">'+escHtml(t('shared'))+'</div></div>'+
      '<div class="ms"><div class="v">'+(bb.size-shared)+'</div><div class="l">'+escHtml(label(b))+' '+escHtml(global.L?global.L('только','only'):'only')+'</div></div></div>';
  }
  let indexPromise=null;
  async function fetchProteomeIndex(){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),60000);
    try {
    if(typeof DecompressionStream!=='undefined'){
      try {
        const packed=await fetch(PROTEOME_URL+'.gz?v='+PROJECT_PROTEINS_VERSION,{cache:'no-store',signal:controller.signal});
        if(packed.ok&&packed.body){
          if((packed.headers.get('content-encoding')||'').includes('gzip')) return await packed.json();
          return await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).json();
        }
      } catch(e) {console.warn('Compressed protein index unavailable; trying JSON.',e);}
    }
    const response=await fetch(PROTEOME_URL+'?v='+PROJECT_PROTEINS_VERSION,{cache:'no-store',signal:controller.signal});
    if(!response.ok) throw new Error('Protein index unavailable');
    return await response.json();
    } finally {clearTimeout(timer);}
  }
  function initProteome(){
    if(ready) return Promise.resolve();
    if(!indexPromise) indexPromise=fetchProteomeIndex().then(data=>{
      if(data?.v!==2||data.gene_column!=='Gene UniProt'||!data.organs||!data.projects) throw new Error('Invalid protein index');
      PROTEOME=data;ready=true;
    }).catch(error=>{indexPromise=null;throw error;});
    return indexPromise;
  }
  async function loadCategoryProteinIndex(button){
    const panel=button.parentElement.querySelector('#organProtList');
    panel.hidden=!panel.hidden;
    button.setAttribute('aria-expanded',String(!panel.hidden));
    if(panel.hidden||panel.dataset.loaded) return;
    button.disabled=true;
    panel.textContent='Loading identifiers...';
    try{
      await initProteome();
      const od=organData(button.dataset.category);
      if(!od) throw new Error('Incompatible protein index');
      button.parentElement.querySelector('[data-coverage-count]').textContent=coverageCount(od);
      button.textContent='UniProt IDs and gene names';
      renderIdentifiers(panel,od.proteins,'Isoforms share one base ID. Gene names come from Gene UniProt in the associated projects.');
      panel.dataset.loaded='true';
    }catch(e){
      panel.textContent='Could not load protein coverage. Close and reopen this panel to retry.';
    }finally{button.disabled=false;}
  }
  global.loadCategoryProteinIndex=loadCategoryProteinIndex;

  global.ProteinAtlas={
    parseProteinCount,parseResultFiles,ensureIndex:initProteome,loadProjectProteins,
    proteinBadgesHtml,organProteinsSummaryHtml,projectProteinBlock,renderVennCompare
  };
  global.toggleProjectProteins=toggleProjectProteins;

})(window);
