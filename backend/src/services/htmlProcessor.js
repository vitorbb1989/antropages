const { JSDOM } = require('jsdom');

/**
 * HTML Processor Service
 * Migrated from auto-recognition-v2.html
 * Handles framework detection, CSS parsing, and element extraction
 */
class HTMLProcessor {
  constructor() {
    this.detectedFramework = null;
    this.externalCSS = [];
    this.parsedElements = [];
  }

  /**
   * Process HTML file completely
   */
  async processHTML(htmlContent) {
    try {
      // Step 1: Detect Framework
      const framework = await this.detectFramework(htmlContent);

      // Step 2: Parse External CSS
      const cssFiles = await this.parseExternalCSS(htmlContent);

      // Step 3: Parse Elements
      const elements = await this.parseElements(htmlContent, framework);

      // Step 4: Extract CSS Variables
      const cssVariables = this.extractCSSVariables(htmlContent, cssFiles);

      return {
        success: true,
        data: {
          framework,
          cssFiles,
          elements,
          cssVariables,
          stats: {
            totalElements: elements.length,
            frameworks: framework.name,
            confidence: framework.confidence
          }
        }
      };
    } catch (error) {
      console.error('❌ Error processing HTML:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * FRAMEWORK DETECTION
   * Migrated from auto-recognition-v2.html detectFramework()
   */
  async detectFramework(htmlContent) {
    console.log('🔍 Detecting framework...');

    const frameworks = {
      bootstrap: this.detectBootstrap(htmlContent),
      tailwind: this.detectTailwind(htmlContent),
      bulma: this.detectBulma(htmlContent),
      materialize: this.detectMaterialize(htmlContent),
      foundation: this.detectFoundation(htmlContent),
      semantic: this.detectSemantic(htmlContent)
    };

    // Find best match
    let bestMatch = null;
    let bestScore = 0;

    Object.entries(frameworks).forEach(([name, result]) => {
      if (result.detected && result.confidence > bestScore) {
        bestScore = result.confidence;
        bestMatch = { name, ...result };
      }
    });

    const detectedFramework = bestMatch || {
      name: 'vanilla',
      detected: true,
      confidence: 1.0,
      version: 'N/A',
      indicators: 'No specific framework detected'
    };

    console.log('📋 Framework detected:', detectedFramework);
    return detectedFramework;
  }

  detectBootstrap(htmlContent) {
    const indicators = {
      classes: ['btn', 'container', 'row', 'col-', 'navbar', 'card', 'modal', 'dropdown'],
      cssFiles: ['bootstrap', 'bs-'],
      jsFiles: ['bootstrap', 'popper']
    };

    let score = 0;
    let version = 'Unknown';

    // Check CSS classes
    indicators.classes.forEach(className => {
      const regex = new RegExp(`class="[^"]*${className}`, 'gi');
      const matches = htmlContent.match(regex);
      if (matches) score += matches.length * 0.1;
    });

    // Check CSS links
    const cssLinks = htmlContent.match(/<link[^>]*href="[^"]*bootstrap[^"]*"/gi) || [];
    score += cssLinks.length * 2;

    // Detect version
    const versionMatch = htmlContent.match(/bootstrap[/@](\d+\.\d+)/i);
    if (versionMatch) version = versionMatch[1];

    return {
      detected: score > 0.5,
      confidence: Math.min(score / 10, 1.0),
      version,
      indicators: `${Math.round(score * 10)} Bootstrap indicators found`
    };
  }

  detectTailwind(htmlContent) {
    let score = 0;

    // Check utility classes (very specific to Tailwind)
    const utilityPattern = /class="[^"]*(?:flex|grid|w-\d+|h-\d+|p-\d+|m-\d+|bg-\w+|text-\w+)/gi;
    const utilityMatches = htmlContent.match(utilityPattern) || [];
    score += utilityMatches.length * 0.2;

    // Check CSS links
    const cssLinks = htmlContent.match(/<link[^>]*href="[^"]*tailwind[^"]*"/gi) || [];
    score += cssLinks.length * 3;

    return {
      detected: score > 1.0,
      confidence: Math.min(score / 15, 1.0),
      version: 'N/A',
      indicators: `${utilityMatches.length} utility classes found`
    };
  }

  detectBulma(htmlContent) {
    const indicators = ['button', 'section', 'container', 'columns', 'column', 'notification'];

    let score = 0;
    indicators.forEach(className => {
      const regex = new RegExp(`class="[^"]*\\b${className}\\b`, 'gi');
      const matches = htmlContent.match(regex);
      if (matches) score += matches.length * 0.2;
    });

    const cssLinks = htmlContent.match(/<link[^>]*href="[^"]*bulma[^"]*"/gi) || [];
    score += cssLinks.length * 3;

    return {
      detected: score > 0.5,
      confidence: Math.min(score / 8, 1.0),
      version: 'N/A',
      indicators: 'Bulma classes detected'
    };
  }

  detectMaterialize(htmlContent) {
    const indicators = ['waves-effect', 'material-icons', 'z-depth', 'valign-wrapper'];
    let score = 0;

    indicators.forEach(className => {
      if (htmlContent.includes(className)) score += 1;
    });

    return {
      detected: score > 0,
      confidence: score / 4,
      version: 'N/A',
      indicators: `${score} Materialize indicators`
    };
  }

  detectFoundation(htmlContent) {
    const indicators = ['foundation', 'callout', 'grid-x', 'cell'];
    let score = 0;

    indicators.forEach(indicator => {
      if (htmlContent.includes(indicator)) score += 1;
    });

    return {
      detected: score > 0,
      confidence: score / 4,
      version: 'N/A',
      indicators: `${score} Foundation indicators`
    };
  }

  detectSemantic(htmlContent) {
    const indicators = ['ui button', 'ui container', 'ui segment', 'ui grid'];
    let score = 0;

    indicators.forEach(indicator => {
      if (htmlContent.includes(indicator)) score += 1;
    });

    return {
      detected: score > 0,
      confidence: score / 4,
      version: 'N/A',
      indicators: `${score} Semantic UI indicators`
    };
  }

  /**
   * CSS EXTERNAL PARSER
   * Migrated from auto-recognition-v2.html parseExternalCSS()
   */
  async parseExternalCSS(htmlContent) {
    console.log('📄 Parsing external CSS...');

    const cssLinks = this.extractCSSLinks(htmlContent);
    const cssFiles = [];

    for (const link of cssLinks) {
      if (this.isExternalURL(link)) {
        cssFiles.push({
          url: link,
          content: '/* External CSS - CORS blocked */',
          status: 'blocked'
        });
      } else {
        cssFiles.push({
          url: link,
          content: '/* Relative CSS - Cannot fetch */',
          status: 'relative'
        });
      }
    }

    // Parse inline CSS
    const inlineStyles = this.parseInlineCSS(htmlContent);
    cssFiles.push(...inlineStyles);

    console.log('✅ CSS parsing complete:', cssFiles.length, 'files');
    return cssFiles;
  }

  extractCSSLinks(htmlContent) {
    const links = [];

    // Extract <link> tags
    const linkMatches = htmlContent.match(/<link[^>]*rel="stylesheet"[^>]*>/gi) || [];
    linkMatches.forEach(link => {
      const hrefMatch = link.match(/href="([^"]+)"/i);
      if (hrefMatch) links.push(hrefMatch[1]);
    });

    // Extract @import statements
    const importMatches = htmlContent.match(/@import\s+(?:url\()?["']?([^"'\)]+)["']?\)?/gi) || [];
    importMatches.forEach(imp => {
      const urlMatch = imp.match(/["']([^"']+)["']/);
      if (urlMatch) links.push(urlMatch[1]);
    });

    return links;
  }

  parseInlineCSS(htmlContent) {
    const styles = [];
    const styleMatches = htmlContent.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || [];

    styleMatches.forEach((styleTag, index) => {
      const cssContent = styleTag.replace(/<\/?style[^>]*>/gi, '');
      styles.push({
        url: `inline-styles-${index + 1}`,
        content: cssContent,
        status: 'inline'
      });
    });

    return styles;
  }

  isExternalURL(url) {
    return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('//');
  }

  extractCSSVariables(htmlContent, cssFiles) {
    const variables = new Map();

    cssFiles.forEach(cssFile => {
      if (cssFile.status === 'inline') {
        this.extractVariablesFromCSS(cssFile.content, variables);
      }
    });

    return Object.fromEntries(variables);
  }

  extractVariablesFromCSS(cssContent, variables) {
    // Extract CSS variables from :root
    const rootMatch = cssContent.match(/:root\s*\{([^}]*)\}/);
    if (rootMatch) {
      const varMatches = rootMatch[1].match(/--[\w-]+:\s*[^;]+/g) || [];
      varMatches.forEach(variable => {
        const [name, value] = variable.split(':');
        if (name && value) {
          variables.set(name.trim(), value.trim());
        }
      });
    }

    // Extract colors from CSS content
    const colorMatches = cssContent.match(/(#[0-9A-Fa-f]{3,6}|rgb\([^)]+\)|rgba\([^)]+\)|hsl\([^)]+\)|hsla\([^)]+\))/g) || [];
    colorMatches.forEach((color, index) => {
      variables.set(`--detected-color-${index + 1}`, color);
    });
  }

  /**
   * ELEMENT PARSING
   * Migrated from auto-recognition-v2.html parseElements()
   */
  async parseElements(htmlContent, framework) {
    console.log('🔍 Parsing elements with framework awareness...');

    const dom = new JSDOM(htmlContent);
    const doc = dom.window.document;

    const elements = [];

    // Framework-aware selectors
    const selectors = this.getFrameworkSelectors(framework);

    // Parse different element types
    elements.push(...this.parseTitle(doc, selectors));
    elements.push(...this.parseParagraphs(doc, selectors));
    elements.push(...this.parseButtons(doc, selectors));
    elements.push(...this.parseImages(doc, selectors));

    console.log('✅ Elements parsed:', elements.length);
    return elements;
  }

  getFrameworkSelectors(framework) {
    const baseSelectors = {
      titles: 'h1, h2, h3, h4, h5, h6',
      paragraphs: 'p',
      buttons: 'button, [role="button"]',
      images: 'img'
    };

    switch (framework?.name) {
      case 'bootstrap':
        return {
          ...baseSelectors,
          titles: baseSelectors.titles + ', .display-1, .display-2, .display-3, .display-4',
          paragraphs: baseSelectors.paragraphs + ', .lead, .text-muted',
          buttons: baseSelectors.buttons + ', .btn, .btn-primary, .btn-secondary, .btn-success, .btn-danger',
        };

      case 'tailwind':
        return {
          ...baseSelectors,
          buttons: baseSelectors.buttons + ', [class*="bg-blue"], [class*="bg-green"], [class*="bg-red"]',
        };

      case 'bulma':
        return {
          ...baseSelectors,
          titles: baseSelectors.titles + ', .title, .subtitle',
          buttons: baseSelectors.buttons + ', .button, .is-primary, .is-secondary',
        };

      default:
        return {
          ...baseSelectors,
          titles: baseSelectors.titles + ', .title, .heading, [class*="title"], [class*="heading"]',
          paragraphs: baseSelectors.paragraphs + ', .description, .text, [class*="text"]',
          buttons: baseSelectors.buttons + ', .button, .btn, [class*="button"]'
        };
    }
  }

  parseTitle(doc, selectors) {
    const elements = [];
    const titleElements = doc.querySelectorAll(selectors.titles);

    titleElements.forEach((el, index) => {
      const text = this.getCleanText(el);
      if (text && text.length > 0) {
        elements.push({
          id: `title_${index}`,
          type: 'title',
          element: el.tagName.toLowerCase(),
          label: `${el.tagName}: ${this.truncateText(text, 40)}`,
          content: text,
          selector: this.generateSelector(el),
          framework: this.getElementFrameworkClasses(el)
        });
      }
    });

    return elements;
  }

  parseParagraphs(doc, selectors) {
    const elements = [];
    const paragraphElements = doc.querySelectorAll(selectors.paragraphs);

    paragraphElements.forEach((el, index) => {
      const text = this.getCleanText(el);
      if (text && text.length > 10 && !this.isCodeText(text)) {
        elements.push({
          id: `paragraph_${index}`,
          type: 'paragraph',
          element: el.tagName.toLowerCase(),
          label: `Texto: ${this.truncateText(text, 40)}`,
          content: text,
          selector: this.generateSelector(el),
          framework: this.getElementFrameworkClasses(el)
        });
      }
    });

    return elements;
  }

  parseButtons(doc, selectors) {
    const elements = [];
    const buttonElements = doc.querySelectorAll(selectors.buttons);

    buttonElements.forEach((el, index) => {
      const text = this.getCleanText(el);
      if (text && text.length > 0) {
        elements.push({
          id: `button_${index}`,
          type: 'button',
          element: el.tagName.toLowerCase(),
          label: `Botão: ${text}`,
          content: text,
          selector: this.generateSelector(el),
          framework: this.getElementFrameworkClasses(el)
        });
      }
    });

    return elements;
  }

  parseImages(doc, selectors) {
    const elements = [];
    const imageElements = doc.querySelectorAll(selectors.images);

    imageElements.forEach((el, index) => {
      if (el.src && !el.src.includes('data:')) {
        elements.push({
          id: `image_${index}`,
          type: 'image',
          element: 'img',
          label: `Imagem: ${el.alt || 'Sem alt'}`,
          content: el.src,
          alt: el.alt || '',
          selector: this.generateSelector(el),
          framework: this.getElementFrameworkClasses(el)
        });
      }
    });

    return elements;
  }

  getElementFrameworkClasses(element) {
    if (!element.classList) return [];

    const classes = Array.from(element.classList);
    const frameworkClasses = [];

    // Generic framework class detection
    frameworkClasses.push(...classes.filter(cls =>
      cls.startsWith('btn') || cls.startsWith('col-') ||
      cls.includes('primary') || cls.includes('secondary') ||
      /^(bg|text|p|m|w|h|flex|grid)-/.test(cls) ||
      ['button', 'title', 'subtitle'].includes(cls)
    ));

    return frameworkClasses;
  }

  generateSelector(element) {
    let selector = element.tagName.toLowerCase();

    if (element.id) {
      selector += `#${element.id}`;
    } else if (element.className) {
      const classes = element.className.split(' ').filter(c => c);
      if (classes.length > 0) {
        selector += `.${classes[0]}`;
      }
    }

    return selector;
  }

  getCleanText(element) {
    let text = element.textContent || '';
    return text.trim().replace(/\s+/g, ' ');
  }

  isCodeText(text) {
    const codePatterns = [/function|var|const|let|class|import|export/i, /\{|\}|;$/];
    return codePatterns.some(pattern => pattern.test(text));
  }

  truncateText(text, maxLength) {
    return text.length <= maxLength ? text : text.substring(0, maxLength) + '...';
  }
}

module.exports = HTMLProcessor;