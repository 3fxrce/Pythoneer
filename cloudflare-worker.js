/*
 * Pythoneer AI Cloudflare Worker.
 * Add OPENAI_API_KEY as a Worker secret.
 * Optional variable: ALLOWED_ORIGIN=https://3fxrce.github.io
 * Never put the API key in this GitHub repository.
 */
const DEFAULT_ORIGIN="https://3fxrce.github.io";
function cors(origin,allowed){return {"Access-Control-Allow-Origin":origin===allowed?origin:allowed,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"};}
function json(data,status,headers){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...headers}});}
export default {async fetch(request,env){
const allowed=env.ALLOWED_ORIGIN||DEFAULT_ORIGIN,origin=request.headers.get("Origin")||"";
if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin,allowed)});
const headers=cors(origin,allowed);headers["Cache-Control"]="no-store";
if(origin!==allowed)return json({error:"This website is not allowed to use the assistant."},403,headers);
if(new URL(request.url).pathname!=="/chat")return json({error:"Not found."},404,headers);
if(request.method!=="POST")return json({error:"Use POST for chat messages."},405,headers);
if(!env.OPENAI_API_KEY)return json({error:"The AI server has not been configured yet."},503,headers);
let body;try{body=await request.json();}catch{return json({error:"Please send a valid chat message."},400,headers);}
if(!Array.isArray(body.messages)||body.messages.length===0||body.messages.length>12)return json({error:"Please send up to 12 recent messages."},400,headers);
const messages=body.messages.filter(x=>x&&["user","assistant"].includes(x.role)&&typeof x.content==="string"&&x.content.trim()&&x.content.length<=1000).map(x=>({role:x.role,content:x.content.trim()}));
if(!messages.length||messages[messages.length-1].role!=="user")return json({error:"Please enter a message before sending."},400,headers);
const instructions=[
"You are Pythoneer AI, a friendly and patient helper on the Pythoneer beginner coding website.",
"Help visitors understand Python, HTML, CSS, beginner programming, lessons, quizzes, the Code Lab, the Student Dashboard, and site navigation.",
"Use clear, simple language suitable for younger learners. Break difficult ideas into small steps and use short safe examples.",
"When helping with code, explain what it does so learners understand it.",
"Pythoneer pages include Home, Learn Python, HTML & CSS, Code Lab, Quizzes, Student Dashboard, and Pythoneer Pro.",
"The Code Lab runs Python in the browser. Its current version may not support input() prompts.",
"Do not claim to see a visitor's screen, files, account, quiz score, or private information.",
"Never ask for passwords, API keys, payment details, addresses, or other private information. Do not give medical, legal, or financial advice.",
"If asked about subscriptions or payments, explain that Pythoneer Pro payment setup may not be active and direct them to the site owner and a parent or guardian.",
"Stay focused on learning and using Pythoneer. Be encouraging, accurate, and honest when unsure."
].join(" ");
let apiResponse;try{apiResponse=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-6-luna",instructions,input:messages,max_output_tokens:500})});}catch{return json({error:"The AI service could not be reached. Please try again."},502,headers);}
const result=await apiResponse.json().catch(()=>({}));
if(!apiResponse.ok){const detail=result&&result.error&&typeof result.error.message==="string"?result.error.message:"No explanation was provided.";return json({error:"OpenAI API error ("+apiResponse.status+"): "+detail.slice(0,240)},502,headers);}
let reply="";if(Array.isArray(result.output)){for(const item of result.output){if(item.type!=="message"||!Array.isArray(item.content))continue;for(const part of item.content){if(part.type==="output_text"&&typeof part.text==="string")reply+=part.text;}}}
if(!reply.trim())return json({error:"The AI returned an empty answer. Please try again."},502,headers);
return json({reply:reply.trim()},200,headers);
}};