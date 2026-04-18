FROM node:20

WORKDIR /app

# Copy package files from the backend directory
COPY package*.json ./

# Force a clean install of dependencies
RUN npm install

# Copy the rest of the backend files
COPY . .

EXPOSE 3000
CMD ["node", "index.js"]