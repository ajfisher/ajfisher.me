import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';

export default function remarkPullQuotes() {
  return (tree) => {
    visit(tree, 'paragraph', (node) => {
      const start = node.children.findIndex(
        (child) => child.type === 'html' && child.value === '<b>'
      );
      if (start === -1) return;

      const end = node.children.findIndex((child, index) =>
        index > start && child.type === 'html' && child.value === '</b>'
      );
      if (end === -1) return;

      // Keep links and emphasis in the prose and copy only their text.
      // The HTML serializer handles escaping the attribute.
      const quote = toString(node.children.slice(start + 1, end), {
        includeHtml: false,
      }).trim();
      if (!quote) return;

      node.data ??= {};
      node.data.hProperties = {
        ...node.data.hProperties,
        className: ['has-pullquote'],
        'data-pullquote': quote[0].toUpperCase() + quote.slice(1),
      };
    });
  };
}
