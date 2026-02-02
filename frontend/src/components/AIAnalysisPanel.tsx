import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../services/api';
import {
  SparklesIcon,
  ChartBarIcon,
  LightBulbIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CogIcon
} from '@heroicons/react/24/outline';

interface AIAnalysis {
  timestamp: string;
  analysis: {
    standard: any;
    ai: any;
    enhanced: boolean;
  };
  insights?: {
    overall_quality: number;
    seo_score: number;
    conversion_potential: string;
    accessibility_score: number;
  };
  suggestions?: Array<{
    type: string;
    priority: 'high' | 'medium' | 'low';
    suggestion: string;
    example?: string;
    source: 'ai' | 'standard';
  }>;
}

interface AIAnalysisPanelProps {
  htmlContent: string;
  isVisible: boolean;
  onApplySuggestion: (suggestion: any) => void;
}

export const AIAnalysisPanel: React.FC<AIAnalysisPanelProps> = ({
  htmlContent,
  isVisible,
  onApplySuggestion
}) => {
  const [isAiEnabled, setIsAiEnabled] = useState(true);
  const [selectedModel, setSelectedModel] = useState('llama3:8b');

  // Query para verificar status da IA
  const { data: aiHealth } = useQuery({
    queryKey: ['ai-health'],
    queryFn: () => api.get('/ai/health').then(res => res.data),
    refetchInterval: 30000, // Verificar a cada 30s
  });

  // Mutation para análise com IA
  const analysisMutation = useMutation({
    mutationFn: (data: { html: string; enhance: boolean; model?: string }) =>
      api.post('/ai/analyze', data).then(res => res.data),
    onSuccess: (data) => {
      console.log('✅ Análise IA concluída:', data);
    },
    onError: (error) => {
      console.error('❌ Erro na análise IA:', error);
    }
  });

  // Mutation para sugestões específicas
  const suggestionMutation = useMutation({
    mutationFn: (data: { elementType: string; content: string; context?: any }) =>
      api.post('/ai/suggest', data).then(res => res.data),
  });

  // Executar análise automaticamente quando HTML mudar
  useEffect(() => {
    if (htmlContent && isAiEnabled && aiHealth?.status === 'healthy') {
      analysisMutation.mutate({
        html: htmlContent,
        enhance: true,
        model: selectedModel
      });
    }
  }, [htmlContent, isAiEnabled, selectedModel]);

  const analysis = analysisMutation.data as AIAnalysis;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600';
    if (score >= 6) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 300 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 300 }}
        className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl border-l border-gray-200 z-50 overflow-y-auto"
      >
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <SparklesIcon className="h-6 w-6" />
              <h3 className="text-lg font-semibold">Análise IA</h3>
            </div>
            <div className="flex items-center space-x-2">
              {/* Status da IA */}
              <div className="flex items-center space-x-1">
                <div className={`w-2 h-2 rounded-full ${
                  aiHealth?.status === 'healthy' ? 'bg-green-400' : 'bg-red-400'
                }`} />
                <span className="text-xs">
                  {aiHealth?.status === 'healthy' ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>

          {/* Controles */}
          <div className="mt-3 space-y-2">
            <label className="flex items-center space-x-2 text-sm">
              <input
                type="checkbox"
                checked={isAiEnabled}
                onChange={(e) => setIsAiEnabled(e.target.checked)}
                className="rounded"
              />
              <span>Análise com IA</span>
            </label>

            {isAiEnabled && (
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full px-2 py-1 text-sm text-gray-900 bg-white rounded border"
              >
                <option value="llama3:8b">Llama3 8B (Rápido)</option>
                <option value="llama3:13b">Llama3 13B (Qualidade)</option>
                <option value="codellama:7b">CodeLlama 7B (Código)</option>
                <option value="mistral:7b">Mistral 7B (Leve)</option>
              </select>
            )}
          </div>
        </div>

        {/* Loading State */}
        {analysisMutation.isPending && (
          <div className="p-4">
            <div className="flex items-center space-x-2 text-blue-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="text-sm">Analisando com {selectedModel}...</span>
            </div>
            <div className="mt-2 bg-blue-50 rounded-lg p-3">
              <div className="text-xs text-blue-700">
                🧠 A IA está analisando seu HTML...
                <br />⏱️ Isso pode levar 5-15 segundos
                <br />🔍 Detectando frameworks e padrões
              </div>
            </div>
          </div>
        )}

        {/* Análise Concluída */}
        {analysis && (
          <div className="p-4 space-y-4">
            {/* Métricas Gerais */}
            {analysis.insights && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <ChartBarIcon className="h-4 w-4 mr-2" />
                  Métricas de Qualidade
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center">
                    <div className={`text-xl font-bold ${getScoreColor(analysis.insights.overall_quality)}`}>
                      {analysis.insights.overall_quality.toFixed(1)}/10
                    </div>
                    <div className="text-xs text-gray-600">Geral</div>
                  </div>

                  <div className="text-center">
                    <div className={`text-xl font-bold ${getScoreColor(analysis.insights.seo_score)}`}>
                      {analysis.insights.seo_score.toFixed(1)}/10
                    </div>
                    <div className="text-xs text-gray-600">SEO</div>
                  </div>

                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">
                      {analysis.insights.conversion_potential}
                    </div>
                    <div className="text-xs text-gray-600">Conversão</div>
                  </div>

                  <div className="text-center">
                    <div className={`text-xl font-bold ${getScoreColor(analysis.insights.accessibility_score)}`}>
                      {analysis.insights.accessibility_score.toFixed(1)}/10
                    </div>
                    <div className="text-xs text-gray-600">A11y</div>
                  </div>
                </div>
              </div>
            )}

            {/* Sugestões da IA */}
            {analysis.suggestions && analysis.suggestions.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <LightBulbIcon className="h-4 w-4 mr-2" />
                  Sugestões da IA ({analysis.suggestions.length})
                </h4>

                <div className="space-y-3">
                  {analysis.suggestions.slice(0, 8).map((suggestion, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`border rounded-lg p-3 ${getPriorityColor(suggestion.priority)}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                              suggestion.priority === 'high' ? 'bg-red-100 text-red-800' :
                              suggestion.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              {suggestion.priority.toUpperCase()}
                            </span>
                            <span className="text-xs text-gray-600">
                              {suggestion.type}
                            </span>
                            {suggestion.source === 'ai' && (
                              <SparklesIcon className="h-3 w-3 text-purple-500" />
                            )}
                          </div>

                          <p className="text-sm text-gray-900">
                            {suggestion.suggestion}
                          </p>

                          {suggestion.example && (
                            <code className="block mt-2 text-xs bg-gray-100 p-2 rounded text-gray-700">
                              {suggestion.example}
                            </code>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-end mt-3 space-x-2">
                        <button
                          onClick={() => onApplySuggestion(suggestion)}
                          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                        >
                          ✨ Aplicar
                        </button>
                        <button
                          onClick={() => suggestionMutation.mutate({
                            elementType: suggestion.type,
                            content: suggestion.suggestion
                          })}
                          className="px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                        >
                          🔍 Detalhar
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Botões de Ação Rápida */}
                <div className="flex space-x-2 mt-4">
                  <button
                    onClick={() => {
                      const highPriority = analysis.suggestions?.filter(s => s.priority === 'high') || [];
                      highPriority.forEach(onApplySuggestion);
                    }}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm"
                  >
                    🔥 Aplicar Críticas
                  </button>
                  <button
                    onClick={() => {
                      analysis.suggestions?.forEach(onApplySuggestion);
                    }}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm"
                  >
                    ✨ Aplicar Todas
                  </button>
                </div>
              </div>
            )}

            {/* Framework Detectado */}
            {analysis.analysis?.ai?.framework && (
              <div className="bg-blue-50 rounded-lg p-3">
                <h4 className="font-semibold text-blue-900 mb-2">🎨 Framework Detectado</h4>
                <div className="text-sm text-blue-800">
                  <strong>{analysis.analysis.ai.framework.name}</strong>
                  {analysis.analysis.ai.framework.version && (
                    <span className="ml-1">v{analysis.analysis.ai.framework.version}</span>
                  )}
                  <div className="text-xs mt-1">
                    Confiança: {(analysis.analysis.ai.framework.confidence * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            )}

            {/* Informações Técnicas */}
            <div className="text-xs text-gray-500 border-t pt-3">
              <div>Análise: {analysis.analysis.enhanced ? '🤖 IA + Padrão' : '📊 Apenas Padrão'}</div>
              <div>Modelo: {selectedModel}</div>
              <div>Timestamp: {new Date(analysis.timestamp).toLocaleString()}</div>
            </div>
          </div>
        )}

        {/* Error State */}
        {analysisMutation.isError && (
          <div className="p-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-center space-x-2 text-red-700">
                <ExclamationTriangleIcon className="h-4 w-4" />
                <span className="text-sm font-medium">Erro na Análise IA</span>
              </div>
              <p className="text-xs text-red-600 mt-1">
                A IA está temporariamente indisponível. Verifique se o Ollama está rodando.
              </p>
              <button
                onClick={() => analysisMutation.retry()}
                className="mt-2 px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
              >
                🔄 Tentar Novamente
              </button>
            </div>
          </div>
        )}

        {/* Sugestão Detalhada */}
        {suggestionMutation.data && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            onClick={() => suggestionMutation.reset()}
          >
            <div
              className="bg-white rounded-lg p-6 max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-semibold text-gray-900 mb-3">
                💡 Sugestão Detalhada
              </h3>
              <div className="space-y-3">
                <div>
                  <strong>Tipo:</strong> {suggestionMutation.data.element_type}
                </div>
                <div>
                  <strong>Conteúdo Original:</strong>
                  <div className="text-sm bg-gray-100 p-2 rounded mt-1">
                    {suggestionMutation.data.original_content}
                  </div>
                </div>
                <div>
                  <strong>Sugestões:</strong>
                  <div className="text-sm bg-blue-50 p-2 rounded mt-1">
                    {JSON.stringify(suggestionMutation.data.suggestions, null, 2)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => suggestionMutation.reset()}
                className="mt-4 w-full px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};