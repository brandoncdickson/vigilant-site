// City page quote forms: send to the CRM's leads board. If that fails, open the visitor's email app as before.
document.querySelectorAll(".qform").forEach(function(f){
 var loadedAt=Date.now();
 f.addEventListener("submit",function(e){
  e.preventDefault();
  var d=new FormData(f), note=f.querySelector(".formnote"), btn=f.querySelector(".btn-submit");
  var val=function(k){ return String(d.get(k)||"").trim(); };
  var done=function(){ f.reset(); note.textContent="Thanks, we have your request and will be in touch."; if(window.addBookingButton) window.addBookingButton(note); };
  var byEmail=function(){
   var lines=[];
   d.forEach(function(v,k){ if(v && k!=="website") lines.push(k.charAt(0).toUpperCase()+k.slice(1)+": "+v); });
   var subject="Camera trailer quote request - "+f.dataset.city;
   window.location.href="mailto:"+f.dataset.email+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(lines.join("\n"));
   note.textContent="Your email app should open with the request filled in. If it doesn't, call us at (704) 796-3820.";
  };
  if(val("website") || Date.now()-loadedAt<3000){ done(); return; }
  if(!window.fetch){ byEmail(); return; }
  btn.disabled=true; note.textContent="Sending your request...";
  var stop=window.AbortController ? new AbortController() : null;
  var timer=setTimeout(function(){ if(stop) stop.abort(); },8000);
  fetch("https://crm.vigilantintegratedsecurity.ai/public/lead",{
   method:"POST", headers:{"Content-Type":"application/json"}, signal:stop?stop.signal:undefined,
   body:JSON.stringify({name:val("name"), company:val("company"), phone:val("phone"), email:val("email"),
    address:val("site"), service:"Camera trailers",
    message:["City page: "+f.dataset.city, "Coverage needed: "+val("length"), val("notes")].filter(Boolean).join("\n")})
  }).then(function(r){ if(!r.ok) throw new Error("not sent"); done(); })
    .catch(byEmail)
    .then(function(){ clearTimeout(timer); btn.disabled=false; });
 });
});
