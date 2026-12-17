/* js/sidenav.js — behaviour only (markup lives in each page, copied from _menu.html by scripts/build_menu.py) */
(function(){const B=document.body,P=location.pathname.split('/').pop()||'index.html',pub=/^(index|hospitals)\.html$/.test(P);
if(!pub||/[?&]admin/.test(location.search)||localStorage.getItem('ipf_sheet_cfg'))B.classList.add('sn');
if(localStorage.getItem('ipf_sn_c')==='1')B.classList.add('sn-c');
document.querySelectorAll('#snav .sn-i[data-p]').forEach(a=>{if(a.dataset.p.split(' ').includes(P))a.classList.add('on')});
const G=JSON.parse(localStorage.getItem('ipf_sn_g')||'{}');document.querySelectorAll('#snav .sn-g').forEach(g=>{const on=g.querySelector('.sn-i.on');if(G[g.dataset.g]===0&&!on)g.classList.add('cl')});
window.snG=b=>{const g=b.parentNode;g.classList.toggle('cl');G[g.dataset.g]=g.classList.contains('cl')?0:1;localStorage.setItem('ipf_sn_g',JSON.stringify(G))};
window.snCol=()=>{B.classList.toggle('sn-c');localStorage.setItem('ipf_sn_c',B.classList.contains('sn-c')?1:0)};
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function SG(k,l,def,h){const o=G[k]!==undefined?G[k]:def,on=/class="sn-i on"/.test(h)||/sn-i on/.test(h);return `<div class="sn-sg${o||on?'':' cl'}" data-k="${E(k)}"><button class="sn-t" onclick="snSG(this)">${E(l)}<i>▾</i></button><div class="sn-sl">${h}</div></div>`}
window.snSG=b=>{const g=b.parentNode;g.classList.toggle('cl');G[g.dataset.k]=g.classList.contains('cl')?0:1;localStorage.setItem('ipf_sn_g',JSON.stringify(G))};
function fill(){const f=document.getElementById('snFav'),pl=document.getElementById('snPlans');
 if(f){const R=f.dataset.r,F=JSON.parse(localStorage.getItem('ipf_fav')||'[]'),L=JSON.parse(localStorage.getItem('ipf_customers_v1')||'[]'),id=new URLSearchParams(location.search).get('id');
  const X=F.map(i=>L.find(c=>c.id===i)).filter(Boolean);f.innerHTML=X.length?SG('fav','★ ปักหมุด',1,X.map(c=>`<a class="sn-i${P==='customer.html'&&id===c.id?' on':''}" href="${R}customer.html?id=${encodeURIComponent(c.id)}">${E(c.icon||'👤')} <span>${E(c.name||'-')}</span></a>`).join('')):''}
 const CU=typeof CUSTOMERS!=='undefined'?CUSTOMERS:null,CT=typeof CATS!=='undefined'?CATS:{};if(pl&&!CU)pl.closest('.sn-g').style.display='none';if(pl&&CU){const R=pl.dataset.r,C=CT,by={};Object.entries(CU).forEach(([k,p])=>{if(p.url)(by[p.cat]=by[p.cat]||[]).push([k,p])});
  pl.innerHTML=Object.keys(by).map(c=>SG('pl:'+c,C[c]||c,0,by[c].sort((a,b)=>(a[1].age||0)-(b[1].age||0)).map(([k,p])=>`<a class="sn-i" data-pv="1" title="คลิก = ดูด้านขวา · Ctrl/คลิกกลาง = แท็บใหม่" href="${R}${E(p.url)}?id=${encodeURIComponent(k)}">${E(p.icon||'')} <span>${E(p.lbl||k)}</span></a>`).join(''))).join('')}}
fill();window.addEventListener('load',fill);window.addEventListener('storage',fill);window.snFill=fill;
document.addEventListener('click',e=>{if(B.classList.contains('sn-open')&&!e.target.closest('#snav,#snBtn'))B.classList.remove('sn-open')})
/* in-panel navigation (Dec 17 2026): menu links load in the right panel, the menu never reloads.
   The page shown inside the panel hides its own menu and reports its page/tab to the parent via postMessage (works on file:// too). */
(function(){const IN=window.self!==window.top;
 if(IN){B.classList.remove('sn','sn-c','sn-open');const v=document.getElementById('snView');if(v)v.remove();
  const tell=()=>{const t=(document.querySelector('.tabs .tb.on')||{}).dataset;parent.postMessage({ipf:'at',p:P,href:location.href,tab:t&&t.t,title:document.title},'*')};
  window.addEventListener('message',e=>{const d=e.data||{};if(d.ipf==='tab'){const b=document.querySelector('.tabs .tb[data-t="'+d.tab+'"]');if(b){b.click();tell()}}});
  document.addEventListener('click',e=>{if(e.target.closest('.tabs .tb'))setTimeout(tell,0)});window.addEventListener('load',tell);tell();return}
 const V=document.getElementById('snView');if(!V)return;const F=V.querySelector('iframe'),T=V.querySelector('.sv-t'),O=V.querySelector('.sv-o'),ct=document.getElementById('snCust');
 let cur={p:P};const pn=u=>{try{return new URL(u,location.href).pathname.split('/').pop()}catch(x){return ''}};
 const mark=()=>{const op=!V.hidden,p=op?cur.p:P,q=op?((cur.href||cur.url||'').split('?')[1]||'').split('#')[0]:location.search.slice(1),id=new URLSearchParams(q).get('id');
  document.querySelectorAll('#snav .sn-i.on').forEach(x=>x.classList.remove('on'));
  document.querySelectorAll('#snav .sn-i[data-p]').forEach(x=>{if(x.dataset.p.split(' ').includes(p))x.classList.add('on')});
  if(p==='customer.html'&&id)document.querySelectorAll('#snFav a.sn-i').forEach(x=>{if(new URL(x.href).searchParams.get('id')===id)x.classList.add('on')});
  if(op&&cur.pv)document.querySelectorAll('#snav a[data-pv]').forEach(x=>{if(x.href===cur.url)x.classList.add('on')});
  if(ct){ct.style.display=p==='customer.html'?'':'none';const tb=op?cur.tab:((document.querySelector('.tabs .tb.on')||{}).dataset||{}).t;ct.querySelectorAll('.sn-i').forEach(x=>x.classList.toggle('on',x.dataset.t===tb))}};
 const open=(url,pv,label,rel)=>{cur={url,pv,p:pn(url)};F.src=url;V.hidden=false;V.classList.toggle('pv',!!pv);T.textContent=label||'';O.href=url;
  history.replaceState(null,'',location.pathname+location.search+'#v='+encodeURIComponent(rel||url));mark();B.classList.remove('sn-open')};
 const close=()=>{V.hidden=true;F.src='about:blank';history.replaceState(null,'',location.pathname+location.search);cur={p:P};mark()};
 document.addEventListener('click',e=>{const a=e.target.closest('#snav a[href]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button||a.target==='_blank')return;
  const h=a.getAttribute('href');if(!h||h==='#'||a.closest('#snCust'))return;e.preventDefault();
  const u=new URL(a.href);if(!a.dataset.pv&&pn(a.href)===P&&u.search===location.search){close();return}open(a.href,!!a.dataset.pv,a.textContent.trim(),h)});
 if(ct)ct.querySelectorAll('.sn-i').forEach(a=>a.onclick=e=>{e.preventDefault();if(!V.hidden)F.contentWindow.postMessage({ipf:'tab',tab:a.dataset.t},'*');else{const b=document.querySelector('.tabs .tb[data-t="'+a.dataset.t+'"]');if(b)b.click();mark()}B.classList.remove('sn-open')});
 window.addEventListener('message',e=>{const d=e.data||{};if(d.ipf==='at'&&e.source===F.contentWindow){Object.assign(cur,{p:d.p,href:d.href,tab:d.tab});mark()}});
 document.addEventListener('click',e=>{if(e.target.closest('.tabs .tb'))setTimeout(mark,0)});
 V.querySelector('.sv-x').onclick=close;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!V.hidden&&cur.pv)close()});
 window.addEventListener('load',()=>setTimeout(mark,0));window.addEventListener('storage',()=>setTimeout(mark,0));
 const hv=location.hash.match(/^#v=(.+)/);if(hv){const u=decodeURIComponent(hv[1]);open(u,/(^|\/)plans\//.test(u),'',u)}else mark()})();
})();
