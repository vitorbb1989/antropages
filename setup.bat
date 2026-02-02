@echo off
title Editor Platform - Setup Automatico
color 0B

echo.
echo ========================================
echo   Editor Platform - Setup Automatico
echo ========================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js nao encontrado!
    echo.
    echo Instale o Node.js 18+ primeiro:
    echo https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [SUCCESS] Node.js encontrado:
node --version

REM Check if PostgreSQL is accessible
echo.
echo [INFO] Verificando PostgreSQL...
psql --version >nul 2>&1
if errorlevel 1 (
    echo [WARNING] PostgreSQL nao encontrado no PATH.
    echo.
    echo Certifique-se de que o PostgreSQL esta instalado e rodando.
    echo Download: https://www.postgresql.org/download/
    echo.
    set /p continuar="PostgreSQL ja esta instalado e rodando? (y/n): "
    if /i not "%continuar%"=="y" (
        echo.
        echo Instale o PostgreSQL primeiro e execute o script novamente.
        pause
        exit /b 1
    )
) else (
    echo [SUCCESS] PostgreSQL encontrado:
    psql --version
)

echo.
echo [INFO] Configurando backend...
cd backend

echo [INFO] Instalando dependencias do backend...
call npm install
if errorlevel 1 (
    echo [ERROR] Falha ao instalar dependencias do backend!
    pause
    exit /b 1
)

REM Setup environment variables
if not exist .env (
    echo [INFO] Criando arquivo .env...
    copy .env.example .env
    echo.
    echo [WARNING] ATENCAO: Configure o arquivo .env antes de continuar!
    echo.
    echo Edite backend/.env com suas configuracoes:
    echo - DATABASE_URL ^(conexao PostgreSQL^)
    echo - JWT_SECRET ^(chave secreta segura^)
    echo.
    pause
)

echo [INFO] Testando conexao com banco de dados...
call npm run setup-db
if errorlevel 1 (
    echo [ERROR] Falha ao configurar banco de dados!
    echo Verifique as configuracoes no arquivo .env
    pause
    exit /b 1
)

echo [SUCCESS] Banco de dados configurado com sucesso!

cd ..

echo.
echo [INFO] Configurando frontend...
cd frontend

echo [INFO] Instalando dependencias do frontend...
call npm install
if errorlevel 1 (
    echo [ERROR] Falha ao instalar dependencias do frontend!
    pause
    exit /b 1
)

REM Setup environment variables
if not exist .env.local (
    echo [INFO] Criando arquivo .env.local...
    echo NEXT_PUBLIC_API_URL=http://localhost:3001/api > .env.local
    echo [SUCCESS] Arquivo .env.local criado!
)

cd ..

echo.
echo [INFO] Criando scripts de inicializacao...

REM Create start scripts
echo @echo off > start-backend.bat
echo title Backend - Editor Platform >> start-backend.bat
echo echo Iniciando backend na porta 3001... >> start-backend.bat
echo cd backend >> start-backend.bat
echo npm run dev >> start-backend.bat

echo @echo off > start-frontend.bat
echo title Frontend - Editor Platform >> start-frontend.bat
echo echo Iniciando frontend na porta 3000... >> start-frontend.bat
echo cd frontend >> start-frontend.bat
echo npm run dev >> start-frontend.bat

REM Create package.json for root
echo { > package.json
echo   "name": "editor-platform", >> package.json
echo   "version": "1.0.0", >> package.json
echo   "description": "Plataforma completa para transformar HTML em editor visual", >> package.json
echo   "scripts": { >> package.json
echo     "dev:backend": "start-backend.bat", >> package.json
echo     "dev:frontend": "start-frontend.bat", >> package.json
echo     "install:all": "cd backend && npm install && cd ../frontend && npm install", >> package.json
echo     "build": "cd backend && npm run build && cd ../frontend && npm run build" >> package.json
echo   }, >> package.json
echo   "keywords": ["html-editor", "visual-editor", "nextjs", "nodejs"], >> package.json
echo   "author": "Claude Code", >> package.json
echo   "license": "MIT" >> package.json
echo } >> package.json

echo [SUCCESS] Scripts de inicializacao criados!

echo.
echo ========================================
echo          SETUP CONCLUIDO!
echo ========================================
echo.
echo PROXIMOS PASSOS:
echo.
echo 1. Configure o arquivo backend\.env com suas credenciais
echo 2. Execute start-backend.bat em um terminal
echo 3. Execute start-frontend.bat em outro terminal
echo 4. Acesse: http://localhost:3000
echo.
echo COMANDOS UTEIS:
echo   start-backend.bat    - Inicia apenas backend
echo   start-frontend.bat   - Inicia apenas frontend
echo.
echo DOCUMENTACAO COMPLETA:
echo   Veja README.md para mais detalhes
echo.
echo Pronto para usar!
echo.
pause