(()=>{
 const form=document.getElementById('order-form'),status=document.getElementById('order-status'),btn=document.getElementById('save-order'),wa=document.getElementById('whatsapp-confirm');
 const t=(s)=>window.sabraI18n.t(s);let requestId=crypto.randomUUID(),state='idle',saved=null,errorKey='Unable to save. Please try again.';
 function show(){status.textContent=state==='saving'?t('Saving your order request…'):state==='saved'?t('Order request saved:')+' '+saved.id+'. '+t(saved.whatsappUrl?'Please confirm on WhatsApp.':'WhatsApp confirmation pending — contact details to be added.'):state==='error'?t(errorKey):'';}
 addEventListener('sabra-language',show);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;btn.disabled=true;state='saving';show();wa.hidden=true;
  const data=Object.fromEntries(new FormData(form));
  try{
   const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,requestId})});
   const result=await r.json();if(!r.ok){errorKey=r.status===400?'Please provide a valid name, phone, quantity and delivery address.':'Unable to save. Please try again.';throw new Error(errorKey);}
   saved=result;state='saved';show();if(result.whatsappUrl){wa.href=result.whatsappUrl;wa.hidden=false;}form.reset();requestId=crypto.randomUUID();
  }catch(err){state='error';show();}finally{btn.disabled=false;}
 });
})();
