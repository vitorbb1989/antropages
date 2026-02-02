const express = require('express');
const multer = require('multer');
const HTMLProcessor = require('../services/htmlProcessor');
const { query } = require('../config/database');
const auth = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/html' || file.originalname.endsWith('.html') || file.originalname.endsWith('.htm')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos HTML são permitidos'), false);
    }
  }
});

/**
 * POST /api/editor/process-html
 * Process uploaded HTML file and extract editable elements
 */
router.post('/process-html', auth, upload.single('htmlFile'), async (req, res) => {
  try {
    let htmlContent = '';

    // Handle file upload or direct HTML content
    if (req.file) {
      htmlContent = req.file.buffer.toString('utf8');
    } else if (req.body.htmlContent) {
      htmlContent = req.body.htmlContent;
    } else {
      return res.status(400).json({
        success: false,
        message: 'HTML file ou conteúdo HTML é obrigatório'
      });
    }

    // Process HTML with our service
    const processor = new HTMLProcessor();
    const result = await processor.processHTML(htmlContent);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: 'Erro ao processar HTML',
        error: result.error
      });
    }

    // Save processing results to temporary storage (optional)
    // This could be used for caching or temporary project creation

    res.json({
      success: true,
      message: 'HTML processado com sucesso',
      data: result.data
    });

  } catch (error) {
    console.error('❌ Error in process-html:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Erro interno'
    });
  }
});

/**
 * POST /api/editor/create-project
 * Create a new project from processed HTML
 */
router.post('/create-project', auth, async (req, res) => {
  try {
    const {
      name,
      description,
      originalHtml,
      framework,
      cssFiles,
      elements
    } = req.body;

    // Validation
    if (!name || !originalHtml) {
      return res.status(400).json({
        success: false,
        message: 'Nome do projeto e HTML são obrigatórios'
      });
    }

    // Create project in database
    const result = await query(`
      INSERT INTO projects (
        user_id, name, description, original_html, current_html,
        detected_framework, framework_confidence, css_files, parsed_elements
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, name, created_at
    `, [
      req.user.id,
      name,
      description || '',
      originalHtml,
      originalHtml, // current_html starts as copy of original
      framework?.name || 'vanilla',
      framework?.confidence || 0,
      JSON.stringify(cssFiles || []),
      JSON.stringify(elements || [])
    ]);

    res.json({
      success: true,
      message: 'Projeto criado com sucesso',
      project: result.rows[0]
    });

  } catch (error) {
    console.error('❌ Error creating project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar projeto',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Erro interno'
    });
  }
});

/**
 * PUT /api/editor/projects/:id/elements
 * Update project elements (live editing)
 */
router.put('/projects/:id/elements', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { elements, html } = req.body;

    // Verify project ownership
    const projectResult = await query(
      'SELECT user_id FROM projects WHERE id = $1',
      [id]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    if (projectResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Não autorizado'
      });
    }

    // Update project
    await query(`
      UPDATE projects
      SET
        current_html = $1,
        parsed_elements = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
    `, [html, JSON.stringify(elements), id]);

    // Create history entry
    await query(`
      INSERT INTO edit_history (project_id, user_id, changes, version)
      VALUES (
        $1, $2, $3,
        (SELECT COALESCE(MAX(version), 0) + 1 FROM edit_history WHERE project_id = $1)
      )
    `, [id, req.user.id, JSON.stringify({ elements, timestamp: new Date() })]);

    res.json({
      success: true,
      message: 'Projeto atualizado com sucesso'
    });

  } catch (error) {
    console.error('❌ Error updating project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar projeto',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Erro interno'
    });
  }
});

/**
 * GET /api/editor/projects/:id/export
 * Export project as HTML file
 */
router.get('/projects/:id/export', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'html' } = req.query;

    // Get project data
    const result = await query(`
      SELECT p.*, u.name as user_name
      FROM projects p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = $1 AND p.user_id = $2
    `, [id, req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    const project = result.rows[0];

    switch (format) {
      case 'html':
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="${project.name}.html"`);
        res.send(project.current_html);
        break;

      case 'zip':
        // TODO: Implement ZIP export with assets
        res.status(501).json({
          success: false,
          message: 'Exportação ZIP não implementada ainda'
        });
        break;

      default:
        res.status(400).json({
          success: false,
          message: 'Formato de exportação inválido'
        });
    }

  } catch (error) {
    console.error('❌ Error exporting project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao exportar projeto',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Erro interno'
    });
  }
});

/**
 * GET /api/editor/framework-stats
 * Get framework usage statistics
 */
router.get('/framework-stats', auth, async (req, res) => {
  try {
    const stats = await query(`
      SELECT
        detected_framework,
        COUNT(*) as count,
        AVG(framework_confidence) as avg_confidence
      FROM projects
      WHERE user_id = $1
      GROUP BY detected_framework
      ORDER BY count DESC
    `, [req.user.id]);

    res.json({
      success: true,
      stats: stats.rows
    });

  } catch (error) {
    console.error('❌ Error getting framework stats:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao obter estatísticas',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Erro interno'
    });
  }
});

module.exports = router;