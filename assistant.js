(() => {
"use strict";
const API_URL = "https://pythoneer-ai.joshuapatten876.workers.dev/chat";
const css = "#pythoneer-ai-launcher{position:fixed;right:22px;bottom:22px;z-index:9998;border:1px solid #7dd3fc;background:linear-gradient(135deg,#0284c7,#1d4ed8);color:#fff;border-radius:999px;padding:14px 19px;font:700 14px Arial;box-shadow:0 10px 35px #0007;cursor:pointer}"+
"#pythoneer-ai-launcher:hover{filter:brightness(1.12);transform:translateY(-2px)}"+
"#pythoneer-ai-panel{position:fixed;right:22px;bottom:84px;width:min(380px,calc(100vw - 28px));height:min(540px,calc(100vh - 120px));z-index:9999;display:none;flex-direction:column;overflow:hidden;background:#0b172a;color:#f8fbff;border:1px solid #315071;border-radius:18px;box-shadow:0 22px 70px #0009;font-family:Arial}"+
"#pythoneer-ai-panel.open{display:flex}#pythoneer-ai-head{padding:15px 16px;background:linear-gradient(120deg,#12385a,#14243d);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #315071}"+
"#pythoneer-ai-head strong{font-size:15px;color:#7dd3fc}#pythoneer-ai-head small{display:block;color:#c1d5e9;font-size:11px;margin-top:3px}"+
"#pythoneer-ai-close{border:0;background:#29415e;color:white;border-radius:8px;padding:7px 10px;cursor:pointer}"+
"#pythoneer-ai-messages{padding:14px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:10px}"+
".py-ai-msg{max-width:90%;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}.py-ai-msg.bot{align-self:flex-start;background:#172b45;border:1px solid #294765;color:#e6f4ff}.py-ai-msg.user{align-self:flex-end;background:#075985;color:white}"+
"#pythoneer-ai-status{min-height:18px;padding:0 14px;color:#93a9c2;font-size:11px}#pythoneer-ai-form{display:flex;gap:8px;padding:12px;border-top:1px solid #29415e;background:#101c32}"+
"#pythoneer-ai-input{min-width:0;flex:1;resize:none;max-height:90px;border:1px solid #36516e;border-radius:9px;background:#071323;color:white;padding:10px;font:13px Arial;outline:none}#pythoneer-ai-input:focus{border-color:#38bdf8}"+
"#pythoneer-ai-send{border:0;border-radius:9px;background:#0284c7;color:white;font-weight:bold;padding:0 14px;cursor:pointer}#pythoneer-ai-send:disabled{opacity:.5;cursor:wait}"+
"#pythoneer-ai-hint{padding:0 14px 10px;color:#8199b5;background:#101c32;font-size:10px;line-height:1.4}"+
"@media(max-width:480px){#pythoneer-ai-launcher{right:14px;bottom:14px}#pythoneer-ai-panel{right:10px;bottom:75px;width:calc(100vw - 20px);height:min(520px,calc(100vh - 100px))}}";
const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
const launcher=document.createElement("button");launcher.id="pythoneer-ai-launcher";launcher.type="button";launcher.textContent="✦ Ask Pythoneer AI";launcher.setAttribute("aria-expanded","false");launcher.setAttribute("aria-controls","pythoneer-ai-panel");
const panel=document.createElement("section");panel.id="pythoneer-ai-panel";panel.setAttribute("aria-label","Pythoneer AI chat");
panel.innerHTML='<div id="pythoneer-ai-head"><div><strong>✦ Pythoneer AI</strong><small>Your friendly coding and site guide</small></div><button id="pythoneer-ai-close" type="button" aria-label="Close chat">✕</button></div><div id="pythoneer-ai-messages" role="log" aria-live="polite"></div><div id="pythoneer-ai-status"></div><form id="pythoneer-ai-form"><textarea id="pythoneer-ai-input" rows="1" maxlength="1000" placeholder="Ask me anything..." aria-label="Your message"></textarea><button id="pythoneer-ai-send" type="submit">Send</button></form><div id="pythoneer-ai-hint">Do not share passwords, private details, or payment information.</div>';
document.body.append(launcher,panel);
const messagesEl=panel.querySelector("#pythoneer-ai-messages"),form=panel.querySelector("#pythoneer-ai-form"),input=panel.querySelector("#pythoneer-ai-input"),send=panel.querySelector("#pythoneer-ai-send"),status=panel.querySelector("#pythoneer-ai-status"),history=[];
const HISTORY_KEY="pythoneer_ai_chat_v1";
function saveHistory(){try{sessionStorage.setItem(HISTORY_KEY,JSON.stringify(history));}catch(error){}}
function addMessage(text,who){const bubble=document.createElement("div");bubble.className="py-ai-msg "+who;bubble.textContent=text;messagesEl.appendChild(bubble);messagesEl.scrollTop=messagesEl.scrollHeight;}
addMessage("Hi! I'm Pythoneer AI. I can explain coding topics or help you find your way around this website. What would you like to learn?","bot");
try{const saved=JSON.parse(sessionStorage.getItem(HISTORY_KEY)||"[]");if(Array.isArray(saved)){for(const item of saved.slice(-12)){if(item&&["user","assistant"].includes(item.role)&&typeof item.content==="string"){history.push({role:item.role,content:item.content.slice(0,1000)});addMessage(item.content,item.role==="user"?"user":"bot");}}}}catch(error){history.length=0;}
function openChat(){panel.classList.add("open");launcher.setAttribute("aria-expanded","true");input.focus();}
function closeChat(){panel.classList.remove("open");launcher.setAttribute("aria-expanded","false");launcher.focus();}
launcher.addEventListener("click",()=>panel.classList.contains("open")?closeChat():openChat());panel.querySelector("#pythoneer-ai-close").addEventListener("click",closeChat);
form.addEventListener("submit",async event=>{event.preventDefault();const message=input.value.trim();if(!message||send.disabled)return;addMessage(message,"user");input.value="";history.push({role:"user",content:message});if(history.length>12)history.splice(0,history.length-12);saveHistory();send.disabled=true;status.textContent="Pythoneer AI is thinking…";
if(API_URL.includes("YOUR-CLOUDFLARE-WORKER-URL")){status.textContent="The AI connection still needs to be set up by the site owner.";addMessage("I'm ready, but my secure AI connection has not been connected yet. The site owner needs to deploy the Pythoneer AI server and add its address here.","bot");send.disabled=false;return;}
try{const response=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"The AI service could not answer right now.");const answer=typeof data.reply==="string"?data.reply:"I couldn't create a reply. Please try again.";history.push({role:"assistant",content:answer});if(history.length>12)history.splice(0,history.length-12);saveHistory();addMessage(answer,"bot");status.textContent="";}
catch(error){history.pop();saveHistory();status.textContent="Connection problem";addMessage(error.message||"I couldn't connect. Please try again.","bot");}
finally{send.disabled=false;input.focus();}
});
input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit();}});
})();