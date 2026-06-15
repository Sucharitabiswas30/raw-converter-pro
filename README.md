# Raw Converter Pro

Free RAW image converter web app using Node.js, Express, LibRaw tools, Sharp, and a responsive frontend.

## Features
- Upload DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, PEF, TIFF, JPG, PNG, WebP
- Convert to JPEG, PNG, WebP, AVIF, TIFF
- Quality, resize presets, custom dimensions
- Text watermark
- EXIF metadata viewer
- Batch queue
- Download single files or all as ZIP
- Local processing on your server

## Local Setup

Install system dependencies first:

### macOS
```bash
brew install libraw exiftool
```

### Ubuntu/Debian
```bash
sudo apt update
sudo apt install libraw-bin exiftool
```

Then run:

```bash
npm install
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:8080

## Docker

```bash
docker compose up --build
```

Open: http://localhost:8080

## Notes
This uses `dcraw_emu` from LibRaw to decode RAW files into TIFF, then Sharp exports to your chosen format. CR3 support depends on your installed LibRaw version.
