import typescript from '@rollup/plugin-typescript'

export default [
  // IIFE (browser CDN)
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/chartkit.iife.js',
      format: 'iife',
      name: 'ChartKit',
    },
    plugins: [typescript({ tsconfig: './tsconfig.json', declaration: false, declarationDir: undefined })],
  },
  // ESM
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/chartkit.esm.js',
      format: 'esm',
    },
    plugins: [typescript({ tsconfig: './tsconfig.json', declaration: false, declarationDir: undefined })],
  },
  // CJS
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/chartkit.cjs.js',
      format: 'cjs',
    },
    plugins: [typescript({ tsconfig: './tsconfig.json', declaration: false, declarationDir: undefined })],
  },
]
