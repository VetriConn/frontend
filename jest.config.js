const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverageFrom: [
    'components/**/*.{js,jsx,ts,tsx}',
    'app/**/*.{js,jsx,ts,tsx}',
    'lib/**/*.{js,jsx,ts,tsx}',
    'types/**/*.{js,jsx,ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/.next/**',
    '!**/coverage/**',
  ],
  testMatch: [
    '**/__tests__/**/*.[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/.next/'],
  transformIgnorePatterns: [
    '/node_modules/',
    '^.+\\.module\\.(css|sass|scss)$',
  ],
}

/**
 * createJestConfig is exported this way so next/jest can load the Next.js
 * config, which is async — and so the SVG mapping can be moved in front of
 * the one next/jest adds.
 *
 * next/jest maps every .svg to a file stub, which is an object. The build
 * uses @svgr/webpack, so an SVG import is a React component — a component
 * rendering one worked in the browser and threw "Element type is invalid"
 * in tests. moduleNameMapper matches in insertion order and next/jest
 * prepends its own, so the only way to win is to reorder afterwards.
 */
/**
 * Packages that ship ESM only and therefore have to be transformed.
 *
 * next-intl publishes bare `export` statements, and so does the chain it
 * pulls in: use-intl, then intl-messageformat and the @formatjs packages
 * underneath it. Left untransformed, every suite that renders a translated
 * component dies on "SyntaxError: Unexpected token 'export'", pointing at
 * whichever link in that chain it reached first.
 *
 * `geist` was here before and is next/jest's own entry, kept so replacing
 * its patterns below does not quietly stop transforming it.
 */
const ESM_PACKAGES = [
  'geist',
  'next-intl',
  'use-intl',
  'intl-messageformat',
  '@formatjs',
]

module.exports = async () => {
  const config = await createJestConfig(customJestConfig)()
  config.moduleNameMapper = {
    '\\.svg$': '<rootDir>/__mocks__/svgMock.tsx',
    ...config.moduleNameMapper,
  }
  /*
   * transformIgnorePatterns has to be rewritten here rather than set in
   * customJestConfig above. next/jest prepends two patterns of its own whose
   * allowlist is just `geist`, and the array is an OR: a file is ignored if
   * ANY pattern matches, so its patterns went on ignoring next-intl no matter
   * what was added after them. These replace them with the same shape and a
   * wider allowlist. Two patterns because pnpm nests the real package at
   * node_modules/.pnpm/<name>@<version>_<hash>/node_modules/<name>, and the
   * [@+] in the second allows for scoped packages, which pnpm flattens with
   * a plus (@formatjs+fast-memoize@3.1.8) rather than a slash.
   */
  const allow = ESM_PACKAGES.join('|')
  config.transformIgnorePatterns = [
    `/node_modules/(?!\\.pnpm)(?!(${allow})/)`,
    `/node_modules/\\.pnpm/(?!(${allow})[@+])`,
    '^.+\\.module\\.(css|sass|scss)$',
  ]
  return config
}
