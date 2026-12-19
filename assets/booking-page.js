(function () {
  'use strict';
  const cfg = window.TABI_CONFIG || {};
  if (cfg.DIRECT_BOOKING_ENABLED !== true || !cfg.BOOKING_TERMS_VERSION || !/^https:\/\//.test(cfg.BOOKING_API_URL || '')) return;
  const plans = {basic:{price:150,max:7},plus:{price:299,max:14},vip:{price:699,max:14}};
  const form = document.getElementById('booking'), select = document.getElementById('plan'), status = document.getElementById('status'), button = document.getElementById('submit');
  const qp = new URLSearchParams(location.search).get('plan');
  if (Object.hasOwn(plans,qp)) select.value=qp;
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  form.elements.start.min = today; form.elements.end.min = today;
  function update(){const p=plans[select.value];document.getElementById('summary').textContent='One-time total: $'+p.price+' USD; up to '+p.max+' consecutive support days.';}
  select.addEventListener('change', update); update();
  document.getElementById('unavailable').hidden=true;form.hidden=false;
  let previousPayload='', requestId='';
  form.addEventListener('submit',async function(e){
    e.preventDefault();if(button.disabled)return;
    const fd=new FormData(form), start=fd.get('start'),end=fd.get('end'),plan=fd.get('plan');
    const days=(Date.parse(end)-Date.parse(start))/86400000+1;
    if(!Number.isInteger(days)||days<1||days>plans[plan].max||start<today){status.textContent='Please select a valid date range within the plan length.';return;}
    const payload={plan,start,end,email:fd.get('email'),accepted:document.getElementById('accept').checked,terms_version:cfg.BOOKING_TERMS_VERSION};
    const serialized=JSON.stringify(payload);if(serialized!==previousPayload){requestId=crypto.randomUUID();previousPayload=serialized;}
    button.disabled=true;status.textContent='Preparing secure checkout…';
    try {
      const res=await fetch(cfg.BOOKING_API_URL.replace(/\/$/,'')+'/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign(payload,{request_id:requestId}))});
      const data=await res.json();
      if(!res.ok)throw new Error('Checkout could not be confirmed. Please contact Arthur if the problem persists.');
      const url=new URL(data.checkout_url);
      if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw new Error('Checkout could not be verified.');
      location.assign(url.href);
    }catch(err){status.textContent=err.message==='Checkout could not be verified.'?err.message:'Online booking could not be confirmed. Please try again or contact Arthur.';button.disabled=false;}
  });
})();
