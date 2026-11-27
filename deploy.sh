#!/bin/bash
# ==============================================================================
# GTA Hub Store - Automated VPS Deployment Script for Ubuntu Linux
# ==============================================================================

set -e

echo "🚀 Starting GTA Hub Store VPS Deployment..."

# 1. Update system packages
echo "📦 Updating system packages..."
sudo apt-get update -y
sudo apt-get install -y curl git ufw ca-certificates gnupg lsb-release

# 2. Install Docker if not already installed
if ! command -v docker &> /dev/null; then
    echo "🐳 Installing Docker..."
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt-get update -y
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    sudo systemctl enable docker
    sudo systemctl start docker
    echo "✅ Docker installed successfully."
fi

# 3. Create persistent file upload directories
echo "📁 Setting up storage directories for mod ZIPs and 3D models..."
mkdir -p uploads private_uploads
chmod -R 777 uploads private_uploads

# 4. Build and start containers
echo "🔨 Building Next.js application & PostgreSQL containers..."
docker compose build
docker compose up -d

# 5. Wait for database and push schema
echo "⏳ Waiting for PostgreSQL database to be healthy..."
sleep 10
echo "🔄 Synchronizing Prisma schema to local database..."
docker compose exec web npx prisma db push

echo "================================================================================"
echo "🎉 GTA Hub Store is LIVE on your VPS!"
echo "👉 Local access: http://localhost:3000 or http://YOUR_VPS_IP:3000"
echo "================================================================================"
