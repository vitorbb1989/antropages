#!/bin/bash

# 🚀 Editor Platform - Script de Setup Automático
# Este script configura todo o ambiente automaticamente

set -e  # Exit on any error

echo "🚀 Iniciando setup da Editor Platform..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js não encontrado. Instale o Node.js 18+ primeiro."
    echo "Download: https://nodejs.org/"
    exit 1
fi

# Check Node version
NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js versão 18+ necessária. Versão atual: $(node -v)"
    exit 1
fi

print_success "Node.js $(node -v) encontrado ✓"

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    print_warning "PostgreSQL não encontrado."
    print_status "Instale o PostgreSQL 13+ primeiro: https://www.postgresql.org/download/"
    read -p "PostgreSQL já está instalado e rodando? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_error "Instale o PostgreSQL primeiro e execute o script novamente."
        exit 1
    fi
fi

print_success "PostgreSQL encontrado ✓"

# Setup Backend
print_status "Configurando backend..."

cd backend

# Install dependencies
print_status "Instalando dependências do backend..."
npm install

# Setup environment variables
if [ ! -f .env ]; then
    print_status "Criando arquivo .env..."
    cp .env.example .env

    print_warning "⚠️  ATENÇÃO: Configure o arquivo .env antes de continuar!"
    print_status "Edite backend/.env com suas configurações:"
    print_status "- DATABASE_URL (conexão PostgreSQL)"
    print_status "- JWT_SECRET (chave secreta segura)"

    read -p "Pressione Enter após configurar o .env..."
fi

# Check if database is accessible
print_status "Testando conexão com banco de dados..."
if npm run setup-db; then
    print_success "Banco de dados configurado com sucesso ✓"
else
    print_error "Falha ao configurar banco de dados. Verifique as configurações no .env"
    exit 1
fi

cd ..

# Setup Frontend
print_status "Configurando frontend..."

cd frontend

# Install dependencies
print_status "Instalando dependências do frontend..."
npm install

# Setup environment variables
if [ ! -f .env.local ]; then
    print_status "Criando arquivo .env.local..."
    echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" > .env.local
    print_success "Arquivo .env.local criado ✓"
fi

cd ..

# Create start scripts
print_status "Criando scripts de inicialização..."

# Backend start script
cat > start-backend.sh << 'EOF'
#!/bin/bash
echo "🚀 Iniciando backend na porta 3001..."
cd backend
npm run dev
EOF

chmod +x start-backend.sh

# Frontend start script
cat > start-frontend.sh << 'EOF'
#!/bin/bash
echo "🚀 Iniciando frontend na porta 3000..."
cd frontend
npm run dev
EOF

chmod +x start-frontend.sh

# Complete start script
cat > start-all.sh << 'EOF'
#!/bin/bash
echo "🚀 Iniciando Editor Platform completa..."

# Start backend in background
cd backend
npm run dev &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 5

# Start frontend
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Editor Platform iniciada com sucesso!"
echo ""
echo "📍 Acesse:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:3001"
echo "   API:      http://localhost:3001/api/health"
echo ""
echo "💡 Para parar os serviços:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo ""

# Wait for user input to stop
read -p "Pressione Enter para parar os serviços..."

# Kill background processes
kill $BACKEND_PID $FRONTEND_PID
echo "🛑 Serviços parados."
EOF

chmod +x start-all.sh

# Create package.json for root
cat > package.json << 'EOF'
{
  "name": "editor-platform",
  "version": "1.0.0",
  "description": "Plataforma completa para transformar HTML em editor visual",
  "scripts": {
    "dev": "./start-all.sh",
    "dev:backend": "./start-backend.sh",
    "dev:frontend": "./start-frontend.sh",
    "install:all": "cd backend && npm install && cd ../frontend && npm install",
    "build": "cd backend && npm run build && cd ../frontend && npm run build"
  },
  "keywords": ["html-editor", "visual-editor", "nextjs", "nodejs"],
  "author": "Claude Code",
  "license": "MIT"
}
EOF

print_success "Scripts de inicialização criados ✓"

# Final instructions
echo ""
echo "🎉 Setup concluído com sucesso!"
echo ""
echo "📋 PRÓXIMOS PASSOS:"
echo ""
echo "1. 📝 Configure o arquivo backend/.env com suas credenciais"
echo "2. 🚀 Execute: npm run dev (ou ./start-all.sh)"
echo "3. 🌐 Acesse: http://localhost:3000"
echo ""
echo "📁 COMANDOS ÚTEIS:"
echo "   npm run dev              # Inicia tudo (frontend + backend)"
echo "   npm run dev:backend      # Apenas backend"
echo "   npm run dev:frontend     # Apenas frontend"
echo "   npm run install:all      # Reinstala todas as dependências"
echo "   npm run build            # Build de produção"
echo ""
echo "📚 DOCUMENTAÇÃO COMPLETA:"
echo "   Veja README.md para mais detalhes"
echo ""
echo "💡 DICA: Use dois terminais separados para desenvolvimento:"
echo "   Terminal 1: ./start-backend.sh"
echo "   Terminal 2: ./start-frontend.sh"
echo ""
print_success "Pronto para usar! 🚀"