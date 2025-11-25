// Files to exclude from ownership calculation
// These are typically auto-generated, lock files, or binary content
export const EXCLUDED_PATTERNS = [
  // Package manager lock files
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'Gemfile.lock',
  'composer.lock',
  'Cargo.lock',
  'poetry.lock',
  'Pipfile.lock',
  'packages.lock.json',
  'shrinkwrap.json',
  
  // Build output directories (patterns)
  'dist/',
  'build/',
  '.next/',
  'out/',
  '.nuxt/',
  '.output/',
  'target/',
  '__pycache__/',
  '.cache/',
  
  // Generated/minified files
  '.min.js',
  '.min.css',
  '.bundle.js',
  '.chunk.js',
  
  // IDE and config files
  '.idea/',
  '.vscode/',
  '.DS_Store',
  'Thumbs.db',
  
  // Binary and asset files (by extension)
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.ico',
  '.svg',
  '.webp',
  '.avif',
  '.mp3',
  '.mp4',
  '.wav',
  '.ogg',
  '.webm',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.rar',
  '.7z',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  
  // Other generated files
  'coverage/',
  '.nyc_output/',
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
];

// Check if a file path should be excluded
export function shouldExcludeFile(filePath: string): boolean {
  const normalizedPath = filePath.toLowerCase();
  
  return EXCLUDED_PATTERNS.some(pattern => {
    if (pattern.endsWith('/')) {
      // Directory pattern
      return normalizedPath.includes(pattern) || normalizedPath.startsWith(pattern);
    } else if (pattern.startsWith('.')) {
      // Extension or dotfile pattern
      return normalizedPath.endsWith(pattern);
    } else {
      // Exact filename match
      return normalizedPath.endsWith('/' + pattern) || normalizedPath === pattern;
    }
  });
}

// File extensions we consider as "code" for weighted calculations
export const CODE_EXTENSIONS = [
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.py', '.pyw',
  '.java', '.kt', '.kts', '.scala',
  '.go',
  '.rs',
  '.rb', '.erb',
  '.php',
  '.c', '.h', '.cpp', '.hpp', '.cc', '.cxx',
  '.cs',
  '.swift',
  '.m', '.mm',
  '.vue', '.svelte',
  '.html', '.htm',
  '.css', '.scss', '.sass', '.less',
  '.sql',
  '.sh', '.bash', '.zsh',
  '.lua',
  '.r', '.R',
  '.dart',
  '.ex', '.exs',
  '.hs',
  '.clj', '.cljs',
  '.ml', '.mli',
  '.f90', '.f95',
  '.asm', '.s',
];

export function isCodeFile(filePath: string): boolean {
  const normalizedPath = filePath.toLowerCase();
  return CODE_EXTENSIONS.some(ext => normalizedPath.endsWith(ext));
}

