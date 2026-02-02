const express = require('express');
const { query } = require('../config/database');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/projects
 * Get user projects
 */
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, framework } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = ['user_id = $1'];
    let queryParams = [req.user.id];
    let paramCount = 1;

    // Add filters
    if (status) {
      paramCount++;
      whereConditions.push(`status = $${paramCount}`);
      queryParams.push(status);
    }

    if (framework) {
      paramCount++;
      whereConditions.push(`detected_framework = $${paramCount}`);
      queryParams.push(framework);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total FROM projects WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get projects
    const result = await query(`
      SELECT
        id, name, description, detected_framework, framework_confidence,
        status, thumbnail_url, deploy_url, created_at, updated_at
      FROM projects
      WHERE ${whereClause}
      ORDER BY updated_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...queryParams, limit, offset]);

    res.json({
      success: true,
      projects: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error getting projects:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar projetos'
    });
  }
});

/**
 * GET /api/projects/:id
 * Get specific project
 */
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(`
      SELECT * FROM projects
      WHERE id = $1 AND user_id = $2
    `, [id, req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    const project = result.rows[0];

    res.json({
      success: true,
      project: {
        ...project,
        css_files: JSON.parse(project.css_files || '[]'),
        parsed_elements: JSON.parse(project.parsed_elements || '[]')
      }
    });

  } catch (error) {
    console.error('❌ Error getting project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar projeto'
    });
  }
});

/**
 * PUT /api/projects/:id
 * Update project
 */
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status } = req.body;

    // Verify ownership
    const existingProject = await query(
      'SELECT user_id FROM projects WHERE id = $1',
      [id]
    );

    if (existingProject.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    if (existingProject.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Não autorizado'
      });
    }

    // Update project
    const result = await query(`
      UPDATE projects
      SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        status = COALESCE($3, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING id, name, description, status, updated_at
    `, [name, description, status, id]);

    res.json({
      success: true,
      message: 'Projeto atualizado com sucesso',
      project: result.rows[0]
    });

  } catch (error) {
    console.error('❌ Error updating project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar projeto'
    });
  }
});

/**
 * DELETE /api/projects/:id
 * Delete project
 */
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const existingProject = await query(
      'SELECT user_id FROM projects WHERE id = $1',
      [id]
    );

    if (existingProject.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    if (existingProject.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Não autorizado'
      });
    }

    // Delete project (cascade will delete edit_history)
    await query('DELETE FROM projects WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Projeto excluído com sucesso'
    });

  } catch (error) {
    console.error('❌ Error deleting project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao excluir projeto'
    });
  }
});

/**
 * GET /api/projects/:id/history
 * Get project edit history
 */
router.get('/:id/history', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Verify ownership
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

    // Get history
    const result = await query(`
      SELECT
        eh.id, eh.changes, eh.version, eh.created_at,
        u.name as user_name
      FROM edit_history eh
      JOIN users u ON eh.user_id = u.id
      WHERE eh.project_id = $1
      ORDER BY eh.created_at DESC
      LIMIT $2 OFFSET $3
    `, [id, limit, offset]);

    // Get total count
    const countResult = await query(
      'SELECT COUNT(*) as total FROM edit_history WHERE project_id = $1',
      [id]
    );

    res.json({
      success: true,
      history: result.rows.map(row => ({
        ...row,
        changes: JSON.parse(row.changes)
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error getting project history:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar histórico'
    });
  }
});

/**
 * POST /api/projects/:id/duplicate
 * Duplicate project
 */
router.post('/:id/duplicate', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    // Get original project
    const result = await query(
      'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Projeto não encontrado'
      });
    }

    const originalProject = result.rows[0];

    // Create duplicate
    const duplicateResult = await query(`
      INSERT INTO projects (
        user_id, name, description, original_html, current_html,
        detected_framework, framework_confidence, css_files, parsed_elements
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, name, created_at
    `, [
      req.user.id,
      name || `${originalProject.name} (Cópia)`,
      originalProject.description,
      originalProject.original_html,
      originalProject.current_html,
      originalProject.detected_framework,
      originalProject.framework_confidence,
      originalProject.css_files,
      originalProject.parsed_elements
    ]);

    res.json({
      success: true,
      message: 'Projeto duplicado com sucesso',
      project: duplicateResult.rows[0]
    });

  } catch (error) {
    console.error('❌ Error duplicating project:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao duplicar projeto'
    });
  }
});

module.exports = router;