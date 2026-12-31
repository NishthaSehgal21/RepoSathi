import { Fragment, type ReactNode } from 'react';

// Pure-React, XSS-safe syntax highlighter styled for deep dark black (#070707) code blocks.
// Zero dangerouslySetInnerHTML, zero external dependencies.

const JS_PY_KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'as', 'const', 'let', 'var', 'function',
  'return', 'async', 'await', 'if', 'else', 'elif', 'for', 'while', 'do', 'switch',
  'case', 'break', 'continue', 'try', 'catch', 'finally', 'throw', 'new', 'class',
  'extends', 'implements', 'interface', 'type', 'enum', 'void', 'typeof', 'instanceof',
  'in', 'of', 'def', 'pass', 'with', 'lambda', 'yield', 'and', 'or', 'not', 'is',
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE', 'DELETE', 'CREATE', 'TABLE',
  'AND', 'OR', 'NOT', 'JOIN', 'LEFT', 'RIGHT', 'ORDER', 'BY', 'LIMIT', 'AS', 'VALUES',
]);

const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'True', 'False', 'None', 'NaN']);

const SHELL_CMDS = new Set([
  'git', 'npm', 'npx', 'pnpm', 'yarn', 'bun', 'node', 'python', 'python3', 'pip',
  'curl', 'cd', 'ls', 'dir', 'mkdir', 'rm', 'cp', 'mv', 'cat', 'echo', 'grep',
  'docker', 'vercel', 'supabase', 'ollama', 'ssh', 'chmod', 'export', 'set',
]);

function isShellLang(lang: string): boolean {
  return /^(sh|bash|zsh|shell|powershell|ps1|cmd|terminal)$/i.test(lang.trim());
}

function highlightCodeLine(line: string, shell: boolean, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const trimmed = line.trimStart();

  // Full-line comments
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('*') ||
    (trimmed.startsWith('#') && !/^#\s*include/.test(trimmed))
  ) {
    return [
      <span key={`${keyPrefix}-cmt`} className="italic" style={{ color: '#6b7280' }}>
        {line}
      </span>,
    ];
  }

  // Combined tokenizer: trailing comments, strings, shell flags, numbers, words
  const tokenRe =
    /(\/\/.*$|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?<=\s)-{1,2}[A-Za-z0-9-]+|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;

  while ((m = tokenRe.exec(line)) !== null) {
    if (m.index > last) {
      nodes.push(<Fragment key={`${keyPrefix}-p-${idx++}`}>{line.slice(last, m.index)}</Fragment>);
    }
    const tok = m[0];
    const nextChar = line[m.index + tok.length];

    if (tok.startsWith('//')) {
      nodes.push(
        <span key={`${keyPrefix}-c-${idx++}`} className="italic" style={{ color: '#6b7280' }}>
          {tok}
        </span>
      );
    } else if (
      (tok.startsWith('"') && tok.endsWith('"')) ||
      (tok.startsWith("'") && tok.endsWith("'")) ||
      (tok.startsWith('`') && tok.endsWith('`'))
    ) {
      nodes.push(
        <span key={`${keyPrefix}-s-${idx++}`} style={{ color: '#86efac' }}>
          {tok}
        </span>
      );
    } else if (tok.startsWith('-') && shell) {
      nodes.push(
        <span key={`${keyPrefix}-f-${idx++}`} style={{ color: '#a3a3a3' }}>
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok) || LITERALS.has(tok)) {
      nodes.push(
        <span key={`${keyPrefix}-n-${idx++}`} style={{ color: '#fdba74' }}>
          {tok}
        </span>
      );
    } else if (shell && SHELL_CMDS.has(tok)) {
      nodes.push(
        <span key={`${keyPrefix}-sc-${idx++}`} style={{ color: '#93c5fd', fontWeight: 500 }}>
          {tok}
        </span>
      );
    } else if (JS_PY_KEYWORDS.has(tok)) {
      nodes.push(
        <span key={`${keyPrefix}-k-${idx++}`} style={{ color: '#c4b5fd' }}>
          {tok}
        </span>
      );
    } else if (nextChar === '(') {
      nodes.push(
        <span key={`${keyPrefix}-fn-${idx++}`} style={{ color: '#93c5fd' }}>
          {tok}
        </span>
      );
    } else {
      nodes.push(
        <Fragment key={`${keyPrefix}-id-${idx++}`}>{tok}</Fragment>
      );
    }

    last = m.index + tok.length;
  }

  if (last < line.length) {
    nodes.push(<Fragment key={`${keyPrefix}-end`}>{line.slice(last)}</Fragment>);
  }
  return nodes;
}

export function CodeBlockText({ code, language = '' }: { code: string; language?: string }) {
  const shell = isShellLang(language);
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  return (
    <code className="block font-mono-code text-[12px] leading-[1.68]" style={{ color: '#f5f5f5' }}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {highlightCodeLine(line, shell, `l${i}`)}
          {i < lines.length - 1 ? '\n' : null}
        </Fragment>
      ))}
    </code>
  );
}
