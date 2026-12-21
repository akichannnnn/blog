import { existsSync, mkdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '..');
const content = path.join(root, 'content');
// Hugo 监听 data 的变化，即使先刷新了文章，编译完成后也会重新渲染。
const output = path.join(root, 'data/generated/d2');

function renderDiagrams(file: string) {
  const markdown = readFileSync(path.join(content, file), 'utf8');
  Bun.markdown.render(markdown, {
    code(source, meta) {
      if (meta?.language?.toLowerCase() !== 'd2') return '';
      // 与 Hugo 的 render-codeblock-d2.html 使用同一文件名。
      const diagram = source.trim();
      const cache = path.join(output, Bun.SHA256.hash(diagram, 'hex') + '.json');
      if (existsSync(cache)) return '';

      if (!Bun.which('d2')) throw new Error('未找到 D2，请先安装 D2 CLI（macOS 可运行 brew install d2）。');
      const result = Bun.spawnSync(['d2', '--allow-local-files=false', '--pad=24', '-', '-'], {
        stdin: Buffer.from(diagram),
        stderr: 'pipe',
      });
      if (!result.success) throw new Error(`content/${file} 的 D2 图表编译失败\n${result.stderr}`);
      writeFileSync(cache, JSON.stringify({ svg: result.stdout.toString() }));
      return '';
    },
  });
}

mkdirSync(output, { recursive: true });
for (const file of new Bun.Glob('**/*.{md,markdown}').scanSync(content)) {
  renderDiagrams(file);
}

export function watchDiagrams() {
  watch(content, { recursive: true }, (_, file) => {
    if (!file || !/\.(md|markdown)$/.test(file) || !existsSync(path.join(content, file))) return;
    try {
      renderDiagrams(file);
    } catch (error) {
      console.error(error);
    }
  });
}
