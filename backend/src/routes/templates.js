const express = require('express');
const { query } = require('../config/database');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/templates
 * Get public templates (with optional user context)
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category, framework, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = ['is_public = true'];
    let queryParams = [];
    let paramCount = 0;

    // Add filters
    if (category) {
      paramCount++;
      whereConditions.push(`category = $${paramCount}`);
      queryParams.push(category);
    }

    if (framework) {
      paramCount++;
      whereConditions.push(`framework = $${paramCount}`);
      queryParams.push(framework);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total FROM templates WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get templates
    const result = await query(`
      SELECT
        t.id, t.name, t.description, t.category, t.framework,
        t.thumbnail_url, t.download_count, t.created_at,
        u.name as creator_name
      FROM templates t
      LEFT JOIN users u ON t.created_by = u.id
      WHERE ${whereClause}
      ORDER BY t.download_count DESC, t.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...queryParams, limit, offset]);

    res.json({
      success: true,
      templates: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error getting templates:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar templates'
    });
  }
});

/**
 * GET /api/templates/categories
 * Get template categories with counts
 */
router.get('/categories', async (req, res) => {
  try {
    const result = await query(`
      SELECT
        category,
        COUNT(*) as count,
        array_agg(DISTINCT framework) as frameworks
      FROM templates
      WHERE is_public = true
      GROUP BY category
      ORDER BY count DESC
    `);

    res.json({
      success: true,
      categories: result.rows.map(row => ({
        category: row.category,
        count: parseInt(row.count),
        frameworks: row.frameworks.filter(f => f) // Remove nulls
      }))
    });

  } catch (error) {
    console.error('❌ Error getting categories:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar categorias'
    });
  }
});

/**
 * GET /api/templates/:id
 * Get specific template
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;

    let result;
    if (req.user) {
      // User is authenticated, can see their own private templates
      result = await query(`
        SELECT t.*, u.name as creator_name
        FROM templates t
        LEFT JOIN users u ON t.created_by = u.id
        WHERE t.id = $1 AND (t.is_public = true OR t.created_by = $2)
      `, [id, req.user.id]);
    } else {
      // Anonymous user, only public templates
      result = await query(`
        SELECT t.*, u.name as creator_name
        FROM templates t
        LEFT JOIN users u ON t.created_by = u.id
        WHERE t.id = $1 AND t.is_public = true
      `, [id]);
    }

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Template não encontrado'
      });
    }

    res.json({
      success: true,
      template: result.rows[0]
    });

  } catch (error) {
    console.error('❌ Error getting template:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar template'
    });
  }
});

/**
 * POST /api/templates/:id/use
 * Use template to create new project
 */
router.post('/:id/use', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { projectName, projectDescription } = req.body;

    // Get template
    const templateResult = await query(
      'SELECT * FROM templates WHERE id = $1 AND is_public = true',
      [id]
    );

    if (templateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Template não encontrado'
      });
    }

    const template = templateResult.rows[0];

    // Create project from template
    const projectResult = await query(`
      INSERT INTO projects (
        user_id, name, description, original_html, current_html,
        detected_framework, status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'draft')
      RETURNING id, name, created_at
    `, [
      req.user.id,
      projectName || template.name,
      projectDescription || template.description,
      template.html_content,
      template.html_content,
      template.framework
    ]);

    // Increment download count
    await query(
      'UPDATE templates SET download_count = download_count + 1 WHERE id = $1',
      [id]
    );

    res.json({
      success: true,
      message: 'Projeto criado a partir do template',
      project: projectResult.rows[0]
    });

  } catch (error) {
    console.error('❌ Error using template:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar projeto do template'
    });
  }
});

/**
 * GET /api/templates/my/templates
 * Get user's own templates
 */
router.get('/my/templates', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(`
      SELECT
        id, name, description, category, framework,
        thumbnail_url, is_public, download_count, created_at
      FROM templates
      WHERE created_by = $1
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `, [req.user.id, limit, offset]);

    // Get total count
    const countResult = await query(
      'SELECT COUNT(*) as total FROM templates WHERE created_by = $1',
      [req.user.id]
    );

    res.json({
      success: true,
      templates: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error getting user templates:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar seus templates'
    });
  }
});

/**
 * POST /api/templates
 * Create new template from project
 */
router.post('/', auth, async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      projectId,
      isPublic = false
    } = req.body;

    // Validate required fields
    if (!name || !category || !projectId) {
      return res.status(400).json({
        success: false,
        message: 'Nome, categoria e ID do projeto são obrigatórios'
      });
    }

    // Get project
    const projectResult = await query(
      'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.user.id]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    const project = projectResult.rows[0];

    // Create template
    const result = await query(`
      INSERT INTO templates (
        name, description, category, framework, html_content,
        is_public, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, name, created_at
    `, [
      name,
      description,
      category,
      project.detected_framework,
      project.current_html,
      isPublic,
      req.user.id
    ]);

    res.status(201).json({
      success: true,
      message: 'Template criado com sucesso',
      template: result.rows[0]
    });

  } catch (error) {
    console.error('❌ Error creating template:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao criar template'
    });
  }
});

module.exports = router;