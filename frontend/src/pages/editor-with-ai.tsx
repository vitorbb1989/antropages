import React, { useState } from 'react';
import { AIAnalysisPanel } from '../components/AIAnalysisPanel';
import { motion } from 'framer-motion';
import {
  DocumentTextIcon,
  SparklesIcon,
  EyeIcon,
  CodeBracketIcon
} from '@heroicons/react/24/outline';

export default function EditorWithAI() {
  const [htmlContent, setHtmlContent] = useState(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Minha Landing Page</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
        <div class="container">
            <a class="navbar-brand" href="#">MinhaEmpresa</a>
        </div>
    </nav>

    <div class="container mt-5">
        <div class="row">
            <div class="col-md-8">
                <h1>Bem-vindos</h1>
                <p>Esta é nossa landing page.</p>
                <button class="btn btn-primary">Saiba Mais</button>
            </div>
        </div>
    </div>
</body>
</html>`);

  const [showAIPanel, setShowAIPanel] = useState(true);
  const [view, setView] = useState<'code' | 'preview'>('code');

  const handleApplySuggestion = (suggestion: any) => {
    console.log('🔄 Aplicando sugestão:', suggestion);

    // Simulação de aplicação de sugestão
    let newContent = htmlContent;

    if (suggestion.type === 'title' && suggestion.example) {
      newContent = newContent.replace(
        /<h1>.*?<\/h1>/,
        suggestion.example
      );
    }

    if (suggestion.type === 'cta' && suggestion.suggestion.includes('Comece Grátis')) {
      newContent = newContent.replace(
        /Saiba Mais/,
        'Comece Grátis'
      );
    }

    if (suggestion.type === 'seo' && suggestion.code) {
      newContent = newContent.replace(
        /<title>.*?<\/title>/,
        `<title>Transforme Seu Negócio - MinhaEmpresa</title>\n    ${suggestion.code}`
      );
    }

    setHtmlContent(newContent);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-semibold text-gray-900">
                🎨 Editor Platform
              </h1>
              <span className="text-sm text-gray-500">
                com IA Ollama
              </span>
            </div>

            <div className="flex items-center space-x-4">
              {/* View Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setView('code')}
                  className={`px-3 py-1 text-sm rounded ${
                    view === 'code'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <CodeBracketIcon className="h-4 w-4 inline mr-1" />
                  Código
                </button>
                <button
                  onClick={() => setView('preview')}
                  className={`px-3 py-1 text-sm rounded ${
                    view === 'preview'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <EyeIcon className="h-4 w-4 inline mr-1" />
                  Preview
                </button>
              </div>

              {/* AI Toggle */}
              <button
                onClick={() => setShowAIPanel(!showAIPanel)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  showAIPanel
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <SparklesIcon className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {showAIPanel ? 'IA Ativa' : 'Ativar IA'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-screen">
        {/* Editor Area */}
        <div className={`flex-1 ${showAIPanel ? 'mr-96' : ''} transition-all duration-300`}>
          <div className="h-full flex flex-col">

            {/* Toolbar */}
            <div className="bg-white border-b border-gray-200 px-4 py-3">
              <div className="flex items-center space-x-4">
                <DocumentTextIcon className="h-5 w-5 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {view === 'code' ? 'Editor de Código' : 'Visualização'}
                </span>
                <div className="flex-1" />
                <span className="text-xs text-gray-500">
                  {htmlContent.length.toLocaleString()} caracteres
                </span>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-4">
              {view === 'code' ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full"
                >
                  <textarea
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    className="w-full h-full p-4 border border-gray-300 rounded-lg font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Cole seu HTML aqui..."
                    spellCheck={false}
                  />
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full border border-gray-300 rounded-lg bg-white overflow-hidden"
                >
                  <iframe
                    srcDoc={htmlContent}
                    className="w-full h-full"
                    title="Preview"
                  />
                </motion.div>
              )}
            </div>

            {/* Status Bar */}
            <div className="bg-gray-100 border-t border-gray-200 px-4 py-2 text-xs text-gray-600">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <span>✅ HTML válido</span>
                  <span>🎨 Bootstrap detectado</span>
                  <span>📱 Responsivo</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>🤖 IA:</span>
                  <span className={showAIPanel ? 'text-green-600' : 'text-gray-400'}>
                    {showAIPanel ? 'Ativa' : 'Inativa'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AI Analysis Panel */}
        <AIAnalysisPanel
          htmlContent={htmlContent}
          isVisible={showAIPanel}
          onApplySuggestion={handleApplySuggestion}
        />
      </div>

      {/* Floating Action Button para Upload */}
      <div className="fixed bottom-6 left-6">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition-colors"
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.html,.htm';
            input.onchange = (e) => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                  setHtmlContent(e.target?.result as string);
                };
                reader.readAsText(file);
              }
            };
            input.click();
          }}
        >
          📁 Upload HTML
        </motion.button>
      </div>

      {/* Tutorial Popup para novos usuários */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-white rounded-lg shadow-xl border border-gray-200 p-6 max-w-md z-40"
      >
        <div className="flex items-start space-x-3">
          <SparklesIcon className="h-6 w-6 text-purple-500 mt-1" />
          <div>
            <h3 className="font-semibold text-gray-900">
              🎉 IA Ollama Ativada!
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Sua plataforma agora tem superpoderes! A IA vai analisar seu HTML automaticamente e sugerir melhorias profissionais.
            </p>
            <div className="mt-3 text-xs text-gray-500">
              💡 Dica: Teste com o HTML de exemplo ou faça upload do seu próprio arquivo
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}