/**
 * Database Setup Script
 * Run this script to initialize the PostgreSQL database with all required tables
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/editor_platform',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function setupDatabase() {
  console.log('🚀 Iniciando setup do banco de dados...');

  try {
    // Test connection
    await pool.query('SELECT NOW()');
    console.log('✅ Conexão com PostgreSQL estabelecida');

    // Create extensions
    console.log('📦 Criando extensões...');
    await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    console.log('✅ Extensão uuid-ossp criada');

    // Create tables
    console.log('🏗️ Criando tabelas...');

    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        plan VARCHAR(50) DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
        avatar_url VARCHAR(500),
        email_verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela users criada');

    // Projects table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        original_html TEXT,
        current_html TEXT,
        detected_framework VARCHAR(100),
        framework_confidence DECIMAL(3,2),
        css_files JSONB DEFAULT '[]',
        parsed_elements JSONB DEFAULT '[]',
        status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
        thumbnail_url VARCHAR(500),
        deploy_url VARCHAR(500),
        is_public BOOLEAN DEFAULT false,
        views INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela projects criada');

    // Templates table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS templates (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100) NOT NULL,
        framework VARCHAR(100),
        html_content TEXT NOT NULL,
        thumbnail_url VARCHAR(500),
        preview_url VARCHAR(500),
        is_public BOOLEAN DEFAULT false,
        is_featured BOOLEAN DEFAULT false,
        created_by UUID REFERENCES users(id),
        download_count INTEGER DEFAULT 0,
        rating DECIMAL(2,1) DEFAULT 0.0,
        tags TEXT[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela templates criada');

    // Edit history table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS edit_history (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id),
        changes JSONB NOT NULL,
        version INTEGER NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela edit_history criada');

    // User sessions table (for better token management)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(255) NOT NULL,
        device_info JSONB,
        ip_address INET,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela user_sessions criada');

    // Analytics table (for tracking usage)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS analytics (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id),
        event_type VARCHAR(100) NOT NULL,
        event_data JSONB,
        ip_address INET,
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela analytics criada');

    // Create indexes for better performance
    console.log('🔍 Criando índices...');

    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status)',
      'CREATE INDEX IF NOT EXISTS idx_projects_framework ON projects(detected_framework)',
      'CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at DESC)',
      'CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category)',
      'CREATE INDEX IF NOT EXISTS idx_templates_public ON templates(is_public)',
      'CREATE INDEX IF NOT EXISTS idx_templates_featured ON templates(is_featured)',
      'CREATE INDEX IF NOT EXISTS idx_templates_download_count ON templates(download_count DESC)',
      'CREATE INDEX IF NOT EXISTS idx_edit_history_project ON edit_history(project_id)',
      'CREATE INDEX IF NOT EXISTS idx_edit_history_created_at ON edit_history(created_at DESC)',
      'CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at)',
      'CREATE INDEX IF NOT EXISTS idx_analytics_user_id ON analytics(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics(event_type)',
      'CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics(created_at DESC)',
    ];

    for (const indexQuery of indexes) {
      await pool.query(indexQuery);
    }
    console.log('✅ Índices criados');

    // Insert sample templates
    console.log('📋 Inserindo templates de exemplo...');

    const sampleTemplates = [
      {
        name: 'Landing Page Médica',
        description: 'Template profissional para consultórios médicos',
        category: 'healthcare',
        framework: 'bootstrap',
        html_content: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dr. Nome - Especialista</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-light bg-light">
        <div class="container">
            <a class="navbar-brand" href="#">Dr. Nome</a>
        </div>
    </nav>
    <div class="container my-5">
        <div class="row">
            <div class="col-lg-6">
                <h1>Cuidando da sua saúde</h1>
                <p class="lead">Especialista em sua área com mais de X anos de experiência.</p>
                <a href="#" class="btn btn-primary">Agendar Consulta</a>
            </div>
        </div>
    </div>
</body>
</html>`,
        is_public: true,
        is_featured: true,
        tags: ['medico', 'saude', 'consultorio', 'bootstrap']
      },
      {
        name: 'Página de Negócios',
        description: 'Template moderno para empresas e negócios',
        category: 'business',
        framework: 'tailwind',
        html_content: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sua Empresa</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50">
    <header class="bg-white shadow">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between h-16">
                <div class="flex">
                    <div class="flex-shrink-0 flex items-center">
                        <h1 class="text-xl font-bold">Sua Empresa</h1>
                    </div>
                </div>
            </div>
        </div>
    </header>
    <main>
        <div class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
            <div class="px-4 py-6 sm:px-0">
                <h2 class="text-3xl font-bold text-gray-900">Bem-vindo à nossa empresa</h2>
                <p class="mt-4 text-lg text-gray-600">Oferecemos soluções inovadoras para o seu negócio.</p>
                <button class="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                    Entre em Contato
                </button>
            </div>
        </div>
    </main>
</body>
</html>`,
        is_public: true,
        is_featured: true,
        tags: ['empresa', 'negocio', 'corporativo', 'tailwind']
      }
    ];

    for (const template of sampleTemplates) {
      await pool.query(`
        INSERT INTO templates (name, description, category, framework, html_content, is_public, is_featured, tags)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT DO NOTHING
      `, [
        template.name,
        template.description,
        template.category,
        template.framework,
        template.html_content,
        template.is_public,
        template.is_featured,
        template.tags
      ]);
    }
    console.log('✅ Templates de exemplo inseridos');

    // Create triggers for updated_at
    console.log('⚡ Criando triggers...');

    await pool.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    const triggers = [
      'CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
      'CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
      'CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()'
    ];

    for (const trigger of triggers) {
      await pool.query(`${trigger.replace('CREATE TRIGGER', 'DROP TRIGGER IF EXISTS').split(' BEFORE')[0]}`);
      await pool.query(trigger);
    }
    console.log('✅ Triggers criados');

    console.log('🎉 Setup do banco de dados concluído com sucesso!');
    console.log('\n📊 Resumo:');
    console.log('- ✅ Extensões criadas');
    console.log('- ✅ 6 tabelas criadas');
    console.log('- ✅ 15 índices criados');
    console.log('- ✅ 2 templates de exemplo inseridos');
    console.log('- ✅ Triggers de updated_at criados');
    console.log('\n🚀 O backend está pronto para uso!');

  } catch (error) {
    console.error('❌ Erro no setup do banco:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run setup
if (require.main === module) {
  setupDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('❌ Setup falhou:', error);
      process.exit(1);
    });
}

module.exports = { setupDatabase };