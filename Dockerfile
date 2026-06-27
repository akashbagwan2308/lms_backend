# Use the lightweight Node 18 image
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install --production

# Copy the rest of your server files
COPY . .

# Expose the port the app runs on
EXPOSE 5000

# Command to run the server
CMD ["node", "server.js"]