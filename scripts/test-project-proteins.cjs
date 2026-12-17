const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

class Element{
  constructor(){this.hidden=true;this.value='';this.dataset={};this.events={};this.attributes={};this.nodes={};}
  set innerHTML(value){this.html=value;this.nodes={};}
  get innerHTML(){return this.html||'';}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(event,fn){this.events[event]=fn;}
  querySelector(selector){return this.nodes[selector]??=new Element();}
}

async function main(){
  const elements=new Map();
  const requests=[];
  const fixtures=new Map();
  const failures=new Set();
  const project=pid=>({pid,proteins:'12345',proteinCount:12345,resultFile:pid+'_result.csv'});
  const context={AbortController,setTimeout,clearTimeout,console,
    document:{getElementById:id=>elements.get(id)},getAtlasProject:project,
    t:key=>({proteins:'UniProt base IDs'}[key]||key),
    fetch:async url=>{requests.push(url);const pid=decodeURIComponent(url.split('/').at(-1).split('.json')[0]);return {ok:!failures.has(pid),json:async()=>fixtures.get(pid)};}
  };
  context.window=context;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','proteins.js'),'utf8'),context);
  const api=context.ProteinAtlas;
  fixtures.set('TEST',{schema:2,source:{id_column:'Protein IDs',gene_column:'Gene UniProt'},project_id:'TEST',proteins:Array.from({length:205},(_,i)=>({u:i?'Q9NQ94':'P01023',g:i===204?'FIRST; LAST_GENE':i===203?'LAST_GENEL':i===202?'':i?'A1CF':'<missing & gene>'}))});
  const panel=new Element();panel.parentElement=new Element();elements.set('prot-TEST',panel);
  const card=api.projectProteinBlock(project('TEST'));
  assert(card.includes('UniProt IDs and gene names'));
  assert(!card.includes('Result Files')&&!card.includes('from catalog'));
  await context.toggleProjectProteins('TEST');
  assert.equal(requests.length,1);
  assert(requests[0].startsWith('data/project-proteins/TEST.json'));
  assert(!requests.some(url=>url.includes('organ-proteome')));
  assert(panel.innerHTML.includes('<th scope="col">UniProt ID</th>'));
  assert(panel.innerHTML.includes('<th scope="col">Gene name (UniProt)</th>'));
  assert(!panel.querySelector('tbody').innerHTML.includes('UniProt?'));
  assert(panel.querySelector('tbody').innerHTML.includes('&lt;missing &amp; gene&gt;'));
  assert.equal(panel.querySelector('[data-protein-count]').textContent,'1-100 of 205 entries');
  panel.querySelector('[data-protein-next]').events.click();
  assert.equal(panel.querySelector('[data-protein-count]').textContent,'101-200 of 205 entries');
  panel.querySelector('[data-protein-next]').events.click();
  assert(panel.querySelector('tbody').innerHTML.includes('LAST_GENE'));
  assert.equal(panel.querySelector('[data-protein-count]').textContent,'201-205 of 205 entries');
  const input=panel.querySelector('[data-protein-search]');input.value='last_gene';input.events.input();
  assert.equal(panel.querySelector('[data-protein-count]').textContent,'1-2 of 2 entries');
  assert(panel.querySelector('tbody').innerHTML.indexOf('FIRST; LAST_GENE')<panel.querySelector('tbody').innerHTML.indexOf('LAST_GENEL'));
  input.value='  p01023 ';input.events.input();
  assert.equal(panel.querySelector('[data-protein-count]').textContent,'1-1 of 1 entries');
  input.value='absent';input.events.input();assert.equal(panel.querySelector('[data-protein-count]').textContent,'0 entries');
  await context.toggleProjectProteins('TEST');assert(panel.hidden);
  await context.toggleProjectProteins('TEST');assert(!panel.hidden);assert.equal(requests.length,1);
  fixtures.set('RETRY',{schema:2,source:{id_column:'Protein IDs',gene_column:'Gene UniProt'},project_id:'RETRY',proteins:[]});failures.add('RETRY');
  await assert.rejects(()=>api.loadProjectProteins(project('RETRY')));
  failures.delete('RETRY');assert.equal((await api.loadProjectProteins(project('RETRY'))).status,'missing');
  fixtures.set('OLD',{schema:1,source:{gene_column:'Gene'},project_id:'OLD',proteins:[{u:'',g:'GENE'}]});
  await assert.rejects(()=>api.loadProjectProteins(project('OLD')));
  fixtures.set('BAD',{schema:2,source:{id_column:'Protein IDs',gene_column:'Gene UniProt'},project_id:'OTHER',proteins:[]});
  await assert.rejects(()=>api.loadProjectProteins(project('BAD')));
  await assert.rejects(()=>api.loadProjectProteins(project('../BAD')));
  console.log('Passed: paired columns, escaping, pagination, search, lazy project loading, cache, retry and response validation.');
  const dir=path.join(__dirname,'..','data','project-proteins');
  if(fs.existsSync(path.join(dir,'manifest.json'))){
    const crypto=require('node:crypto');
    const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
    for(const [pid,meta] of Object.entries(manifest.projects)){
      const bytes=fs.readFileSync(path.join(dir,meta.file));
      assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),meta.sha256);
      const data=JSON.parse(bytes);
      assert.equal(data.source.gene_column,'Gene UniProt');
      assert.equal(data.source.id_column,'Protein IDs');
      assert.equal(meta.gene_only,0);
      assert.equal(data.project_id,pid);assert.equal(data.source.commit,manifest.source_commit);
      assert.equal(data.proteins.length,meta.entries);
      assert(data.proteins.every(p=>Object.keys(p).sort().join(',')==='g,u'&&typeof p.g==='string'&&typeof p.u==='string'));
      fixtures.set(pid,data);assert.equal((await api.loadProjectProteins(project(pid))).proteins.length,meta.entries);
    }
    console.log('Passed: all '+Object.keys(manifest.projects).length+' project files load and match the manifest.');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
