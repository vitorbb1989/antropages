#!/bin/bash
# scripts/monitor.sh - Monitoring Script for Antropages

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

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

check_service_health() {
    local service=$1
    local url=$2
    local name=$3

    if curl -sf "$url" >/dev/null 2>&1; then
        log_success "$name is healthy"
        return 0
    else
        log_error "$name is unhealthy"
        return 1
    fi
}

check_docker_service() {
    local service=$1
    local replicas=$(docker service ls --filter name=antropages_$service --format "{{.Replicas}}")

    if [[ $replicas == *"/"* ]]; then
        local running=$(echo $replicas | cut -d'/' -f1)
        local desired=$(echo $replicas | cut -d'/' -f2)

        if [ "$running" = "$desired" ]; then
            log_success "$service: $replicas"
            return 0
        else
            log_warning "$service: $replicas (not all replicas running)"
            return 1
        fi
    else
        log_error "$service: service not found"
        return 1
    fi
}

# Function to display system resources
show_resources() {
    echo ""
    log_info "System Resources:"

    # Memory usage
    echo "📊 Memory Usage:"
    docker stats --no-stream --format "table {{.Container}}\t{{.MemUsage}}\t{{.MemPerc}}" \
        $(docker ps --filter label=com.docker.swarm.service.name --format "{{.ID}}")

    echo ""
    # Disk usage for volumes
    echo "💾 Volume Usage:"
    docker system df -v | grep antropages || echo "No volumes found"
}

# Function to check AI services specifically
check_ai_services() {
    echo ""
    log_info "Checking AI Services:"

    # Check Ollama health
    if curl -sf http://localhost/api/ai/health >/dev/null 2>&1; then
        local ai_status=$(curl -s http://localhost/api/ai/health | jq -r '.ollama.status // "unknown"')
        if [ "$ai_status" = "healthy" ]; then
            log_success "Ollama: healthy"
            # Check available models
            local models=$(curl -s http://localhost/api/ai/health | jq -r '.ollama.models[]? // empty' | wc -l)
            echo "  📚 Models loaded: $models"
        else
            log_warning "Ollama: $ai_status"
        fi

        local groq_status=$(curl -s http://localhost/api/ai/health | jq -r '.groq.status // "unknown"')
        if [ "$groq_status" = "healthy" ]; then
            log_success "Groq: healthy"
        else
            log_warning "Groq: $groq_status"
        fi
    else
        log_error "AI services unreachable"
    fi
}

# Main monitoring function
main() {
    echo "🔍 ANTROPAGES - Health Check"
    echo "============================="
    echo "📅 $(date)"
    echo ""

    local all_healthy=true

    # Check Docker services
    log_info "Checking Docker Services:"
    services=("postgres" "ollama" "backend" "frontend" "nginx" "redis")

    for service in "${services[@]}"; do
        if ! check_docker_service "$service"; then
            all_healthy=false
        fi
    done

    echo ""
    # Check HTTP endpoints
    log_info "Checking HTTP Endpoints:"

    endpoints=(
        "http://localhost|Frontend"
        "http://localhost/api/health|Backend API"
        "http://localhost/health|Load Balancer"
    )

    for endpoint in "${endpoints[@]}"; do
        IFS='|' read -r url name <<< "$endpoint"
        if ! check_service_health "$endpoint" "$url" "$name"; then
            all_healthy=false
        fi
    done

    # Check AI services
    check_ai_services

    # Show resource usage
    if [ "${SHOW_RESOURCES:-true}" = "true" ]; then
        show_resources
    fi

    echo ""
    echo "============================="

    if $all_healthy; then
        log_success "🎉 All services are healthy!"
        exit 0
    else
        log_error "⚠️  Some services need attention"
        echo ""
        log_info "Troubleshooting commands:"
        echo "📋 Check logs: docker service logs antropages_[service]"
        echo "🔄 Restart service: docker service update --force antropages_[service]"
        echo "📊 Full status: docker stack ps antropages"
        exit 1
    fi
}

# Handle script arguments
case "${1:-check}" in
    "check")
        main
        ;;
    "logs")
        if [ -z "$2" ]; then
            echo "Available services: postgres, ollama, backend, frontend, nginx, redis"
            echo "Usage: $0 logs [service_name]"
            exit 1
        fi
        docker service logs -f antropages_$2
        ;;
    "resources")
        show_resources
        ;;
    "ai")
        check_ai_services
        ;;
    "watch")
        while true; do
            clear
            main
            sleep 30
        done
        ;;
    "help")
        echo "Antropages Monitoring Script"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  check      - Run health check (default)"
        echo "  logs       - Show service logs (requires service name)"
        echo "  resources  - Show resource usage"
        echo "  ai         - Check AI services only"
        echo "  watch      - Continuous monitoring"
        echo "  help       - Show this help"
        ;;
    *)
        log_error "Unknown command: $1"
        echo "Run '$0 help' for usage information"
        exit 1
        ;;
esac