import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  SparklesIcon,
  CogIcon,
  RocketLaunchIcon,
  CodeBracketIcon,
  DevicePhoneMobileIcon,
  PaintBrushIcon,
} from '@heroicons/react/24/outline';

import { useAuth } from '@/contexts/AuthContext';

const HomePage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: <SparklesIcon className="h-8 w-8" />,
      title: 'Detecção Inteligente',
      description: 'Reconhece automaticamente Bootstrap, Tailwind, Bulma e outros frameworks',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      icon: <CogIcon className="h-8 w-8" />,
      title: 'Editor Visual',
      description: 'Edite textos, cores e imagens com interface intuitiva em tempo real',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      icon: <DevicePhoneMobileIcon className="h-8 w-8" />,
      title: 'Preview Responsivo',
      description: 'Visualize como ficará em desktop, tablet e mobile simultaneamente',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      icon: <RocketLaunchIcon className="h-8 w-8" />,
      title: 'Deploy Automático',
      description: 'Publique instantaneamente na web com um clique',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    {
      icon: <CodeBracketIcon className="h-8 w-8" />,
      title: 'Código Limpo',
      description: 'Mantém seu HTML original intacto com mudanças precisas',
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
    },
    {
      icon: <PaintBrushIcon className="h-8 w-8" />,
      title: 'Templates Pro',
      description: 'Galeria com 200+ templates profissionais para começar',
      color: 'text-pink-600',
      bgColor: 'bg-pink-50',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-4xl mx-auto"
          >
            <h1 className="heading-1 text-gray-900 mb-6">
              Transforme qualquer HTML em
              <span className="text-gradient block mt-2">
                Editor Visual Profissional
              </span>
            </h1>

            <p className="body-large mb-8 max-w-2xl mx-auto">
              Faça upload do seu HTML e nossa IA detecta automaticamente todos os elementos editáveis.
              Edite textos, cores e imagens com interface visual intuitiva.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link href="/dashboard" className="btn btn-primary btn-lg">
                  Ir para Dashboard
                </Link>
              ) : (
                <Link href="/auth/register" className="btn btn-primary btn-lg">
                  Começar Grátis
                </Link>
              )}

              <Link href="/demo" className="btn btn-outline btn-lg">
                Ver Demo
              </Link>
            </div>

            {/* Quick Stats */}
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="text-center"
              >
                <div className="text-3xl font-bold text-gray-900">50+</div>
                <div className="text-gray-600">Frameworks Suportados</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="text-center"
              >
                <div className="text-3xl font-bold text-gray-900">10k+</div>
                <div className="text-gray-600">HTMLs Processados</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="text-center"
              >
                <div className="text-3xl font-bold text-gray-900">99%</div>
                <div className="text-gray-600">Detecção Precisa</div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding bg-white">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-gray-900 mb-4">
              Tudo que você precisa em uma plataforma
            </h2>
            <p className="body-large max-w-2xl mx-auto">
              Criamos a solução mais completa para edição visual de HTML do mercado.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="card card-hover p-6 text-center"
              >
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-xl ${feature.bgColor} ${feature.color} mb-4`}>
                  {feature.icon}
                </div>

                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>

                <p className="text-gray-600">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section-padding bg-gray-50">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="heading-2 text-gray-900 mb-4">
              Como funciona
            </h2>
            <p className="body-large max-w-2xl mx-auto">
              Em apenas 3 passos, seu HTML se torna um editor visual profissional.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Upload do HTML',
                description: 'Faça upload ou arraste seu arquivo HTML. Suportamos qualquer framework.',
                icon: '📄',
              },
              {
                step: '02',
                title: 'Detecção Automática',
                description: 'Nossa IA analisa e detecta todos os elementos editáveis automaticamente.',
                icon: '🤖',
              },
              {
                step: '03',
                title: 'Edição Visual',
                description: 'Edite textos, cores e imagens com interface intuitiva e preview em tempo real.',
                icon: '✨',
              },
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                className="text-center"
              >
                <div className="relative mb-6">
                  <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center text-4xl mx-auto">
                    {step.icon}
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {step.step}
                  </div>
                </div>

                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {step.title}
                </h3>

                <p className="text-gray-600">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding bg-gradient-to-r from-primary-600 to-secondary-600">
        <div className="container text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="heading-2 text-white mb-4">
              Pronto para começar?
            </h2>

            <p className="body-large text-blue-100 mb-8 max-w-2xl mx-auto">
              Junte-se a milhares de desenvolvedores que já transformaram seus HTMLs em editores visuais profissionais.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register" className="btn bg-white text-primary-600 hover:bg-gray-50 btn-lg">
                Começar Grátis
              </Link>

              <Link href="/pricing" className="btn btn-outline border-white text-white hover:bg-white hover:text-primary-600 btn-lg">
                Ver Planos
              </Link>
            </div>

            <p className="text-blue-200 mt-4 text-sm">
              Grátis para sempre • Sem cartão de crédito • Setup em 2 minutos
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;