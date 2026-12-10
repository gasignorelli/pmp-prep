/* PMP Quest – tiny SVG chart renderer for graphic-based questions. window.PMPChart(g) returns markup. */
(function(){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const C=c=>({blue:"var(--r)",red:"var(--bad)",orange:"var(--p)",amber:"var(--b)",green:"var(--ok)",grey:"var(--mut)"}[c]||"var(--r)");
const tx=(x,y,s,o={})=>`<text x="${x}" y="${y}" text-anchor="${o.a||"middle"}" font-size="${o.s||11}" font-weight="${o.w||700}" fill="${o.c||"var(--ink)"}"${o.h?' stroke="var(--card)" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round"':""}>${esc(s)}</text>`;
const ln=(x1,y1,x2,y2,c="var(--line)",w=1,d="")=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"${d?` stroke-dasharray="${d}"`:""}/>`;
const legend=(it,x0)=>{let x=x0;return it.map(i=>{const r=`<rect x="${x}" y="7" width="12" height="5" rx="2" fill="${C(i.c)}"${i.d?' opacity=".6"':""}/>`+tx(x+16,14,i.n,{a:"start",s:10.5});x+=26+i.n.length*6;return r}).join("")};
function chart(g){
  if(g.type==="table"){
    return `<div class="ctable"><table><thead><tr>${g.head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${g.rows.map(r=>`<tr>${r.map((c,i)=>`<td${i?' class="num"':""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>${g.note?`<p class="cnote">${esc(g.note)}</p>`:""}</div>`;
  }
  if(g.type==="kpi"){
    const col=s=>({green:"var(--ok)",amber:"var(--b)",red:"var(--bad)"}[s]||"var(--mut)");
    return `<div class="ckpi">${g.title?`<p class="ctitle">${esc(g.title)}</p>`:""}<div class="kgrid">${g.tiles.map(k=>`<div class="ktile" style="border-left-color:${col(k.s)}"><span class="kn">${esc(k.n)}</span><strong class="kv">${esc(k.v)}</strong>${k.t?`<span class="kt">${esc(k.t)}</span>`:""}</div>`).join("")}</div>${g.note?`<p class="cnote">${esc(g.note)}</p>`:""}</div>`;
  }
  if(g.type==="board"){
    return `<div class="cboard">${g.cols.map(c=>{const over=c.wip&&c.count>c.wip;return `<div class="bcol${over?" over":""}"><div class="bh">${esc(c.n)}<span>${c.count}${c.wip?` / ${c.wip}`:""}</span></div>${Array.from({length:Math.min(c.count,7)}).map(()=>`<i></i>`).join("")}${c.count>7?`<em>+${c.count-7}</em>`:""}</div>`}).join("")}</div>${g.note?`<p class="cnote">${esc(g.note)}</p>`:""}`;
  }
  const t=g.type,W=400,H=g.h||250;let L=g.L||48,R=16,Tp=30,B=38,s="",defs="";
  if(t==="tornado"||t==="gantt")L=g.L||118;
  const pw=W-L-R,ph=H-Tp-B;
  if(["line","bar","pareto","cfd"].includes(t)){
    const n=g.x.length,ymin=g.ymin||0,ymax=g.ymax,yp=v=>Tp+ph-(v-ymin)/(ymax-ymin)*ph;
    const band=pw/n,xp=(t==="line"||t==="cfd")?(i=>L+(n>1?i*pw/(n-1):pw/2)):(i=>L+band*(i+.5));
    (g.yt||[]).forEach(v=>{s+=ln(L,yp(v),W-R,yp(v))+tx(L-6,yp(v)+4,String(v),{a:"end",s:10,c:"var(--mut)",w:600})});
    if(t==="cfd"){let base=g.x.map(()=>0);g.series.forEach(se=>{const top=se.v.map((v,i)=>base[i]+v);const pts=top.map((v,i)=>`${xp(i)},${yp(v)}`).concat(base.map((v,i)=>`${xp(i)},${yp(v)}`).reverse()).join(" ");base=top;s+=`<polygon points="${pts}" fill="${C(se.c)}" opacity=".8"/>`})}
    if(t==="bar"||t==="pareto"){g.v.forEach((v,i)=>{const bw=Math.min(band*.62,48),x=xp(i)-bw/2;s+=`<rect x="${x}" y="${yp(v)}" width="${bw}" height="${Math.max(0,Tp+ph-yp(v))}" rx="3" fill="${C((g.vc&&g.vc[i])||g.c)}"/>`+tx(xp(i),yp(v)-5,String(v)+(g.u||""),{s:10.5})})}
    if(t==="pareto"){const tot=g.v.reduce((a,b)=>a+b,0);let cum=0;const pts=g.v.map((v,i)=>{cum+=v;return [xp(i),Tp+ph-cum/tot*ph,Math.round(cum/tot*100)]});s+=`<polyline points="${pts.map(p=>p[0]+","+p[1]).join(" ")}" fill="none" stroke="var(--p)" stroke-width="2"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="var(--p)"/>`+tx(p[0]+5,p[1]-6,p[2]+"%",{s:9.5,c:"var(--p)",a:"start",h:1})).join("");s+=legend([{n:"Count",c:g.c||"blue"},{n:"Cumulative %",c:"orange"}],L)}
    s+=ln(L,Tp+ph,W-R,Tp+ph,"var(--mut)",1.2);
    const step=g.xs||Math.ceil(n/10);
    g.x.forEach((v,i)=>{if(i%step===0||i===n-1)s+=tx(xp(i),Tp+ph+15,String(v),{s:10,c:"var(--mut)",w:600})});
    if(g.xl)s+=tx(L+pw/2,H-5,g.xl,{s:10.5,c:"var(--mut)"});
    if(g.yl)s+=`<text transform="translate(11 ${Tp+ph/2}) rotate(-90)" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--mut)">${esc(g.yl)}</text>`;
    (g.vl||[]).forEach(m=>{const x=xp(m.i),end=x>W-120;s+=ln(x,Tp,x,Tp+ph,C(m.c||"grey"),1.5,"4 3")+tx(end?x-4:x+4,Tp+10,m.n,{a:end?"end":"start",s:10,c:C(m.c||"grey"),h:1})});
    (g.hl||[]).forEach(h=>{s+=ln(L,yp(h.v),W-R,yp(h.v),C(h.c),1.5,"5 4")+tx(W-R-2,yp(h.v)-4,h.n,{a:"end",s:10,c:C(h.c),h:1})});
    if(t==="line")g.series.forEach(se=>{let d="",pen=false;se.v.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?"L":"M")+xp(i).toFixed(1)+" "+yp(v).toFixed(1)+" ";pen=true});s+=`<path d="${d}" fill="none" stroke="${C(se.c)}" stroke-width="2.4" stroke-linejoin="round"${se.d?' stroke-dasharray="6 4"':""}/>`;if(se.dots)se.v.forEach((v,i)=>{if(v!=null)s+=`<circle cx="${xp(i)}" cy="${yp(v)}" r="3" fill="${C(se.c)}"/>`})});
    if((t==="line"||t==="cfd")&&g.series.length>1)s+=legend(g.series,L);
  } else if(t==="grid"){
    const xp=v=>L+v/10*pw,yp=v=>Tp+ph-v/10*ph;
    s+=`<rect x="${L}" y="${Tp}" width="${pw}" height="${ph}" fill="none" stroke="var(--mut)"/>`+ln(L+pw/2,Tp,L+pw/2,Tp+ph,"var(--mut)",1,"4 3")+ln(L,Tp+ph/2,W-R,Tp+ph/2,"var(--mut)",1,"4 3");
    (g.q||[]).forEach((q,i)=>{const r=i%2,x=r?W-R-6:L+6,y=i<2?Tp+14:Tp+ph-7;s+=tx(x,y,q,{a:r?"end":"start",s:9.5,c:"var(--mut)",w:700})});
    g.pts.forEach(p=>{s+=`<circle cx="${xp(p.x)}" cy="${yp(p.y)}" r="7" fill="${C(p.c||"blue")}"/>`+tx(xp(p.x),yp(p.y)+3.5,p.k,{s:9,c:"#fff",w:800})+(p.x>6?tx(xp(p.x)-10,yp(p.y)+4,p.n,{a:"end",s:10.5,h:1}):tx(xp(p.x)+10,yp(p.y)+4,p.n,{a:"start",s:10.5,h:1}))});
    s+=tx(L+pw/2,H-8,g.xl||"Interest →",{s:10.5,c:"var(--mut)"})+`<text transform="translate(14 ${Tp+ph/2}) rotate(-90)" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--mut)">${esc(g.yl||"Power →")}</text>`;
  } else if(t==="heat"){
    const cw=pw/5,ch=ph/5,lv=["Very low","Low","Med","High","Very high"];
    for(let p=1;p<=5;p++)for(let i=1;i<=5;i++){const sc=p*i,col=sc>=15?"var(--bad)":sc>=8?"var(--b)":"var(--ok)";s+=`<rect x="${L+(i-1)*cw}" y="${Tp+(5-p)*ch}" width="${cw-2}" height="${ch-2}" rx="3" fill="${col}" opacity=".28"/>`}
    const cnt={};g.items.forEach(it=>{const k=it.p+"-"+it.i;const n=cnt[k]=(cnt[k]||0)+1;const x=L+(it.i-.5)*cw+(n-1)*22-((g.items.filter(z=>z.p===it.p&&z.i===it.i).length-1)*11),y=Tp+(5-it.p+.5)*ch+4;s+=tx(x,y,it.n,{s:12,w:800})});
    lv.forEach((v,i)=>{s+=tx(L+(i+.5)*cw,Tp+ph+14,v,{s:9.5,c:"var(--mut)",w:600})+tx(L-5,Tp+(4-i+.5)*ch+4,v,{a:"end",s:9.5,c:"var(--mut)",w:600})});
    s+=tx(L+pw/2,H-5,"Impact →",{s:10.5,c:"var(--mut)"})+tx(4,Tp-10,"Probability ↑",{a:"start",s:10.5,c:"var(--mut)"});
  } else if(t==="net"){
    defs=`<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mut)"/></marker></defs>`;
    const N={};g.nodes.forEach(n=>N[n.id]=n);const bw=62,bh=32;
    g.edges.forEach(([a,b])=>{const A=N[a],Bn=N[b];const x1=A.x+bw/2,y1=A.y,x2=Bn.x-bw/2,y2=Bn.y;s+=`<path d="M${x1} ${y1} C${(x1+x2)/2} ${y1} ${(x1+x2)/2} ${y2} ${x2-2} ${y2}" fill="none" stroke="var(--mut)" stroke-width="1.6" marker-end="url(#ar)"/>`});
    g.nodes.forEach(n=>{s+=`<rect x="${n.x-bw/2}" y="${n.y-bh/2}" width="${bw}" height="${bh}" rx="8" fill="var(--bg)" stroke="${n.hi?"var(--p)":"var(--r)"}" stroke-width="2"/>`+tx(n.x,n.y+4,n.l||n.id,{s:11})});
    if(g.note)s+=tx(W/2,H-6,g.note,{s:10,c:"var(--mut)"});
  } else if(t==="tornado"){
    const rh=ph/g.items.length,mid=L+pw/2,sc=(pw/2-34)/g.max;
    s+=ln(mid,Tp-4,mid,Tp+ph,"var(--mut)",1.2);
    g.items.forEach((it,i)=>{const y=Tp+i*rh+rh*.18,h=rh*.64;s+=`<rect x="${mid-it.lo*sc}" y="${y}" width="${it.lo*sc}" height="${h}" rx="3" fill="var(--ok)"/><rect x="${mid}" y="${y}" width="${it.hi*sc}" height="${h}" rx="3" fill="var(--bad)"/>`+tx(L-6,y+h/2+4,it.n,{a:"end",s:10.5})+tx(mid-it.lo*sc-4,y+h/2+4,"−"+it.lo+(g.u||""),{a:"end",s:9.5,c:"var(--mut)"})+tx(mid+it.hi*sc+4,y+h/2+4,"+"+it.hi+(g.u||""),{a:"start",s:9.5,c:"var(--mut)"})});
    s+=tx(mid,H-8,g.xl||"Effect on project cost",{s:10.5,c:"var(--mut)"});
  } else if(t==="gantt"){
    const rh=ph/g.rows.length,dx=pw/g.days;
    for(let d=0;d<=g.days;d+=g.tick||5){s+=ln(L+d*dx,Tp,L+d*dx,Tp+ph)+tx(L+d*dx,Tp+ph+14,String(d),{s:10,c:"var(--mut)",w:600})}
    g.rows.forEach((r,i)=>{const y=Tp+i*rh+rh*.2,h=rh*.6;s+=`<rect x="${L+r.s*dx}" y="${y}" width="${r.d*dx}" height="${h}" rx="3" fill="${C(r.c||"blue")}" opacity=".3"/>`;if(r.p)s+=`<rect x="${L+r.s*dx}" y="${y}" width="${r.d*dx*r.p}" height="${h}" rx="3" fill="${C(r.c||"blue")}"/>`;s+=tx(L-6,y+h/2+4,r.n,{a:"end",s:10.5});if(r.lab)s+=tx(L+(r.s+r.d)*dx+4,y+h/2+4,r.lab,{a:"start",s:9.5,c:"var(--mut)"})});
    if(g.today!=null){const x=L+g.today*dx;s+=ln(x,Tp-6,x,Tp+ph,"var(--bad)",1.8,"4 3")+tx(x,Tp-10,"Today",{s:10,c:"var(--bad)"})}
    s+=tx(L+pw/2,H-4,g.xl||"Working days",{s:10.5,c:"var(--mut)"});
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.alt||"Chart")}">${defs}${s}</svg>`;
}
window.PMPChart=chart;
})();
