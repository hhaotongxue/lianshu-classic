// 让 TypeScript 识别 Vite 的 ?raw 导入语法
declare module '*.css?raw' {
    const content: string
    export default content
}
