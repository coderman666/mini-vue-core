//导入插件
import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'
import typescript from '@rollup/plugin-typescript'

export default {
  input: 'packages/vue/src/index.ts',
  output: {
    file: 'packages/vue/dist/vue.js',
    //生成包格式
    format: 'iife',
    sourcemap: true,
    name: 'Vue',
  },
  plugins: [
    typescript({
      sourceMap: true,
    }),
    //导入模块
    resolve(),
    //将commonjs模块转换为es模块
    commonjs(),
  ],
}
