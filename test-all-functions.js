#!/usr/bin/env node

/**
 * AUTOMATED TESTING SUITE FOR EDITOR PLATFORM
 *
 * This script tests all major functionalities of the platform
 * Run with: node test-all-functions.js
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE_URL = 'http://localhost:3001/api';
const FRONTEND_URL = 'http://localhost:3000';

// Test results storage
const testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(testName, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  const statusColor = passed ? 'green' : 'red';

  log(`${status} ${testName}`, statusColor);
  if (message) {
    log(`    ${message}`, 'yellow');
  }

  testResults.tests.push({ name: testName, passed, message });
  if (passed) {
    testResults.passed++;
  } else {
    testResults.failed++;
  }
}

// Sample HTML for testing
const SAMPLE_HTML = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test HTML</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        :root {
            --primary-color: #3b82f6;
            --secondary-color: #10b981;
        }
        .custom-class {
            color: var(--primary-color);
        }
    </style>
</head>
<body>
    <div class="container">
        <h1 class="text-primary">Test Title</h1>
        <p class="lead">This is a test paragraph with Bootstrap.</p>
        <button class="btn btn-primary">Click Me</button>
        <img src="https://via.placeholder.com/300x200" alt="Test Image" class="img-fluid">
    </div>
</body>
</html>
`;

class PlatformTester {
  constructor() {
    this.authToken = null;
    this.testUserId = null;
    this.testProjectId = null;
  }

  async run() {
    log('🚀 INICIANDO TESTES AUTOMATIZADOS DA EDITOR PLATFORM', 'bold');
    log('='*60, 'blue');

    try {
      // Test 1: Server Health
      await this.testServerHealth();

      // Test 2: User Registration
      await this.testUserRegistration();

      // Test 3: User Login
      await this.testUserLogin();

      // Test 4: HTML Processing
      await this.testHTMLProcessing();

      // Test 5: Project Creation
      await this.testProjectCreation();

      // Test 6: Project Management
      await this.testProjectManagement();

      // Test 7: Template System
      await this.testTemplateSystem();

      // Test 8: Framework Detection
      await this.testFrameworkDetection();

      // Test 9: Frontend Accessibility
      await this.testFrontendAccessibility();

      // Test 10: Database Operations
      await this.testDatabaseOperations();

    } catch (error) {
      logTest('Test Suite Execution', false, `Critical error: ${error.message}`);
    }

    await this.generateReport();
  }

  async testServerHealth() {
    log('\n📊 Testing Server Health...', 'blue');

    try {
      const response = await axios.get(`${API_BASE_URL}/health`);

      if (response.status === 200 && response.data.status === 'OK') {
        logTest('Backend Server Health', true, 'Server is responding correctly');
      } else {
        logTest('Backend Server Health', false, 'Server responded but with unexpected data');
      }
    } catch (error) {
      logTest('Backend Server Health', false, `Server not accessible: ${error.message}`);
    }
  }

  async testUserRegistration() {
    log('\n👤 Testing User Registration...', 'blue');

    const testUser = {
      name: 'Test User',
      email: `test.${Date.now()}@example.com`,
      password: 'testpassword123'
    };

    try {
      const response = await axios.post(`${API_BASE_URL}/auth/register`, testUser);

      if (response.status === 201 && response.data.success && response.data.token) {
        this.authToken = response.data.token;
        this.testUserId = response.data.user.id;
        logTest('User Registration', true, 'User created successfully with JWT token');
      } else {
        logTest('User Registration', false, 'Registration succeeded but missing required data');
      }
    } catch (error) {
      logTest('User Registration', false, `Registration failed: ${error.response?.data?.message || error.message}`);
    }
  }

  async testUserLogin() {
    log('\n🔐 Testing User Login...', 'blue');

    if (!this.authToken) {
      logTest('User Login', false, 'Cannot test login - no user to login with');
      return;
    }

    try {
      const response = await axios.get(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (response.status === 200 && response.data.success && response.data.user) {
        logTest('JWT Authentication', true, 'Token validation working correctly');
      } else {
        logTest('JWT Authentication', false, 'Token validation failed');
      }
    } catch (error) {
      logTest('JWT Authentication', false, `Authentication failed: ${error.response?.data?.message || error.message}`);
    }
  }

  async testHTMLProcessing() {
    log('\n🔍 Testing HTML Processing...', 'blue');

    if (!this.authToken) {
      logTest('HTML Processing', false, 'Cannot test - no authentication token');
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/editor/process-html`, {
        htmlContent: SAMPLE_HTML
      }, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (response.status === 200 && response.data.success) {
        const data = response.data.data;

        // Check if framework was detected
        if (data.framework && data.framework.name) {
          logTest('Framework Detection', true, `Detected: ${data.framework.name} (${Math.round(data.framework.confidence * 100)}% confidence)`);
        } else {
          logTest('Framework Detection', false, 'No framework detected');
        }

        // Check if elements were parsed
        if (data.elements && data.elements.length > 0) {
          logTest('Element Parsing', true, `Found ${data.elements.length} editable elements`);
        } else {
          logTest('Element Parsing', false, 'No elements parsed');
        }

        // Check if CSS was parsed
        if (data.cssFiles && data.cssFiles.length > 0) {
          logTest('CSS Parsing', true, `Found ${data.cssFiles.length} CSS files`);
        } else {
          logTest('CSS Parsing', false, 'No CSS files found');
        }

        logTest('HTML Processing Overall', true, 'HTML processed successfully');
      } else {
        logTest('HTML Processing Overall', false, 'Processing failed or returned unexpected data');
      }
    } catch (error) {
      logTest('HTML Processing Overall', false, `Processing error: ${error.response?.data?.message || error.message}`);
    }
  }

  async testProjectCreation() {
    log('\n📁 Testing Project Creation...', 'blue');

    if (!this.authToken) {
      logTest('Project Creation', false, 'Cannot test - no authentication token');
      return;
    }

    try {
      const projectData = {
        name: 'Test Project',
        description: 'Automated test project',
        originalHtml: SAMPLE_HTML,
        framework: { name: 'bootstrap', confidence: 0.9 },
        cssFiles: [],
        elements: []
      };

      const response = await axios.post(`${API_BASE_URL}/editor/create-project`, projectData, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (response.status === 200 && response.data.success && response.data.project) {
        this.testProjectId = response.data.project.id;
        logTest('Project Creation', true, `Project created with ID: ${this.testProjectId}`);
      } else {
        logTest('Project Creation', false, 'Project creation failed');
      }
    } catch (error) {
      logTest('Project Creation', false, `Creation error: ${error.response?.data?.message || error.message}`);
    }
  }

  async testProjectManagement() {
    log('\n🗂️ Testing Project Management...', 'blue');

    if (!this.authToken || !this.testProjectId) {
      logTest('Project Management', false, 'Cannot test - no project to manage');
      return;
    }

    try {
      // Test getting projects list
      const listResponse = await axios.get(`${API_BASE_URL}/projects`, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (listResponse.status === 200 && listResponse.data.success) {
        logTest('Project Listing', true, `Found ${listResponse.data.projects.length} projects`);
      } else {
        logTest('Project Listing', false, 'Failed to get projects list');
      }

      // Test getting specific project
      const getResponse = await axios.get(`${API_BASE_URL}/projects/${this.testProjectId}`, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (getResponse.status === 200 && getResponse.data.success) {
        logTest('Project Retrieval', true, 'Project retrieved successfully');
      } else {
        logTest('Project Retrieval', false, 'Failed to retrieve project');
      }

      // Test updating project
      const updateResponse = await axios.put(`${API_BASE_URL}/projects/${this.testProjectId}`, {
        name: 'Updated Test Project'
      }, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (updateResponse.status === 200 && updateResponse.data.success) {
        logTest('Project Update', true, 'Project updated successfully');
      } else {
        logTest('Project Update', false, 'Failed to update project');
      }

    } catch (error) {
      logTest('Project Management', false, `Management error: ${error.response?.data?.message || error.message}`);
    }
  }

  async testTemplateSystem() {
    log('\n📋 Testing Template System...', 'blue');

    try {
      // Test getting templates (public endpoint)
      const response = await axios.get(`${API_BASE_URL}/templates`);

      if (response.status === 200 && response.data.success) {
        logTest('Template Listing', true, `Found ${response.data.templates.length} public templates`);
      } else {
        logTest('Template Listing', false, 'Failed to get templates');
      }

      // Test getting categories
      const categoriesResponse = await axios.get(`${API_BASE_URL}/templates/categories`);

      if (categoriesResponse.status === 200 && categoriesResponse.data.success) {
        logTest('Template Categories', true, `Found ${categoriesResponse.data.categories.length} categories`);
      } else {
        logTest('Template Categories', false, 'Failed to get categories');
      }

    } catch (error) {
      logTest('Template System', false, `Template error: ${error.response?.data?.message || error.message}`);
    }
  }

  async testFrameworkDetection() {
    log('\n🔬 Testing Framework Detection...', 'blue');

    const frameworks = [
      {
        name: 'Bootstrap',
        html: '<div class="container"><button class="btn btn-primary">Test</button></div>',
        expectedFramework: 'bootstrap'
      },
      {
        name: 'Tailwind',
        html: '<div class="flex w-full p-4"><button class="bg-blue-500 text-white px-4 py-2 rounded">Test</button></div>',
        expectedFramework: 'tailwind'
      },
      {
        name: 'Vanilla',
        html: '<div><button style="color: blue;">Test</button></div>',
        expectedFramework: 'vanilla'
      }
    ];

    if (!this.authToken) {
      logTest('Framework Detection Tests', false, 'Cannot test - no authentication token');
      return;
    }

    for (const framework of frameworks) {
      try {
        const response = await axios.post(`${API_BASE_URL}/editor/process-html`, {
          htmlContent: `<!DOCTYPE html><html><body>${framework.html}</body></html>`
        }, {
          headers: { Authorization: `Bearer ${this.authToken}` }
        });

        if (response.status === 200 && response.data.success) {
          const detected = response.data.data.framework.name;
          if (detected === framework.expectedFramework) {
            logTest(`Framework Detection: ${framework.name}`, true, `Correctly detected as ${detected}`);
          } else {
            logTest(`Framework Detection: ${framework.name}`, false, `Expected ${framework.expectedFramework}, got ${detected}`);
          }
        } else {
          logTest(`Framework Detection: ${framework.name}`, false, 'Processing failed');
        }
      } catch (error) {
        logTest(`Framework Detection: ${framework.name}`, false, `Error: ${error.message}`);
      }
    }
  }

  async testFrontendAccessibility() {
    log('\n🌐 Testing Frontend Accessibility...', 'blue');

    try {
      const response = await axios.get(FRONTEND_URL);

      if (response.status === 200) {
        logTest('Frontend Server', true, 'Frontend is accessible');

        // Basic HTML structure check
        const html = response.data;
        if (html.includes('<!DOCTYPE html>') && html.includes('<title>')) {
          logTest('Frontend HTML Structure', true, 'Valid HTML structure');
        } else {
          logTest('Frontend HTML Structure', false, 'Invalid HTML structure');
        }

      } else {
        logTest('Frontend Server', false, 'Frontend not accessible');
      }
    } catch (error) {
      logTest('Frontend Server', false, `Frontend error: ${error.message}`);
    }
  }

  async testDatabaseOperations() {
    log('\n🗄️ Testing Database Operations...', 'blue');

    if (!this.authToken || !this.testProjectId) {
      logTest('Database Operations', false, 'Cannot test - insufficient test data');
      return;
    }

    try {
      // Test project history
      const historyResponse = await axios.get(`${API_BASE_URL}/projects/${this.testProjectId}/history`, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (historyResponse.status === 200) {
        logTest('Database Project History', true, 'History retrieval working');
      } else {
        logTest('Database Project History', false, 'History retrieval failed');
      }

      // Test framework stats
      const statsResponse = await axios.get(`${API_BASE_URL}/editor/framework-stats`, {
        headers: { Authorization: `Bearer ${this.authToken}` }
      });

      if (statsResponse.status === 200) {
        logTest('Database Analytics', true, 'Statistics retrieval working');
      } else {
        logTest('Database Analytics', false, 'Statistics retrieval failed');
      }

    } catch (error) {
      logTest('Database Operations', false, `Database error: ${error.response?.data?.message || error.message}`);
    }
  }

  async generateReport() {
    log('\n📋 RELATÓRIO FINAL DE AUDITORIA', 'bold');
    log('='*60, 'blue');

    const total = testResults.passed + testResults.failed;
    const successRate = total > 0 ? Math.round((testResults.passed / total) * 100) : 0;

    log(`\n📊 ESTATÍSTICAS:`, 'bold');
    log(`✅ Testes Aprovados: ${testResults.passed}`, 'green');
    log(`❌ Testes Falharam: ${testResults.failed}`, 'red');
    log(`📈 Taxa de Sucesso: ${successRate}%`, successRate >= 80 ? 'green' : 'red');

    log(`\n📋 DETALHES DOS TESTES:`, 'bold');
    testResults.tests.forEach(test => {
      const status = test.passed ? '✅' : '❌';
      const color = test.passed ? 'green' : 'red';
      log(`${status} ${test.name}`, color);
      if (test.message) {
        log(`    ${test.message}`, 'yellow');
      }
    });

    // Generate detailed report
    const reportData = {
      timestamp: new Date().toISOString(),
      summary: {
        totalTests: total,
        passed: testResults.passed,
        failed: testResults.failed,
        successRate: `${successRate}%`
      },
      tests: testResults.tests,
      recommendations: this.generateRecommendations()
    };

    const reportPath = path.join(__dirname, 'audit-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(reportData, null, 2));

    log(`\n💾 Relatório detalhado salvo em: ${reportPath}`, 'blue');

    if (successRate >= 90) {
      log('\n🎉 PLATAFORMA EM EXCELENTE ESTADO!', 'green');
    } else if (successRate >= 70) {
      log('\n⚠️ Plataforma funcional com algumas melhorias necessárias', 'yellow');
    } else {
      log('\n🚨 ATENÇÃO: Várias correções necessárias antes do deploy!', 'red');
    }
  }

  generateRecommendations() {
    const recommendations = [];

    if (testResults.tests.find(t => t.name.includes('Server Health') && !t.passed)) {
      recommendations.push('Verificar se o servidor backend está rodando na porta 3001');
    }

    if (testResults.tests.find(t => t.name.includes('Frontend') && !t.passed)) {
      recommendations.push('Verificar se o servidor frontend está rodando na porta 3000');
    }

    if (testResults.tests.find(t => t.name.includes('Database') && !t.passed)) {
      recommendations.push('Verificar configuração do PostgreSQL e variáveis de ambiente');
    }

    if (testResults.tests.find(t => t.name.includes('Framework Detection') && !t.passed)) {
      recommendations.push('Revisar algoritmos de detecção de framework no HTMLProcessor');
    }

    if (testResults.tests.find(t => t.name.includes('Authentication') && !t.passed)) {
      recommendations.push('Verificar configuração JWT_SECRET e middleware de autenticação');
    }

    return recommendations;
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new PlatformTester();
  tester.run().catch(error => {
    console.error('Test suite failed to run:', error);
    process.exit(1);
  });
}

module.exports = PlatformTester;