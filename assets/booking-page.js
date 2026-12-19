(function () {
  'use strict';
  const cfg = window.TABI_CONFIG || {};
  // The approved contract and pricing disclosures must be present before any payment path is shown.
  if (cfg.DIRECT_BOOKING_ENABLED !== true || !cfg.BOOKING_TERMS_VERSION || !/^https:\/\//.test(cfg.BOOKING_API_URL || '') ||
      !cfg.BOOKING_PRICE_DISCLOSURE || !cfg.BOOKING_REFUND_DISCLOSURE || !cfg.BOOKING_PLAN_LIMITS ||
      !['basic','plus','vip'].every(p=>typeof cfg.BOOKING_PLAN_LIMITS[p]==='string'&&cfg.BOOKING_PLAN_LIMITS[p].trim()) ||
      !Number.isInteger(cfg.BOOKING_MIN_NOTICE_DAYS)||cfg.BOOKING_MIN_NOTICE_DAYS<0) return;
  const common=['60-minute consultation call','Personalized itinerary PDF','Restaurant and activity recommendations','Messaging support during your selected dates'];
  const plans = {basic:{price:150,max:7,benefits:common},plus:{price:299,max:14,benefits:[...common,'5 Japanese-language assistance requests']},vip:{price:699,max:14,benefits:[...common,'10 Japanese-language assistance requests','Priority handling and phone assistance']}};
  const el=id=>document.getElementById(id),form=el('booking'),select=el('plan'),status=el('status'),button=el('submit'),accept=el('accept');
  const qp = new URLSearchParams(location.search).get('plan');
  if (Object.hasOwn(plans,qp)) select.value=qp;
  const day=86400000;
  const today=()=>new Date(Date.now()+9*3600000+cfg.BOOKING_MIN_NOTICE_DAYS*day).toISOString().slice(0,10);
  const start=el('start'),end=el('end');
  const days=()=>Math.round((Date.parse(end.value)-Date.parse(start.value))/day)+1;
  const valid=()=>Number.isInteger(days())&&days()>=1&&days()<=plans[select.value].max&&start.value>=today();
  function update(){
    const p=plans[select.value],name=select.selectedOptions[0].textContent.split(' — ')[0];
    el('summary').textContent=name+' · up to '+p.max+' consecutive support days';
    el('total').textContent='$'+p.price+' USD';
    const list=el('benefits');list.replaceChildren();
    [...p.benefits,cfg.BOOKING_PLAN_LIMITS[select.value]].forEach(line=>{const li=document.createElement('li');li.textContent=line;list.appendChild(li);});
    start.min=today();end.min=start.value||today();
    if(start.value){end.max=new Date(Date.parse(start.value)+(p.max-1)*day).toISOString().slice(0,10);}else end.removeAttribute('max');
    el('dates-summary').textContent=valid()?start.value+' to '+end.value+' · '+days()+' support day'+(days()===1?'':'s'):'Choose dates within your plan length.';
    accept.checked=false;status.textContent='';
  }
  el('price-disclosure').textContent=cfg.BOOKING_PRICE_DISCLOSURE;
  el('refund-disclosure').textContent=cfg.BOOKING_REFUND_DISCLOSURE;
  [select,start,end,el('email')].forEach(field=>field.addEventListener('change',update));
  update();el('unavailable').hidden=true;form.hidden=false;
  let previousPayload='',requestId='';
  form.addEventListener('submit',async function(e){
    e.preventDefault();if(button.disabled)return;
    if(!valid()){status.textContent='Please select a valid date range within the plan length.';return;}
    if(!accept.checked){status.textContent='Please review and accept the current terms.';return;}
    const payload={plan:select.value,start:start.value,end:end.value,email:el('email').value.trim(),accepted:true,terms_version:cfg.BOOKING_TERMS_VERSION};
    const serialized=JSON.stringify(payload);if(serialized!==previousPayload){requestId=crypto.randomUUID();previousPayload=serialized;}
    button.disabled=true;status.textContent='Preparing secure checkout…';
    try {
      const res=await fetch(cfg.BOOKING_API_URL.replace(/\/$/,'')+'/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign(payload,{request_id:requestId}))});
      const data=await res.json();
      if(!res.ok)throw new Error('unavailable');
      const url=new URL(data.checkout_url);
      if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw new Error('unverified');
      location.assign(url.href);
    }catch(err){status.textContent='Online booking could not be confirmed. Please try again or contact Arthur.';button.disabled=false;}
  });
})();
