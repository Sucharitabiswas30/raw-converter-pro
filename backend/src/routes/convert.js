import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import archiver from 'archiver';
import { v4 as uuid } from 'uuid';
import { convertRawOrImage, readMetadata } from '../services/rawProcessor.js';

const router=express.Router();
const uploadDir=path.resolve('backend/uploads');
const outputDir=path.resolve('backend/output');
fs.mkdirSync(uploadDir,{recursive:true}); fs.mkdirSync(outputDir,{recursive:true});
const upload=multer({dest:uploadDir,limits:{fileSize:1024*1024*500}});

router.post('/convert', upload.single('file'), async (req,res)=>{
  const id=uuid();
  try{
    const settings=JSON.parse(req.body.settings||'{}');
    const original=req.file.originalname;
    const ext=settings.format||'jpeg';
    const safeBase=path.parse(original).name.replace(/[^a-z0-9_-]/gi,'_');
    const outName=`${safeBase}_${id.slice(0,8)}.${ext==='jpeg'?'jpg':ext}`;
    const outPath=path.join(outputDir,outName);
    const metadata=await readMetadata(req.file.path).catch(()=>({}));
    await convertRawOrImage(req.file.path,outPath,{...settings,originalName: original});
    fs.unlink(req.file.path,()=>{});
    res.json({id,filename:outName,downloadUrl:`/output/${outName}`,metadata});
  }catch(err){
    if(req.file) fs.unlink(req.file.path,()=>{});
    res.status(500).json({error:err.message});
  }
});

router.get('/download-zip',(req,res)=>{
  const zipName=`converted_${Date.now()}.zip`;
  res.attachment(zipName);
  const archive=archiver('zip',{zlib:{level:9}});
  archive.on('error',err=>res.status(500).send(err.message));
  archive.pipe(res);
  archive.directory(outputDir,false);
  archive.finalize();
});
export default router;
