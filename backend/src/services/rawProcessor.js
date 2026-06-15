import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';
import { ExifTool } from 'exiftool-vendored';

const execFileAsync=promisify(execFile);
const exiftool=new ExifTool();
const rawExts=new Set(['.dng','.cr2','.cr3','.nef','.arw','.raf','.orf','.rw2','.pef','.raw','.mrw']);

export async function readMetadata(file){
  const m=await exiftool.read(file);
  return {Make:m.Make,Model:m.Model,LensModel:m.LensModel,ISO:m.ISO,FNumber:m.FNumber,ExposureTime:m.ExposureTime,FocalLength:m.FocalLength,CreateDate:m.CreateDate,ImageWidth:m.ImageWidth,ImageHeight:m.ImageHeight};
}

export async function convertRawOrImage(inputPath,outputPath,settings={}){
  const ext=path.extname(settings.originalName||inputPath).toLowerCase();
  let source=inputPath, tempDir=null;
  if(rawExts.has(ext) || !['.jpg','.jpeg','.png','.webp','.tif','.tiff'].includes(ext)){
    tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'rawconv-'));
    // dcraw_emu outputs TIFF into current directory with -T -c to stdout is unreliable for some formats.
    // -w camera white balance, -H 2 highlight recovery, -q 3 high quality interpolation, -T TIFF output
    await execFileAsync('dcraw_emu',['-w','-H','2','-q','3','-T','-O',path.join(tempDir,'decoded.tiff'),inputPath],{timeout:120000,maxBuffer:1024*1024*20});
    source=path.join(tempDir,'decoded.tiff');
  }
  let img=sharp(source,{limitInputPixels:false}).rotate();
  const meta=await img.metadata();
  const scale=String(settings.scale||'1');
  if(scale==='0.75'||scale==='0.5') img=img.resize({width:Math.round(meta.width*Number(scale))});
  if(scale==='custom') img=img.resize({width:num(settings.width),height:num(settings.height),fit:'inside',withoutEnlargement:true});
  if(settings.watermark){
    const svg=`<svg width="${meta.width}" height="${meta.height}" xmlns="http://www.w3.org/2000/svg"><text x="96%" y="94%" font-size="42" text-anchor="end" fill="white" stroke="black" stroke-width="2" opacity="0.75" font-family="Arial">${escapeXml(settings.watermark)}</text></svg>`;
    img=img.composite([{input:Buffer.from(svg),gravity:'southeast'}]);
  }
  const quality=Math.max(1,Math.min(100,parseInt(settings.quality||90)));
  const format=settings.format||'jpeg';
  if(format==='jpeg') img=img.jpeg({quality,mozjpeg:true});
  else if(format==='png') img=img.png({quality});
  else if(format==='webp') img=img.webp({quality});
  else if(format==='avif') img=img.avif({quality});
  else if(format==='tiff') img=img.tiff({quality});
  if(settings.keepMetadata) img=img.withMetadata();
  await img.toFile(outputPath);
  if(tempDir) fs.rmSync(tempDir,{recursive:true,force:true});
}
function num(v){const n=parseInt(v);return Number.isFinite(n)&&n>0?n:undefined}
function escapeXml(s){return String(s).replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c]))}
process.on('exit',()=>exiftool.end());
