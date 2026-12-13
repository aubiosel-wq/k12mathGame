// Interactive manipulatives for the Mathlands lesson player.
(() => {
  'use strict';

  const colors = {ink: '#254638', green: '#53785c', leaf: '#83a478', pale: '#dce6cd', gold: '#ba894d', light: '#fbf6df', line: '#acb797'};
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const array = (count, fn) => Array.from({length: count}, (_, i) => fn(i)).join('');
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
  const compact = n => Number(n.toFixed(3));
  const rad = degrees => degrees * Math.PI / 180;
  const path = (d, stroke = colors.ink, width = 2, fill = 'none', attrs = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${attrs}/>`;
  const rect = (x,y,w,h,fill,stroke='none',r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const circle = (x,y,r,fill,stroke='none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const label = (x,y,text,size=14,color=colors.ink) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="${color}" font-size="${size}" font-family="system-ui,sans-serif" font-weight="600">${escape(text)}</text>`;
  const plural = (n, one, many=one+'s') => `${n} ${n === 1 ? one : many}`;
  const reducedMotion = () => document.body.classList.contains('reduce-motion') || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const illustration = (content, name) => `<svg class="mlm-svg" viewBox="0 0 360 176" role="img" aria-label="${escape(name)}">${content}</svg>`;

  function installStyles() {
    if (document.getElementById('mathlands-model-style')) return;
    const style = document.createElement('style');
    style.id = 'mathlands-model-style';
    style.textContent = `
      .mlm{width:100%;color:#254638;text-align:left;line-height:1.45}
      .mlm *{box-sizing:border-box}
      .mlm-caption{margin:0 0 .8rem;font-size:1rem;font-weight:580}
      .mlm-stage{border:1px solid #cdd5bb;border-radius:12px;padding:.5rem .75rem .75rem;overflow:hidden;
        background-color:#eef2e2;background-image:radial-gradient(#a6b39555 .75px,transparent .95px);background-size:12px 12px}
      .mlm-art{min-width:0}.mlm-svg{display:block;height:clamp(150px,25vh,220px);width:100%;overflow:visible;max-width:580px;margin:0 auto}
      .mlm-result,.mlm-note,.mlm-cue{text-align:center;margin:0}
      .mlm-result{font-family:var(--serif,Georgia,serif);font-size:clamp(1.3rem,2.4vw,1.8rem);line-height:1.24;font-weight:650;color:#264333;overflow-wrap:anywhere}
      .mlm-note,.mlm-cue{font-size:.86rem;color:#465b46;margin-top:.35rem}
      .mlm-controls{margin-top:1rem;display:grid;gap:.6rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}
      .mlm-control{display:grid;gap:.3rem;min-width:0}
      .mlm-control>span{display:flex;justify-content:space-between;gap:.4rem;font-size:.88rem;font-weight:620}
      .mlm-control output{font-variant-numeric:tabular-nums;color:#456146}
      .mlm-control input[type=range]{display:block;width:100%;height:24px;accent-color:#3c634a;cursor:pointer;margin:0}
      .mlm-crate{display:grid;gap:8px;max-width:620px;margin:auto;line-height:1.25;text-align:center;
        scroll-margin-block:4.5rem .75rem;container-type:inline-size;font-variant-numeric:tabular-nums}
      .mlm-crate button,.mlm-crate input{font:inherit;font-weight:700;color:inherit;min-height:44px;
        border:1px solid #869e82;background:#fffef8;border-radius:9px;padding:4px;scroll-margin-block:5rem}
      .mlm-crate button{min-width:44px}
      .mlm-crate :is(button,input):focus-visible{outline:3px solid #914811;outline-offset:1px;position:relative;z-index:1}
      .mlm-crate :is([aria-pressed=true],[aria-expanded=true]){box-shadow:inset 0 0 0 3px #28513b;background:#dfebd3}
      .mlm-crate .mlm-crate-action{background:#28513b;color:white;border-color:#28513b;font-size:1.15rem}
      .mlm-crate-head,.mlm-crate-chart,.mlm-crate-count,.mlm-crate-walk,.mlm-crate form:not([hidden]){
        display:grid;gap:6px;align-items:center}
      .mlm-crate-head{grid-template-columns:1fr 1.4fr auto;align-items:stretch}
      .mlm-crate-head button{padding-inline:9px;font-size:.95rem}
      .mlm-crate-head strong{font-size:1.1rem}
      .mlm-crate form{padding:8px;border-radius:12px;background:#eef2e2;grid-template-columns:repeat(3,minmax(0,1fr))}
      .mlm-crate form label,.mlm-crate form [role=alert]{grid-column:1/-1;font-weight:bold}
      .mlm-crate form [role=alert]:empty{display:none}
      .mlm-crate form input{min-width:0;text-align:center;font-size:1.2rem}
      .mlm-crate-pad{display:grid;gap:6px;grid-template-columns:repeat(5,1fr);grid-column:1/-1}
      .mlm-crate-chart{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
      .mlm-crate-place{border-radius:10px;padding:6px 4px;background:#e4eedc;font-size:.94rem;font-weight:700}
      .mlm-crate-place:nth-child(2){background:#e0efee}
      .mlm-crate-place:last-child{background:#faedcf}
      .mlm-crate-place strong{display:block;font-size:1.6rem}
      .mlm-crate-units{display:flex;justify-content:center;align-content:center;align-items:center;flex-wrap:wrap;
        gap:3px;height:clamp(94px,28cqi,140px);margin:4px auto 0;background:#fffdf6;border-radius:6px}
      .mlm-crate-flat{display:grid;grid-template-columns:repeat(10,1fr);width:80%;max-width:112px;aspect-ratio:1;
        border:1px solid #275634;background:#9ac688}
      .mlm-crate-flat i{box-shadow:inset 1px 0 #436c43;background:linear-gradient(#527f56 1px,transparent 1px) 0 0/100% 10%}
      .mlm-crate-flat:not(:only-child){width:43%;max-width:62px}
      .mlm-crate-units:has(>.mlm-crate-flat:nth-child(5)) .mlm-crate-flat{width:28%;max-width:42px}
      .mlm-crate-place:nth-child(2) .mlm-crate-units{gap:2px;flex-wrap:nowrap}
      .mlm-crate-rod{display:grid;width:8%;max-width:11px;height:88%;grid-template-rows:repeat(10,1fr);
        background:#73bcb1;border:1px solid #205650;border-radius:2px}
      .mlm-crate-rod i+i{border-top:1px solid #285d52}
      .mlm-crate-rod i:nth-child(n+6){background:#a6d8ca}
      .mlm-crate-place:last-child .mlm-crate-units{display:grid;grid-template-columns:repeat(3,24%);justify-items:center}
      .mlm-crate-dot{width:90%;max-width:32px;aspect-ratio:1;border-radius:50%;background:#eda843;
        border:1.5px solid #784c20;box-shadow:inset 2px 3px #ffdc8b}
      .mlm-crate-sum,.mlm-crate-compare strong{font:700 1.45rem/1.2 var(--serif,Georgia,serif)}
      .mlm-crate-key,.mlm-crate-compare{font-size:.93rem}
      .mlm-crate-count{grid-template-columns:auto repeat(4,1fr)}
      .mlm-crate-walk{grid-template-columns:1fr 3fr 1fr;font-size:1.05rem}
      .mlm-crate-log{display:flex;align-items:center;gap:6px;text-align:left;font-size:.94rem;min-height:60px}
      .mlm-crate-log button{font-size:.86rem;flex:0 0 86px;margin-left:auto}
      .mlm-crate-compare{padding:8px;background:#eef2e2;border-radius:10px}
      .mlm-crate-compare strong{display:block;margin-bottom:3px}
      @container (max-width:410px){
        .mlm-crate-head strong::before{content:'';display:block}
      }
      @container (max-width:315px){
        .mlm-crate-head button,.mlm-crate-place{font-size:.8rem}
        .mlm-crate-head button{padding-inline:3px}
        .mlm-crate-pad{grid-template-columns:repeat(auto-fit,minmax(44px,1fr))}
        .mlm-crate-walk{font-size:.88rem}
      }
      .mlm-mill{display:grid;gap:8px;max-width:810px;margin:auto;line-height:1.25;container-type:inline-size;
        scroll-margin-block:4.5rem .75rem}
      .mlm-mill button{min-height:44px;min-width:44px;background:#fffef7;border:1px solid #92aa90;border-radius:9px;
        font-weight:750;line-height:1.15;padding:4px;scroll-margin-block:5rem}
      .mlm-mill button:focus-visible{outline:3px solid #914811;outline-offset:1px;position:relative;z-index:1}
      .mlm-mill-key,.mlm-mill-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px}
      .mlm-mill-key b span{display:block}.mlm-mill-key button{padding-inline:1rem}
      .mlm-mill-piles{display:grid;gap:8px}
      .mlm-mill-pile{min-width:0;display:grid;align-content:start;gap:5px;background:#f1f4e6;
        border:1px solid #c6d1b7;border-radius:12px;padding:6px 8px}
      .mlm-mill-head button{display:flex;align-items:center;gap:4px;padding-inline:6px;font-size:.94rem}
      .mlm-mill-head strong{font-size:1.28rem;font-variant-numeric:tabular-nums}
      .mlm-mill-head b{font-size:.96rem}
      .mlm-mill-jumps:not([hidden]){display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
      .mlm-mill-picture{background:#fffdf6;padding:4px;border-radius:7px;display:grid;grid-template-columns:2fr 1fr;gap:6px}
      .mlm-mill-tens{display:grid;position:relative;grid-template-columns:repeat(12,minmax(0,1fr));padding-block:3px}
      .mlm-mill-tens.hundred::before{content:'';position:absolute;inset:0 auto 0 0;width:83.3333%;box-sizing:border-box;
        background:#ffe7b1;border:2px solid #96601e;border-radius:6px}
      .mlm-rod{display:grid;grid-template-rows:repeat(10,1fr);height:64px;margin:0 2px;position:relative;
        overflow:hidden;background:#8cba8a;border:1px solid #2c5939;border-radius:3px}
      .mlm-rod i{box-shadow:inset 0 1px #e1f0cb}
      .mlm-rod i+i{border-top:1px solid #466a44}
      .mlm-rod i:nth-child(n+6){background:#aed19b}
      .mlm-mill-ones{border-left:1px dashed #acb797;padding-left:4px;display:grid;align-content:center;
        justify-items:center;gap:5px 1px;grid-template-columns:repeat(5,minmax(0,1fr))}
      .mlm-mill-ones i{width:92%;max-width:17px;aspect-ratio:1;border-radius:50%;background:#edb152;
        border:1.5px solid #784c20;box-shadow:inset 1px 2px #ffdd8b}
      .mlm-mill-picture[data-trade=join] .mlm-rod:last-child,.mlm-mill-picture[data-trade=open] .mlm-mill-ones{
        outline:2px solid #85491a;outline-offset:1px;border-radius:5px}
      .mlm-mill-place{text-align:center;font-size:.94rem;font-weight:650;text-wrap:balance}
      .mlm-mill-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
      .mlm-mill-steps button{font-size:1.1rem}
      .mlm-mill-steps button:nth-child(n+3){color:white;background:#315840;border-color:#315840}
      .mlm-mill [role=status]{text-align:center;display:grid;gap:4px;font-weight:650;overflow-wrap:anywhere;text-wrap:balance}
      .mlm-mill [role=status] strong{font-size:1.4rem;font-variant-numeric:tabular-nums}
      .mlm-mill-feedback{border-radius:7px;padding:5px 7px;background:#f9ebc9;color:#644318;font-size:.96rem}
      @container (min-width:680px){.mlm-mill-piles{grid-template-columns:repeat(2,minmax(0,1fr))}
        .mlm-mill-pile{display:flex;flex-direction:column}.mlm-mill-steps{margin-top:auto}.mlm-rod{height:90px}}
      .mlm-votes{display:grid;gap:9px;max-width:600px;margin:auto;text-align:center;line-height:1.3;container-type:inline-size}
      .mlm-votes button{min-width:44px;min-height:44px;padding:5px;border-radius:10px;line-height:1.2;
        border:1px solid #92aa90;background:#fffdf6;font-weight:700;scroll-margin-block:5rem}
      .mlm-votes button:focus-visible{outline:3px solid #914811;outline-offset:1px;position:relative;z-index:1}
      .mlm-vote-tools{display:flex;align-items:center;gap:7px}
      .mlm-vote-tools b{margin-right:auto}
      .mlm-vote-tools button{padding-inline:.65rem}
      .mlm-vote-chart{background:#f3f5e9;border:1px solid #cbd3b9;border-radius:12px;padding:0 4px}
      .mlm-vote-row{display:grid;align-items:center;grid-template-columns:3.7rem minmax(0,1fr) 44px 44px;gap:4px;padding:6px 0}
      .mlm-vote-row+.mlm-vote-row{border-top:1px solid #cbd3b9}
      .mlm-vote-row strong{font-size:1rem}
      .mlm-vote-row strong b{display:block;font-size:1.25rem;font-variant-numeric:tabular-nums}
      .mlm-vote-row button{font:700 1.5rem/1 system-ui,sans-serif;border-radius:50%}
      .mlm-vote-row button:last-child,.mlm-votes [aria-pressed=true]{color:white;background:#315840;border-color:#315840}
      .mlm-stickers{display:grid;grid-template-columns:repeat(var(--slots),minmax(0,1fr));min-height:48px;
        border-left:2px solid #829675;border-radius:2px;background:#fffdf7}
      .mlm-stickers>span{display:flex;flex-direction:column;align-items:center;justify-content:center;
        border-right:1px dashed #cdd4bb;min-width:0;font:800 16px/17px system-ui,sans-serif}
      .mlm-stickers svg{display:block;width:100%;max-width:32px}
      .mlm-stickers [data-mark=extra],.mlm-vote-marks b:last-child{color:#81451d;background:#ffe7b4}
      .mlm-stickers [data-mark=match],.mlm-vote-marks b:first-child{color:#244b38;background:#e2edda}
      .mlm-vote-pairs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
      .mlm-vote-pairs button{font-size:.94rem}
      .mlm-vote-pairs [aria-pressed=true]{box-shadow:inset 0 0 0 2px #315840,inset 0 0 0 4px #fffdf6}
      .mlm-votes [role=status]{display:grid;gap:6px;font-weight:650;overflow-wrap:anywhere}
      .mlm-vote-marks{display:flex;justify-content:center;gap:8px}
      .mlm-vote-marks b{padding:4px 12px;border-radius:7px}
      .mlm-vote-total{font-size:1.15rem;font-weight:800;border-top:1px solid #d5dcc8;padding-top:6px}
      .mlm-vote-message{min-height:1.3em;font-size:.94rem;color:#495f43}
      @container(min-width:560px){
        .mlm-votes [role=status]{grid-template-columns:auto 1fr;align-items:center}
        .mlm-vote-total{border:0;padding:0}.mlm-vote-message{grid-column:1/-1}
      }
      @media(max-width:360px){.mlm-vote-row{gap:2px}.mlm-vote-tools button{padding-inline:.35rem}}
      .mlm-sort{max-width:642px;margin:auto;display:grid;gap:10px;text-align:center;container-type:inline-size}
      .mlm-sort button{border:1px solid #a9baa0;background:#fffdf6;min-height:44px;border-radius:10px;
        font-weight:700;line-height:1.2;padding:5px;scroll-margin-block:5rem}
      .mlm-sort button:focus-visible{outline:3px solid #904b0e;outline-offset:2px}
      .mlm-sort button:disabled{color:#65715f;background:#f1f2e9}
      .mlm-sort-rules,.mlm-sort-tools{display:flex;align-items:center;gap:8px;font-weight:700}
      .mlm-sort-rules button{flex:1}
      .mlm-sort-rules [aria-pressed=true]{background:#315840;border-color:#315840;color:white}
      .mlm-sort [aria-pressed=true]::before{content:'✓';margin-right:.3em}
      .mlm-sort-tools strong{margin-right:auto;font-size:1.1rem}
      .mlm-sort-tools button{padding-inline:.8rem}
      .mlm-sort-tray,.mlm-sort-baskets{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}
      @container (min-width:630px){.mlm-sort-tray{grid-template-columns:repeat(6,minmax(0,1fr))}}
      .mlm-sort-tray>div{border-radius:10px;min-height:76px;background:#eff2e6;outline:1px dashed #bcc8ae;outline-offset:-2px}
      .mlm-sort-tray button{width:100%;height:100%;position:relative;font-size:.88rem;padding:5px 1px}
      .mlm-sort-tray [aria-pressed=true]{background:#e0edd7;border-color:#34583d;box-shadow:inset 0 0 0 2px #34583d}
      .mlm-sort-tray [aria-pressed=true]::before{position:absolute;top:4px;right:3px;font-size:1rem}
      .mlm-sort-tray svg{display:block;width:44px;margin:0 auto 3px}
      .mlm-sort [role=status]{display:grid;align-content:center;min-height:3.4em;border-radius:10px;
        line-height:1.3;padding:6px 9px;font-weight:650;background:#e7efdc}
      .mlm-sort [role=status].retry{color:#78400f;background:#fff0d2}
      .mlm-sort-baskets{grid-template-columns:1fr 1fr;gap:12px}
      .mlm-sort-baskets button{padding:0;border-radius:9px 9px 23px 23px;border:2px solid #aa783d;background:#faedcb;
        box-shadow:inset 0 -5px #ebcf91;background-image:repeating-linear-gradient(45deg,#bb8f3422 0 3px,transparent 3px 8px)}
      .mlm-sort-baskets b{display:flex;align-items:center;justify-content:center;gap:.5rem;background:#f4deb1;
        border-radius:7px 7px 0 0;padding:4px;border-bottom:2px solid #c1995e;color:#553d24}
      .mlm-sort-baskets strong{background:#fffaf0;min-width:1.5em;padding:.15em;border-radius:1em;font-size:1.2rem}
      .mlm-sort-baskets span{display:flex;align-items:center;justify-content:center;min-height:54px;padding:4px 5px 8px}
      .mlm-sort-baskets svg{width:25%;max-width:42px}
      .mlm-burrow{display:flex;flex-wrap:wrap;align-items:center;column-gap:1.5rem}
      .mlm-burrow .mlm-caption{flex-basis:100%}
      .mlm-burrow .mlm-stage{flex:1.3 1 340px;min-width:0;background:#eef4df;padding:.4rem .4rem .75rem}
      .mlm-burrow .mlm-svg{height:auto;max-width:390px;margin-bottom:.35rem;border-radius:8px}
      .mlm-burrow .mlm-result{font-size:1.7rem;line-height:1.3;font-variant-numeric:lining-nums}
      .mlm-burrow .mlm-note{white-space:pre-line;font-size:.95rem;line-height:1.4;color:#294b39}
      .mlm-burrow .mlm-controls{flex:1 1 305px;min-width:0;grid-template-columns:1fr;gap:.65rem;margin-top:.75rem}
      .mlm-burrow-step{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:.65rem;align-items:center}
      .mlm-burrow-step button{width:44px;height:44px;border-radius:50%;border:1px solid #527055;background:#edf2df;
        font:600 1.55rem/1 system-ui;color:#264833}
      .mlm-burrow-step button:last-child{background:#315840;color:#fffdf1}
      .mlm-burrow-step .mlm-control{gap:0}
      .mlm-burrow-step .mlm-control>span{font-size:.95rem;align-items:center}
      .mlm-burrow-step output{font-size:1.1rem;font-weight:750}
      .mlm-burrow-step .mlm-control input[type=range]{height:36px;outline-offset:-2px;scroll-margin-block:1rem}
      .mlm-length-plot .mlm-stage{background:#f5f7e9;padding:.7rem .55rem}
      .mlm-plot-key{display:flex;align-items:center;justify-content:center;gap:.55rem;font-weight:650}
      .mlm-plot-stacks,.mlm-plot-ticks{display:grid;grid-template-columns:repeat(var(--plot-ticks),minmax(0,1fr))}
      .mlm-plot-stacks{margin-top:.55rem;border-bottom:2px solid #254638;background:#fffdf6;border-radius:7px 7px 0 0}
      .mlm-plot-stack{display:flex;flex-direction:column-reverse;align-items:center;position:relative;
        height:10rem;padding-bottom:.55rem}
      .mlm-plot-stack::after{content:"";position:absolute;bottom:-6px;background:#254638;width:2px;height:12px}
      .mlm-plot-stack.selected{background:#ffedc6;border-radius:6px 6px 0 0}
      .mlm-plot-stack b{display:grid;place-content:center;flex:0 1 1.45rem;min-height:0;
        font:750 1.1rem/1 system-ui,sans-serif;color:#234f3b}
      .mlm-plot-stack:has(b:nth-child(8)) b{font-size:.95rem}
      .mlm-plot-ticks{margin-top:6px}
      .mlm-plot-ticks label{position:relative;display:grid;place-items:center;min-height:44px;font-weight:700;cursor:pointer}
      .mlm-plot-ticks input{appearance:none;position:absolute;inset:0;margin:0;width:100%;height:100%;cursor:pointer;border-radius:7px}
      .mlm-plot-ticks span{position:relative;pointer-events:none;line-height:1.8rem;width:90%;max-width:2rem;text-align:center;
        border:1px solid #bcc7a9;background:#fffdf6;border-radius:6px}
      .mlm-plot-ticks input:checked+span{background:#315840;color:white;border-color:#315840;box-shadow:0 3px #193e30}
      .mlm-plot-ticks input:focus-visible{outline-offset:-1px}
      .mlm-plot-axis{text-align:center;font-size:.9rem;font-weight:650;margin:.15rem 0 .4rem}
      .mlm-length-plot .mlm-result{font-size:1.12rem;line-height:1.3;letter-spacing:-.015em}
      .mlm-length-plot .mlm-note{font-size:.93rem;line-height:1.4;color:#31503b}
      .mlm-length-plot .mlm-controls{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem}
      .mlm-length-plot .mlm-controls button{flex:1;min-height:44px;font-size:.95rem;padding:.4rem .6rem}
      .mlm-length-plot .mlm-controls .mlm-action{flex:1.6;background:#315840;color:#fffdf1;font-weight:650}
      .mlm-length-plot details{margin-top:.6rem}
      .mlm-length-plot summary{cursor:pointer;min-height:44px;padding:.6rem 0;font-weight:650}
      .mlm-length-plot summary:focus-visible{outline:3px solid #ba862c}
      .mlm-length-plot table{width:100%;text-align:center;border-collapse:collapse;font-variant-numeric:tabular-nums}
      .mlm-length-plot th,.mlm-length-plot td{padding:.25rem;border-bottom:1px solid #cdd5bb}
      .mlm-length-plot thead,.mlm-length-plot tfoot{background:#eef2e2;font-weight:700}
      .mlm-ribbons .mlm-stage{padding:.5rem;background:#f2f5e8}
      .mlm-ribbons .mlm-plot-stack{height:8.75rem}
      .mlm-ribbons .mlm-plot-ticks span{font:700 1.17rem/1.9rem system-ui,sans-serif}
      .mlm-ribbons .mlm-plot-axis{margin:0 0 .3rem}
      .mlm-ribbons .mlm-plot-ticks input:focus-visible{outline:3px solid #a16a18}
      .mlm-ribbons .mlm-result{font:700 1rem/1.4 system-ui,sans-serif}
      .mlm-ribbons .mlm-note{margin:.1rem 0 0}
      .mlm-ribbons .mlm-controls{gap:.35rem;margin-top:.55rem}
      .mlm-ribbons .mlm-controls button{padding:.35rem .15rem;font-size:.9rem;white-space:nowrap}
      .mlm-ribbons .mlm-controls .mlm-action{flex:1.9}
      .mlm-ribbon-math{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:.5rem;margin-top:.65rem}
      .mlm-ribbon-math section{min-width:0;padding:.55rem .75rem;border:1px solid #d6d8bf;border-radius:10px;background:#fffdf6}
      .mlm-ribbon-math h4{font:650 .93rem/1.4 var(--sans,system-ui,sans-serif);margin:0;color:#405b44}
      .mlm-ribbon-math p{font:650 1.12rem/1.55 system-ui,sans-serif;margin:.15rem 0 0}
      .mlm-ribbon-math strong{white-space:nowrap;background:#ffedc6;padding:.12rem .3rem;border-radius:5px}
      .mlm-ribbon-math small{font:500 .92rem/1.4 system-ui,sans-serif}
      .mlm-ribbon-mode{text-align:center;font-size:.95rem;margin:.65rem 0 0;font-weight:600}
      .mlm-switch{display:flex;gap:.4rem;align-items:stretch;flex-wrap:wrap}
      .mlm-switch button,.mlm-action{font:inherit;font-size:.88rem;line-height:1.35;border:1px solid #a5b198;background:#faf9ed;color:#304b37;border-radius:7px;min-height:40px;padding:.4rem .8rem;cursor:pointer}
      .mlm-switch button[aria-pressed=true],.mlm-action{background:#315840;color:#fff8dc;border-color:#315840}
      .mlm-action{justify-self:start}.mlm-action:disabled{cursor:default;opacity:.6}
      .mlm-map-views{display:flex;gap:.4rem;margin:0 0 .65rem}
      .mlm-map-views button{flex:1;min-height:44px;font-weight:650}
      .mlm-map-views button[aria-pressed=true]{box-shadow:inset 0 -4px #efbd62}
      .mlm-map-views button[aria-pressed=false] span{display:none}
      .mlm-map-key .mlm-caption{margin-bottom:.45rem}
      .mlm-map-key .mlm-stage{padding:.55rem;background:#f2f5e8}
      .mlm-map-key .mlm-plot-stack{height:8.75rem}
      .mlm-map-key .mlm-plot-ticks span{max-width:3.2rem;font:700 1.05rem/2rem system-ui,sans-serif}
      .mlm-map-key .mlm-plot-axis{margin:0 0 .35rem}
      .mlm-map-key .mlm-plot-ticks input:focus-visible{outline:3px solid #a16a18}
      .mlm-map-key .mlm-plot-stack.selected::after{width:4px;height:15px}
      .mlm-map-key .mlm-note{margin-top:.2rem;font-size:.94rem;color:#31503b}
      .mlm-map-key .mlm-controls{gap:.35rem;margin-top:.55rem}
      .mlm-map-key .mlm-length-plot .mlm-controls button{padding:.35rem .15rem;font-size:.9rem;white-space:nowrap}
      .mlm-map-key .mlm-length-plot .mlm-controls .mlm-action{flex:1.85}
      .mlm-book-key{font-size:.92rem;display:flex;align-items:center;justify-content:center;gap:.65rem;font-weight:700}
      .mlm-book-key svg{flex:none}
      .mlm-book-stars{margin:.5rem 0;padding:.45rem .25rem;display:flex;justify-content:center;align-items:center;
        background:#fffdf6;border-radius:8px;border-bottom:3px solid #c79c5e}
      .mlm-book-stars svg{width:16.66%;max-width:62px;display:block}
      .mlm-map-key .mlm-book-scale{display:grid;grid-template-columns:1fr}
      .mlm-book-step{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:.5rem;align-items:center}
      .mlm-book-step button{font:700 1.3rem system-ui;padding:0}
      .mlm-book-step button[aria-disabled=true]{color:#786f56;background:#f1efdf;cursor:default}
      .mlm-book-step .mlm-control{gap:0}
      .mlm-book-step .mlm-control input{height:31px;outline-offset:-1px}
      .mlm-book-step .mlm-control>span{font-size:.92rem}
      .mlm-book-scale button{min-height:44px}
      .mlm-book-scale>button{justify-self:end}
      .mlm-options{margin:.85rem 0 0;padding:0;border:0}.mlm-options legend{font-size:.88rem;font-weight:650;margin-bottom:.4rem}
      .mlm-rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,115px),1fr));gap:.4rem;margin:.6rem 0 .8rem}
      .mlm-row{border:1px solid #c5ceaf;background:#f9faec;border-radius:8px;padding:.6rem .5rem;text-align:center;overflow-wrap:anywhere;font-size:.88rem}
      .mlm-row b{font:650 1.1rem var(--serif,Georgia,serif);display:block;margin:.35rem 0 0}
      .mlm-row.active{background:#dae7ca;border-color:#698866;box-shadow:inset 0 -3px 0 #719269}
      .mlm-expedition .mlm-svg{height:auto;max-width:340px}
      .mlm-expedition .mlm-control input[type=range]{height:32px}
      .mlm-expedition .mlm-controls{margin-bottom:.85rem}
      .mlm-expedition-limits{margin:.65rem 0;font-size:.9rem}
      .mlm-expedition-limits ul{margin:.35rem 0;padding-inline-start:1.25rem}
      .mlm-expedition-limits li+li{margin-top:.3rem}
      .mlm-expedition-optima:not(:empty){margin-top:.55rem}
      .mlm-expedition-comparison{margin-top:1rem;padding:.85rem;border:1px solid #cdd5bb;border-radius:12px;background:#f9faec;font-size:.9rem}
      .mlm-expedition-comparison h3{margin:0 0 .6rem;font-size:1.15rem}
      .mlm-expedition-comparison p{margin:.55rem 0}
      .mlm-expedition-comparison table{width:100%;border-collapse:collapse;text-align:center;margin:.7rem 0}
      .mlm-expedition-comparison caption{padding-bottom:.35rem;font-weight:650;text-align:left}
      .mlm-expedition-comparison th,.mlm-expedition-comparison td{padding:.35rem;border-bottom:1px solid #cdd5bb}
      .mlm-expedition-comparison thead th{background:#e5edd7}
      .mlm-expedition-comparison .mlm-expedition-best{background:#d9e7ca;font-weight:700}
      .mlm-expedition-comparison [role=status]:empty{margin:0}
      .mlm-expedition-transfer{box-sizing:border-box}
      .mlm-expedition-transfer summary{cursor:pointer;font-weight:700;padding:.35rem 0}
      .mlm-expedition-transfer>summary{font:700 1.15rem var(--serif,Georgia,serif)}
      .mlm-expedition-transfer-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr));gap:.6rem;margin:.8rem 0}
      .mlm-expedition-transfer-fields label{display:grid;gap:.25rem;min-width:0;font-weight:650}
      .mlm-expedition-transfer-fields input{width:100%;min-width:0;min-height:44px;padding:.45rem .6rem;border:1px solid #81967e;border-radius:6px;background:#fffdf5;color:inherit;font:inherit;font-size:1rem}
      .mlm-expedition-transfer-fields input[aria-invalid=true]{border-color:#963e2a}
      .mlm-expedition-transfer-fields .mlm-expedition-field-error{margin:.25rem 0 0;font-size:.85rem;color:#863725}
      .mlm-expedition-transfer-feedback:not(:empty){padding:.6rem;border-radius:6px;background:#e5edd7}
      .mlm-expedition-solution{margin-top:.65rem}
      .mlm-normal .mlm-controls{margin:.75rem 0 1rem;gap:.75rem}
      .mlm-normal .mlm-options{margin:0;min-width:0}
      .mlm-normal .mlm-switch button{min-height:44px}
      .mlm-normal .mlm-svg{height:auto;max-width:520px}
      .mlm-normal-comparison{margin:.65rem 0 0;font-weight:620;text-align:center}
      .mlm-normal-readings{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:.65rem;margin-top:.75rem}
      .mlm-normal-reading{min-width:0;padding:.75rem;border:1px solid #cdd5bb;border-radius:10px;background:#f9faec;font-size:.9rem}
      .mlm-normal-reading h3{margin:0 0 .35rem;font-size:1.1rem}
      .mlm-normal-reading p{margin:.3rem 0 0}
      .mlm-normal-reading .mlm-normal-z{font-size:1rem;font-variant-numeric:tabular-nums}
      .mlm-normal-alert{margin-top:.75rem}
      .mlm-normal-alert dl{margin:.65rem 0}
      .mlm-normal-alert dl div{padding:.4rem 0;border-bottom:1px solid #cdd5bb}
      .mlm-normal-alert dt{font-weight:700}
      .mlm-normal-alert dd{margin:.15rem 0 0}
      .mlm-normal-observed-summary{margin:.65rem 0;padding:.65rem;border-radius:8px;background:#e5edd7}
      .mlm-normal-observed-summary p:first-child{margin-top:0}
      .mlm-normal-samples{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,88px),1fr));gap:.4rem;list-style:none;padding:0;margin:.75rem 0}
      .mlm-normal-samples li{display:grid;align-content:start;gap:.1rem;border:1px solid #c5ceaf;border-radius:7px;background:#fffdf5;padding:.45rem;text-align:center;font-size:.83rem}
      .mlm-normal-samples li[data-counted=true]{background:#dae7ca;border-color:#698866;box-shadow:inset 0 -3px #719269}
      .mlm-normal-samples li strong{font:700 1.25rem var(--serif,Georgia,serif)}
      .mlm-normal-recorded h4{font-size:1rem;margin:.85rem 0 .35rem}
      .mlm-trial-observed,.mlm-trial-distribution,.mlm-trial-simulation,.mlm-trial-draws{margin-top:.9rem;padding:.8rem;border:1px solid #cdd5bb;border-radius:10px;background:#f9faec;font-size:.9rem}
      .mlm-trial .mlm-options{min-width:0}
      .mlm-trial-plan{padding:.8rem;border:1px solid #cdd5bb;border-radius:10px;background:#f9faec;font-size:.9rem}
      .mlm-trial-plan-open{margin-bottom:.8rem}
      .mlm-trial-plan-open,.mlm-trial-plan .mlm-action{min-height:44px}
      .mlm-trial-plan h3,.mlm-trial-plan h4{margin:0 0 .45rem;font:700 1.2rem var(--serif,Georgia,serif)}
      .mlm-trial-plan p{margin:.55rem 0}
      .mlm-trial-plan-options{display:flex;flex-wrap:wrap;gap:.4rem}
      .mlm-trial-plan-questions{display:grid}
      .mlm-trial-plan-options label{display:flex;gap:.5rem;align-items:center;min-height:44px;padding:.4rem .6rem;line-height:1.35;
        border:1px solid #a5b198;border-radius:7px;background:#fffdf5;cursor:pointer}
      .mlm-trial-plan-options label:has(input:checked){background:#e5edd7;border-color:#53785c}
      .mlm-trial-plan-options input{accent-color:#315840;flex:none;margin:0}
      .mlm-trial-plan-feedback{color:#863725}
      .mlm-trial-plan-actions,.mlm-trial-plan-evidence,.mlm-trial-plan-check,.mlm-trial-plan-count{margin-top:.85rem}
      .mlm-trial-plan-check .mlm-action{margin-top:.55rem}
      .mlm-trial-plan-check [role=status]:empty,.mlm-trial-plan-count [role=status]:empty{margin:0}
      .mlm-trial-plan-count table{margin:.75rem 0}
      #mlm-trial-plan-count-explanation strong{display:inline-block;max-width:100%}
      .mlm-trial-plan-count label{display:grid;gap:.3rem;margin:.55rem 0;font-weight:650}
      .mlm-trial-plan-count input{width:min(100%,10rem);min-height:44px;padding:.45rem .6rem;font:inherit;color:inherit;
        border:1px solid #81967e;border-radius:6px;background:#fffdf5}
      .mlm-trial-plan-count input[aria-invalid=true]{border-color:#863725}
      .mlm-trial-plan-selection{display:flex;gap:.6rem 1.3rem;flex-wrap:wrap;margin:.65rem 0}
      .mlm-trial-plan-selection dt{font-size:.85rem}
      .mlm-trial-plan-selection dd{margin:0;font-weight:700}
      .mlm-trial-observed .mlm-options{margin:0 0 .6rem}
      .mlm-trial .mlm-controls{grid-template-columns:1fr;margin:.9rem 0}
      .mlm-trial .mlm-switch button{min-height:44px}
      .mlm-trial-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;margin:.35rem 0 .6rem}
      .mlm-trial-group{min-width:0;border:1px solid #c5ceaf;border-radius:7px;padding:.5rem;text-align:center;background:#fffdf5}
      .mlm-trial-group p{margin:.3rem 0 0}
      .mlm-trial-scores{display:flex;justify-content:center;gap:.25rem;margin:.35rem 0}
      .mlm-trial-scores span{padding:.15rem .4rem;border-radius:4px;background:#e5edd7;font-weight:700;font-variant-numeric:tabular-nums}
      .mlm-trial-observed-result>p{margin:.4rem 0}
      .mlm-trial-proportion{padding:.55rem;border-radius:6px;background:#e5edd7}
      .mlm-trial table{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}
      .mlm-trial caption{text-align:left;font:700 1.08rem var(--serif,Georgia,serif);padding-bottom:.45rem}
      .mlm-trial th,.mlm-trial td{padding:.32rem .2rem;border-bottom:1px solid #cdd5bb}
      .mlm-trial thead th,.mlm-trial tr[data-in-tail=true]{background:#e5edd7}
      .mlm-trial-distribution tfoot{font-weight:700}
      .mlm-trial-distribution p{margin:0 0 .6rem}
      .mlm-trial-distribution th:first-child{white-space:nowrap}
      .mlm-trial-dot-plot{margin:0 0 .85rem;padding-bottom:.25rem;border-bottom:1px solid #cdd5bb}
      .mlm-trial-dot-plot figcaption{font:700 1.15rem var(--serif,Georgia,serif)}
      .mlm-trial-dot-chart{display:block;width:100%;height:auto}
      .mlm-trial-dot-key{display:flex;flex-wrap:wrap;gap:.3rem .75rem;list-style:none;margin:.25rem 0 .7rem;padding:0;font-size:.83rem}
      .mlm-trial-dot-key li{display:flex;align-items:center;gap:.25rem}
      .mlm-trial-dot-key svg{width:1rem;height:1rem;flex:none}
      .mlm-trial-draws h3{margin:0 0 .45rem;font:700 1.2rem var(--serif,Georgia,serif)}
      .mlm-trial-draws p{margin:.55rem 0}
      .mlm-trial-draws [role=status]{margin:.85rem 0}
      .mlm-trial-draws [role=status] p{margin:.25rem 0}
      .mlm-trial-draws table{font-size:.85rem}
      .mlm-trial-significance{margin:1rem 0;padding:.75rem 0;border-block:1px solid #cdd5bb}
      .mlm-trial-significance h4{margin:0;font-size:1rem}
      .mlm-trial-significance table{margin-top:.75rem}
      .mlm-trial-significance th[scope=row]{text-align:left}
      .mlm-trial-seed-comparison{margin:.85rem 0 1rem}
      .mlm-trial-seed-comparison th[scope=row]{white-space:nowrap}
      .mlm-trial-frequency-comparison{margin:.85rem 0 1.25rem}
      .mlm-trial-frequency-comparison table{table-layout:fixed}
      .mlm-trial-frequency-comparison col:first-child{width:18%}
      .mlm-trial-frequency-comparison col:nth-child(2){width:30%}
      .mlm-trial-frequency-comparison tfoot{font-weight:700}
      .mlm-trial-frequency-track{display:block;margin:.2rem .15rem 0;height:.35rem;border-radius:4px;background:#d5ddc8;overflow:hidden}
      .mlm-trial-frequency-track span{display:block;height:100%;background:#3f6a52}
      .mlm-trial-frequency-comparison td:nth-child(3) .mlm-trial-frequency-track span{background:#996932}
      .mlm-trial-simulation summary{cursor:pointer;padding:.25rem 0;font-weight:700}
      .mlm-trial-simulation .mlm{margin-top:.55rem}
      .mlm[data-solid=true] .mlm-art{touch-action:pan-y;cursor:grab;user-select:none}.mlm[data-solid=true] .mlm-art:active{cursor:grabbing}
      @keyframes mlm-appear{from{opacity:.32;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
      .mlm-change .mlm-art,.mlm-change .mlm-result{animation:mlm-appear 180ms ease-out}
      @media(prefers-reduced-motion:reduce){.mlm-change *{animation:none!important}}
      body.reduce-motion .mlm-change *{animation:none!important}
    `;
    document.head.append(style);
  }

  function groups(rows,items) {
    const columns=Math.min(rows,3), levels=Math.ceil(rows/columns);
    const groupWidth=Math.min(105,316/columns), groupHeight=Math.min(105,144/levels);
    const dotsAcross=Math.min(items,5), down=Math.ceil(items/dotsAcross);
    const dotStep=Math.min((groupWidth-10)/dotsAcross,(groupHeight-8)/down,20);
    return array(rows, i => {
      const left=180-(columns*groupWidth)/2+(i%columns)*groupWidth;
      const top=86-(levels*groupHeight)/2+Math.floor(i/columns)*groupHeight;
      return rect(left+2,top+2,groupWidth-4,groupHeight-4,'#f8f3d8','#a9b899',9)+array(items, j => {
        const x=left+groupWidth/2+(j%dotsAcross-(dotsAcross-1)/2)*dotStep;
        const y=top+groupHeight/2+(Math.floor(j/dotsAcross)-(down-1)/2)*dotStep;
        return circle(x,y,dotStep*.34,colors.leaf,colors.green);
      });
    });
  }

  function daisies(total, counted) {
    const across = Math.min(5, total), rows=Math.ceil(total/across), step=Math.min(57,260/across);
    return array(total,i => {
      const x=180+(i%across-(across-1)/2)*step, y=80+(Math.floor(i/across)-(rows-1)/2)*60;
      const picked=i<counted;
      const petals=array(8,k=>circle(9*Math.cos(k*Math.PI/4),9*Math.sin(k*Math.PI/4),6.2,picked?'#f2d079':'#fdfcf0','#a49768'));
      return `<g transform="translate(${x} ${y})">`+path('M 0 4 Q -2 19 0 26','#719166',2.5)+path('M 0 22 Q -14 18 -11 13 Q -3 12 0 22','#719166',1,'#9eb386')+petals+circle(0,0,5.5,'#c99342')+(picked?label(0,39,i+1,12):'')+'</g>';
    });
  }

  // The sitting and hopping silhouettes stay distinct even without colour.
  function bunny(hopping) {
    const fur=hopping?'#fffdf2':'#d99b63', ink='#553b32';
    const oval=(x,y,rx,ry,angle=0,fill=fur,stroke=ink)=>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${x} ${y})" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;
    const ear=(x,y,angle)=>oval(x,y,4.6,11,angle)+oval(x,y,2,7.8,angle,'#edac98','none');
    const eye=(x,y)=>circle(x,y,2.1,ink)+circle(x-.6,y-.7,.65,'white');
    if (hopping) return path('M18 25h9 M22 29h6 M20 44h6','#987446',1.7)
      +circle(19,33,5.5,fur,ink)+oval(5,36,16,11,-12)+oval(12,44,10,4.4,21)+oval(-11,46,9,3.8,-22)
      +ear(-6,15,35)+ear(1,20,61)+oval(-12,31,13,11,-10)+eye(-15,29)
      +oval(-11,34,3,1.7,0,'#efb6a3','none')+circle(-24,33,1.9,ink)+path('M-23 34q2 4 5 1',ink,1.2);
    return oval(0,42,14,11)+oval(0,44,8,8,0,'#fff3d6','none')
      +ear(-8,14,-13)+ear(8,14,13)+oval(0,30,15,12.5)+eye(-6,28)+eye(6,28)
      +oval(0,34,8,5,0,'#fff3d6','none')+path('M-2 32h4l-2 2z M0 34q-2 4-4 1 M0 34q2 4 4 1',ink,1.35,ink)
      +oval(-9,51,6,3.6)+oval(9,51,6,3.6);
  }

  function burrowFrame(there,arriving,total) {
    const scene=rect(0,0,360,51,'#cde6e4')+circle(295,24,15,'#ffde8c')
      +path('M0 37Q70 18 155 35Q214 5 282 35Q320 15 360 23V53H0Z','none',0,'#a7c28b')
      +path('M0 43Q93 34 190 42T360 33V54H0Z','none',0,'#729a64')
      +path('M9 48Q23 8 68 8T126 48Z','#52764d',2,'#83aa63')
      +path('M44 48V39a21 21 0 0 1 42 0v9','#e1b577',5,'#644333')
      +path('M51 48V39a14 14 0 0 1 28 0v9','none',0,'#392e29')
      +path('M50 45Q88 43 170 46T350 41L360 53H31Z','none',0,'#eccf92')
      +path('M13 46l-6-11 11 6 2-14 5 15 10-6-5 10 M106 47l-7-12 10 6 4-13 2 13 11-5-7 11','#41663e',1.4,'#527e44');
    const slots=array(10,i=>{
      const filled=i<total, hopping=i>=there;
      const fill=filled?(hopping?'#fff0c8':'#dcebd0'):'#fffdf5';
      const spot=filled?`<g data-bunny="${hopping?'arriving':'there'}">
          ${bunny(hopping)}${label(0,67,i+1,16)}</g>`
        :'<circle cx="0" cy="39" r="15" stroke="#859375" stroke-width="2" stroke-dasharray="4 4" fill="none"/>';
      return `<g transform="translate(${40+70*(i%5)} ${53+82*Math.floor(i/5)})">
        ${rect(-33,0,66,78,fill,'#98ac85',8)}${spot}</g>`;
    });
    const bunnies=n=>plural(n,'bunny','bunnies');
    const description=`${bunnies(there)} at the burrow, then ${bunnies(arriving)} hopping over. ${bunnies(total)} in all. ${plural(10-total,'empty spot')}.`;
    return `<svg class="mlm-svg" role="img" aria-label="${description}" viewBox="0 0 360 218"><g aria-hidden="true">${scene}${slots}</g></svg>`;
  }

  function crateView(model,root) {
    const places=['hundred','ten','one'];
    const marks=['flat','rod','dot'].map((name,i)=>
      `<span class="mlm-crate-${name}">${i<2?'<i></i>'.repeat(10):''}</span>`);
    const {start,other,steps}=model;
    let value=start, second=other, step=steps[0], trail=[start], editing=null;
    root.classList.add('mlm-crate');
    root.innerHTML=`
      <div class="mlm-crate-head">
        <button type="button" aria-expanded="false">Build <strong></strong> <span aria-hidden="true">▾</span></button>
        <button type="button" aria-expanded="false">Compare with <strong></strong> <span aria-hidden="true">▾</span></button>
        <button type="button">Reset</button>
      </div>
      <form hidden>
        <label for="crate-number"></label>
        <input id="crate-number" type="text" inputmode="numeric" autocomplete="off" placeholder="0–999">
        <button type="button" data-erase>Erase</button>
        <button type="submit" class="mlm-crate-action">Use</button>
        <div role="alert"></div>
        <div class="mlm-crate-pad">${array(10,i=>`<button type="button" data-digit>${(i+1)%10}</button>`)}</div>
        ${[205,406,125].map(n=>`<button type="button" data-example>${n}</button>`).join('')}
      </form>
      <div class="mlm-crate-chart">${places.map(place=>`
        <div class="mlm-crate-place" role="img">
          ${place[0].toUpperCase()+place.slice(1)}s<strong></strong><div class="mlm-crate-units"></div>
        </div>`).join('')}
      </div>
      <strong class="mlm-crate-sum"></strong>
      <div class="mlm-crate-key">${escape(model.caption)}</div>
      <div class="mlm-crate-count" role="group" aria-label="Count by">
        <b>Count by</b>${steps.map(n=>`<button type="button">${n}</button>`).join('')}
      </div>
      <div class="mlm-crate-walk">
        <button type="button" class="mlm-crate-action"></button>
        <strong></strong>
        <button type="button" class="mlm-crate-action"></button>
      </div>
      <div class="mlm-crate-log"><span role="status" aria-atomic="true" aria-live="polite"></span>
        <button type="button">Clear sequence</button>
      </div>
      <div class="mlm-crate-compare" aria-live="polite" aria-atomic="true">
        <strong aria-hidden="true"></strong><span></span>
      </div>`;
    const [build,compare,reset]=root.querySelectorAll('.mlm-crate-head button');
    const form=root.querySelector('form'), input=form.querySelector('input'), error=form.querySelector('[role=alert]');
    const columns=root.querySelectorAll('.mlm-crate-place');
    const sizes=root.querySelectorAll('.mlm-crate-count button');
    const [back,forward]=root.querySelectorAll('.mlm-crate-walk button');
    const result=root.querySelector('.mlm-crate-compare');

    function draw(message) {
      build.querySelector('strong').textContent=value;
      compare.querySelector('strong').textContent=second;
      const {digits,expanded}=model.parts(value);
      columns.forEach((column,i)=>{
        column.setAttribute('aria-label',plural(digits[i],places[i])+(digits[i]?'':', empty place'));
        column.querySelector('strong').textContent=digits[i];
        column.querySelector('.mlm-crate-units').innerHTML=marks[i].repeat(digits[i]);
      });
      root.querySelector('.mlm-crate-sum').textContent=expanded;
      sizes.forEach((b,i)=>b.setAttribute('aria-pressed',steps[i]===step));
      back.textContent='−'+step;
      back.setAttribute('aria-label','Subtract '+step);
      forward.textContent='+'+step;
      forward.setAttribute('aria-label','Add '+step);
      root.querySelector('.mlm-crate-walk strong').textContent=trail.join(' → ');
      root.querySelector('[role=status]').textContent=message;
      const {symbol,sentence,place,reason}=model.compare(value,second);
      const match={tens:'Hundreds match.',ones:'Hundreds and tens match.'};
      const why={hundreds:'1 hundred is more than 99 ones.',tens:'1 ten is more than 9 ones.'};
      result.querySelector('strong').textContent=`${value} ${symbol} ${second}`;
      result.querySelector('span').textContent=[sentence,match[place],reason,why[place]].filter(Boolean).join(' ');
      if(root.offsetHeight+88<window.innerHeight) root.scrollIntoView({block:'nearest'});
    }

    function showEditor(opener) {
      editing=opener;
      for(const button of [build,compare]) button.setAttribute('aria-expanded',button===opener);
      form.hidden=!opener;
      input.value=error.textContent='';
      if(opener) form.querySelector('label').textContent=opener===build?'Number to build':'Number to compare';
    }
    function startTrail(message) {
      trail=[value];
      draw(message);
    }
    function choose(n) {
      const opener=editing;
      showEditor(null);
      opener.focus({preventScroll:true});
      if(opener===build) {
        value=n;
        startTrail(n>=100 && model.parts(n).digits[1]===0?
          `${n} has no tens. The 0 holds their place.`:`You built ${n}.`);
      } else {
        second=n;
        draw('Look from left to right. Stop at the first difference.');
      }
    }
    for(const button of [build,compare]) button.onclick=e=>{
      showEditor(editing===button?null:button);
      if(editing && !e.detail) input.focus();
      else if(editing) form.scrollIntoView({block:'nearest'});
    };
    root.addEventListener('keydown',event=>{
      if(event.key==='Escape' && editing) {
        event.preventDefault();
        editing.focus();
        showEditor(null);
      }
    });
    form.onsubmit=e=>{
      e.preventDefault();
      if(/^\d{1,3}$/.test(input.value)) choose(Number(input.value));
      else {
        error.textContent='Enter a whole number from 0 to 999.';
        input.select();
      }
    };
    input.oninput=()=>{error.textContent='';};
    form.querySelector('[data-erase]').onclick=()=>{input.value=error.textContent='';};
    form.querySelectorAll('[data-digit]').forEach(b=>b.onclick=()=>{
      if(input.value.length<3) input.value+=b.textContent;
      else error.textContent='Use up to 3 digits. Erase to start again.';
    });
    form.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>choose(Number(b.textContent)));
    sizes.forEach((button,i)=>button.onclick=()=>{
      showEditor(null);
      if(step===steps[i]) return;
      step=steps[i];
      startTrail(`Count by ${step} from ${value}.`);
    });
    function move(by) {
      showEditor(null);
      const next=model.move(value,by);
      if(next.accepted) {
        value=next.value;
        trail=[...trail.slice(-2),value];
      }
      draw(next.message);
    }
    back.onclick=()=>move(-step);
    forward.onclick=()=>move(step);
    root.querySelector('.mlm-crate-log button').onclick=()=>{
      showEditor(null);
      startTrail(`Start again at ${value}.`);
    };
    const welcome='Pick Build to try a new number.';
    reset.onclick=()=>{
      showEditor(null);
      value=start;
      second=other;
      step=steps[0];
      startTrail(welcome);
    };
    draw(welcome);
  }

  function millView({amounts,limit,caption,compare},root) {
    const values=amounts.slice();
    const names=['First pile','Second pile'];
    const changes=[-10,-1,1,10];
    const examples=[0,9,36,39,42,62,99,100,109,110,119,limit];
    const rod=`<span class="mlm-rod">${array(10,()=>'<i></i>')}</span>`;
    root.classList.add('mlm-mill');
    root.innerHTML=`<div class="mlm-mill-key"><b>${escape(caption)}<span>10 tens = 1 hundred</span></b>
        <button type="button">Reset</button>
      </div>
      <div class="mlm-mill-piles">${names.map(name=>`
        <div class="mlm-mill-pile" role="group" aria-label="${name}">
          <div class="mlm-mill-head">
            <button type="button" aria-expanded="false">${name} <strong></strong><span aria-hidden="true">▾</span></button>
            <b></b>
          </div>
          <div class="mlm-mill-jumps" role="group" aria-label="Quick numbers for ${name.toLowerCase()}" hidden>
            ${examples.map(n=>`<button type="button">${n}</button>`).join('')}
          </div>
          <div class="mlm-mill-picture" role="img"><div class="mlm-mill-tens"></div><div class="mlm-mill-ones"></div></div>
          <div class="mlm-mill-place" hidden></div>
          <div class="mlm-mill-steps">${changes.map(by=>{
            const action=by<0?`Take ${-by} from`:`Add ${by} to`;
            return `<button type="button" aria-label="${action} ${name.toLowerCase()}">${by<0?'−':'+'}${Math.abs(by)}</button>`;
          }).join('')}</div>
        </div>`).join('')}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true">
        <div class="mlm-mill-feedback"></div><strong aria-hidden="true"></strong><div class="mlm-mill-reason"></div>
      </div>`;
    const piles=root.querySelectorAll('.mlm-mill-pile');
    const status=root.querySelector('[role=status]');
    const instruction='Pick a pile number to jump ahead.';

    function draw(message,changed,trade='') {
      piles.forEach((pile,i)=>{
        const n=values[i], tens=Math.floor(n/10), ones=n%10, digit=tens%10;
        const heading=pile.querySelector('.mlm-mill-head');
        heading.querySelector('strong').textContent=n;
        heading.querySelector('button').setAttribute('aria-label',`${names[i]}, ${n}. Choose a number`);
        heading.querySelector('b').textContent=`${plural(tens,'ten')} and ${plural(ones,'one')}`;
        const picture=pile.querySelector('.mlm-mill-picture');
        picture.dataset.trade=i===changed?trade:'';
        const bundles=picture.querySelector('.mlm-mill-tens');
        // The gold frame groups the first ten rods. Every rod still has ten visible parts.
        bundles.classList.toggle('hundred',tens>=10);
        bundles.innerHTML=rod.repeat(tens);
        picture.querySelector('.mlm-mill-ones').innerHTML='<i></i>'.repeat(ones);
        const place=pile.querySelector('.mlm-mill-place');
        place.hidden=tens<10;
        place.textContent=tens>=10?`1 hundred, ${plural(digit,'ten')}, ${plural(ones,'one')}. The tens digit is ${digit}.`:'';
        picture.setAttribute('aria-label',`${names[i]}, ${n}. ${plural(tens,'bundle')} of 10 and ${plural(ones,'loose one')}.`+
          (tens>=10?` 10 tens make 1 hundred. ${place.textContent}`:''));
      });
      const {symbol,sentence,reason}=compare(...values);
      status.querySelector('strong').textContent=values.join(` ${symbol} `);
      status.querySelector('.mlm-mill-reason').textContent=sentence+' '+reason;
      status.querySelector('.mlm-mill-feedback').textContent=message;
      if(root.offsetHeight+88<window.innerHeight) root.scrollIntoView({block:'nearest'});
    }

    function change(i,by) {
      const before=values[i], after=before+by;
      if(after<0 || after>limit) return draw(`${names[i]} stays at ${before}. Keep it between 0 and ${limit}.`);
      values[i]=after;
      const join=by===1 && after%10===0, open=by===-1 && before%10===0;
      let message=`${names[i]} · ${before} ${by<0?'−':'+'} ${Math.abs(by)} = ${after}.`;
      if(join) message+=' Trade 10 ones for 1 ten.';
      if(before<100 && after>=100) message+=' 10 tens make 1 hundred.';
      if(before>=100 && after<100) message+=' Open 1 hundred into 10 tens.';
      if(open) message+=' Open 1 ten into 10 ones. Take 1 away.';
      draw(message,i,join?'join':open?'open':'');
    }

    function showChoices(index) {
      piles.forEach((pile,i)=>{
        pile.querySelector('.mlm-mill-jumps').hidden=i!==index;
        pile.querySelector('.mlm-mill-head button').setAttribute('aria-expanded',i===index);
      });
    }
    piles.forEach((pile,i)=>{
      const toggle=pile.querySelector('.mlm-mill-head button');
      const jumps=pile.querySelector('.mlm-mill-jumps');
      toggle.onclick=()=>showChoices(jumps.hidden?i:null);
      pile.addEventListener('keydown',event=>{
        if(event.key==='Escape' && !jumps.hidden) {showChoices(null);toggle.focus();}
      });
      jumps.querySelectorAll('button').forEach((button,j)=>button.onclick=()=>{
        values[i]=examples[j];
        showChoices(null);
        draw(`${names[i]} is now ${values[i]}.`);
        toggle.focus();
      });
      pile.querySelectorAll('.mlm-mill-steps button').forEach((button,j)=>button.onclick=()=>{
        showChoices(null);
        change(i,changes[j]);
      });
    });
    root.querySelector('.mlm-mill-key button').onclick=()=>{
      values.splice(0,values.length,...amounts);
      showChoices(null);
      draw('The starting piles are back.');
    };
    draw(instruction);
  }

  function fruitSticker(fruit) {
    const ink='#493b31';
    const body=[
      path('M16 10C7 4 1 12 4 21Q8 33 16 29Q24 33 28 21C31 12 25 4 16 10Z',ink,1.6,'#eb5844'),
      path('M16 7C10 7 12 12 7 16C-2 27 11 31 16 30C21 31 34 27 25 16C20 12 22 7 16 7Z',ink,1.6,'#e9c747'),
      path('M16 7C1 6 3 29 16 30C29 29 31 6 16 7Z',ink,1.6,'#9565b1')+path('M19 10Q24 17 18 27','#663e7e',1.6)
    ][fruit];
    const stem=path('M16 10Q17 5 14 2',ink,2)+path('M17 7Q17 1 26 2Q24 8 17 7Z','#324d31',1.2,'#7ba553');
    return `<svg viewBox="0 0 32 32" aria-hidden="true">${stem}${body}${path('M10 19Q10 16 12 14','#fffbe2',2.5)}</svg>`;
  }

  function snackVoteView({votes,limit,caption},root) {
    const fruits=['Apples','Pears','Plums'];
    const names=fruits.map(f=>f.toLowerCase());
    const pairs=[[0,1],[0,2],[1,2]];
    const stickers=fruits.map((_,i)=>fruitSticker(i));
    let counts=votes.slice(), pair=0;
    root.classList.add('mlm-votes');
    root.innerHTML=`<div class="mlm-vote-tools"><b>${escape(caption)}</b>
        <button type="button">Clear</button><button type="button">Reset</button>
      </div>
      <div class="mlm-vote-chart" style="--slots:${limit}" role="group" aria-label="Fruit votes">
        ${fruits.map((fruit,i)=>{
          const vote=names[i].slice(0,-1)+' vote';
          return `<div class="mlm-vote-row">
            <strong aria-hidden="true">${fruit}<b></b></strong>
            <div class="mlm-stickers" role="img"></div>
            <button type="button" aria-label="Remove one ${vote}">−</button>
            <button type="button" aria-label="Add one ${vote}">+</button>
          </div>`;
        }).join('')}
      </div>
      <b>Compare two rows</b>
      <div class="mlm-vote-pairs" role="group" aria-label="Compare two rows">
        ${pairs.map(([a,b])=>`<button type="button">${fruits[a]} and ${names[b]}</button>`).join('')}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true">
        <div class="mlm-vote-marks"><b></b><b></b></div>
        <div class="mlm-vote-comparison"></div>
        <div class="mlm-vote-total"></div>
        <div class="mlm-vote-lead"></div>
        <div class="mlm-vote-message"></div>
      </div>`;
    const [clear,reset]=root.querySelectorAll('.mlm-vote-tools button');
    const rows=root.querySelectorAll('.mlm-vote-row');
    const choices=root.querySelectorAll('.mlm-vote-pairs button');
    const [matches,extras]=root.querySelectorAll('.mlm-vote-marks b');

    function draw(message) {
      const [a,b]=pairs[pair];
      const common=Math.min(counts[a],counts[b]);
      const difference=Math.abs(counts[a]-counts[b]);
      const [more,fewer]=counts[a]>counts[b]?[a,b]:[b,a];
      const total=counts.reduce((sum,n)=>sum+n,0);
      const leaders=fruits.filter((_,i)=>counts[i]===Math.max(...counts));
      choices.forEach((choice,i)=>choice.setAttribute('aria-pressed',pair===i));
      rows.forEach((row,i)=>{
        const count=counts[i], comparing=i===a||i===b;
        const strip=row.querySelector('.mlm-stickers');
        row.querySelector('b').textContent=count;
        strip.setAttribute('aria-label',`${fruits[i]}, ${plural(count,'vote')}.`+
          (comparing?` ${plural(common,'match','matches')}, ${count-common} extra.`:''));
        strip.innerHTML=array(limit,j=>{
          if(j>=count) return '<span></span>';
          const mark=!comparing?'':j<common?'match':'extra';
          return `<span aria-hidden="true" data-mark="${mark}">${stickers[i]}${!mark?'':mark==='match'?'✓':'+'}</span>`;
        });
      });
      matches.innerHTML=`<span aria-hidden="true">✓ </span>${plural(common,'match','matches')}`;
      extras.innerHTML=`<span aria-hidden="true">+ </span>${difference} extra`;
      root.querySelector('.mlm-vote-comparison').textContent=difference
        ?`${fruits[more]} have ${plural(difference,'more vote')} than ${names[fewer]}.`
        :`${fruits[a]} and ${names[b]} have equal votes.`;
      root.querySelector('.mlm-vote-total').textContent=`${counts.join(' + ')} = ${plural(total,'vote')} in all.`;
      root.querySelector('.mlm-vote-lead').textContent=!total?'No votes yet.':leaders.length===3?'All three fruits tie!':
        leaders.length===2?`${leaders[0]} and ${leaders[1].toLowerCase()} tie for the lead.`:`${leaders[0]} lead!`;
      root.querySelector('.mlm-vote-message').textContent=message;
    }

    rows.forEach((row,i)=>{
      const [minus,plus]=row.querySelectorAll('button');
      function change(by) {
        if(counts[i]+by<0) return draw(`No ${names[i].slice(0,-1)} votes to take away.`);
        if(counts[i]+by>limit) return draw(`${fruits[i]} already have ${limit} votes.`);
        counts[i]+=by;
        draw(`${fruits[i]} now have ${plural(counts[i],'vote')}.`);
      }
      minus.onclick=()=>change(-1);
      plus.onclick=()=>change(1);
    });
    choices.forEach((choice,i)=>choice.onclick=()=>{pair=i;draw('Match the stickers in each column.');});
    clear.onclick=()=>{counts.fill(0);draw('All votes cleared.');};
    reset.onclick=()=>{counts=votes.slice();pair=0;draw('The starting votes are back.');};
    draw('Use + or − to change a row.');
  }

  function sewingButton({color,shape,copy}) {
    const red=color==='Red';
    const [rim,face,edge]=red?['#ff8d77','#dd4940','#8e2d29']:['#7fc5f6','#267bc3','#154c81'];
    const layer=(inset,y,fill,stroke)=>shape==='Circle'
      ?circle(24,y,21-inset,fill,stroke)
      :rect(3+inset,y-21+inset,42-2*inset,42-2*inset,fill,stroke,7-inset/2);
    const holes=(red?[22]:[17,27]).map(y=>[19,29].map(x=>circle(x,y,3,edge)+circle(x,y+1,2,'#fff7e0')).join('')).join('');
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      ${layer(0,25,edge,edge)}${layer(0,22,rim,edge)}${layer(5,22,face,edge)}${holes}
      ${copy?circle(39,39,8,'#fffdf6',edge)+label(39,39,copy,13,edge):''}
    </svg>`;
  }

  function sortingView({buttons,caption},root) {
    const rules={color:['Red','Blue'],shape:['Circle','Square']};
    const names=buttons.map(({color,shape,copy})=>`${color} ${shape.toLowerCase()}${copy?' '+copy:''}`);
    const placed=[]; // Only successful placements, in undo order. Counts come from these same indices.
    let rule='color', selected=null;
    root.classList.add('mlm-sort');
    root.innerHTML=`<div class="mlm-sort-rules" role="group" aria-label="Sort by">Sort by
        <button type="button" data-rule="color" aria-label="Color">Color</button>
        <button type="button" data-rule="shape" aria-label="Shape">Shape</button>
      </div>
      <div class="mlm-sort-tools"><strong></strong><button type="button">Undo</button><button type="button">Reset</button></div>
      <div class="mlm-sort-tray" role="group" aria-label="Buttons to sort">
        ${buttons.map((item,i)=>`<div><button type="button" aria-label="${names[i]}">${sewingButton(item)}${names[i]}</button></div>`).join('')}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true"><span></span><span class="visually-hidden"></span></div>
      <div class="mlm-sort-baskets" role="group" aria-label="Baskets">
        ${array(2,()=>'<button type="button"><b></b><span></span></button>')}
      </div>`;
    const ruleButtons=root.querySelectorAll('[data-rule]');
    const [undo,reset]=root.querySelectorAll('.mlm-sort-tools button');
    const tiles=[...root.querySelectorAll('.mlm-sort-tray button')];
    const marks=tiles.map(tile=>tile.querySelector('svg'));
    const baskets=root.querySelectorAll('.mlm-sort-baskets button');
    const status=root.querySelector('[role=status]');

    function draw(message,retry=false) {
      const left=buttons.length-placed.length;
      const groups=rules[rule].map(name=>placed.filter(i=>buttons[i][rule]===name));
      ruleButtons.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.rule===rule));
      root.querySelector('.mlm-sort-tools strong').textContent=`${left} left`;
      undo.disabled=!placed.length;
      tiles.forEach((tile,i)=>{
        tile.hidden=placed.includes(i);
        tile.setAttribute('aria-pressed',selected===i);
        if(!tile.hidden && marks[i].parentNode!==tile) tile.prepend(marks[i]);
      });
      baskets.forEach((basket,j)=>{
        const name=rules[rule][j], group=groups[j];
        basket.setAttribute('aria-label',`${name} basket, ${plural(group.length,'button')}`);
        basket.setAttribute('aria-description',group.map(i=>names[i]).join(', ')||'Empty');
        basket.querySelector('b').innerHTML=`${name} <strong>${group.length}</strong>`;
        basket.querySelector('span').replaceChildren(...group.map(i=>marks[i]));
      });
      const [a,b]=groups.map(group=>group.length);
      if(!left) message=a===b ? `${a} circles and ${b} squares. The groups are equal!` : `Blue has ${b-a} more than red!`;
      status.classList.toggle('retry',retry);
      status.firstElementChild.textContent=message;
      status.lastElementChild.textContent=` ${rules[rule][0]} ${a}. ${rules[rule][1]} ${b}. ${left} left.`;
    }

    function start(next) {
      rule=next;
      selected=null;
      placed.length=0;
      draw(rule==='color'?'Sort by color. Match red or blue.':'Sort by shape. Match circles or squares.');
    }
    ruleButtons.forEach(btn=>btn.onclick=()=>{if(rule!==btn.dataset.rule) start(btn.dataset.rule);});
    reset.onclick=()=>start(rule);
    undo.onclick=event=>{
      const i=placed.pop();
      selected=null;
      draw(`${names[i]} is back. Pick a button.`);
      if(!placed.length || !event.detail) tiles[i].focus();
    };
    tiles.forEach((tile,i)=>tile.onclick=event=>{
      selected=i;
      draw(`${names[i]}. Pick its ${rule} basket.`);
      if(!event.detail) baskets[0].focus();
    });
    baskets.forEach((basket,j)=>basket.onclick=event=>{
      if(selected===null) return draw(caption);
      const match=buttons[selected][rule];
      if(match!==rules[rule][j]) return draw(`Sort by ${rule}. Try the ${match.toLowerCase()} basket.`,true);
      const i=selected;
      placed.push(i);
      selected=null;
      const bothRed=buttons[i].color==='Red' && placed.filter(k=>buttons[k].color==='Red').length===2;
      const redMessage=rule==='color'?'Both are red! A circle and a square can go together.':'Both are red. A circle and a square go in different baskets.';
      draw(bothRed?redMessage:`${names[i]} fits! Pick another button.`);
      if(!event.detail) tiles.find(tile=>!tile.hidden)?.focus();
    });
    draw(caption);
  }

  function burrowView({a,b},root,controls,display) {
    root.classList.add('mlm-burrow');
    root.querySelector('[aria-live]').setAttribute('role','status');
    const parts=[a,b];
    function draw(feedback='') {
      const [there,arriving]=parts, total=there+arriving;
      const story=`${there} ${there===1?'sits':'sit'} at the burrow. ${arriving} ${arriving===1?'hops':'hop'} over. ${total} in all.`;
      const goal=`${10-total} more to make 10.`+(total===10&&!feedback?' You filled every spot!':'');
      display(burrowFrame(there,arriving,total),`${there} + ${arriving} = ${total}`,
        `${feedback||story}\n${goal}`,false);
    }
    ['at the burrow','hopping over'].forEach((place,index)=>{
      const row=document.createElement('div');
      row.className='mlm-burrow-step';
      controls.append(row);
      function change(next) {
        const limit=10-parts[1-index];
        let feedback='';
        if (next>limit) feedback=parts[index]===limit?'Only 10 bunnies fit. Take one away first.':`Only 10 bunnies fit. Try ${limit} or fewer.`;
        else if (next<0) feedback='No bunnies here to take away.';
        else parts[index]=next;
        slider.set(parts[index],false);
        draw(feedback);
      }
      function step(by) {
        const button=document.createElement('button');
        button.type='button';
        button.textContent=by>0?'+':'−';
        button.setAttribute('aria-label',`One ${by>0?'more':'fewer'} bunny ${place}`);
        button.addEventListener('click',()=>change(parts[index]+by));
        row.append(button);
      }
      step(-1);
      const slider=range(row,'Bunnies '+place,parts[index],0,10,1,change);
      // At the native maximum the browser sends no input event for another increment.
      slider.input.addEventListener('keydown',event=>{
        if (parts[index]===10 && ['ArrowRight','ArrowUp','PageUp'].includes(event.key)) change(11);
      });
      step(1);
    });
    draw();
  }

  function grid(rows,cols) {
    const unit=Math.min(31,234/cols,117/rows), x=180-cols*unit/2, y=79-rows*unit/2;
    let marks=rect(x,y,cols*unit,rows*unit,'#bdd3a8',colors.green);
    for(let i=1;i<cols;i++) marks+=path(`M${x+i*unit} ${y}v${rows*unit}`,colors.green,1);
    for(let i=1;i<rows;i++) marks+=path(`M${x} ${y+i*unit}h${cols*unit}`,colors.green,1);
    return marks+label(180,y+rows*unit+15,plural(cols,'column'),12)+label(x-23,79,rows,13);
  }

  function fraction(n,d) {
    const circles=Math.max(1,Math.ceil(n/d)), radius=Math.min(58,146/circles);
    return array(circles,i=>{
      const x=180+(i-(circles-1)/2)*(2*radius+8), y=86;
      return array(d,k=>{
        const fill=i*d+k<n ? colors.leaf : '#fbf5db';
        if(d===1) return circle(x,y,radius,fill,colors.green);
        const start=rad(-90+360*k/d), end=rad(-90+360*(k+1)/d);
        return path(`M ${x} ${y} L ${x+radius*Math.cos(start)} ${y+radius*Math.sin(start)} A ${radius} ${radius} 0 0 1 ${x+radius*Math.cos(end)} ${y+radius*Math.sin(end)} Z`,'#6b835f',1.2,fill);
      });
    });
  }

  function numberLine(a,b) {
    const lo=Math.min(0,a,b), hi=Math.max(1,a,b), rough=(hi-lo)/10;
    const base=10**Math.floor(Math.log10(rough));
    const increment=[1,2,5,10].map(f=>f*base).find(f=>f>=rough);
    const step=Number.isInteger(a)&&Number.isInteger(b)?Math.max(1,increment):increment;
    const min=Math.floor(lo/step)*step, max=Math.ceil(hi/step)*step;
    const at=v=>26+308*(v-min)/(max-min);
    const ticks=array(Math.round((max-min)/step)+1,i=>{
      const n=compact(min+i*step), x=at(n);
      return path(`M${x} 96v14`,colors.green,1.5)+label(x,126,n,12);
    });
    const line=path('M20 103H340',colors.green,2)+ticks;
    const bridges=path(`M${at(a)} 99 Q ${(at(a)+at(b))/2} 25 ${at(b)} 99`,colors.gold,2.5);
    return line+bridges+circle(at(a),103,5.5,colors.gold,colors.ink)+circle(at(b),103,5.5,colors.green,colors.ink)+label(180,38,`Distance  ${compact(Math.abs(a-b))}`,14);
  }

  // Each tick identifies a measurement. The number of stacked marks is its frequency.
  function lengthPlot(root,controls,{
    title,item,items,unit,steps,format,icon,initial,choice,capacity,canClear,includeEmpty=false,resetMessage,reading,report
  }) {
    const lengths=Array.from({length:steps},(_,i)=>i+1);
    const key=`Each X stands for one ${item}.`;
    const measure=n=>`${format(n)} ${unit}`;
    let sample=initial.slice(), selected=choice;
    root.classList.add('mlm-length-plot');
    root.style.setProperty('--plot-ticks', steps);
    const art=root.querySelector('.mlm-art');
    art.innerHTML=`<div class="mlm-plot-key">
        <svg viewBox="0 0 40 28" width="40" height="28" aria-hidden="true">${icon}</svg>${key}</div>
      <div class="mlm-plot-stacks" role="img" aria-label="${title} length line plot" aria-describedby="mlm-${item}-description"></div>
      <span id="mlm-${item}-description" hidden></span>
      <div class="mlm-plot-ticks" role="radiogroup" aria-labelledby="mlm-${item}-axis">
        ${lengths.map(n=>`<label><input type="radio" name="${item}-length" value="${n}" aria-label="${measure(n)}"${n===selected?' checked':''}>
          <span aria-hidden="true">${format(n)}</span></label>`).join('')}
      </div>
      <div class="mlm-plot-axis"><span id="mlm-${item}-axis">${title} length (${unit})</span></div>`;
    controls.classList.add('mlm-switch');
    controls.innerHTML=`<button type="button" class="mlm-action" data-record>Record ${item}</button>
      <button type="button" data-undo>Undo</button>
      ${canClear?'<button type="button" data-clear>Clear</button>':''}
      <button type="button" data-reset>Reset</button>`;
    const table=document.createElement('details');
    table.innerHTML=`<summary>Counts by length</summary>
      <table aria-label="${title} counts by length">
        <thead><tr><th scope="col">Length (${unit})</th><th scope="col">${items}</th></tr></thead>
        <tbody></tbody><tfoot><tr><th scope="row">Total</th><td></td></tr></tfoot>
      </table>`;
    root.append(table);
    const stacks=art.querySelector('.mlm-plot-stacks');
    const ticks=art.querySelector('.mlm-plot-ticks');
    const description=art.querySelector('#mlm-'+item+'-description');
    const result=root.querySelector('.mlm-result'), note=root.querySelector('.mlm-note');
    root.querySelector('[aria-live]').setAttribute('role','status');
    function draw(message='') {
      // Keep insertion order for Undo. All views share a tally of the remaining observations.
      const counts=lengths.map(()=>0);
      for (const length of sample) counts[length-1]++;
      const total=plural(sample.length,item,items.toLowerCase())+' in all.';
      stacks.innerHTML=lengths.map((length,i)=>
        `<div aria-hidden="true" class="mlm-plot-stack${length===selected?' selected':''}" data-length="${length}">${'<b>X</b>'.repeat(counts[i])}</div>`
      ).join('');
      const rows=lengths.map((length,i)=>reading(length,counts[i]));
      const summary=report?.(sample,counts) || '';
      description.textContent=[key,total,...rows.filter((_,i)=>includeEmpty||counts[i]),summary].filter(Boolean).join(' ');
      table.querySelector('tbody').innerHTML=lengths.map((length,i)=>
        `<tr><th scope="row">${format(length)}</th><td>${counts[i]}</td></tr>`).join('');
      table.querySelector('tfoot td').textContent=sample.length;
      result.textContent=rows[selected-1];
      note.textContent=message?message+' '+total:total;
    }
    function select(length,message) {
      selected=length;
      ticks.querySelector(`[value="${selected}"]`).checked=true;
      draw(message);
    }
    ticks.addEventListener('change',event=>select(Number(event.target.value)));
    controls.querySelector('[data-record]').addEventListener('click',()=>{
      if (sample.length===capacity) return draw(`Only ${capacity} fit. Undo one first.`);
      sample.push(selected);
      draw(`Recorded ${measure(selected)}.`);
    });
    controls.querySelector('[data-undo]').addEventListener('click',()=>{
      if (!sample.length) return draw('Nothing to undo.');
      const removed=sample.pop();
      select(removed,`Removed ${measure(removed)}.`);
    });
    controls.querySelector('[data-clear]')?.addEventListener('click',()=>{
      sample=[];
      draw('Plot cleared.');
    });
    controls.querySelector('[data-reset]').addEventListener('click',()=>{
      sample=initial.slice();
      select(choice,resetMessage||`Back to ${measure(initial[0])} and ${measure(initial[1])}.`);
    });
    draw();
  }

  function leafPlotView({a,b},root,controls) {
    const names=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
    lengthPlot(root,controls,{
      title:'Leaf',item:'leaf',items:'Leaves',unit:'cm',steps:10,format:String,
      initial:[a,b],choice:a,capacity:10,
      icon:path('M6 22Q6 3 36 3Q29 29 6 22Z','#456a41',1.7,'#adca79')+
        path('M2 26L29 8M14 18L15 11M19 15L26 16','#456a41',1.8),
      reading(length,count) {
        if (count===1) return `One leaf is ${length} cm long.`;
        return `${names[count]} leaves are ${count?'each ':''}${length} cm long.`;
      }
    });
  }

  function ribbonPlotView({eighths},root,controls) {
    // Store every measurement as an integer number of eighths. Simplify only for display.
    const fractions=['','⅛','¼','⅜','½','⅝','¾','⅞'];
    function format(n) {
      const whole=Math.floor(n/8);
      return (whole?String(whole):'')+fractions[n%8] || '0';
    }
    const meters=n=>format(n)+' m';
    root.classList.add('mlm-ribbons');
    const math=document.createElement('div');
    math.className='mlm-ribbon-math';
    math.innerHTML=`<section><h4>Total ribbon length</h4><p data-sum></p></section>
      <section><h4>Longest minus shortest</h4><p data-difference></p></section>`;
    const mode=document.createElement('p');
    mode.className='mlm-ribbon-mode';
    root.append(math,mode);
    const sum=math.querySelector('[data-sum]'), gap=math.querySelector('[data-difference]');
    const spoken=document.createElement('span');
    spoken.className='visually-hidden';
    root.querySelector('[aria-live]').append(spoken);
    function report(sample,counts) {
      const total=sample.reduce((a,b)=>a+b,0);
      const size=sample.length;
      const term=n=>meters(n).replace(' ','&nbsp;');
      sum.innerHTML=(size>1?sample.map(term).join(' + ')+' =&nbsp;':'')+`<strong>${term(total)}</strong>`;
      let comparison='Add two scraps to compare.';
      if (size>=2) {
        const longest=Math.max(...sample), shortest=Math.min(...sample);
        gap.innerHTML=`${term(longest)} − ${term(shortest)} = <strong>${term(longest-shortest)}</strong>`;
        comparison=`Longest minus shortest is ${meters(longest-shortest)}.`;
      } else {
        if (size===1) comparison='Add one more scrap to compare.';
        gap.innerHTML=`<small>${comparison}</small>`;
      }
      const high=Math.max(...counts);
      const leaders=counts.flatMap((count,i)=>count===high?[meters(i+1)]:[]);
      if (!size) mode.textContent='Pick a length to start a new plot.';
      else if (size===1) mode.textContent='One X stands for your first scrap.';
      else if (leaders.length===1) mode.textContent=`${leaders[0]} is the most frequent length.`;
      else if (high===1) mode.textContent='Each recorded length appears once.';
      else mode.textContent=`${new Intl.ListFormat('en').format(leaders)} tie for most frequent.`;
      spoken.textContent=`Total ribbon length is ${meters(total)}. ${comparison} ${mode.textContent}`;
      return spoken.textContent;
    }
    lengthPlot(root,controls,{
      title:'Ribbon',item:'scrap',items:'Scraps',unit:'m',steps:8,format,initial:eighths,
      choice:4,capacity:8,canClear:true,resetMessage:'Example restored.',report,
      icon:path('M6 9L2 22L9 19L13 25L18 10M22 10L30 25L32 19L39 21L33 8','#84482f',1.5,'#e59168')+
        path('M17 11Q0 -6 4 14Q5 22 18 16L22 16Q38 23 36 8Q34 0 22 11Z','#84482f',1.5,'#f5bb83')+
        rect(16,9,8,9,'#f9d279','#84482f',3),
      reading:(length,count)=>`${plural(count,'scrap')} at ${meters(length)}.`
    });
    root.querySelector('.mlm-plot-axis').append(' · Each step is ⅛ m');
    const names=['One eighth','One quarter','Three eighths','One half','Five eighths','Three quarters','Seven eighths'];
    root.querySelectorAll('input[type=radio]').forEach((tick,i)=>{
      tick.setAttribute('aria-description',i===7?'One meter':names[i]+' of a meter');
    });
  }

  function scaledMapView({a,b},root,controls,display) {
    root.classList.add('mlm-map-key');
    // Build both models once. Switching only hides a panel, so its controls and draft survive.
    const picture=document.createElement('div');
    picture.append(...root.children);
    const plot=picture.cloneNode(true);
    picture.id='mlm-books';
    plot.id='mlm-nails';
    const views=document.createElement('div');
    views.className='mlm-switch mlm-map-views';
    views.setAttribute('role','group');
    views.setAttribute('aria-label','Choose a graph');
    views.innerHTML=`<button type="button" aria-controls="mlm-books"><span aria-hidden="true">✓ </span>Picture graph</button>
      <button type="button" aria-controls="mlm-nails"><span aria-hidden="true">✓ </span>Line plot</button>`;
    const panels=[picture,plot];
    function show(index) {
      panels.forEach((panel,i)=>{
        panel.hidden=i!==index;
        views.children[i].setAttribute('aria-pressed',String(i===index));
      });
    }
    panels.forEach((_,i)=>views.children[i].addEventListener('click',()=>show(i)));
    show(0);
    root.append(views,picture,plot);

    // Keep the book key separate so the only stars in the picture are the ones to count.
    picture.querySelector('[aria-live]').setAttribute('role','status');
    const caption=picture.querySelector('.mlm-caption');
    const star=`<svg data-star viewBox="0 0 48 48" aria-hidden="true">
      ${path('M24 3L30.5 16L45 18L34.5 28.5L37 43L24 36L11 43L13.5 28.5L3 18L17.5 16Z','#865416',2,'#f8c451')}
      ${path('M11 21L20 19L24 11','#fff3ad',3)}</svg>`;
    const books=n=>plural(n,'book');
    function shelf(n) {
      const colors=['#467c6c','#c97645','#7894a4','#ac615a'];
      const spines=array(n,i=>{
        const x=i*8+1,y=3+3*(i%3);
        return rect(x,y,7,27-y,colors[i%4],'#314936',1)+path(`M${x+2} ${y+5}h3M${x+2} 22h3`,'#fff6cb',1.5);
      });
      return `<svg width="${8*n+2}" height="30" aria-hidden="true">${spines}${rect(0,27,n*8+2,3,'#946135')}</svg>`;
    }
    const values=[a,b];
    controls.classList.add('mlm-book-scale','mlm-switch');
    const sliders=['Groups','Items per group'].map((name,i)=>{
      const row=document.createElement('div');
      row.className='mlm-book-step';
      controls.append(row);
      const limit=i===0?6:12;
      const unit=i===0?'star':'book per star';
      function step(delta) {
        const button=document.createElement('button');
        button.type='button';
        button.textContent=delta<0?'−':'+';
        button.setAttribute('aria-label',`One ${delta<0?'fewer':'more'} ${unit}`);
        button.addEventListener('click',()=>{
          if(button.getAttribute('aria-disabled')!=='true') slider.set(values[i]+delta);
        });
        row.append(button);
        return button;
      }
      const minus=step(-1);
      const slider=range(row,name,values[i],1,limit,1,n=>{
        values[i]=n;
        draw();
      },n=>i===0?plural(n,'star'):books(n));
      const plus=step(1);
      return {slider,minus,plus,limit};
    });
    function draw() {
      const [count,scale]=values, total=count*scale;
      const stars=plural(count,'star');
      const key=`One star stands for ${books(scale)}.`;
      const alt=`${stars}. ${key} ${books(total)} in all.`;
      caption.textContent=`${stars} ${count===1?'shows':'show'} ${books(total)} in all.`;
      const graph=`<div class="mlm-book-key">${shelf(scale)}${key}</div>
        <div class="mlm-book-stars" role="img" aria-label="${alt}">${star.repeat(count)}</div>`;
      display(graph,`${count} × ${scale} = ${total}`,`${plural(count,'group')} of ${scale} = ${books(total)}`,false);
      sliders.forEach(({minus,plus,limit},i)=>{
        minus.setAttribute('aria-disabled',String(values[i]===1));
        plus.setAttribute('aria-disabled',String(values[i]===limit));
      });
    }
    const reset=document.createElement('button');
    reset.type='button';
    reset.textContent='Reset';
    reset.addEventListener('click',()=>{
      values[0]=a;
      values[1]=b;
      sliders.forEach(({slider},i)=>slider.set(values[i],false));
      draw();
    });
    controls.append(reset);
    draw();

    // The plot counts one observation per X. Indexing quarter-inch ticks keeps lengths exact.
    const labels=['2','2¼','2½','2¾','3'];
    const names=['No','One','Two','Three','Four','Five','Six','Seven','Eight'];
    plot.querySelector('.mlm-caption').textContent='Pick a length, then record one nail.';
    lengthPlot(plot,plot.querySelector('.mlm-controls'),{
      title:'Nail',item:'nail',items:'Nails',unit:'inches',steps:labels.length,format:n=>labels[n-1],
      initial:[],choice:1,capacity:names.length-1,canClear:true,includeEmpty:true,resetMessage:'Empty plot restored.',
      icon:path('M7 22L25 4L30 9L12 26L4 27Z','#305249',1.5,'#9bb4b2')+
        path('M19 4L22 1L34 13L31 16Z','#305249',1.5,'#c4d2ce'),
      reading(n,count) {
        const length=labels[n-1]+' inches';
        if (count===1) return `One nail measures ${length}.`;
        return `${names[count]} nails ${count?'each ':''}measure ${length}.`;
      }
    });
    plot.querySelector('.mlm-plot-axis').append(' · Steps of ¼ inch');
    const spoken=['Two','Two and a quarter','Two and a half','Two and three quarters','Three'];
    plot.querySelectorAll('input[type=radio]').forEach((tick,i)=>{
      tick.setAttribute('aria-description',spoken[i]+' inches');
    });
  }

  function coordinate(x,y) {
    const n=Math.max(5,Math.ceil(Math.max(Math.abs(x),Math.abs(y)))), step=62/n;
    const ox=180,oy=86;
    let lines='';
    for(let i=-n;i<=n;i++) {
      if(i===0) continue;
      lines+=path(`M${ox+step*i} ${oy-62}v124 M${ox-62} ${oy-step*i}h124`,'#c0cdb0',.8);
    }
    lines+=path(`M${ox-73} ${oy}h146 M${ox} ${oy-73}v146`,colors.green,1.6);
    lines+=path(`M${ox+step*x} ${oy}v${-step*y}H${ox}`,colors.gold,2,'none','stroke-dasharray="3 3"');
    return lines+circle(ox+step*x,oy-step*y,5,colors.gold,colors.ink)+label(ox+87,oy,'x',13)+label(ox+11,oy-73,'y',13)+label(ox-9,oy+11,0,10)+label(ox+62,oy+11,n,10)+label(ox-13,oy-62,n,10);
  }

  function angle(degrees) {
    const x=148,y=117,r=77,end=rad(-degrees);
    return path(`M${x+26} ${y} A26 26 0 0 0 ${x+26*Math.cos(end)} ${y+26*Math.sin(end)} L${x} ${y}Z`,colors.gold,1,'#e8d399')+
      path(`M${x+r} ${y} L${x} ${y} L${x+r*Math.cos(end)} ${y+r*Math.sin(end)}`,colors.green,4)+circle(x,y,5,colors.gold,colors.ink)+label(270,79,`${degrees}°`,21);
  }

  function balance(left,right) {
    const tilt=clamp((right-left)*3,-17,17);
    const leftY=71-tilt,rightY=71+tilt;
    const pan=(cx,cy,value) => path(`M${cx} ${cy} l-22 29h44Z`,colors.green,1.6)+path(`M${cx-24} ${cy+29}q24 26 48 0Z`,colors.green,1.4,'#c8d3ae')+label(cx,cy+50,value,15);
    return path('M180 69v65 M157 138h46',colors.ink,5)+path(`M90 ${leftY} L270 ${rightY}`,colors.ink,4)+circle(180,71,5,colors.gold,colors.ink)+pan(90,leftY,left)+pan(270,rightY,right);
  }

  // Orthographic projection of the six gridded faces of a prism. Hidden
  // faces are culled using transformed normals before the remaining faces draw.
  function prism(w,d,h,turn) {
    const yaw=rad(turn), pitch=rad(26), c=Math.cos(yaw),s=Math.sin(yaw);
    const camera=([x,y,z]) => {
      const horizontal=x*c-z*s, toward=x*s+z*c;
      return [horizontal,-y*Math.cos(pitch)+toward*Math.sin(pitch),toward*Math.cos(pitch)+y*Math.sin(pitch)];
    };
    const verts=[];
    for(const x of [0,w])for(const y of [0,h])for(const z of [0,d])verts.push(camera([x,y,z]));
    const ext = axis=>[Math.min(...verts.map(p=>p[axis])),Math.max(...verts.map(p=>p[axis]))];
    const [x0,x1]=ext(0),[y0,y1]=ext(1), unit=Math.min(255/(x1-x0),137/(y1-y0),37);
    const project = p=>{
      const [x,y]=camera(p);
      return [180+(x-(x0+x1)/2)*unit,85+(y-(y0+y1)/2)*unit].map(compact).join(' ');
    };
    const faces=[
      [[0,1,0],w,d,(u,v)=>[u,h,v],'#cdddac'],[[0,-1,0],w,d,(u,v)=>[u,0,v],'#748d6b'],
      [[1,0,0],d,h,(u,v)=>[w,v,u],'#a2bb83'],[[-1,0,0],d,h,(u,v)=>[0,v,u],'#a2bb83'],
      [[0,0,1],w,h,(u,v)=>[u,v,d],'#83a082'],[[0,0,-1],w,h,(u,v)=>[u,v,0],'#83a082']
    ];
    return faces.filter(([normal])=>camera(normal)[2]>1e-7).map(([,cols,rows,point,fill])=>{
      const line=(u1,v1,u2,v2)=>path(`M${project(point(u1,v1))}L${project(point(u2,v2))}`,'#4c705b',.9);
      let result=path(`M${project(point(0,0))}L${project(point(cols,0))}L${project(point(cols,rows))}L${project(point(0,rows))}Z`,'#47694e',1.3,fill);
      for(let i=1;i<cols;i++) result+=line(i,0,i,rows);
      for(let i=1;i<rows;i++) result+=line(0,i,cols,i);
      return result;
    }).join('');
  }

  function clockFace(minutes) {
    const x=180,y=86, r=63;
    const hand=(a,l,color,width)=>path(`M${x} ${y}L${x+l*Math.sin(rad(a))} ${y-l*Math.cos(rad(a))}`,color,width);
    return circle(x,y,r,'#fbf5da',colors.green)+array(12,i=>{
      const t=i*Math.PI/6;
      return label(x+Math.sin(t)*50,y-Math.cos(t)*50,i||12,11);
    })+hand(minutes/2,31,colors.ink,4)+hand(minutes*6,44,colors.gold,3)+circle(x,y,4,colors.green);
  }

  function hundredths(value) {
    return array(100,i=>{
      const x=115+(i%10)*13,y=20+Math.floor(i/10)*13;
      const square=rect(x,y,13,13,i+1<=value?colors.leaf:'#faf7e4',colors.green);
      return square+(value>i&&value<i+1?rect(x+.6,y+.6,11.8*(value-i),11.8,colors.leaf):'');
    });
  }

  function fractionProduct(rows,cols) {
    return array(6,i=>{
      const r=Math.floor(i/2),c=i%2;
      const color=r<rows&&c<cols?'#527f64':r<rows?'#b4d1ad':c<cols?'#ecd79d':'#fbf7e5';
      return rect(130+c*50,24+r*42,50,42,color,colors.green);
    });
  }

  function circularPoint(x,y,realAxis=false) {
    const ox=180,oy=86,r=56;
    return circle(ox,oy,r,'#e5edd8',colors.line)+path('M104 86H256 M180 14V157',colors.green,1.2)+
      path(`M${ox} ${oy}L${ox+r*x} ${oy-r*y}`,colors.gold,2.8)+circle(ox+r*x,oy-r*y,5,colors.green,colors.ink)+
      label(265,86,realAxis?'Re':'x',12)+label(197,19,realAxis?'Im':'y',12);
  }

  function dial(degrees) {
    const x=180,y=86,r=60,t=rad(-degrees),ex=x+r*Math.cos(t),ey=y+r*Math.sin(t);
    return circle(x,y,r,'#fbf6df',colors.green)+
      path(`M${x} ${y} H${x+r} A${r} ${r} 0 0 0 ${ex} ${ey}Z`,colors.green,1.5,colors.pale)+
      path(`M${x+r} ${y}A${r} ${r} 0 0 0 ${ex} ${ey}`,colors.gold,4)+circle(x,y,3,colors.ink)+label(278,80,degrees+'°',15);
  }

  function reflection(distance) {
    const left=180-distance*10, right=180+distance*10;
    return path('M180 15V155',colors.gold,2,'none','stroke-dasharray="4 4"')+
      path(`M${left} 62l-16 43h35Z`,colors.green,2,colors.pale)+
      path(`M${right} 62l16 43h-35Z`,colors.green,2,colors.leaf)+
      path(`M${left} 48H${right}`,colors.green,1)+label(180,153,'Mirror line',12);
  }

  function triangle(a,b,hyp) {
    const scale=Math.min(172/b,106/a);
    const w=b*scale,h=a*scale,x=180-w/2,y=86+h/2;
    return path(`M${x} ${y}v${-h}L${x+w} ${y}Z`,colors.green,2,colors.pale)+
      path(`M${x} ${y-9}h9v9`,colors.green,1.4)+label(x-16,y-h/2,a,14)+label(180,y+14,b,14)+label(193,y-h/2-12,hyp,14);
  }

  // A surface of revolution, rendered as depth-sorted quadrilaterals.
  function roundSolid(shape,turn) {
    const profile = shape==='Sphere'
      ? Array.from({length:15},(_,i)=>[3*Math.cos(i*Math.PI/14-Math.PI/2),3*Math.sin(i*Math.PI/14-Math.PI/2)])
      : shape==='Cylinder' ? [[0,-3],[3,-3],[3,3],[0,3]] : [[0,-3],[3,-3],[0,3]];
    const slices=24, tilt=rad(19), faces=[];
    const vertex=(i,j)=>{
      const t=2*Math.PI*i/slices+rad(turn), [radius,y]=profile[j];
      const x=radius*Math.cos(t), z=radius*Math.sin(t);
      return [180+20*x,87+20*(-y*Math.cos(tilt)+z*Math.sin(tilt)),z*Math.cos(tilt)+y*Math.sin(tilt)];
    };
    for(let j=0;j<profile.length-1;j++)for(let i=0;i<slices;i++) {
      const points=[vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1)];
      const t=2*Math.PI*(i+.5)/slices+rad(turn),light=clamp(.6-.16*Math.cos(t)+.17*Math.sin(t)+.13*j/profile.length,0,1);
      const fill=`rgb(${Math.round(93+94*light)} ${Math.round(127+77*light)} ${Math.round(100+64*light)})`;
      faces.push({z:points.reduce((sum,p)=>sum+p[2],0),svg:path('M'+points.map(p=>p.slice(0,2).map(compact).join(' ')).join('L')+'Z',fill,.75,fill)});
    }
    return faces.sort((a,b)=>a.z-b.z).map(face=>face.svg).join('');
  }

  function chart(points,index,fn) {
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const x0=Math.min(0,...xs),x1=Math.max(x0+1,...xs),y0=Math.min(0,...ys),y1=Math.max(y0+1,...ys);
    const px=x=>50+(x-x0)/(x1-x0)*260, py=y=>135-(y-y0)/(y1-y0)*103;
    let image='';
    for(let i=0;i<=4;i++) image+=path(`M50 ${32+i*103/4}h260`,'#c8d4b9',.9);
    image+=path(`M50 ${py(0)}H310 M${px(0)} 27V141`,colors.green,1.5);
    image+=label(35,32,compact(y1),11)+label(35,135,compact(y0),11)+label(50,153,compact(x0),11)+label(310,153,compact(x1),11);
    if(fn) {
      const line=Array.from({length:65},(_,i)=>{const x=x0+(x1-x0)*i/64;return [px(x),py(fn(x))].map(compact).join(' ');});
      image+=path('M'+line.join('L'),colors.green,2);
    }
    image+=points.map(([x,y],i)=>circle(px(x),py(y),i===index?6:3.4,i===index?colors.gold:colors.leaf,colors.green)).join('');
    return image;
  }

  function typeValue(text) {
    const match=String(text).trim().replace(/−/g,'-').replace(/,/g,'').match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s+[a-zA-Z]+|%)?$/);
    return match ? Number(match[1]) : NaN;
  }

  const expeditionKitLimit = {
    label: 'Kit limit', coefficients: [1, 1], capacity: 6, unit: 'kit', story: 'There is room for at most 6 kits in all.'
  };
  const expeditionWeight = {
    label: 'Weight limit', coefficients: [2, 1], capacity: 8, unit: 'weight unit',
    story: 'Water kits weigh 2 units each and food kits weigh 1. The crew can carry up to 8 weight units.'
  };
  const expeditionScenarios = [
    {
      name: 'Packing limits',
      objective: [3, 2],
      limits: [expeditionKitLimit, expeditionWeight]
    },
    {
      name: 'Tied vertices',
      objective: [2, 3],
      limits: [
        { label: 'Space limit', coefficients: [2, 3], capacity: 12, unit: 'space unit', story: 'Water kits use 2 space units each and food kits use 3. The crew has 12 space units.' },
        expeditionWeight
      ]
    },
    {
      name: 'Whole-kit comparison',
      objective: [3, 2],
      rewardStep: 0.5,
      limits: [
        { label: 'Kit limit', coefficients: [1, 1], capacity: 5, unit: 'kit', story: 'There is room for at most 5 kits in all.' },
        { label: 'Weight limit', coefficients: [4, 2], capacity: 15, unit: 'weight unit', story: 'Water kits weigh 4 units each and food kits weigh 2. The crew can carry up to 15 weight units.' }
      ],
      continuousBound: 'Half the weight limit gives 2x + y ≤ 7.5. Add x + y ≤ 5 to get 3x + 2y ≤ 12.5. Both limits hold with equality at (2.5, 2.5).',
      wholeKitBound: 'For each whole x, choose the largest feasible y. Each extra food kit adds 2 points. Four water kits alone weigh 16 units, so x cannot be 4 or higher.'
    }
  ];
  const dot = ([a,b],[x,y]) => a*x+b*y;
  const pointName = ([x,y]) => `(${compact(x)}, ${compact(y)})`;
  const linearTerms = ([a,b]) => `${a===1?'':a}x + ${b===1?'':b}y`;

  function expeditionReading(scenario,reward) {
    const { limits, objective } = scenario;
    const [first, second] = limits;
    const [a,b] = first.coefficients, [c,d] = second.coefficients;
    const determinant = a*d-b*c;
    const corner = [(first.capacity*d-b*second.capacity)/determinant, (a*second.capacity-first.capacity*c)/determinant];
    const xMax = Math.min(first.capacity/a, second.capacity/c);
    const yMax = Math.min(first.capacity/b, second.capacity/d);
    const vertices = [[0,0],[0,yMax],corner,[xMax,0]];
    const rewards = vertices.map(point=>dot(objective,point));
    const maximum = Math.max(...rewards);
    const contacts = [];
    vertices.forEach((point,i)=>{
      const j = (i+1)%vertices.length;
      const start = rewards[i], end = rewards[j];
      if (start===reward) contacts.push(point);
      if (reward>Math.min(start,end) && reward<Math.max(start,end)) {
        const portion = (reward-start)/(end-start);
        contacts.push(point.map((value,axis)=>value+portion*(vertices[j][axis]-value)));
      }
    });
    const wholePlans = [];
    const wholeRows = [];
    for (let x=0; x<=xMax; x++) {
      const maxY = Math.floor(Math.min((first.capacity-a*x)/b, (second.capacity-c*x)/d));
      wholeRows.push({ x, maxY, reward: dot(objective,[x,maxY]) });
      for (let y=0; y<=maxY; y++) wholePlans.push([x,y]);
    }
    const wholeMaximum = Math.max(...wholeRows.map(row=>row.reward));
    return {
      scenario, vertices, rewards, reward, maximum, contacts, wholePlans, wholeRows, wholeMaximum,
      wholeOptima: wholeRows.filter(row=>row.reward===wholeMaximum).map(row=>[row.x,row.maxY]),
      line: [[0,reward/objective[1]],[reward/objective[0],0]],
      equation: linearTerms(objective) + ' = ' + reward
    };
  }
  const transferReading = expeditionReading({
    objective: [5, 3],
    limits: [
      expeditionKitLimit,
      { label: 'Weight limit', coefficients: [4, 2], capacity: 17, unit: 'weight unit', story: 'Water kits weigh 4 units each and food kits weigh 2. The crew can carry up to 17 weight units.' }
    ]
  },0);

  function readExpeditionEntry(value) {
    const text = String(value ?? '').trim().replace('−','-');
    const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ? Number(text) : NaN;
    const error = !text ? 'Enter a number.' : Number.isFinite(number) ? '' : 'Enter a valid number.';
    return { text, number, error };
  }

  function assessExpeditionTransfer(water,food,reward) {
    const entries = [water,food,reward].map(readExpeditionEntry);
    const fieldErrors = entries.map(entry=>entry.error);
    if (fieldErrors.some(Boolean)) return { kind:'invalid', fieldErrors };
    const [x,y,reported] = entries.map(entry=>entry.number);
    const hasFraction = entry => /\.\d*[1-9]/.test(entry.text);
    if (x<0 || y<0 || entries.slice(0,2).some(hasFraction)) {
      return { kind:'whole-kits', feedback:'Use nonnegative whole numbers for both kit counts. Fractional quantities belong to the continuous model.' };
    }
    const plan = [x,y];
    const { limits, objective } = transferReading.scenario;
    const used = limits.map(limit=>dot(limit.coefficients,plan));
    const violations = limits.filter((limit,i)=>used[i]>limit.capacity);
    if (violations.length) {
      const reasons = violations.map(limit=>
        `The ${limit.label.toLowerCase()} is ${plural(limit.capacity,limit.unit)}. This plan uses ${plural(dot(limit.coefficients,plan),limit.unit)}.`);
      return { kind:'infeasible', feedback:reasons.join(' ') };
    }
    const earned = dot(objective,plan);
    const best = earned===transferReading.wholeMaximum;
    const [a,b] = objective;
    const calculation = `${a} × ${x} + ${b} × ${y} = ${earned}`;
    if (reported!==earned || hasFraction(entries[2])) {
      const result = best ? 'is the best whole-kit plan' : 'fits both limits';
      return { kind:'reward', feedback:`${pointName(plan)} ${result}. Its reward is ${calculation} points. Check your reward entry.` };
    }
    if (!best) {
      return { kind:'suboptimal', feedback:`${pointName(plan)} fits both limits and earns ${earned} points. A feasible whole-kit plan earns more. Compare the best reward for different whole water-kit counts.` };
    }
    return { kind:'correct', feedback:`Correct. ${pointName(plan)} uses ${plural(used[0],'kit')} and ${plural(used[1],'weight unit')}, and earns ${calculation} points. It is the unique best whole-kit plan.` };
  }

  window.ExpeditionOptimization = {
    read:(scenarioIndex,reward)=>expeditionReading(expeditionScenarios[scenarioIndex],reward),
    transfer:transferReading,
    assessTransfer:assessExpeditionTransfer
  };

  function expeditionContact(reading) {
    const { reward, maximum, contacts, wholeMaximum, wholeOptima } = reading;
    const hasGap = maximum > wholeMaximum;
    if (!contacts.length) return `No feasible intersection at reward ${reward}. The last feasible reward is ${maximum}.`;
    if (reward===maximum && contacts.length===2)
      return `The line lies along the optimal edge from ${pointName(contacts[0])} to ${pointName(contacts[1])}. Every point on that edge earns reward ${reward}.`;
    if (reward===maximum && hasGap)
      return `Last contact at ${pointName(contacts[0])}, the continuous optimum at reward ${reward}. This point needs fractional kit counts.`;
    if (reward===maximum) return `Last contact at ${pointName(contacts[0])}, the only optimal point at reward ${reward}.`;
    if (contacts.length===1) return `The line touches the feasible region at ${pointName(contacts[0])}. Try a higher reward.`;
    if (hasGap) {
      const segment = `At reward ${reward}, the feasible segment runs from ${pointName(contacts[0])} to ${pointName(contacts[1])}.`;
      return reward===wholeMaximum ? segment+` The square marks ${pointName(wholeOptima[0])}, the unique optimal whole-kit plan.` : segment;
    }
    return 'The line crosses the feasible region. Raise the reward to find the last contact.';
  }

  function expeditionGraph(reading, selected, description) {
    const xAt = x=>35+21*x, yAt = y=>193-21*y;
    const screen = ([x,y])=>[compact(xAt(x)),compact(yAt(y))].join(' ');
    const segment = (points,stroke,width,attrs)=>path('M'+points.map(screen).join('L'),stroke,width,'none',attrs);
    const { scenario, vertices, contacts, wholePlans, wholeMaximum, wholeOptima, line, equation, reward, maximum } = reading;
    const hasGap = maximum > wholeMaximum;
    let art = path('M'+vertices.map(screen).join('L')+'Z',colors.green,1.5,colors.pale);
    for (let i=1;i<=8;i++) {
      art+=path(`M${xAt(i)} 25V193 M35 ${yAt(i)}H203`,'#becbb2',.7);
    }
    art+=path('M35 25V193H203',colors.ink,1.5);
    for (const tick of [0,2,4,6,8]) {
      art+=label(xAt(tick),207,tick,11);
      if (tick) art+=label(21,yAt(tick),tick,11);
    }
    art+=label(220,193,'x',13)+label(35,12,'y',13);
    for (const [index,limit] of scenario.limits.entries()) {
      const [a,b] = limit.coefficients;
      const dash = hasGap && index===1 ? '1.5 3' : '4 3';
      const dashArray = `stroke-dasharray="${dash}"`;
      art+=segment([[0,limit.capacity/b],[limit.capacity/a,0]],'#546b80',1.4,dashArray);
      if (hasGap) {
        const keyX = 15+105*index;
        art+=path(`M${keyX} 225h16`,'#546b80',1.4,'none',dashArray);
        art+=label(keyX+61,225,`${linearTerms(limit.coefficients)} ≤ ${limit.capacity}`,11);
      }
    }
    art+=wholePlans.map(([x,y])=>circle(xAt(x),yAt(y),1.8,colors.green)).join('');
    art+=segment(line,'#a04529',2.5,'data-objective-line=""');
    if (contacts.length===2) art+=segment(contacts,'#8b321c',4.6,'data-feasible-segment=""');
    art+=vertices.map(([x,y],i)=>circle(xAt(x),yAt(y),i===selected?6:3.4,i===selected?colors.gold:colors.leaf,colors.ink)).join('');
    if (contacts.length===1) {
      const [[x,y]] = contacts;
      art+=`<circle cx="${xAt(x)}" cy="${yAt(y)}" r="8" fill="none" stroke="#8b321c" stroke-width="2" data-contact-point=""/>`;
    }
    if (contacts.length===2 && reward===maximum) {
      const mid = contacts[0].map((value,i)=>(value+contacts[1][i])/2);
      art+=circle(xAt(mid[0]),yAt(mid[1]),4,'#fff8dc','#8b321c');
    }
    if (hasGap && reward===wholeMaximum) {
      const [x,y] = wholeOptima[0];
      art+=path(`M${xAt(x)-5} ${yAt(y)-5}h10v10h-10Z`,colors.ink,2,'none','data-whole-kit-optimum=""');
    }
    const limitsText = hasGap ? ' Limits are '+scenario.limits.map(limit=>`${linearTerms(limit.coefficients)} ≤ ${limit.capacity}`).join(' and ')+'.' : '';
    const name = 'Feasible region and reward line. '+equation+'. '+description+limitsText;
    return `<svg class="mlm-svg" viewBox="0 0 235 ${hasGap?238:222}" role="img" aria-label="${escape(name)}">${art}</svg>`;
  }

  function activityArt(lesson,index,turn) {
    const {id,model}=lesson, {rows}=model.activity,row=rows[index];
    const n=typeValue(row.input);
    switch(id) {
      case 'g6-nets': return prism(2,3,n,turn);
      case 'g10-solids': return prism(n,n,n,turn);
      case 'g11-radicals': return prism(Math.cbrt(n),Math.cbrt(n),Math.cbrt(n),turn);
      case 'g10-model': return prism(4,3,n,turn);
      case 'g8-solids': return roundSolid(row.input,turn);
      case 'g7-scale': return grid(2*n,3*n);
      case 'g6-ratios': {
        const dots=(amount,y,color)=>array(amount,k=>circle(180+(k-(amount-1)/2)*17,y,6,color,colors.ink));
        return dots(2*n,61,'#80a7b7')+dots(3*n,111,'#e3bd62')+label(180,32,'Blue pigment',12)+label(180,140,'Yellow pigment',12);
      }
      case 'g6-data': {
        const data=[1,2,2,3,n];
        return path('M26 106H334',colors.green,2)+array(13,i=>{
          const x=26+308*i/12;
          return path(`M${x} 103v8`,colors.green,1.2)+label(x,123,i,10);
        })+array(data.length,i=>circle(26+308*data[i]/12,96-data.slice(0,i).filter(v=>v===data[i]).length*11,4.5,colors.leaf,colors.green));
      }
      case 'g7-chance': return fraction(n,8);
      case 'g6-integers': return numberLine(0,n);
      case 'g7-signed': return numberLine(-2.5,compact(-2.5+n));
      case 'g8-transform': {
        const pts=[[5,1],[-2,1],[4,2]];
        return coordinate(...pts[index]);
      }
      case 'g12-vectors': return coordinate(3,n);
      case 'g12-matrices': return coordinate(...[[4,3],[-3,2],[2,-3]][index]);
      case 'g8-distance': {
        const [a,b]=row.input.split(',').map(Number);
        return triangle(a,b,Math.hypot(a,b));
      }
      case 'g10-trig': return triangle(3,4,5)+label(217,126,'θ',13);
      case 'g10-circles': return dial(parseFloat(row.input));
      case 'g10-probability': return fraction(...[[5,12],[3,8],[8,20]][index]);
      case 'g12-polar':
      case 'g11-complex':
      case 'g11-trig': return circularPoint(...[[1,0],[0,1],[-1,0],[0,-1]][index],id==='g11-complex');
      case 'g11-systems': {
        const r=47,oy=89,unit=r/5;
        const base=circle(180,oy,r,'#e7efda',colors.green)+path('M108 89H252 M180 18v139',colors.line,1);
        const crossing=Math.sqrt(Math.max(0,25-n*n))*unit;
        return base+path(`M108 ${oy-n*unit}H252`,colors.gold,2)+(n<=5?circle(180+crossing,oy-n*unit,4,colors.ink)+circle(180-crossing,oy-n*unit,4,colors.ink):'');
      }
      case 'g9-factoring': return grid(n+2,n+3);
    }
    const points=rows.map(r=>[typeValue(r.input),typeValue(r.output)]);
    if(points.every(pair=>pair.every(Number.isFinite))) {
      const curves={'g9-quadratics':x=>x*(6-x),'g9-features':x=>x*(4-x),'g11-polynomials':x=>(x-2)**2*(x+1),'g7-proportion':x=>5*x,'g8-slope':x=>5+2*x,'g8-functions':x=>1+2*x};
      return chart(points,index,curves[id]);
    }
    return '';
  }

  function stepPlayback(root,container,count,show) {
    let timer=null,index=0;
    const play=document.createElement('button');
    play.type='button';play.className='mlm-action';play.textContent='Play steps';
    function stop() {
      window.clearTimeout(timer);timer=null;play.textContent='Play steps';play.setAttribute('aria-pressed','false');
    }
    function step() {
      if(!root.isConnected||index===count-1) {stop();return;}
      show(++index);
      timer=window.setTimeout(step,1600);
    }
    play.setAttribute('aria-pressed','false');
    play.addEventListener('click',()=>{
      if(timer!==null) {stop();return;}
      index=0;show(index);play.textContent='Pause steps';play.setAttribute('aria-pressed','true');
      timer=window.setTimeout(step,1200);
    });
    if(count>1) container.append(play);
    function select(next) { stop();index=next;show(index); }
    return {select,stop};
  }

  function activityView(lesson, root,controls,display) {
    const {activity}=lesson.model, rows=activity.rows;
    const selector=document.createElement('fieldset');
    selector.className='mlm-options';
    selector.innerHTML=`<legend>${escape(activity.label)}</legend><div class="mlm-switch">${rows.map(r=>`<button type="button" aria-pressed="false">${escape(r.input)}</button>`).join('')}</div>`;
    controls.before(selector);
    const buttons=[...selector.querySelectorAll('button')];
    let index=0,turn=32;
    const solid=['g8-solids','g10-solids','g6-nets','g11-radicals','g10-model'].includes(lesson.id);
    const draw=(animate=true)=>{
      const row=rows[index];
      const art=activityArt(lesson,index,turn);
      const diagram=art ? illustration(art,`${activity.label} ${row.input}, ${row.output}`) :
        `<div class="mlm-rows">${rows.map((r,i)=>`<div class="mlm-row${i===index?' active':''}">${escape(r.input)}<b>${escape(r.output)}</b></div>`).join('')}</div>`;
      display(diagram,row.output,row.note,animate);
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
    };
    const {select}=stepPlayback(root,selector.querySelector('.mlm-switch'),rows.length,next=>{index=next;draw();});
    buttons.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
    if(solid) {
      const spin=range(controls,'Rotate model',turn,0,360,1,v=>{turn=v;draw(false);},v=>v+'°');
      enableDrag(root,spin);
    }
    draw(false);
  }

  function expeditionLimits(limits) {
    return '<ul>'+limits.map(limit=>
      `<li><strong>${escape(limit.label)} ${linearTerms(limit.coefficients)} ≤ ${limit.capacity}</strong>. ${escape(limit.story)}</li>`).join('')+'</ul><p>Both kit counts are nonnegative. x ≥ 0 and y ≥ 0.</p>';
  }

  function expeditionTable({wholeRows,wholeMaximum}) {
    return `<table>
      <caption>Largest feasible y for each whole x</caption>
      <thead><tr><th scope="col">Water kits x</th><th scope="col">Food kits y</th><th scope="col">Reward</th></tr></thead>
      <tbody>${wholeRows.map(row=>`<tr${row.reward===wholeMaximum?' class="mlm-expedition-best"':''}><th scope="row">${row.x}</th><td>${row.maxY}</td><td>${row.reward}</td></tr>`).join('')}</tbody>
    </table>`;
  }

  function expeditionComparison(container,reading) {
    const { scenario, vertices, rewards, maximum, wholeMaximum, wholeOptima } = reading;
    container.hidden = !scenario.continuousBound;
    if (container.hidden) {
      container.replaceChildren();
      return;
    }
    const contact = vertices[rewards.indexOf(maximum)];
    const bestPlan = wholeOptima[0];
    const up = contact.map(Math.ceil), down = contact.map(Math.floor);
    const [kits,weight] = scenario.limits;
    const [a,b] = scenario.objective;
    const choices = [up,down,bestPlan];
    container.innerHTML = `
      <h3>Compare the two optima</h3>
      <p><strong>Continuous maximum ${maximum} points</strong> at ${pointName(contact)}.</p>
      <p>${escape(scenario.continuousBound)}</p>
      <p><strong>Whole-kit maximum ${wholeMaximum} points</strong> at ${pointName(bestPlan)}.</p>
      <p>${escape(scenario.wholeKitBound)}</p>
      ${expeditionTable(reading)}
      <p>The gap is <strong>${maximum} − ${wholeMaximum} = ${maximum-wholeMaximum} points</strong>.</p>
      <p>Rounding ${maximum} up to ${Math.ceil(maximum)} moves the reward line beyond the feasible region.</p>
      <fieldset class="mlm-options">
        <legend>Which whole-kit plan earns the most reward within both limits?</legend>
        <div class="mlm-switch">${choices.map(plan=>`<button type="button" aria-pressed="false">${pointName(plan)}</button>`).join('')}</div>
      </fieldset>
      <p role="status" aria-atomic="true"></p>`;
    const feedback = [
      `Rounding up to ${pointName(up)} uses ${plural(dot(kits.coefficients,up),kits.unit)} and ${plural(dot(weight.coefficients,up),weight.unit)}. It breaks both limits.`,
      `Rounding down to ${pointName(down)} fits both limits. It earns just ${a} × ${down[0]} + ${b} × ${down[1]} = ${dot(scenario.objective,down)} points.`,
      `${pointName(bestPlan)} fits both limits and earns ${wholeMaximum} points. The table shows the best reward for each whole x, so no other whole-kit plan earns as much.`
    ];
    const buttons = [...container.querySelectorAll('button')];
    const status = container.querySelector('[role=status]');
    buttons.forEach((button,i)=>button.addEventListener('click',()=>{
      buttons.forEach((choice,j)=>choice.setAttribute('aria-pressed',String(i===j)));
      status.textContent=feedback[i];
    }));
  }

  function expeditionTransferView(root) {
    const { scenario, vertices, rewards, maximum, wholeMaximum, wholeOptima } = transferReading;
    const [kitLimit,weightLimit] = scenario.limits;
    const contact = vertices[rewards.indexOf(maximum)];
    const objective = linearTerms(scenario.objective);
    const fieldLabels = [
      { name:'water', label:'Water kits (x)' },
      { name:'food', label:'Food kits (y)' },
      { name:'reward', label:'Reward points' }
    ];
    const transfer = document.createElement('details');
    transfer.className = 'mlm mlm-expedition-comparison mlm-expedition-transfer';
    transfer.innerHTML = `
      <summary>Fresh packing problem</summary>
      <p>Find the feasible whole-kit plan that earns the most points. Enter your water kits, food kits, and reward.</p>
      <div class="mlm-expedition-limits">${expeditionLimits(scenario.limits)}</div>
      <p><strong>Reward ${objective}</strong></p>
      <form aria-label="Fresh packing problem">
        <div class="mlm-expedition-transfer-fields">
          ${fieldLabels.map(({name,label})=>`<div>
            <label>${escape(label)}<input name="${name}" inputmode="decimal" autocomplete="off"></label>
            <p id="expedition-${name}-error" class="mlm-expedition-field-error" hidden></p>
          </div>`).join('')}
        </div>
        <button type="submit" class="mlm-action">Check packing plan</button>
        <p class="mlm-expedition-transfer-feedback" role="status" aria-atomic="true" tabindex="-1"></p>
      </form>
      <details class="mlm-expedition-solution">
        <summary>Show worked solution</summary>
        <div></div>
      </details>`;
    const form = transfer.querySelector('form');
    const feedback = form.querySelector('[role=status]');
    const fields = fieldLabels.map(({name,label})=>({
      label, input:form.elements.namedItem(name), error:form.querySelector('#expedition-'+name+'-error')
    }));
    let submitted = false;
    function showFeedback(message) {
      if (feedback.textContent!==message) feedback.textContent=message;
    }
    function showError({input,error},message) {
      if (error.textContent===message) return;
      error.textContent=message;
      error.hidden=!message;
      if (message) {
        input.setAttribute('aria-invalid','true');
        input.setAttribute('aria-describedby',error.id);
      } else {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    }
    fields.forEach(field=>field.input.addEventListener('input',()=>{
      if (!submitted) return;
      showError(field,readExpeditionEntry(field.input.value).error);
      showFeedback('Answer changed. Check the plan again.');
    }));
    form.addEventListener('submit',event=>{
      event.preventDefault();
      submitted=true;
      const result = assessExpeditionTransfer(...fields.map(field=>field.input.value));
      fields.forEach((field,i)=>showError(field,result.fieldErrors?.[i] ?? ''));
      const invalid = fields.filter((_,i)=>result.fieldErrors?.[i]);
      if (invalid.length) {
        const names = new Intl.ListFormat('en').format(invalid.map(field=>field.label.toLowerCase()));
        showFeedback('Check '+names+'.');
        invalid[0].input.focus();
      } else {
        showFeedback(result.feedback);
        feedback.focus();
      }
    });
    const solution = transfer.querySelector('.mlm-expedition-solution');
    solution.addEventListener('toggle',()=>{
      const body = solution.lastElementChild;
      if (!solution.open || body.hasChildNodes()) return;
      body.innerHTML = `
        <p><strong>Continuous maximum ${maximum} points</strong> at ${pointName(contact)}.</p>
        <p>Add ${linearTerms(kitLimit.coefficients)} ≤ ${kitLimit.capacity} and ${linearTerms(weightLimit.coefficients)} ≤ ${weightLimit.capacity} to get ${objective} ≤ ${maximum}. At ${pointName(contact)}, the crew has ${plural(kitLimit.capacity,kitLimit.unit)} weighing ${plural(weightLimit.capacity,weightLimit.unit)}. Both limits are tight.</p>
        <p>For each whole x, take the largest feasible y. Another food kit adds 3 points. Five water kits alone weigh 20 units, above the 17-unit weight limit.</p>
        ${expeditionTable(transferReading)}
        <p><strong>Whole-kit maximum ${wholeMaximum} points</strong> at ${pointName(wholeOptima[0])}. The gap is ${maximum} − ${wholeMaximum} = ${plural(maximum-wholeMaximum,'point')}. The continuous reward is a whole number even though the kit counts are fractional.</p>`;
    });
    root.after(transfer);
  }

  function expeditionView(root,controls,display) {
    root.classList.add('mlm-expedition');
    root.setAttribute('aria-label','Expedition reward line experiment');
    const stage=root.querySelector('.mlm-stage');
    const setup=document.createElement('div');
    setup.innerHTML=`<fieldset class="mlm-options"><legend>Expedition scenario</legend><div class="mlm-switch">${expeditionScenarios.map(scenario=>
      `<button type="button" aria-pressed="false">${escape(scenario.name)}</button>`).join('')}</div></fieldset><div class="mlm-expedition-limits"></div>`;
    stage.before(setup,controls);
    stage.querySelector('[aria-live]').insertAdjacentHTML('beforeend','<p class="mlm-note mlm-expedition-optima"></p>');
    stage.insertAdjacentHTML('beforeend','<p class="mlm-cue">Shading shows the continuous region. Dots mark feasible whole-kit plans. The orange line marks your reward and dashed lines show the resource limits.</p>');
    const limits=setup.querySelector('.mlm-expedition-limits');
    const optima=stage.querySelector('.mlm-expedition-optima');
    const scenarios=[...setup.querySelectorAll('button')];
    let scenario=0,reward=12,selected=0;

    const selector=document.createElement('fieldset');
    selector.className='mlm-options';
    selector.innerHTML='<legend>Feasible corner</legend><div class="mlm-switch">'+array(4,()=>'<button type="button" aria-pressed="false"></button>')+'</div>';
    root.append(selector);
    const vertices=[...selector.querySelectorAll('button')];
    const reading=document.createElement('div');
    reading.setAttribute('aria-live','polite');
    reading.setAttribute('aria-atomic','true');
    reading.innerHTML='<p class="mlm-result"></p><p class="mlm-note"></p>';
    root.append(reading);
    const comparison=document.createElement('section');
    comparison.className='mlm-expedition-comparison';
    comparison.setAttribute('aria-label','Compare the two optima');
    root.append(comparison);
    expeditionTransferView(root);

    function setText(node,text) {
      if(node.textContent!==text) node.textContent=text;
    }
    function draw() {
      const result=expeditionReading(expeditionScenarios[scenario],reward);
      const detail=expeditionContact(result);
      display(expeditionGraph(result,selected,detail),result.equation,detail,false);
      let explanation='';
      if(reward===result.maximum && result.maximum===result.wholeMaximum) {
        const plans=result.wholeOptima.map(pointName);
        if(result.contacts.length===2) {
          const mid=result.contacts[0].map((value,i)=>(value+result.contacts[1][i])/2);
          explanation=`The midpoint ${pointName(mid)} also earns reward ${reward} in the continuous model. ${plans.join(' and ')} are the only optimal whole-kit plans.`;
        } else {
          explanation=`The optimal point ${plans[0]} is also a whole-kit plan.`;
        }
      }
      setText(optima,explanation);
      vertices.forEach((button,i)=>{
        setText(button,pointName(result.vertices[i]));
        button.setAttribute('aria-pressed',String(selected===i));
      });
      const plan=result.vertices[selected];
      const [first,second]=result.scenario.limits;
      setText(reading.firstElementChild,'Reward '+result.rewards[selected]);
      setText(reading.lastElementChild,`${pointName(plan)} uses ${plural(dot(first.coefficients,plan),first.unit)} and ${plural(dot(second.coefficients,plan),second.unit)}.`);
    }
    const {select}=stepPlayback(root,selector.querySelector('.mlm-switch'),vertices.length,index=>{selected=index;draw();});
    vertices.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
    const objective=range(controls,'Objective value',reward,0,16,1,value=>{reward=value;draw();},value=>value+' reward points');

    function chooseScenario(index) {
      scenario=index;
      scenarios.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===scenario)));
      const definition=expeditionScenarios[scenario];
      const { limits: constraints, rewardStep=1 }=definition;
      limits.innerHTML=expeditionLimits(constraints);
      objective.input.step=rewardStep;
      objective.set(Math.round(reward/rewardStep)*rewardStep,false);
      reward=Number(objective.input.value);
      expeditionComparison(comparison,expeditionReading(definition,reward));
      select(0);
    }
    scenarios.forEach((button,i)=>button.addEventListener('click',()=>chooseScenario(i)));
    chooseScenario(0);
  }

  const observatoryInstruments = [
    { name:'Instrument A', mean:50, sd:5, choices:[40,50,55,60] },
    { name:'Instrument B', mean:80, sd:4, choices:[72,76,80,84,88] }
  ];
  const observatoryAxis = [-4,4];
  const observatoryRegions = {center:'Center',outside:'Both tails',lower:'Lower tail',upper:'Upper tail'};
  const observatoryViews = {normal:'Normal model',recorded:'Recorded readings'};
  const observatorySample = [78,78,78,78,88];
  const signedZ = z => z===0 ? '0' : (z<0?'−':'+')+Math.abs(z);
  const observatoryInterval = (mean,sd,band) => [mean-band*sd,mean+band*sd];

  function observatoryReading(rawValues,band,region='center') {
    // Keep percentage arithmetic in hundredths so the smallest tail is exactly 0.15% in the readout.
    const center=[6800,9500,9970][band-1];
    const coverage=center/100, outsideCoverage=(10000-center)/100, tailCoverage=(10000-center)/200;
    const endpoints=[-band,band];
    const lower=[observatoryAxis[0],endpoints[0]], upper=[endpoints[1],observatoryAxis[1]];
    const spans={center:[endpoints],outside:[lower,upper],lower:[lower],upper:[upper]};
    const shares={center:coverage,outside:outsideCoverage,lower:tailCoverage,upper:tailCoverage};
    return {
      band, endpoints, coverage, outsideCoverage, tailCoverage, region, spans:spans[region], regionCoverage:shares[region],
      readings:observatoryInstruments.map(({name,mean,sd},i)=>({
        name, mean, sd, raw:rawValues[i], z:(rawValues[i]-mean)/sd,
        interval:observatoryInterval(mean,sd,band)
      }))
    };
  }

  function observatoryRecorded(band,region='center') {
    const total=observatorySample.length;
    const mean=observatorySample.reduce((sum,raw)=>sum+raw,0)/total;
    const deviations=observatorySample.map(raw=>raw-mean);
    const squares=deviations.map(value=>value**2);
    const sumOfSquares=squares.reduce((sum,value)=>sum+value,0);
    const variance=sumOfSquares/total, sd=Math.sqrt(variance);
    const interval=observatoryInterval(mean,sd,band);
    const [lo,hi]=interval;
    const observations=observatorySample.map((raw,i)=>{
      const location=raw<lo?'lower':raw>hi?'upper':'center';
      const counted=region===location || (region==='outside' && location!=='center');
      return {raw,z:deviations[i]/sd,location,counted};
    });
    const count=observations.filter(item=>item.counted).length;
    return {total,mean,deviations,squares,sumOfSquares,variance,sd,interval,observations,count,percent:count*100/total};
  }
  window.ObservatoryCalibration = { read:observatoryReading, recorded:observatoryRecorded };

  function observatoryBounds(region,[lo,hi]) {
    if (region==='outside') return `below ${lo} or above ${hi}`;
    if (region==='lower') return `below ${lo}`;
    if (region==='upper') return `above ${hi}`;
    return `from ${lo} to ${hi}`;
  }

  function observatoryComparison([a,b]) {
    const aDistance=Math.abs(a.z), bDistance=Math.abs(b.z);
    if (a.z===b.z) return `Both readings share z = ${signedZ(a.z)} and are equally far from their means.`;
    if (aDistance===bDistance) return 'Both readings are equally far from their means, on opposite sides of zero.';
    const [farther,nearer]=aDistance>bDistance?[a,b]:[b,a];
    return `In this normal model, ${farther.name} is farther from its mean. It is ${plural(Math.abs(farther.z),'standard deviation')} away, compared with ${Math.abs(nearer.z)} for ${nearer.name}.`;
  }

  function observatoryGraph({readings,endpoints,region,spans,regionCoverage}) {
    const [axisLo,axisHi]=observatoryAxis;
    const axisY=132, xAt=z=>180+36*z, yAt=z=>compact(axisY-104*Math.exp(-z*z/2));
    const curve=(lo,hi)=>Array.from({length:(hi-lo)*16+1},(_,i)=>{
      const z=lo+i/16;
      return xAt(z)+' '+yAt(z);
    }).join('L');
    let art=spans.map(([lo,hi])=>path(`M${xAt(lo)} ${axisY}L${curve(lo,hi)}L${xAt(hi)} ${axisY}Z`,'none',0,'#acbc94',
      `data-normal-band="" data-lo="${lo}" data-hi="${hi}"`)).join('');
    const cutoffs=spans.flat().filter(z=>z!==axisLo && z!==axisHi);
    for (const z of cutoffs) {
      art+=path(`M${xAt(z)} ${yAt(z)}V${axisY}`,colors.green,1.5,'none','stroke-dasharray="4 3"');
    }
    art+=path(`M${xAt(0)} ${yAt(0)}V${axisY}`,colors.green,1.3,'none','stroke-dasharray="3 3" data-z-zero=""');
    art+=path('M'+curve(axisLo,axisHi),colors.ink,2.5);
    art+=path(`M${xAt(axisLo)} ${axisY}H${xAt(axisHi)}`,colors.ink,1.7,'none','data-z-axis=""');
    for (let z=axisLo;z<=axisHi;z++) {
      art+=path(`M${xAt(z)} ${axisY}v5`,colors.ink,1.2)+label(xAt(z),148,signedZ(z),13);
    }
    if (region!=='center') {
      for (const [lo,hi] of spans) {
        const lower=lo===axisLo;
        const edge=xAt(lower?lo:hi), direction=lower?-1:1, side=lower?'lower':'upper';
        art+=path(`M${xAt(lo)} 159H${xAt(hi)}`,colors.green,3);
        art+=path(`M${edge-direction} 155L${edge+8*direction} 159L${edge-direction} 163Z`,
          colors.green,1,colors.green,`data-tail-continuation="${side}"`);
      }
    }
    art+=label(180,168,'z (standard deviations)',13);
    const [a,b]=readings;
    art+=`<g data-instrument="B" data-z="${b.z}" transform="translate(${xAt(b.z)} ${yAt(b.z)})">${path('M0 -8L8 0L0 8L-8 0Z','#8b4526',2,'#fff8dc')}${label(15,-12,'B',14,'#793c25')}</g>`;
    art+=`<g data-instrument="A" data-z="${a.z}" transform="translate(${xAt(a.z)} ${yAt(a.z)})">${circle(0,0,4.7,'#245666','#fff8dc')}${label(-15,-12,'A',14,'#224b56')}</g>`;
    const marks=readings.map(reading=>`${reading.name} reading ${reading.raw} has z = ${signedZ(reading.z)}.`).join(' ');
    const bounds=observatoryBounds(region,endpoints.map(z=>'z = '+signedZ(z)));
    const shading=region==='center'?'Shaded band':'Shaded region';
    const continuation=region==='center'?'':' The shading continues beyond the plotted scale.';
    return illustration(art,`Standard normal bell curve on a fixed z-axis from −4 to +4. ${marks} ${shading} ${bounds} contains about ${regionCoverage}% of readings in this model.${continuation}`);
  }

  function observatoryAlertExample({band,coverage,outsideCoverage,tailCoverage,readings:[a,b]}) {
    const [low,high]=b.interval;
    return `<h3>Instrument B alert example</h3>
      <p>Mean ${b.mean} and SD ${b.sd} give cutoffs ${low} and ${high} at ${plural(band,'standard deviation')}.</p>
      <p>The central percentage is approximate. For both tails, 100% − ${coverage}% ≈ ${outsideCoverage}%. A symmetric normal curve splits this share equally. ${outsideCoverage}% ÷ 2 ≈ ${tailCoverage}% in each tail.</p>
      <dl>
        <div><dt>High-only alert</dt><dd>Above ${high}, about ${tailCoverage}%.</dd></div>
        <div><dt>Low-only alert</dt><dd>Below ${low}, about ${tailCoverage}%.</dd></div>
        <div><dt>Alert at either extreme</dt><dd>Below ${low} or above ${high}, about ${outsideCoverage}%.</dd></div>
      </dl>
      <p>The same z-cutoffs for Instrument A are ${a.interval[0]} and ${a.interval[1]}.</p>`;
  }

  function observatoryRecordedPanel() {
    const {total,mean,deviations,squares,sumOfSquares,variance,sd}=observatoryRecorded(1);
    const panel=document.createElement('section');
    panel.className='mlm-normal-reading mlm-normal-recorded';
    panel.setAttribute('aria-label','Recorded readings comparison');
    panel.innerHTML=`<h3>Recorded readings comparison</h3>
      <p>Count the five recorded readings from Instrument B.</p>
      <div class="mlm-normal-observed-summary" role="status" aria-atomic="true"></div>
      <ol class="mlm-normal-samples" role="list" aria-label="Five recorded observations"></ol>
      <p>88 is above the one-SD cutoff of 84. At two SDs, 88 is the upper endpoint and counts in the inclusive center. The upper tail counts readings strictly above 88.</p>
      <h4>Mean and population standard deviation</h4>
      <p>Mean = (${observatorySample.join(' + ')}) ÷ ${total} = ${mean}.</p>
      <p>Deviations from ${mean} are ${deviations.slice(0,-1).map(signedZ).join(', ')}, and ${signedZ(deviations.at(-1))}.</p>
      <p>The squared deviations ${squares.join(', ')} add to ${sumOfSquares}. Divide by all ${total} readings. Population variance = ${sumOfSquares} ÷ ${total} = ${variance}. Population SD = √${variance} = ${sd}.</p>
      <p>The recorded readings and Instrument B’s normal model share a mean and standard deviation, so their cutoffs match. Expected coverage depends on the distribution’s shape. The recorded fraction counts only these five observations.</p>`;
    return panel;
  }

  function showObservatoryRecorded(panel,{band,region,regionCoverage}) {
    const {interval,observations,count,total,percent}=observatoryRecorded(band,region);
    const inclusion=region==='center'?' inclusive':'';
    panel.querySelector('[role=status]').innerHTML=`
      <p>Raw interval <strong>[${interval.join(', ')}]</strong></p>
      <p>Count readings ${observatoryBounds(region,interval)}${inclusion}.</p>
      <p>Recorded readings <strong>${count}/${total} (${percent}%)</strong></p>
      <p>Normal model <strong>About ${regionCoverage}%</strong></p>`;
    panel.querySelector('ol').innerHTML=observations.map(({raw,z,location,counted},i)=>
      `<li data-counted="${counted}"><span>Reading ${i+1}</span><strong>${raw}</strong><span>z = ${signedZ(z)}</span><span>${observatoryRegions[location]}</span>${counted?'<b>Counted</b>':''}</li>`).join('');
  }

  function observatoryView(root,controls,display) {
    root.classList.add('mlm-normal');
    root.setAttribute('aria-label','Observatory normal model');
    const stage=root.querySelector('.mlm-stage');
    stage.before(controls);
    stage.querySelector('[aria-live]').insertAdjacentHTML('beforeend','<p class="mlm-normal-comparison"></p>');
    stage.insertAdjacentHTML('beforeend','<p class="mlm-cue">A is a circle. B is a diamond.</p>');
    const comparison=stage.querySelector('.mlm-normal-comparison');
    const readings=document.createElement('div');
    readings.className='mlm-normal-readings';
    const example=document.createElement('section');
    example.className='mlm-normal-reading mlm-normal-alert';
    example.setAttribute('aria-label','Instrument B alert example');
    const normalPane=document.createElement('div');
    normalPane.append(stage,readings,example);
    const recordedPane=observatoryRecordedPanel();
    root.append(normalPane,recordedPane);
    const raw=observatoryInstruments.map(instrument=>instrument.mean);
    let band=1,region='center',view='normal';

    function choose(labelText,values,selected,name,update,playback=false) {
      const group=document.createElement('fieldset');
      group.className='mlm-options';
      group.innerHTML=`<legend>${escape(labelText)}</legend><div class="mlm-switch">${values.map(value=>
        `<button type="button" aria-pressed="${value===selected}">${escape(name(value))}</button>`).join('')}</div>`;
      const buttons=[...group.querySelectorAll('button')];
      const show=index=>{
        buttons.forEach((option,i)=>option.setAttribute('aria-pressed',String(i===index)));
        update(values[index]);
        draw();
      };
      const {select,stop}=playback ? stepPlayback(root,group.querySelector('.mlm-switch'),values.length,show) : {select:show};
      buttons.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
      controls.append(group);
      return {group,stop};
    }

    function draw() {
      const result=observatoryReading(raw,band,region);
      const showRecorded=view==='recorded';
      normalPane.hidden=showRecorded;
      recordedPane.hidden=!showRecorded;
      instrumentControls.forEach(({group})=>{group.hidden=showRecorded;});
      if (showRecorded) {
        showObservatoryRecorded(recordedPane,result);
        return;
      }
      const [lo,hi]=result.endpoints;
      const [a,b]=result.readings;
      const location=region==='center'?`within ${plural(band,'standard deviation')}`:
        region==='outside'?'in both tails':'in the '+observatoryRegions[region].toLowerCase();
      const description=region==='center'?`the shaded band spans z = ${signedZ(lo)} to ${signedZ(hi)}.`:
        `the shaded region is ${observatoryBounds(region,result.endpoints.map(z=>'z = '+signedZ(z)))}. Arrows show it continues beyond the plotted scale.`;
      display(observatoryGraph(result),`About ${result.regionCoverage}% ${location}`,
        `A is at z = ${signedZ(a.z)} and B is at z = ${signedZ(b.z)}. In this approximately normal model, ${description}`,false);
      const relation=observatoryComparison(result.readings);
      if (comparison.textContent!==relation) comparison.textContent=relation;
      readings.innerHTML=result.readings.map(({name,raw,mean,sd,z,interval})=>{
        const distance=z===0 ? 'At its mean.' : `${plural(Math.abs(z),'standard deviation')} ${z<0?'below':'above'} its mean.`;
        return `<section class="mlm-normal-reading" aria-label="${escape(name)} readout">
          <h3>${escape(name)}</h3>
          <p>Reading <strong>${raw}</strong> · Mean ${mean} · SD ${sd}</p>
          <p class="mlm-normal-z"><strong>z = (${raw} − ${mean}) / ${sd} = ${signedZ(z)}</strong></p>
          <p>${distance}</p>
          <p>Raw interval <strong>[${interval.join(', ')}]</strong></p>
          ${region==='center'?'':`<p>Shaded raw readings <strong>${observatoryBounds(region,interval)}</strong></p>`}
        </section>`;
      }).join('');
      example.innerHTML=observatoryAlertExample(result);
    }
    choose('Observatory view',Object.keys(observatoryViews),view,value=>observatoryViews[value],value=>{
      view=value;
      if (view==='recorded') instrumentControls[0].stop();
    });
    const instrumentControls=observatoryInstruments.map((instrument,i)=>
      choose(instrument.name+' readings',instrument.choices,raw[i],String,value=>{raw[i]=value;},i===0));
    choose('Standard deviation band',[1,2,3],band,value=>plural(value,'standard deviation'),value=>{band=value;});
    choose('Shaded region',Object.keys(observatoryRegions),region,value=>observatoryRegions[value],value=>{region=value;});
    draw();
  }

  const trialScores=[1,2,3,4,5,6];
  const trialGroupSize=3;
  const sumTrialScores=scores=>scores.reduce((sum,value)=>sum+value,0);

  function trialAssignment(a) {
    const b=trialScores.filter(score=>!a.includes(score));
    const sumA=sumTrialScores(a), sumB=sumTrialScores(b);
    return {a,b,sumA,sumB,differenceNumerator:sumA-sumB};
  }

  const trialAssignments=[];
  for (let i=0;i<trialScores.length-2;i++) {
    for (let j=i+1;j<trialScores.length-1;j++) {
      for (let k=j+1;k<trialScores.length;k++) {
        trialAssignments.push(trialAssignment([trialScores[i],trialScores[j],trialScores[k]]));
      }
    }
  }
  const trialExamples=[[4,5,6],[1,5,6],[1,2,3]].map(trialAssignment);
  function trialDifferenceCounts(assignments) {
    const counts=new Map();
    for (const {differenceNumerator} of assignments) {
      counts.set(differenceNumerator,(counts.get(differenceNumerator)??0)+1);
    }
    return counts;
  }
  const trialFrequencies=[...trialDifferenceCounts(trialAssignments)].sort(([a],[b])=>a-b);

  const trialTailRules={
    'two-sided':{
      label:'Two-sided',formula:'|D| ≥ |d|',margin:(draw,observed)=>Math.abs(draw)-Math.abs(observed),
      counted:['Farther away','farther'],excluded:['Closer','closer']
    },
    upper:{
      label:'Upper',formula:'D ≥ d',margin:(draw,observed)=>draw-observed,
      counted:['Above d','above'],excluded:['Below d','below']
    },
    lower:{
      label:'Lower',formula:'D ≤ d',margin:(draw,observed)=>observed-draw,
      counted:['Below d','below'],excluded:['Above d','above']
    }
  };

  function trialTailDecision(numerator,observed,rule) {
    // All differences use thirds, so the comparisons include ties exactly.
    const margin=rule.margin(numerator,observed);
    if (margin===0) return {inTail:true,tied:true,relation:'At threshold',reason:'tie'};
    const inTail=margin>0;
    const [relation,reason]=inTail?rule.counted:rule.excluded;
    return {inTail,tied:false,relation,reason};
  }

  function trialTailCounts(rows) {
    let atThreshold=0,extreme=0;
    for (const {inTail,tied,frequency=1} of rows) {
      if (tied) atThreshold+=frequency;
      if (inTail) extreme+=frequency;
    }
    return {atThreshold,beyond:extreme-atThreshold,extreme};
  }

  function trialReading(example,reshuffle,direction='two-sided') {
    const observed=trialExamples[example], rule=trialTailRules[direction];
    const frequencies=trialFrequencies.map(([numerator,frequency])=>({numerator,frequency,
      ...trialTailDecision(numerator,observed.differenceNumerator,rule)}));
    return {observed,reshuffled:trialAssignments[reshuffle],direction,frequencies,
      ...trialTailCounts(frequencies),total:trialAssignments.length};
  }

  function trialRandomWords(seed) {
    let state=seed>>>0;
    return ()=>{
      // Step the seed and mix each word with the MurmurHash3 32-bit finalizer.
      state=(state+0x9e3779b9)>>>0;
      let word=Math.imul(state^(state>>>16),0x85ebca6b);
      word=Math.imul(word^(word>>>13),0xc2b2ae35);
      return (word^(word>>>16))>>>0;
    };
  }

  function sampleTrialAssignments(count,nextWord) {
    const size=trialAssignments.length;
    const limit=Math.floor(2**32/size)*size;
    return Array.from({length:count},()=>{
      // Each complete block gives every assignment one index. Discard the short final block.
      let word=nextWord();
      while (word>=limit) word=nextWord();
      return trialAssignments[word%size];
    });
  }

  function seededTrialAssignments(seed,count) {
    return sampleTrialAssignments(count,trialRandomWords(seed));
  }

  function trialSimulatedTail(assignments,observed,direction='two-sided') {
    const rule=trialTailRules[direction];
    const draws=assignments.map(assignment=>({assignment,...trialTailDecision(assignment.differenceNumerator,observed,rule)}));
    return {draws,...trialTailCounts(draws),total:draws.length};
  }

  function trialSeedEstimates(reading,samples) {
    const {observed,direction,extreme,total}=reading;
    return [...samples].map(([seed,assignments])=>{
      const simulated=trialSimulatedTail(assignments,observed.differenceNumerator,direction);
      const errorNumerator=simulated.extreme*total-extreme*simulated.total;
      return {seed,simulated,errorPoints:100*errorNumerator/(simulated.total*total)};
    });
  }

  function trialSignificanceOutcome(count,total,level) {
    // Compare the count ratio with level / 100 before formatting either percent.
    const margin=100*count-level*total;
    if (margin===0) return 'equal';
    return margin<0?'below':'above';
  }

  const trialSignificanceLevels=[1,5,10];
  const trialSignificanceLabels={equal:'Meets α at equality',below:'Meets α',above:'Above α'};
  // Keep the plan's case order independent of the simulation's example order.
  const trialPlanCases=new Map([[0,'Case 1'],[2,'Case 2'],[1,'Case 3']]);
  const trialPlanQuestions={
    upper:'Does Group A score higher than Group B?',
    lower:'Does Group A score lower than Group B?',
    'two-sided':'Do the groups differ in either direction?'
  };

  function trialPlanEvidence(direction,level,example=0) {
    const {observed,frequencies,extreme,total}=trialReading(example,0,direction);
    return {observed,frequencies,extreme,total,outcome:trialSignificanceOutcome(extreme,total,level),
      boundaries:frequencies.filter(row=>row.tied).map(row=>row.numerator)};
  }

  function trialFrequencyComparison(reading,assignments) {
    const counts=trialDifferenceCounts(assignments);
    return {
      exactTotal:reading.total, simulatedTotal:assignments.length,
      bins:reading.frequencies.map(({numerator,frequency,inTail,tied})=>({numerator,exact:frequency,
        simulated:counts.get(numerator)??0,inTail,tied}))
    };
  }

  window.ExpeditionTrial={read:trialReading,assignments:trialAssignments,
    sample:sampleTrialAssignments,draw:seededTrialAssignments,simulatedTail:trialSimulatedTail,
    seedEstimates:trialSeedEstimates,frequencyComparison:trialFrequencyComparison,
    significanceOutcome:trialSignificanceOutcome,planEvidence:trialPlanEvidence};

  function trialThirds(n,signed=false) {
    const sign=n<0?'−':signed&&n>0?'+':'';
    const magnitude=Math.abs(n);
    return sign+(magnitude%trialGroupSize===0?magnitude/trialGroupSize:magnitude+'/'+trialGroupSize);
  }

  function trialGroups({a,b,sumA,sumB}) {
    return `<div class="mlm-trial-groups">${[[a,sumA],[b,sumB]].map(([scores,sum],i)=>
      `<div class="mlm-trial-group">
        <strong>Group ${i===0?'A':'B'}</strong>
        <div class="mlm-trial-scores">${scores.map(score=>`<span>${score}</span>`).join(' ')}</div>
        <p>Mean ${trialThirds(sum)}</p>
      </div>`).join('')}</div>`;
  }

  function trialRuleText({observed,direction}) {
    const {label,formula}=trialTailRules[direction];
    return `${label} rule ${formula} with observed d = ${trialThirds(observed.differenceNumerator,true)}.`;
  }

  function trialDotMark({inTail,tied}) {
    if (tied) return path('M 0,-8 L 8,0 L 0,8 L -8,0 Z',colors.ink,1.4,'#e3b66d');
    return circle(0,0,6,inTail?colors.green:'none',colors.ink,1.5);
  }

  function trialDotPlot(reading,upper,lower) {
    const {frequencies,extreme,total,observed}=reading;
    const signed=trialThirds(observed.differenceNumerator,true);
    const min=frequencies[0].numerator, max=frequencies.at(-1).numerator;
    const x=n=>20+(n-min)*320/(max-min);
    const axis=95;
    const boundaries=frequencies.filter(row=>row.tied);
    const guides=boundaries.map(({numerator})=>
      `<g data-boundary="${numerator}">${path(`M ${x(numerator)},25 V ${axis}`,'#956525',1.5,'none','stroke-dasharray="4 3"')}</g>`).join('');
    const ticks=[...frequencies.map(row=>row.numerator),0].map(numerator=>{
      const left=x(numerator), isZero=numerator===0;
      const top=isZero?axis-7:axis-4, bottom=isZero?axis+14:axis+4;
      return `<g data-tick="${numerator}">${path(`M ${left},${top} V ${bottom}`,colors.ink,1.3)}
        ${label(left,isZero?130:113,trialThirds(numerator,true),13.5)}</g>`;
    }).join('');
    const dots=frequencies.map(row=>array(row.frequency,index=>
      `<g data-assignment-dot data-numerator="${row.numerator}" data-in-tail="${row.inTail}" data-tied="${row.tied}"
        transform="translate(${x(row.numerator)},${axis-18-index*18})">${trialDotMark(row)}</g>`)).join('');
    const ties=boundaries.map(({numerator,frequency})=>
      `D = ${trialThirds(numerator,true)} (${plural(frequency,'assignment')})`).join(' and ');
    const key=[
      {name:'Outside tail',inTail:false,tied:false},
      {name:'Counted',inTail:true,tied:false},
      {name:'Boundary tie (counts)',inTail:true,tied:true}
    ];
    return `<figure class="mlm-trial-dot-plot">
      <figcaption id="mlm-trial-plot-title">Signed assignment dot plot</figcaption>
      <svg class="mlm-trial-dot-chart" viewBox="0 0 360 142" role="img" focusable="false"
        aria-labelledby="mlm-trial-plot-title" aria-describedby="mlm-trial-plot-summary">
        ${guides}${path(`M 15,${axis} H 345`,colors.ink,1.5)}${ticks}${dots}
      </svg>
      <ul class="mlm-trial-dot-key" aria-label="Dot symbols">${key.map(mark=>
        `<li><svg viewBox="-10 -10 20 20" aria-hidden="true" focusable="false">${trialDotMark(mark)}</svg>${mark.name}</li>`).join('')}</ul>
      <p id="mlm-trial-plot-summary">Each dot is one assignment. ${trialRuleText(reading)} <strong>${extreme} of ${total} assignments count.</strong>
        Included ties at ${ties}.</p>
      <p class="mlm-trial-overlap">The upper and lower rules together cover all ${total} assignments. Both include the
        ${plural(upper.atThreshold,'assignment')} at D = ${signed}, so <strong>${upper.extreme} + ${lower.extreme} = ${total} + ${upper.atThreshold}</strong>.</p>
    </figure>`;
  }

  function trialDistribution(reading) {
    const {frequencies,total}=reading;
    return `<p id="mlm-trial-distribution-rule">${trialRuleText(reading)}</p>
    <table aria-describedby="mlm-trial-distribution-rule">
      <caption>Signed differences from all ${total} assignments</caption>
      <thead><tr><th scope="col">A − B</th><th scope="col">Frequency</th><th scope="col">Relative to threshold</th><th scope="col">Counts?</th></tr></thead>
      <tbody>${frequencies.map(({numerator,frequency,inTail,relation})=>
        `<tr data-in-tail="${inTail}"><th scope="row">${trialThirds(numerator,true)}</th><td>${frequency}</td><td>${relation}</td><td>${inTail?'Yes':'No'}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>${total}</td><td></td><td></td></tr></tfoot>
    </table>`;
  }

  function trialCountFraction(count,total) {
    return `${count.toLocaleString('en-US')}/${total.toLocaleString('en-US')}`;
  }

  function trialFraction(count,total) {
    const places=total===1000?3:2;
    return `${trialCountFraction(count,total)} = ${(count/total).toFixed(places)}`;
  }

  function trialPercent(count,total) {
    return `${100*count/total}%`;
  }

  function trialSignificanceTable(exact,estimates,level) {
    const tails=[['Exact (reference)',exact],...estimates.map(({seed,simulated})=>[`Seed ${seed}`,simulated])];
    const zeroNotes=estimates.filter(({simulated})=>simulated.extreme===0).map(({seed,simulated})=>
      `Seed ${seed} counted 0 qualifying assignments in ${simulated.total.toLocaleString('en-US')} draws.`);
    return `<table aria-describedby="mlm-trial-simulation-rule mlm-trial-significance-rule">
      <caption>Tail probabilities at α = ${level}%</caption>
      <thead><tr><th scope="col">Source</th><th scope="col">Tail probability</th><th scope="col">Decision</th></tr></thead>
      <tbody>${tails.map(([name,{extreme,total}])=>
        `<tr><th scope="row">${name}</th><td>${trialCountFraction(extreme,total)} (${trialPercent(extreme,total)})</td>
          <td>${trialSignificanceLabels[trialSignificanceOutcome(extreme,total,level)]}</td></tr>`).join('')}</tbody>
    </table>${zeroNotes.length?`<p>${zeroNotes.join(' ')}</p>`:''}`;
  }

  function trialSeedTable(estimates) {
    return `<table aria-describedby="mlm-trial-simulation-rule mlm-trial-exact-reference">
      <caption>Seed comparison</caption>
      <thead><tr><th scope="col">Seed</th><th scope="col">Simulated tail</th><th scope="col">Signed error<br>percentage points</th></tr></thead>
      <tbody>${estimates.map(({seed,simulated:{extreme,total},errorPoints})=>{
        const sign=errorPoints<0?'−':errorPoints>0?'+':'';
        return `<tr><th scope="row">Seed ${seed}</th><td>${trialCountFraction(extreme,total)} (${trialPercent(extreme,total)})</td>
          <td>${sign}${Math.abs(errorPoints)}</td></tr>`;
      }).join('')}</tbody>
    </table>`;
  }

  function trialFrequencyCell(count,total) {
    return `<td>${trialCountFraction(count,total)}
      <span class="mlm-trial-frequency-track" aria-hidden="true"><span style="width:${100*count/total}%"></span></span></td>`;
  }

  function trialFrequencyTable({exactTotal,simulatedTotal,bins}) {
    return `<p id="mlm-trial-frequency-scale">Bars share a 0% to 100% scale. A simulated zero can appear even when that difference has a positive exact chance.</p>
    <table aria-describedby="mlm-trial-simulation-rule mlm-trial-frequency-scale">
      <caption>Exact and simulated frequencies</caption>
      <colgroup><col><col span="2"><col></colgroup>
      <thead><tr><th scope="col">D</th><th scope="col">Exact<br>assignments</th><th scope="col">Simulated<br>draws</th><th scope="col">Counts?</th></tr></thead>
      <tbody>${bins.map(({numerator,exact,simulated,inTail,tied})=>
        `<tr data-in-tail="${inTail}"><th scope="row">${trialThirds(numerator,true)}</th>
          ${trialFrequencyCell(exact,exactTotal)}${trialFrequencyCell(simulated,simulatedTotal)}
          <td>${tied?'Yes (tie)':inTail?'Yes':'No'}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>${trialCountFraction(exactTotal,exactTotal)}</td>
        <td>${trialCountFraction(simulatedTotal,simulatedTotal)}</td><td></td></tr></tfoot>
    </table>`;
  }

  function trialDrawTrace(draws) {
    const trace=draws.slice(0,10);
    return `<table aria-describedby="mlm-trial-simulation-rule">
      <caption>First ${trace.length} simulated draws</caption>
      <thead><tr><th scope="col">Draw</th><th scope="col">A scores</th><th scope="col">B scores</th><th scope="col">A − B</th><th scope="col">Counts?</th></tr></thead>
      <tbody>${trace.map(({assignment,reason,inTail},i)=>
        `<tr data-in-tail="${inTail}"><th scope="row">${i+1}</th><td>${assignment.a.join(', ')}</td><td>${assignment.b.join(', ')}</td>
          <td>${trialThirds(assignment.differenceNumerator,true)}</td><td>${inTail?'Yes':'No'} (${reason})</td></tr>`).join('')}</tbody>
    </table>`;
  }

  function trialChoices(container,legend,values,name,choose,selected=values[0]) {
    const fieldset=document.createElement('fieldset');
    fieldset.className='mlm-options';
    fieldset.innerHTML=`<legend>${legend}</legend><div class="mlm-switch">${values.map(value=>
      `<button type="button" aria-pressed="${value===selected}">${name(value)}</button>`).join('')}</div>`;
    const buttons=[...fieldset.querySelectorAll('button')];
    buttons.forEach((button,index)=>button.addEventListener('click',()=>{
      buttons.forEach((choice,i)=>choice.setAttribute('aria-pressed',String(i===index)));
      choose(values[index]);
    }));
    container.append(fieldset);
  }

  function trialPlanObservation({observed}) {
    return `${trialGroups(observed)}
      <p><strong>Observed difference d = ${trialThirds(observed.differenceNumerator,true)}</strong> (mean A − mean B).</p>`;
  }

  function trialPlanTail({extreme,total},direction) {
    return `<p class="mlm-trial-proportion" id="mlm-trial-plan-tail">Exact ${trialTailRules[direction].label} tail
        <strong>${trialCountFraction(extreme,total)} (${trialPercent(extreme,total)})</strong>.</p>`;
  }

  function trialPlanCutoff(numerator,direction) {
    const {formula}=trialTailRules[direction];
    return direction==='two-sided'?formula.replace('|d|',trialThirds(Math.abs(numerator))):formula.replace('d',trialThirds(numerator,true));
  }

  function trialPlanComparison({observed,extreme,total,boundaries,outcome},{direction,level}) {
    const {label}=trialTailRules[direction];
    const difference=observed.differenceNumerator;
    const cutoff=trialPlanCutoff(difference,direction);
    const opposite=(direction==='upper' && difference<0) || (direction==='lower' && difference>0);
    const evidence=outcome==='above'?'falls short of the chosen threshold':'meets the chosen threshold';
    const symbols={below:'&lt;',equal:'=',above:'&gt;'};
    return `<div class="mlm-trial-proportion" id="mlm-trial-plan-outcome">
        <p><strong>${trialPercent(extreme,total)} ${symbols[outcome]} ${level}%</strong></p>
        <p><strong>${trialSignificanceLabels[outcome]}.</strong> Using p ≤ α, the evidence ${evidence} against no effect.</p>
      </div>
      <p>Under the no-effect model, all ${total} assignments are equally likely. The ${label.toLowerCase()} rule
        <strong>${cutoff}</strong> counts assignments at least as extreme as the observed difference, including
        ${boundaries.map(numerator=>trialThirds(numerator,true)).join(' and ')} at the boundary.</p>
      ${opposite?`<p>The observed difference points opposite your planned direction. This cutoff includes ${extreme} of the ${total} assignments, giving a large one-sided tail.</p>`:''}`;
  }

  function trialPlanFrequencyTable({frequencies,total},showTail=false) {
    return `<table aria-describedby="mlm-trial-plan-count-rule">
      <caption>Signed frequencies of possible assignments</caption>
      <thead><tr><th scope="col">Difference D</th><th scope="col">Assignments</th>${showTail?'<th scope="col">Counts?</th>':''}</tr></thead>
      <tbody>${frequencies.map(({numerator,frequency,inTail})=>`<tr${showTail?` data-in-tail="${inTail}"`:''}>
        <th scope="row">${trialThirds(numerator,true)}</th><td>${frequency}</td>${showTail?`<td>${inTail?'Yes':'No'}</td>`:''}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>${total}</td>${showTail?'<td></td>':''}</tr></tfoot>
    </table>`;
  }

  function trialPlanCountExplanation({frequencies,boundaries,extreme,total},direction,qualifying) {
    const values=qualifying.map(row=>trialThirds(row.numerator,true));
    const cutoff=boundaries.map(numerator=>trialThirds(numerator,true)).join(' and ');
    const summary=qualifying.length===frequencies.length?'All ten differences qualify.'
      :`Qualifying D values are ${values.join(values.length>2?', ':' and ')}.`;
    const terms=rows=>rows.map(row=>row.frequency).join(' + ');
    const sum=qualifying.length>1?`<p>Add their frequencies in table order.<br><strong>${terms(qualifying)} = ${extreme}</strong></p>`:'';
    const tied=qualifying.filter(row=>row.tied);
    const {atThreshold}=trialTailCounts(tied);
    let overlap='';
    if (direction==='two-sided') {
      overlap=`The two boundary rows contribute <strong>${terms(tied)} = ${atThreshold}</strong> assignments.`;
    } else {
      // Every assignment belongs to at least one side. The ties belong to both.
      const other=total-extreme+atThreshold;
      const [upper,lower]=direction==='upper'?[extreme,other]:[other,extreme];
      overlap=`Upper and Lower together cover all ${total} assignments. Both include the ${plural(atThreshold,'assignment')}
        tied at ${cutoff}, so <strong>${upper} + ${lower} = ${total} + ${atThreshold}</strong>.`;
    }
    return `<div id="mlm-trial-plan-count-explanation"><p>${summary}</p>${sum}
      <p>The rule includes equality at the boundary ${cutoff}. ${overlap}</p></div>`;
  }

  function trialPlanCountView(container,continueToDecision) {
    const section=document.createElement('section');
    section.className='mlm-trial-plan-count';
    section.setAttribute('aria-labelledby','mlm-trial-plan-count-title');
    section.hidden=true;
    section.innerHTML=`<h4 id="mlm-trial-plan-count-title">Count the tail</h4>
      <p id="mlm-trial-plan-count-rule"></p>
      <div data-count-table></div>
      <form aria-label="Tail count">
        <p>Add the frequencies of the differences that meet the locked rule.</p>
        <p class="mlm-trial-plan-feedback" id="mlm-trial-plan-count-feedback" role="status" tabindex="-1"></p>
        <label>Assignments in the tail
          <input type="text" inputmode="numeric" autocomplete="off" aria-describedby="mlm-trial-plan-count-feedback">
        </label>
        <button class="mlm-action" type="submit">Check count</button>
      </form>
      <div data-count-result></div>
      <button class="mlm-action" type="button" data-count-next hidden>Continue to decision</button>`;
    container.append(section);

    const rule=section.querySelector('#mlm-trial-plan-count-rule');
    const table=section.querySelector('[data-count-table]');
    const form=section.querySelector('form'), input=form.querySelector('input');
    const feedback=form.querySelector('[role=status]');
    const result=section.querySelector('[data-count-result]');
    const next=section.querySelector('[data-count-next]');
    let evidence,direction;

    function feedbackFor(message) {
      input.setAttribute('aria-invalid','true');
      feedback.textContent=message;
      feedback.focus();
    }

    form.addEventListener('submit',event=>{
      event.preventDefault();
      const text=input.value.trim(), count=Number(text);
      if (!/^\d+$/.test(text) || count>evidence.total) {
        feedbackFor(`Enter a whole number from 0 to ${evidence.total}.`);
        return;
      }
      const qualifying=evidence.frequencies.filter(row=>row.inTail);
      if (count!==evidence.extreme) {
        const hint=count===qualifying.length?'That counts the rows. One row can represent several assignments. ':'';
        feedbackFor(hint+(direction==='two-sided'
          ?'Check both signs of D. Include differences exactly at the cutoff when you add the frequencies.'
          :'Include differences equal to the cutoff when you add the frequencies for the locked rule.'));
        return;
      }
      table.innerHTML=trialPlanFrequencyTable(evidence,true);
      result.innerHTML=`<h4 tabindex="-1" aria-describedby="mlm-trial-plan-tail mlm-trial-plan-count-explanation">Tail count confirmed</h4>
        ${trialPlanTail(evidence,direction)}
        ${trialPlanCountExplanation(evidence,direction,qualifying)}`;
      form.hidden=true;
      next.hidden=false;
      result.querySelector('h4').focus();
    });
    next.addEventListener('click',continueToDecision);

    return {
      show(reading,tailDirection) {
        evidence=reading;
        direction=tailDirection;
        const cutoff=trialPlanCutoff(evidence.observed.differenceNumerator,direction);
        rule.innerHTML=`Use the locked ${trialTailRules[direction].label} rule <strong>${cutoff}</strong>.
          D is the mean difference A − B for a possible assignment. d is the observed mean difference.`;
        table.innerHTML=trialPlanFrequencyTable(evidence);
        section.hidden=false;
      },
      reset() {
        section.hidden=true;
        form.hidden=false;
        form.reset();
        input.removeAttribute('aria-invalid');
        feedback.textContent='';
        rule.replaceChildren();
        table.replaceChildren();
        result.replaceChildren();
        next.hidden=true;
      }
    };
  }

  function trialPlanView(root) {
    const exploration=document.createElement('div');
    exploration.append(...root.childNodes);
    const opener=document.createElement('button');
    opener.type='button';
    opener.className='mlm-action mlm-trial-plan-open';
    opener.textContent='Plan a test';
    opener.setAttribute('aria-controls','mlm-trial-plan');
    exploration.prepend(opener);

    const activity=document.createElement('section');
    activity.className='mlm-trial-plan';
    activity.id='mlm-trial-plan';
    activity.setAttribute('aria-labelledby','mlm-trial-plan-title');
    activity.hidden=true;
    activity.innerHTML=`<h3 id="mlm-trial-plan-title" tabindex="-1">Plan a test</h3>
      <p>Six hikers were randomly assigned to trail signs A and B, three per sign.
        Choose the research question and significance level before seeing their scores.</p>
      <form>
        <fieldset class="mlm-options">
          <legend>Practice case</legend>
          <div class="mlm-trial-plan-options">${[...trialPlanCases].map(([example,name])=>
            `<label><input type="radio" name="example" value="${example}"${example===0?' checked':''}>${name}</label>`).join('')}</div>
        </fieldset>
        <fieldset class="mlm-options">
          <legend>Research question</legend>
          <div class="mlm-trial-plan-options mlm-trial-plan-questions">${Object.entries(trialPlanQuestions).map(([direction,question])=>
            `<label><input type="radio" name="direction" value="${direction}">${question}</label>`).join('')}</div>
        </fieldset>
        <fieldset class="mlm-options">
          <legend>Significance level (α)</legend>
          <div class="mlm-trial-plan-options">${trialSignificanceLevels.map(level=>
            `<label><input type="radio" name="level" value="${level}">${level}%</label>`).join('')}</div>
        </fieldset>
        <p class="mlm-trial-plan-feedback" role="status"></p>
        <button class="mlm-action" type="submit">Lock plan</button>
      </form>
      <div class="mlm-trial-plan-locked" hidden>
        <h4>Locked plan</h4>
        <div class="mlm-trial-plan-summary"></div>
        <div class="mlm-switch">
          <button type="button" data-reveal>Reveal result</button>
          <button type="button" data-practice>Practice the decision</button>
          <button type="button" data-count-tail>Count the tail</button>
        </div>
        <div class="mlm-trial-plan-evidence" hidden></div>
        <form class="mlm-trial-plan-check" aria-label="Practice the decision" hidden>
          <p data-compare-values></p>
          <p class="mlm-trial-plan-feedback" role="status" tabindex="-1"></p>
          <fieldset class="mlm-options">
            <legend>How does p compare with α?</legend>
            <div class="mlm-trial-plan-options">${['Below','Equal','Above'].map(label=>
              `<label><input type="radio" name="comparison" value="${label.toLowerCase()}">${label}</label>`).join('')}</div>
          </fieldset>
          <button class="mlm-action" type="submit">Check decision</button>
        </form>
      </div>
      <div class="mlm-switch mlm-trial-plan-actions">
        <button type="button" data-new-plan hidden>Start a new plan</button>
        <button type="button" data-return>Return to simulation</button>
      </div>`;
    root.append(exploration,activity);
    const title=activity.querySelector('h3'), form=activity.querySelector('form');
    const feedback=form.querySelector('[role=status]');
    const locked=activity.querySelector('.mlm-trial-plan-locked');
    const summary=activity.querySelector('.mlm-trial-plan-summary');
    const result=activity.querySelector('.mlm-trial-plan-evidence');
    const reveal=activity.querySelector('[data-reveal]'), restart=activity.querySelector('[data-new-plan]');
    const practice=activity.querySelector('[data-practice]');
    const countTail=activity.querySelector('[data-count-tail]');
    const observationActions=[reveal,practice,countTail];
    const checkForm=activity.querySelector('.mlm-trial-plan-check');
    const checkValues=checkForm.querySelector('[data-compare-values]');
    const checkFeedback=checkForm.querySelector('[role=status]');
    const counter=trialPlanCountView(locked,()=>showResult(true));
    let plan,reading;

    function startPlan() {
      plan=null;
      reading=null;
      form.reset();
      form.hidden=false;
      feedback.textContent='';
      locked.hidden=true;
      summary.replaceChildren();
      for (const action of observationActions) action.hidden=false;
      result.hidden=true;
      result.replaceChildren();
      checkForm.hidden=true;
      checkForm.reset();
      checkValues.textContent='';
      checkFeedback.textContent='';
      counter.reset();
      restart.hidden=true;
      title.focus();
    }

    opener.addEventListener('click',()=>{
      exploration.hidden=true;
      activity.hidden=false;
      startPlan();
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const choices=new FormData(form);
      const direction=choices.get('direction'), level=Number(choices.get('level'));
      if (!direction || !level) {
        feedback.textContent='Choose a research question and a significance level before locking the plan.';
        form.elements[direction?'level':'direction'][0].focus();
        return;
      }
      const example=Number(choices.get('example'));
      plan={example,direction,level};
      reading=trialPlanEvidence(direction,level,example);
      summary.innerHTML=`<p>${trialPlanQuestions[direction]}</p>
        <dl class="mlm-trial-plan-selection">
          <div><dt>Practice case</dt><dd>${trialPlanCases.get(example)}</dd></div>
          <div><dt>Tail direction</dt><dd>${trialTailRules[direction].label}</dd></div>
          <div><dt>Significance level (α)</dt><dd>${level}%</dd></div>
        </dl>`;
      form.hidden=true;
      locked.hidden=false;
      restart.hidden=false;
      reveal.focus();
    });
    function showObservation(description) {
      result.innerHTML=`<h4 tabindex="-1" aria-describedby="${description}">Observed result</h4>`
        +trialPlanObservation(reading);
      result.hidden=false;
      for (const action of observationActions) action.hidden=true;
      return result.querySelector('h4');
    }

    function showResult(practising) {
      counter.reset();
      const {direction,level}=plan;
      const description=practising?'mlm-trial-plan-tail':'mlm-trial-plan-tail mlm-trial-plan-outcome';
      const heading=showObservation(description);
      result.insertAdjacentHTML('beforeend',trialPlanTail(reading,direction));
      if (practising) {
        checkValues.textContent=`Compare p = ${trialPercent(reading.extreme,reading.total)} with your locked α = ${level}%.`;
        checkForm.hidden=false;
      } else {
        result.insertAdjacentHTML('beforeend',trialPlanComparison(reading,plan));
      }
      heading.focus();
    }

    reveal.addEventListener('click',()=>showResult(false));
    practice.addEventListener('click',()=>showResult(true));
    countTail.addEventListener('click',()=>{
      counter.show(reading,plan.direction);
      showObservation('mlm-trial-plan-count-rule').focus();
    });
    checkForm.addEventListener('submit',event=>{
      event.preventDefault();
      const answer=new FormData(checkForm).get('comparison');
      if (answer!==reading.outcome) {
        checkFeedback.textContent=answer
          ?'Compare the two percentages in order. Start with p and compare it with your locked α, then try again.'
          :'Choose Below, Equal, or Above before checking your decision.';
        checkFeedback.focus();
        return;
      }
      checkForm.hidden=true;
      result.insertAdjacentHTML('beforeend',
        '<h4 tabindex="-1" aria-describedby="mlm-trial-plan-outcome">Correct decision</h4>'+trialPlanComparison(reading,plan));
      result.querySelector('h4:last-of-type').focus();
    });
    restart.addEventListener('click',startPlan);
    activity.querySelector('[data-return]').addEventListener('click',()=>{
      activity.hidden=true;
      exploration.hidden=false;
      opener.focus();
    });
  }

  function trialSimulationView(distribution) {
    const simulation=document.createElement('section');
    simulation.className='mlm-trial-draws';
    simulation.setAttribute('aria-label','Expedition Trial simulation');
    simulation.innerHTML=`<h3>Simulate the same trial</h3>
      <p>Each draw picks one of the 20 assignments with equal chance. All 20 are available again on the next draw, so an assignment can repeat.</p>
      <div class="mlm-trial-draw-settings"></div>
      <p>Use the same seed to repeat the draws. A longer run with that seed starts with the same draws and adds more.</p>
      <div class="mlm-trial-proportion" role="status" aria-atomic="true"></div>
      <section class="mlm-trial-significance" aria-labelledby="mlm-trial-significance-title">
        <h4 id="mlm-trial-significance-title">Significance comparison</h4>
        <p>In an actual test, choose the significance level and tail direction before looking at results.</p>
        <div class="mlm-trial-significance-settings"></div>
        <p id="mlm-trial-significance-rule">Compare tail probabilities under the no-effect (null) model using <strong>p ≤ α</strong>.
          At or below α, the evidence meets the threshold against no effect. Above α, it falls short of the threshold.</p>
        <div class="mlm-trial-significance-result" aria-live="polite" aria-atomic="true"></div>
        <p>The exact tail counts all 20 assignments and serves as the reference. A short run can miss every qualifying assignment and count zero even when the exact tail is positive. The simulated decision can differ from the exact one near α.</p>
      </section>
      <div class="mlm-trial-seed-comparison"></div>
      <p>Signed error is the simulated percentage minus the exact percentage. Longer runs usually vary less across seeds. Adding draws to one run can still move its estimate farther from exact. For Lower at d = −3, Seed 7’s error grows from +1 to +1.4 percentage points between 100 and 1,000 draws.</p>
      <div class="mlm-trial-frequency-comparison"></div>
      <div class="mlm-trial-trace"></div>`;
    distribution.after(simulation);
    const settings=simulation.querySelector('.mlm-trial-draw-settings');
    const summary=simulation.querySelector('[role=status]');
    const significanceSettings=simulation.querySelector('.mlm-trial-significance-settings');
    const significanceResult=simulation.querySelector('.mlm-trial-significance-result');
    const seedComparison=simulation.querySelector('.mlm-trial-seed-comparison');
    const comparison=simulation.querySelector('.mlm-trial-frequency-comparison');
    const trace=simulation.querySelector('.mlm-trial-trace');
    const seeds=[7,2], sampleSizes=[10,100,1000];
    const drawSamples=size=>new Map(seeds.map(seed=>[seed,seededTrialAssignments(seed,size)]));
    let seed=seeds[0],samples=drawSamples(sampleSizes[0]),level=5;
    let exact,estimates;

    function renderSignificance() {
      significanceResult.innerHTML=trialSignificanceTable(exact,estimates,level);
    }

    function renderActiveSeed() {
      const rule=trialTailRules[exact.direction];
      const {simulated}=estimates.find(estimate=>estimate.seed===seed);
      summary.innerHTML=`<p id="mlm-trial-simulation-rule">${trialRuleText(exact)}</p>
        <p>Simulated tail <strong>${trialFraction(simulated.extreme,simulated.total)}</strong> (${simulated.atThreshold} at the threshold, ${simulated.beyond} ${rule.counted[0].toLowerCase()}).</p>
        <p id="mlm-trial-exact-reference">Exact tail <strong>${trialFraction(exact.extreme,exact.total)} (${trialPercent(exact.extreme,exact.total)})</strong> under random assignment and no effect.</p>`;
      comparison.innerHTML=trialFrequencyTable(trialFrequencyComparison(exact,samples.get(seed)));
      trace.innerHTML=trialDrawTrace(simulated.draws);
    }

    function render() {
      estimates=trialSeedEstimates(exact,samples);
      renderActiveSeed();
      seedComparison.innerHTML=trialSeedTable(estimates);
      renderSignificance();
    }

    trialChoices(settings,'Number of draws',sampleSizes,n=>`${n.toLocaleString('en-US')} draws`,size=>{
      samples=drawSamples(size);
      render();
    });
    trialChoices(settings,'Starting seed',seeds,n=>`Seed ${n}`,value=>{
      seed=value;
      renderActiveSeed();
    });
    trialChoices(significanceSettings,'Significance level (α)',trialSignificanceLevels,value=>`${value}%`,value=>{
      level=value;
      renderSignificance();
    },level);
    return reading=>{exact=reading;render();};
  }

  function trialView(root,controls,display) {
    root.classList.add('mlm-trial');
    root.setAttribute('aria-label','Expedition Trial randomization');
    const stage=root.querySelector('.mlm-stage');
    stage.setAttribute('role','region');
    stage.setAttribute('aria-label','Selected reshuffle');
    stage.querySelector('[aria-live]').insertAdjacentHTML('afterbegin','<p class="mlm-note mlm-trial-position"></p>');
    const positionLabel=stage.querySelector('.mlm-trial-position');
    const observed=document.createElement('section');
    observed.className='mlm-trial-observed';
    observed.setAttribute('aria-label','Observed assignment result');
    observed.innerHTML=`<div class="mlm-trial-observed-settings"></div>
      <p>Choose a direction that matches the research question before seeing the outcomes. Upper asks if A scores higher, lower asks if A scores lower, and two-sided asks if scores differ either way.</p>
      <p>D is the reshuffled mean difference A − B. The observed difference is d.</p>
      <div class="mlm-trial-observed-result" aria-live="polite" aria-atomic="true"></div>`;
    const settings=observed.querySelector('.mlm-trial-observed-settings');
    const result=observed.querySelector('.mlm-trial-observed-result');
    stage.before(observed,controls);
    const distribution=document.createElement('div');
    distribution.className='mlm-trial-distribution';
    stage.after(distribution);
    const classifySimulation=trialSimulationView(distribution);
    let example=0,reshuffle=0,direction='two-sided';

    function drawObserved() {
      const reading=trialReading(example,reshuffle,direction);
      const {observed,atThreshold,beyond,extreme,total,frequencies}=reading;
      const rule=trialTailRules[direction];
      const equalDifferences=frequencies.filter(row=>row.tied).map(row=>trialThirds(row.numerator,true));
      result.innerHTML=`${trialGroups(observed)}
        <p><strong>Observed A − B = ${trialThirds(observed.sumA)} − ${trialThirds(observed.sumB)} = ${trialThirds(observed.differenceNumerator,true)}.</strong></p>
        <p>${trialRuleText(reading)}</p>
        <p class="mlm-trial-proportion">${rule.label} tail <strong>${trialFraction(extreme,total)}</strong> under random assignment and no effect.</p>
        <p>${plural(atThreshold,'assignment')} ${atThreshold===1?'is':'are'} exactly at the threshold, with ${equalDifferences.length===1?'difference':'differences'} ${equalDifferences.join(' and ')}.
        ${plural(beyond,'assignment')} ${beyond===1?'is':'are'} ${rule.counted[0].toLowerCase()}.</p>`;
      distribution.innerHTML=trialDotPlot(reading,trialReading(example,reshuffle,'upper'),trialReading(example,reshuffle,'lower'))
        +trialDistribution(reading);
      classifySimulation(reading);
    }
    function drawReshuffle(animate=false) {
      const assignment=trialAssignments[reshuffle];
      positionLabel.textContent=`Reshuffle ${reshuffle+1} of ${trialAssignments.length}`;
      display(trialGroups(assignment),`Reshuffled A − B = ${trialThirds(assignment.differenceNumerator,true)}`,
        `A mean ${trialThirds(assignment.sumA)} − B mean ${trialThirds(assignment.sumB)}`,animate);
    }
    trialChoices(settings,'Observed assignment',trialExamples.map(({a},i)=>i),i=>`A = [${trialExamples[i].a.join(', ')}]`,value=>{
      example=value;
      drawObserved();
    });
    trialChoices(settings,'Tail direction',Object.keys(trialTailRules),value=>trialTailRules[value].label,value=>{
      direction=value;
      drawObserved();
    });
    const position=range(controls,'Reshuffle assignment',1,1,trialAssignments.length,1,value=>{
      reshuffle=value-1;
      drawReshuffle(true);
    },value=>value+' of '+trialAssignments.length);
    const buttons=document.createElement('div');
    buttons.className='mlm-switch';
    buttons.innerHTML='<button type="button">Previous reshuffle</button><button type="button">Next reshuffle</button>';
    const [previous,next]=buttons.querySelectorAll('button');
    const navigate=offset=>position.set((reshuffle+offset+trialAssignments.length)%trialAssignments.length+1);
    previous.addEventListener('click',()=>navigate(-1));
    next.addEventListener('click',()=>navigate(1));
    controls.append(buttons);
    drawObserved();
    drawReshuffle();
  }

  function range(controls,name,value,min,max,step,changed,show=String) {
    const holder=document.createElement('label');
    holder.className='mlm-control';
    holder.innerHTML=`<span>${escape(name)}<output aria-hidden="true"></output></span><input type="range" aria-label="${escape(name)}">`;
    const input=holder.querySelector('input'), output=holder.querySelector('output');
    Object.assign(input,{min,max,step,value});
    const set=(v,notify=true)=>{
      input.value=v;
      const normalized=Number(input.value);
      output.textContent=show(normalized);
      input.setAttribute('aria-valuetext',show(normalized));
      if(notify) changed(normalized);
    };
    input.addEventListener('input',()=>set(Number(input.value)));
    controls.append(holder);
    set(value,false);
    return {input,set};
  }

  function enableDrag(root,spin) {
    root.dataset.solid='true';
    const surface=root.querySelector('.mlm-art');
    let drag=null;
    surface.addEventListener('pointerdown',event=>{
      if(event.button!==0 || !event.isPrimary) return;
      drag={id:event.pointerId,x:event.clientX,turn:Number(spin.input.value)};
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove',event=>{
      if(drag?.id!==event.pointerId) return;
      spin.set(((Math.round(drag.turn+(event.clientX-drag.x)*.8)%360)+360)%360);
    });
    const stop=()=>{drag=null;};
    surface.addEventListener('lostpointercapture',stop);
    surface.addEventListener('pointercancel',stop);
    if(reducedMotion()) return;
    const motion=document.createElement('button');
    motion.className='mlm-action';motion.type='button';motion.textContent='Spin model';
    motion.setAttribute('aria-pressed','false');
    root.querySelector('.mlm-controls').append(motion);
    let frame=null;
    function endSpin() {
      window.cancelAnimationFrame(frame);frame=null;motion.textContent='Spin model';motion.setAttribute('aria-pressed','false');
    }
    motion.addEventListener('click',()=>{
      if(frame!==null) {endSpin();return;}
      const from=Number(spin.input.value), start=performance.now();
      motion.textContent='Pause spin';motion.setAttribute('aria-pressed','true');
      function animate(now) {
        if(!root.isConnected||reducedMotion()) {endSpin();return;}
        spin.set(Math.round((from+(now-start)*.043)%360));
        frame=window.requestAnimationFrame(animate);
      }
      frame=window.requestAnimationFrame(animate);
    });
    surface.addEventListener('pointerdown',endSpin);
    spin.input.addEventListener('input',endSpin);
  }

  function primaryView(lesson,root,controls,display) {
    const {model,id}=lesson;
    if(id==='k-sort') return sortingView(model,root);
    if(id==='k-join') return burrowView(model,root,controls,display);
    if(id==='1-tens') return millView(model,root);
    if(id==='2-place') return crateView(model,root);
    if(id==='1-data') return snackVoteView(model,root);
    if(id==='2-graphs') return leafPlotView(model,root,controls);
    if(id==='3-data') return scaledMapView(model,root,controls,display);
    if(id==='4-plots') return ribbonPlotView(model,root,controls);
    let {a,b}=model, c=model.c??2, turn=32, counted=0;
    let draw, interaction;
    const variable=(name,key,start,min,max,step=1,format=String)=>range(controls,name,start,min,max,step,v=>{
      if(key==='a') a=v;
      else if(key==='b') b=v;
      else c=v;
      draw();
    },format);
    const result=(art,total,note,animate=true)=>display(illustration(art,total),total,note,animate);
    if(id==='k-count') {
      draw=()=>{result(daisies(b,counted),`${counted} of ${plural(b,'daisy','daisies')} counted`,counted===b?'You counted every daisy.':'Touch the button to count the next daisy.');interaction.textContent=counted===b?'Count again':'Count one daisy';};
      interaction=document.createElement('button');
      interaction.className='mlm-action';interaction.type='button';
      interaction.addEventListener('click',()=>{counted=counted===b?0:counted+1;draw();});
      controls.append(interaction);
    } else if(id==='1-clock'||id==='2-time') {
      const isHalf=id==='1-clock',step=isHalf?30:5;
      a=(isHalf?4:8)*60+(isHalf?30:15);
      const time=m=>`${Math.floor(m/60)%12||12}:${String(m%60).padStart(2,'0')}`;
      draw=()=>result(clockFace(a),time(a),'The short hand shows hours. The long hand shows minutes.');
      variable('Time','a',a,0,720-step,step,time);
    } else if(id==='4-lines') {
      a=5;
      draw=()=>result(reflection(a),plural(a,'unit')+' on each side','Matching points lie the same distance from the mirror line.');
      variable('Distance from mirror','a',a,2,10);
    } else if(id==='4-decimals') {
      a=Math.round(100*a/b);
      draw=()=>result(hundredths(a),`${a}/100 = ${(a/100).toFixed(2)}`,'Ten small squares make one tenth of the whole.');
      variable('Shaded hundredths','a',a,0,100);
    } else if(id==='5-fraction-product') {
      a=2;b=1;
      draw=()=>result(fractionProduct(a,b),`${a}/3 × ${b}/2 = ${a*b}/6`,'The darker overlap shows the part covered by both selections.');
      variable('Rows out of three','a',a,0,3);variable('Columns out of two','b',b,0,2);
    } else if(id==='5-decimal-math') {
      draw=()=>result(hundredths(a*b),`${(a/10).toFixed(1)} × ${(b/10).toFixed(1)} = ${(a*b/100).toFixed(2)}`,`The product shades ${a*b} of one hundred squares.`);
      variable('First factor in tenths','a',a,0,10);variable('Second factor in tenths','b',b,0,10);
    } else if(id==='5-patterns') {
      c=1;
      draw=()=>result(coordinate(a*c,b*c),`(${a*c}, ${b*c})`,`After ${plural(c,'bell')}, wheel A has made ${a*c} turns and wheel B has made ${b*c}.`);
      variable('Bells','c',c,0,4);
    } else {
      switch(model.type) {
        case 'groups':
          draw=()=>result(groups(a,b),`${plural(a,'group')} of ${b} = ${a*b}`,'Count across the groups to find the total.');
          variable('Groups','a',a,1,Math.max(6,a));variable('Items per group','b',b,1,Math.max(12,b));break;
        case 'area':
          draw=()=>result(grid(a,b),id==='3-perimeter'?`Perimeter = ${2*(a+b)} units`:`${a} × ${b} = ${plural(a*b,'square unit')}`,
            id==='3-perimeter'?`The four sides measure ${a}, ${b}, ${a}, and ${b} units.`:`${plural(a,'row')} of ${plural(b,'square')}.`);
          variable('Rows','a',a,1,Math.max(10,a));variable('Columns','b',b,1,Math.max(10,b));break;
        case 'line': {
          const low=Math.min(0,a,b),high=Math.max(10,a+4,b+4);
          draw=()=>result(numberLine(a,b),`${a} ${a<b?'<':a>b?'>':'='} ${b}`,`The two marks are ${plural(Math.abs(b-a),'unit')} apart.`);
          variable('First mark','a',a,low,high);variable('Second mark','b',b,low,high);break;
        }
        case 'fraction': {
          const limit=Math.max(12,b);
          draw=()=>result(fraction(a,b),`${a}/${b}`,`${plural(a,'shaded part')}. Each whole has ${plural(b,'equal part')}.`);
          const number=variable('Shaded parts','a',a,0,Math.max(b,a)*2);
          range(controls,'Parts per whole',b,1,limit,1,v=>{
            b=v;number.input.max=b*2;a=Math.min(a,b*2);number.set(a,false);draw();
          });break;
        }
        case 'angle':
          draw=()=>result(angle(a),`${a}°`, a===0?'Zero angle':a<90?'Acute angle':a===90?'Right angle':a<180?'Obtuse angle':'Straight angle');
          variable('Angle','a',a,0,180,1,v=>v+'°');break;
        case 'plot':
          draw=()=>result(coordinate(a,b),`(${a}, ${b})`,'Read the horizontal coordinate first, then the vertical coordinate.');
          variable('Horizontal coordinate','a',a,0,Math.max(8,a));variable('Vertical coordinate','b',b,0,Math.max(8,b));break;
        case 'balance': {
          const total=a+b, fixed=a;
          draw=()=>result(balance(fixed+b,total),`${fixed} + ${b} ${fixed+b<total?'<':fixed+b>total?'>':'='} ${total}`,fixed+b===total?'Both pans hold the same amount.':'The heavier pan sits lower.');
          variable('Add to the left pan','b',b,0,total+2);break;
        }
        case 'solid': {
          draw=(animate=true)=>result(prism(a,b,c,turn),`${a} × ${b} × ${c} = ${plural(a*b*c,'cube')}`,`${plural(c,'layer')} of ${a*b} cubes. Drag the block to turn it.`,animate);
          variable('Layers','c',c,1,Math.max(c,6));
          const spin=range(controls,'Rotate block',turn,0,360,1,v=>{turn=v;draw(false);},v=>v+'°');
          enableDrag(root,spin);break;
        }
        default:return;
      }
    }
    draw();
  }

  window.mountModel=function mountModel(container,lesson) {
    if(!container || !lesson?.model) return;
    installStyles();
    const root=document.createElement('section');
    root.className='mlm';
    root.setAttribute('aria-label','Interactive mathematics model');
    const captions={'4-lines':'Slide a triangle away from the mirror line and watch its reflection.','5-decimal-math':'Multiply two decimal lengths and count hundredths of a whole.','1-clock':'Move the hands in half-hour steps.','2-time':'Move the hands in five-minute steps.'};
    root.innerHTML=`<p class="mlm-caption">${escape(captions[lesson.id]||lesson.model.caption)}</p><div class="mlm-stage"><div class="mlm-art"></div><div aria-live="polite" aria-atomic="true"><p class="mlm-result"></p><p class="mlm-note"></p></div></div><div class="mlm-controls"></div>`;
    container.replaceChildren(root);
    const stage=root.querySelector('.mlm-stage'),art=root.querySelector('.mlm-art'),value=root.querySelector('.mlm-result'),note=root.querySelector('.mlm-note');
    const controls=root.querySelector('.mlm-controls');
    function display(diagram,answer,detail,animate=true) {
      art.innerHTML=diagram;
      if(value.textContent!==String(answer)) value.textContent=answer;
      if(note.textContent!==String(detail)) note.textContent=detail||'';
      stage.classList.remove('mlm-change');
      if(animate && !reducedMotion()) {
        void stage.offsetWidth;
        stage.classList.add('mlm-change');
      }
    }
    if(lesson.model.type==='inference-randomization') {
      trialView(root,controls,display);
      const example=document.createElement('details');
      example.className='mlm-trial-simulation';
      example.innerHTML='<summary>1,000-trial simulation example</summary><div></div>';
      root.append(example);
      mountModel(example.lastElementChild,{...lesson,model:lesson.model.simulation});
      trialPlanView(root);
    }
    else if(lesson.model.type==='expedition-optimization') expeditionView(root,controls,display);
    else if(lesson.model.type==='observatory-normal') observatoryView(root,controls,display);
    else if(lesson.model.activity?.rows?.length) activityView(lesson,root,controls,display);
    else primaryView(lesson,root,controls,display);
  };
})();
