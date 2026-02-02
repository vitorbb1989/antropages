import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

import { useEditor } from '@/contexts/EditorContext';

const FrameworkDetector: React.FC = () => {
  const { processedData } = useEditor();

  if (!processedData) {
    return null;
  }

  const { framework, cssFiles, stats } = processedData;

  const getFrameworkColor = (frameworkName: string) => {
    const colors: Record<string, string> = {
      bootstrap: 'bg-purple-500',
      tailwind: 'bg-cyan-500',
      bulma: 'bg-green-500',
      materialize: 'bg-red-500',
      foundation: 'bg-blue-600',
      semantic: 'bg-teal-500',
      vanilla: 'bg-gray-500',
    };
    return colors[frameworkName.toLowerCase()] || 'bg-gray-500';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-50';
    if (confidence >= 0.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 0.8) return <CheckCircleIcon className="h-4 w-4" />;
    if (confidence >= 0.5) return <ExclamationTriangleIcon className="h-4 w-4" />;
    return <InformationCircleIcon className="h-4 w-4" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Framework Detection Results */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
          Framework Detectado
        </h3>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div
              className={`w-4 h-4 rounded-full ${getFrameworkColor(framework.name)}`}
            ></div>
            <div>
              <span className="text-lg font-medium text-gray-900 capitalize">
                {framework.name}
              </span>
              {framework.version !== 'N/A' && (
                <span className="ml-2 text-sm text-gray-500">v{framework.version}</span>
              )}
            </div>
          </div>

          <div className={`flex items-center space-x-1 px-2 py-1 rounded-lg ${getConfidenceColor(framework.confidence)}`}>
            {getConfidenceIcon(framework.confidence)}
            <span className="text-sm font-medium">
              {Math.round(framework.confidence * 100)}% confiança
            </span>
          </div>
        </div>

        <div className="text-sm text-gray-600 mb-4">
          {framework.indicators}
        </div>

        {/* Confidence Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Confiança da Detecção</span>
            <span>{Math.round(framework.confidence * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              className={`h-2 rounded-full ${
                framework.confidence >= 0.8
                  ? 'bg-green-500'
                  : framework.confidence >= 0.5
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              }`}
              initial={{ width: 0 }}
              animate={{ width: `${framework.confidence * 100}%` }}
              transition={{ duration: 1, delay: 0.3 }}
            />
          </div>
        </div>

        {/* Framework Features */}
        {framework.name !== 'vanilla' && (
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="text-sm font-medium text-blue-900 mb-2">
              🎯 Detecção Inteligente Ativa
            </h4>
            <p className="text-sm text-blue-700">
              Elementos e estilos específicos do {framework.name} serão reconhecidos automaticamente.
            </p>
          </div>
        )}
      </div>

      {/* CSS Files Analysis */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <div className="w-2 h-2 bg-secondary-500 rounded-full mr-2"></div>
          Arquivos CSS ({cssFiles.length})
        </h3>

        <div className="space-y-3">
          {cssFiles.map((cssFile, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${
                  cssFile.status === 'inline' ? 'bg-green-500' :
                  cssFile.status === 'external' ? 'bg-blue-500' :
                  cssFile.status === 'blocked' ? 'bg-red-500' :
                  'bg-yellow-500'
                }`}></div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">
                    {cssFile.url.length > 50
                      ? `...${cssFile.url.slice(-47)}`
                      : cssFile.url
                    }
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {cssFile.status === 'inline' && '🟢 CSS Inline'}
                    {cssFile.status === 'external' && '🔵 CSS Externo'}
                    {cssFile.status === 'blocked' && '🔴 CORS Bloqueado'}
                    {cssFile.status === 'relative' && '🟡 Caminho Relativo'}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}

          {cssFiles.length === 0 && (
            <div className="text-center py-6 text-gray-500">
              <p className="text-sm">Nenhum arquivo CSS detectado</p>
            </div>
          )}
        </div>

        {/* CSS Analysis Summary */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Inline', count: cssFiles.filter(f => f.status === 'inline').length, color: 'bg-green-100 text-green-700' },
            { label: 'External', count: cssFiles.filter(f => f.status === 'external').length, color: 'bg-blue-100 text-blue-700' },
            { label: 'Blocked', count: cssFiles.filter(f => f.status === 'blocked').length, color: 'bg-red-100 text-red-700' },
            { label: 'Relative', count: cssFiles.filter(f => f.status === 'relative').length, color: 'bg-yellow-100 text-yellow-700' },
          ].map((stat) => (
            <div key={stat.label} className={`text-center p-3 rounded-lg ${stat.color}`}>
              <div className="text-lg font-bold">{stat.count}</div>
              <div className="text-xs">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Processing Stats */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
          Estatísticas de Processamento
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gradient-to-br from-primary-50 to-primary-100 rounded-lg">
            <div className="text-2xl font-bold text-primary-700">{stats.totalElements}</div>
            <div className="text-sm text-primary-600">Elementos Detectados</div>
          </div>

          <div className="text-center p-4 bg-gradient-to-br from-secondary-50 to-secondary-100 rounded-lg">
            <div className="text-2xl font-bold text-secondary-700 capitalize">{stats.frameworks}</div>
            <div className="text-sm text-secondary-600">Framework</div>
          </div>

          <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg">
            <div className="text-2xl font-bold text-purple-700">{Math.round(stats.confidence * 100)}%</div>
            <div className="text-sm text-purple-600">Confiança</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default FrameworkDetector;