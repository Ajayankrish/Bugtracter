FROM node:20-slim

# Set working directory inside the container
WORKDIR /usr/src/app

# Copy dependency manifests
COPY package*.json ./

# Install only production dependencies
RUN npm install --only=production

# Copy remaining source code
COPY . .

# Expose the application port
EXPOSE 3000

# Define environments
ENV NODE_ENV=production
ENV PORT=3000

# Start the application
CMD [ "npm", "start" ]
