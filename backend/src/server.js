import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import convertRouter from './routes/convert.js';

const __filename=fileURLToPath(import.meta.url);const __dirname=path.dirname(__filename);
const app=express();
const PORT=process.env.PORT||8080;
app.use(cors()); app.use(express.json());
app.use('/output', express.static(path.resolve(__dirname,'../output')));
app.use('/api', convertRouter);
app.use(express.static(path.resolve(__dirname,'../../frontend/dist')));
app.get('*',(req,res)=>res.sendFile(path.resolve(__dirname,'../../frontend/dist/index.html')));
app.listen(PORT,()=>console.log(`Raw Converter Pro running on http://localhost:${PORT}`));
