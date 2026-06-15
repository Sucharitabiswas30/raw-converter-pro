FROM node:22-bookworm
RUN apt-get update && apt-get install -y libraw-bin exiftool && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json* ./
COPY frontend/package.json frontend/package.json
COPY backend/package.json backend/package.json
RUN npm install --workspaces
COPY . .
RUN npm run build --workspace frontend
EXPOSE 8080
CMD ["npm","run","start","--workspace","backend"]
