#!/bin/bash
# deploy.sh - Docker Swarm Deployment Script

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 ANTROPAGES - Docker Swarm Deployment${NC}"
echo "=================================================="

# Function to print colored output
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if Docker Swarm is initialized
check_swarm() {
    log_info "Checking Docker Swarm status..."

    if ! docker info | grep -q "Swarm: active"; then
        log_warning "Docker Swarm is not active. Initializing..."
        docker swarm init
        log_success "Docker Swarm initialized"
    else
        log_success "Docker Swarm is already active"
    fi
}

# Create secrets for production
create_secrets() {
    log_info "Creating Docker secrets..."

    # Check if secrets already exist
    if docker secret ls | grep -q "postgres_password"; then
        log_warning "Secrets already exist, skipping..."
    else
        # Generate random passwords if not provided
        POSTGRES_PASS=${POSTGRES_PASSWORD:-$(openssl rand -base64 32)}
        JWT_SECRET_VAL=${JWT_SECRET:-$(openssl rand -base64 64)}

        echo "$POSTGRES_PASS" | docker secret create postgres_password -
        echo "$JWT_SECRET_VAL" | docker secret create jwt_secret -

        if [ -n "$GROQ_API_KEY" ]; then
            echo "$GROQ_API_KEY" | docker secret create groq_api_key -
        else
            log_warning "GROQ_API_KEY not set. AI features may not work."
            echo "placeholder" | docker secret create groq_api_key -
        fi

        log_success "Secrets created successfully"
    fi
}

# Build images
build_images() {
    log_info "Building Docker images..."

    docker build -f Dockerfile.backend -t antropages/backend:latest .
    docker build -f Dockerfile.frontend -t antropages/frontend:latest .
    docker build -f Dockerfile.ollama -t antropages/ollama:latest .

    log_success "Images built successfully"
}

# Deploy stack
deploy_stack() {
    log_info "Deploying Antropages stack..."

    # Create network if it doesn't exist
    docker network ls | grep -q antropages_network || docker network create -d overlay antropages_network

    # Deploy the stack
    docker stack deploy -c docker-compose.yml antropages

    log_success "Stack deployed successfully"
}

# Wait for services to be ready
wait_for_services() {
    log_info "Waiting for services to be ready..."

    echo "This may take 10-15 minutes for Ollama to download models..."

    # Wait for postgres
    log_info "Waiting for PostgreSQL..."
    while ! docker service ps antropages_postgres | grep -q "Running"; do
        sleep 5
        echo -n "."
    done
    log_success "PostgreSQL is ready"

    # Wait for backend
    log_info "Waiting for Backend..."
    while ! curl -sf http://localhost/api/health >/dev/null 2>&1; do
        sleep 5
        echo -n "."
    done
    log_success "Backend is ready"

    # Wait for frontend
    log_info "Waiting for Frontend..."
    while ! curl -sf http://localhost >/dev/null 2>&1; do
        sleep 5
        echo -n "."
    done
    log_success "Frontend is ready"

    # Check Ollama (this will take longer)
    log_info "Waiting for Ollama (this takes 10+ minutes for first run)..."
    OLLAMA_TIMEOUT=1800  # 30 minutes
    OLLAMA_COUNT=0
    while ! curl -sf http://localhost/api/ai/health | jq -r '.ollama.status' | grep -q "healthy"; do
        sleep 30
        OLLAMA_COUNT=$((OLLAMA_COUNT + 30))
        if [ $OLLAMA_COUNT -gt $OLLAMA_TIMEOUT ]; then
            log_error "Ollama timeout. Check logs: docker service logs antropages_ollama"
            break
        fi
        echo "Ollama still loading models... ${OLLAMA_COUNT}s elapsed"
    done

    if [ $OLLAMA_COUNT -le $OLLAMA_TIMEOUT ]; then
        log_success "Ollama is ready with models loaded"
    fi
}

# Show status
show_status() {
    echo ""
    echo "=================================================="
    log_info "Deployment Status:"

    docker service ls --filter label=com.docker.stack.namespace=antropages

    echo ""
    log_info "Access URLs:"
    echo "🌐 Frontend: http://localhost"
    echo "🔧 Backend API: http://localhost/api"
    echo "🤖 AI Health: http://localhost/api/ai/health"
    echo "📊 Service Status: docker stack ps antropages"

    echo ""
    log_info "Useful Commands:"
    echo "📋 Check logs: docker service logs antropages_[service_name]"
    echo "🔄 Update service: docker service update antropages_[service_name]"
    echo "🗑️  Remove stack: docker stack rm antropages"
    echo "💾 Backup data: ./scripts/backup.sh"
}

# Main deployment process
main() {
    # Load environment variables if .env exists
    if [ -f .env ]; then
        log_info "Loading environment variables from .env"
        source .env
    fi

    # Set default environment
    export POSTGRES_PASSWORD=${POSTGRES_PASSWORD:-"editor_platform_2024"}
    export JWT_SECRET=${JWT_SECRET:-"your-super-secret-jwt-key-change-in-production-$(date +%s)"}

    # Run deployment steps
    check_swarm
    create_secrets
    build_images
    deploy_stack
    wait_for_services
    show_status

    echo ""
    log_success "🎉 ANTROPAGES deployment completed successfully!"
    log_info "The platform should be available at http://localhost"

    if [ -z "$GROQ_API_KEY" ]; then
        echo ""
        log_warning "Remember to set your GROQ_API_KEY for AI features:"
        echo "export GROQ_API_KEY=your_groq_key_here"
        echo "Then update the service: docker service update --secret-rm groq_api_key --secret-add groq_api_key antropages_backend"
    fi
}

# Handle script arguments
case "${1:-deploy}" in
    "deploy")
        main
        ;;
    "build")
        build_images
        ;;
    "secrets")
        create_secrets
        ;;
    "status")
        show_status
        ;;
    "logs")
        if [ -z "$2" ]; then
            echo "Usage: $0 logs [service_name]"
            echo "Services: postgres, ollama, backend, frontend, nginx, redis"
            exit 1
        fi
        docker service logs -f antropages_$2
        ;;
    "remove")
        log_warning "Removing Antropages stack..."
        docker stack rm antropages
        log_success "Stack removed"
        ;;
    "help")
        echo "Antropages Deployment Script"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  deploy    - Full deployment (default)"
        echo "  build     - Build images only"
        echo "  secrets   - Create secrets only"
        echo "  status    - Show deployment status"
        echo "  logs      - Show service logs (requires service name)"
        echo "  remove    - Remove the stack"
        echo "  help      - Show this help"
        ;;
    *)
        log_error "Unknown command: $1"
        echo "Run '$0 help' for usage information"
        exit 1
        ;;
esac