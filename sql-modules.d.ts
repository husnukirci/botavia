// Drizzle's generated migration bundle imports raw .sql files as strings
// (via babel-plugin-inline-import + metro's sql source extension).
declare module '*.sql' {
  const content: string;
  export default content;
}
