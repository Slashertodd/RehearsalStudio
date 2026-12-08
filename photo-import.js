(function(){
 const isImage=file=>!!file&&(file.type?.startsWith('image/')||/\.(png|jpe?g|webp|bmp|gif|heic|heif)$/i.test(file.name||''));
 async function readPages(files,{createWorker,onProgress=()=>{},isCurrent=()=>true}){
  if(!files.length)throw Error('Choose at least one script picture.');
  const worker=await createWorker();
  try{
   const parts=[];
   for(let i=0;i<files.length;i++){
    if(!isCurrent())return null;
    onProgress(i+1,files.length);
    let text;
    try{
     const result=await worker.recognize(files[i]);
     text=String(result.data?.text||'').trim();
     if(!text)throw Error('No readable text found. Try a clearer picture or remove this page.');
    }catch(error){throw Error(`Page ${i+1} (${files[i].name}): ${error.message}`);}
    if(!isCurrent())return null;
    parts.push(text);
   }
   // Preserve speeches that continue onto the next photograph, as with PDF pages.
   return parts.join('\n');
  }finally{await worker.terminate();}
 }
 window.rsPhotoImport={isImage,readPages};
})();
