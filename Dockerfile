FROM node:20

WORKDIR /app

# 1. Install dependencies first to leverage Docker cache
COPY package*.json ./
RUN npm install

# 2. Copy the rest of the application code
COPY . .

# 3. PRE-COMPILE: This downloads the Solidity 0.8.20 compiler 
# during the image build process. This solves the HH502 error 
# because it uses your computer's internet during 'build' 
# rather than the container's limited network during 'run'.
RUN npx hardhat compile

# 4. Expose the RPC port
EXPOSE 8545

# 5. Default command
CMD ["npx", "hardhat", "node"]