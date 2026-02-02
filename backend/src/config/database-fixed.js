const { Pool } = require('pg');

// Enhanced SSL configuration for better security
const getSSLConfig = () => {
  if (process.env.NODE_ENV === 'production') {
    // For production, use SSL but allow self-signed certificates
    // This is common for cloud database providers like Heroku, Railway, etc.
    return {
      rejectUnauthorized: false,
      // You can add more specific SSL options here if needed
      sslmode: 'require'
    };
  }
  return false; // No SSL in development
};

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/editor_platform',
  ssl: getSSLConfig(),
  // Connection pool configuration
  max: 20, // Max number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return an error if connection takes longer than 2 seconds
  // Additional configuration for better performance
  statement_timeout: 30000, // 30 second query timeout
  query_timeout: 30000,
});

// Test connection
pool.on('connect', () => {
  console.log('✅ Conectado ao PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Erro na conexão com PostgreSQL:', err);
  // In production, you might want to restart the process or alert monitoring
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('🔄 Fechando pool de conexões...');
  pool.end(() => {
    console.log('✅ Pool de conexões fechado');
    process.exit(0);
  });
});

// Enhanced query helper with better error handling and logging
const query = async (text, params) => {
  const start = Date.now();
  let client;

  try {
    client = await pool.connect();
    const res = await client.query(text, params);
    const duration = Date.now() - start;

    if (process.env.NODE_ENV === 'development') {
      console.log('📊 Query executada:', {
        text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        duration: `${duration}ms`,
        rows: res.rowCount
      });
    }

    return res;
  } catch (error) {
    console.error('❌ Erro na query:', {
      text: text.substring(0, 100) + '...',
      error: error.message,
      params: params ? params.length : 0
    });
    throw error;
  } finally {
    if (client) {
      client.release();
    }
  }
};

// Database health check
const healthCheck = async () => {
  try {
    const result = await query('SELECT NOW() as current_time');
    return {
      status: 'healthy',
      timestamp: result.rows[0].current_time,
      connected: true
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message,
      connected: false
    };
  }
};

// Database initialization with better error handling
const initDatabase = async () => {
  try {
    console.log('🔄 Inicializando banco de dados...');

    // Test connection first
    const health = await healthCheck();
    if (!health.connected) {
      throw new Error(`Database connection failed: ${health.error}`);
    }

    // Create tables if they don't exist
    await query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
      );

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
      );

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
      );

      CREATE TABLE IF NOT EXISTS edit_history (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id),
        changes JSONB NOT NULL,
        version INTEGER NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_sessions (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(255) NOT NULL,
        device_info JSONB,
        ip_address INET,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS analytics (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id),
        event_type VARCHAR(100) NOT NULL,
        event_data JSONB,
        ip_address INET,
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ Tabelas criadas/verificadas com sucesso');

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
      await query(indexQuery);
    }
    console.log('✅ Índices criados com sucesso');

    // Create triggers for updated_at
    console.log('⚡ Criando triggers...');
    await query(`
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
      try {
        // Drop trigger if exists, then create
        const triggerName = trigger.split(' ')[2];
        await query(`DROP TRIGGER IF EXISTS ${triggerName} ON users, projects, templates`);
        await query(trigger);
      } catch (triggerError) {
        // Ignore errors for trigger creation - they might already exist
        console.warn('Trigger warning:', triggerError.message);
      }
    }
    console.log('✅ Triggers configurados');

    console.log('✅ Banco de dados inicializado com sucesso');
    return true;

  } catch (error) {
    console.error('❌ Erro ao inicializar banco:', error);
    throw error;
  }
};

module.exports = {
  query,
  pool,
  initDatabase,
  healthCheck
};