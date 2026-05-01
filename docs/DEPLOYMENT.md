# Deployment Guide

Step-by-step guide to deploy Claude Code UI to production.

## Prerequisites

- Linux server (Ubuntu 20.04+ recommended)
- Node.js 18+ installed
- nginx installed
- Domain name configured
- SSL certificate (Let's Encrypt)
- PostgreSQL (optional but recommended)

## Option 1: Simple Deployment (PM2)

### Step 1: Prepare Server

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
sudo npm install -g pm2

# Install nginx
sudo apt install -y nginx
```

### Step 2: Clone and Setup

```bash
# Clone your repository
git clone <your-repo-url> /var/www/claude-code-ui
cd /var/www/claude-code-ui

# Install backend dependencies
cd backend
npm install --production
cp .env.example .env
nano .env  # Edit with production values

# Install frontend dependencies
cd ../frontend
npm install
npm run build
```

### Step 3: Configure Backend

Edit `backend/.env`:

```env
NODE_ENV=production
PORT=3001
JWT_SECRET=<generate-strong-random-secret>
DATABASE_PATH=/var/www/claude-code-ui/database.sqlite
AWS_REGION=us-east-1
```

Generate strong JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Step 4: Start Backend with PM2

```bash
cd /var/www/claude-code-ui/backend

# Start with PM2
pm2 start server.js --name claude-backend

# Save PM2 configuration
pm2 save

# Enable PM2 on system startup
pm2 startup
```

### Step 5: Configure nginx

Create nginx config:

```bash
sudo nano /etc/nginx/sites-available/claude-code-ui
```

Add this configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /var/www/claude-code-ui/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3001;
    }
}
```

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/claude-code-ui /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 6: Add SSL with Let's Encrypt

```bash
# Install certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal is configured automatically
```

### Step 7: Firewall

```bash
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

## Option 2: Docker Deployment

### Step 1: Create Dockerfiles

**Backend Dockerfile** (`backend/Dockerfile`):

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3001

CMD ["node", "server.js"]
```

**Frontend Dockerfile** (`frontend/Dockerfile`):

```dockerfile
FROM node:18-alpine as builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Frontend nginx.conf** (`frontend/nginx.conf`):

```nginx
server {
    listen 80;
    server_name localhost;

    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://backend:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Step 2: Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - PORT=3001
      - JWT_SECRET=${JWT_SECRET}
      - DATABASE_PATH=/data/database.sqlite
    volumes:
      - ./data:/data
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped
```

### Step 3: Deploy with Docker

```bash
# Create .env file
echo "JWT_SECRET=$(openssl rand -hex 64)" > .env

# Build and start
docker-compose up -d

# View logs
docker-compose logs -f
```

## Option 3: AWS Deployment

### Architecture

```
CloudFront → ALB → ECS (Fargate)
                    ├─ Backend tasks
                    └─ Frontend (nginx)
                          ↓
                        RDS PostgreSQL
```

### Step 1: Prepare AWS

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure
aws configure
```

### Step 2: Create RDS Database

```bash
# Create PostgreSQL instance
aws rds create-db-instance \
    --db-instance-identifier claude-ui-db \
    --db-instance-class db.t3.micro \
    --engine postgres \
    --master-username admin \
    --master-user-password <strong-password> \
    --allocated-storage 20
```

Update backend to use PostgreSQL (install `pg` package and modify database.js).

### Step 3: Push to ECR

```bash
# Create repositories
aws ecr create-repository --repository-name claude-ui-backend
aws ecr create-repository --repository-name claude-ui-frontend

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Build and push
docker build -t claude-ui-backend ./backend
docker tag claude-ui-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/claude-ui-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/claude-ui-backend:latest

# Repeat for frontend
```

### Step 4: Create ECS Cluster

```bash
aws ecs create-cluster --cluster-name claude-ui-cluster
```

### Step 5: Create Task Definitions

Create `backend-task-def.json`:

```json
{
  "family": "claude-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [{
    "name": "backend",
    "image": "<account-id>.dkr.ecr.us-east-1.amazonaws.com/claude-ui-backend:latest",
    "portMappings": [{
      "containerPort": 3001,
      "protocol": "tcp"
    }],
    "environment": [
      {"name": "NODE_ENV", "value": "production"},
      {"name": "PORT", "value": "3001"}
    ],
    "secrets": [
      {"name": "JWT_SECRET", "valueFrom": "arn:aws:secretsmanager:..."}
    ],
    "logConfiguration": {
      "logDriver": "awslogs",
      "options": {
        "awslogs-group": "/ecs/claude-backend",
        "awslogs-region": "us-east-1",
        "awslogs-stream-prefix": "ecs"
      }
    }
  }]
}
```

### Step 6: Create Services

```bash
aws ecs create-service \
    --cluster claude-ui-cluster \
    --service-name claude-backend \
    --task-definition claude-backend \
    --desired-count 2 \
    --launch-type FARGATE \
    --load-balancers targetGroupArn=<target-group-arn>,containerName=backend,containerPort=3001
```

## Post-Deployment Checklist

### Security

- [ ] HTTPS enabled (SSL certificate)
- [ ] Firewall configured
- [ ] Environment variables secured
- [ ] Database credentials in secrets manager
- [ ] JWT_SECRET is strong and unique
- [ ] CORS restricted to your domain
- [ ] Rate limiting enabled
- [ ] Security headers added (helmet.js)

### Monitoring

- [ ] Set up logging (CloudWatch, Papertrail, etc.)
- [ ] Configure error tracking (Sentry, Rollbar)
- [ ] Enable uptime monitoring (UptimeRobot, Pingdom)
- [ ] Set up alerts for errors
- [ ] Monitor database size
- [ ] Track API response times
- [ ] Monitor Bedrock API usage

### Backups

- [ ] Database backups automated
- [ ] Backup retention policy set
- [ ] Test restore procedure
- [ ] Document backup locations

### Performance

- [ ] Enable gzip compression
- [ ] Add caching headers
- [ ] Use CDN for static assets
- [ ] Database indexes optimized
- [ ] Monitor memory usage
- [ ] Set up auto-scaling

### Maintenance

- [ ] Update process documented
- [ ] Rollback procedure tested
- [ ] Health check endpoint working
- [ ] Dependency updates scheduled
- [ ] Security patches monitored

## Environment Variables (Production)

```env
# Backend (.env)
NODE_ENV=production
PORT=3001
JWT_SECRET=<64-char-random-hex>
DATABASE_PATH=./database.sqlite
# or
DATABASE_URL=postgresql://user:pass@host:5432/dbname

AWS_REGION=us-east-1

# CORS (restrict to your domain)
CORS_ORIGIN=https://your-domain.com

# Optional: Rate limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
```

## Monitoring Commands

```bash
# PM2 status
pm2 status
pm2 logs claude-backend

# nginx status
sudo systemctl status nginx
sudo nginx -t

# Check disk space
df -h

# Check memory
free -h

# Check running processes
ps aux | grep node

# Database size
du -sh database.sqlite

# View nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

## Troubleshooting

### Backend won't start

```bash
# Check logs
pm2 logs claude-backend

# Check port availability
sudo lsof -i :3001

# Restart
pm2 restart claude-backend
```

### Database locked error

```bash
# Check processes using database
lsof database.sqlite

# If SQLite, consider migrating to PostgreSQL for production
```

### High memory usage

```bash
# Check PM2 memory
pm2 monit

# Restart if needed
pm2 restart claude-backend
```

### SSL certificate issues

```bash
# Check certificate expiry
sudo certbot certificates

# Renew manually
sudo certbot renew

# Test renewal
sudo certbot renew --dry-run
```

## Scaling Considerations

### Vertical Scaling (Single Server)

- Upgrade server resources (CPU, RAM)
- Optimize database queries
- Add Redis for caching

### Horizontal Scaling (Multiple Servers)

- Use load balancer (nginx, HAProxy, ALB)
- Migrate to PostgreSQL
- Use Redis for session storage
- Deploy to container orchestration (K8s, ECS)
- Use managed database (RDS, Aurora)

## Cost Optimization

1. Use reserved instances (AWS)
2. Enable auto-scaling to scale down during off-hours
3. Use CloudFront for caching
4. Optimize Bedrock usage (choose appropriate models)
5. Set up billing alerts

## Support

After deployment, monitor:
- Error logs
- User feedback
- Performance metrics
- AWS costs
- Security alerts

For issues, check:
1. Application logs
2. nginx logs
3. Database logs
4. System resources
5. AWS Bedrock quotas
