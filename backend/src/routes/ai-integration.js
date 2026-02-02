const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const OllamaService = require('../services/ollama');
const HTMLProcessor = require('../services/htmlProcessor');

// Inicializar serviços
const ollama = new OllamaService();
const htmlProcessor = new HTMLProcessor();

/**
 * 🤖 POST /api/ai/analyze
 * Análise completa de HTML com IA Ollama
 */
router.post('/analyze', auth, async (req, res) => {
  try {
    const { html, enhance = true, model = 'auto' } = req.body;
    const userId = req.user.id;

    // Validação básica
    if (!html || html.length === 0) {
      return res.status(400).json({
        error: 'HTML content is required',
        code: 'MISSING_HTML'
      });
    }

    if (html.length > 5 * 1024 * 1024) { // 5MB limit
      return res.status(400).json({
        error: 'HTML content too large (max 5MB)',
        code: 'HTML_TOO_LARGE'
      });
    }

    // 1. Análise padrão primeiro
    console.log(`🔍 Iniciando análise para usuário ${userId}`);
    const standardAnalysis = await htmlProcessor.processHTML(html);

    // 2. Se IA está habilitada, fazer análise avançada
    let aiAnalysis = null;
    if (enhance) {
      try {
        console.log('🤖 Iniciando análise com Ollama...');
        const startTime = Date.now();

        aiAnalysis = await ollama.analyzeHTML(html, {
          model: model === 'auto' ? ollama.models.main : model,
          includeFrameworkAnalysis: true,
          includeSEOAnalysis: true,
          includeConversionAnalysis: true,
          includeAccessibilityAnalysis: true,
          language: 'pt-BR'
        });

        const analysisTime = Date.now() - startTime;
        console.log(`✅ Análise IA concluída em ${analysisTime}ms`);

        // Log para métricas
        console.log({
          user_id: userId,
          analysis_time: analysisTime,
          html_length: html.length,
          model_used: model,
          success: true
        });

      } catch (aiError) {
        console.warn('⚠️ IA não disponível, usando análise padrão:', aiError.message);
        aiAnalysis = {
          error: 'IA temporariamente indisponível',
          fallback: true
        };
      }
    }

    // 3. Combinar resultados
    const combinedResults = {
      timestamp: new Date().toISOString(),
      user_id: userId,
      analysis: {
        standard: standardAnalysis,
        ai: aiAnalysis,
        enhanced: !!aiAnalysis && !aiAnalysis.error
      },
      insights: aiAnalysis ? await generateInsights(standardAnalysis, aiAnalysis) : null,
      suggestions: aiAnalysis ? await generateSuggestions(standardAnalysis, aiAnalysis) : standardAnalysis.suggestions || [],
      metadata: {
        html_size: html.length,
        processing_time: Date.now(),
        ai_model: model
      }
    };

    res.json(combinedResults);

  } catch (error) {
    console.error('❌ Erro na análise:', error);
    res.status(500).json({
      error: 'Erro interno na análise',
      message: error.message,
      code: 'ANALYSIS_ERROR'
    });
  }
});

/**
 * 💡 POST /api/ai/suggest
 * Sugestões específicas para elementos
 */
router.post('/suggest', auth, async (req, res) => {
  try {
    const { elementType, content, context = {} } = req.body;
    const userId = req.user.id;

    if (!elementType || !content) {
      return res.status(400).json({
        error: 'Element type and content are required'
      });
    }

    console.log(`💡 Gerando sugestão para ${elementType}: "${content.substring(0, 50)}..."`);

    const suggestion = await ollama.suggestImprovements(elementType, content, {
      context: context,
      language: 'pt-BR',
      tone: 'professional',
      focus: context.focus || 'conversion'
    });

    res.json({
      element_type: elementType,
      original_content: content,
      suggestions: suggestion,
      context: context,
      generated_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro ao gerar sugestão:', error);
    res.status(500).json({
      error: 'Erro ao gerar sugestão',
      message: error.message
    });
  }
});

/**
 * 🔍 GET /api/ai/health
 * Verificar status da IA
 */
router.get('/health', auth, async (req, res) => {
  try {
    const health = await ollama.healthCheck();
    res.json(health);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      error: error.message
    });
  }
});

/**
 * ⚙️ GET /api/ai/models
 * Listar modelos disponíveis
 */
router.get('/models', auth, async (req, res) => {
  try {
    const models = await ollama.getAvailableModels();
    res.json({
      models: models,
      default: ollama.models.main,
      recommended: {
        fast: ollama.models.fast,
        quality: ollama.models.main,
        code: ollama.models.code
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erro ao listar modelos',
      message: error.message
    });
  }
});

/**
 * 🎨 POST /api/ai/generate-content
 * Gerar conteúdo automaticamente
 */
router.post('/generate-content', auth, async (req, res) => {
  try {
    const { type, context } = req.body;
    const userId = req.user.id;

    const contentTypes = {
      title: 'título impactante',
      subtitle: 'subtítulo descritivo',
      description: 'meta description otimizada',
      cta: 'call-to-action persuasivo',
      alt: 'texto alternativo para imagem',
      paragraph: 'parágrafo explicativo'
    };

    if (!contentTypes[type]) {
      return res.status(400).json({
        error: 'Tipo de conteúdo inválido',
        valid_types: Object.keys(contentTypes)
      });
    }

    console.log(`🎨 Gerando ${contentTypes[type]} para usuário ${userId}`);

    const generatedContent = await ollama.generateContent(type, {
      ...context,
      language: 'pt-BR',
      tone: context.tone || 'professional',
      target_audience: context.target_audience || 'geral'
    });

    res.json({
      type: type,
      generated_content: generatedContent,
      context: context,
      generated_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro ao gerar conteúdo:', error);
    res.status(500).json({
      error: 'Erro ao gerar conteúdo',
      message: error.message
    });
  }
});

/**
 * 📊 POST /api/ai/competitive-analysis
 * Análise competitiva com IA
 */
router.post('/competitive-analysis', auth, async (req, res) => {
  try {
    const { html, industry, target_audience } = req.body;
    const userId = req.user.id;

    console.log(`📊 Análise competitiva para ${industry} - usuário ${userId}`);

    const analysis = await ollama.competitiveAnalysis(html, {
      industry: industry || 'geral',
      target_audience: target_audience || 'geral',
      focus_areas: ['conversion', 'seo', 'ux', 'content'],
      benchmark_against: 'industry_leaders'
    });

    res.json({
      industry: industry,
      target_audience: target_audience,
      analysis: analysis,
      generated_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erro na análise competitiva:', error);
    res.status(500).json({
      error: 'Erro na análise competitiva',
      message: error.message
    });
  }
});

// Função auxiliar para gerar insights combinados
async function generateInsights(standardAnalysis, aiAnalysis) {
  if (!aiAnalysis || aiAnalysis.error) return null;

  return {
    overall_quality: aiAnalysis.quality_score || 5.0,
    framework_confidence: Math.max(
      standardAnalysis.framework?.confidence || 0,
      aiAnalysis.framework?.confidence || 0
    ),
    seo_score: aiAnalysis.seo?.score || 5.0,
    conversion_potential: aiAnalysis.conversion?.potential || 'médio',
    accessibility_score: aiAnalysis.accessibility?.score || 7.0,
    areas_for_improvement: [
      ...(aiAnalysis.critical_issues || []),
      ...(aiAnalysis.opportunities || [])
    ],
    strengths: aiAnalysis.strengths || [],
    priorities: aiAnalysis.priority_fixes || []
  };
}

// Função auxiliar para gerar sugestões combinadas
async function generateSuggestions(standardAnalysis, aiAnalysis) {
  const suggestions = [];

  // Sugestões padrão
  if (standardAnalysis.suggestions) {
    suggestions.push(...standardAnalysis.suggestions.map(s => ({
      ...s,
      source: 'standard',
      priority: s.priority || 'medium'
    })));
  }

  // Sugestões da IA
  if (aiAnalysis && aiAnalysis.suggestions) {
    suggestions.push(...aiAnalysis.suggestions.map(s => ({
      ...s,
      source: 'ai',
      ai_confidence: s.confidence || 0.8
    })));
  }

  // Ordenar por prioridade
  const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
  suggestions.sort((a, b) => {
    return (priorityOrder[b.priority] || 1) - (priorityOrder[a.priority] || 1);
  });

  return suggestions.slice(0, 10); // Limitar a 10 sugestões
}

module.exports = router;