const voices = new Set(['alloy','ash','ballad','coral','echo','fable','onyx','nova','sage','shimmer','verse']);
const response = (status, data) => new Response(JSON.stringify(data), {status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export default async (request) => {
 if (request.method !== 'POST') return response(405,{error:'POST required'});
 const key=process.env.OPENAI_API_KEY;
 if(!key)return response(503,{error:'OPENAI_API_KEY is not configured on Netlify.'});
 let input;
 try {input=await request.json()} catch {return response(400,{error:'Invalid request'})}
 const {text,voice,instructions}=input||{};
 if(typeof text!=='string'||!text.trim()||text.length>2200||!voices.has(voice)||typeof instructions!=='string'||instructions.length>1500)return response(400,{error:'Invalid voice, text or instructions'});
 try {
  const upstream=await fetch('https://api.openai.com/v1/audio/speech',{
   method:'POST',headers:{'Authorization':`Bearer ${key}`,'Content-Type':'application/json'},
   body:JSON.stringify({model:'gpt-4o-mini-tts',voice,input:text,instructions,response_format:'mp3'})
  });
  if(!upstream.ok){const detail=await upstream.text();console.error('AI voice API failed',upstream.status,detail.slice(0,400));return response(upstream.status===429?429:502,{error:upstream.status===429?'AI voice limit reached. Please try later.':'Unable to generate this voice. Check the Netlify function logs.'})}
  const bytes=await upstream.arrayBuffer();
  if(bytes.byteLength>4*1024*1024)return response(502,{error:'Audio response too large'});
  return new Response(bytes,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 } catch(err){console.error('AI voice generation failed',err);return response(502,{error:'Voice service unavailable'})}
};
export const config={path:'/api/ai-voice'};
