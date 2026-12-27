import { visit } from 'unist-util-visit';

const marker = /^\[gallery(?:\s+navigation=(images|groups))?\]$/;
const isList = node => node?.type === 'list' && !node.ordered;
const text = value => ({ type: 'text', value });
const element = (hName, hProperties, children = []) => ({
  type: 'gallery',
  data: { hName, hProperties },
  children,
});

function plainText(node) {
  if (node?.type !== 'paragraph' || node.children.length !== 1 ||
      node.children[0].type !== 'text') return '';
  return node.children[0].value.trim();
}

function parsePhoto(item) {
  const [first, ...rest] = item.children;
  if (first?.type !== 'paragraph' || first.children[0]?.type !== 'image' ||
      rest.some(node => node.type !== 'paragraph')) return null;

  const [image, ...inline] = first.children;
  if (!image.url || !image.alt?.trim()) return null;

  const caption = inline.some(node =>
    node.type !== 'text' || node.value.trim()
  ) ? inline : [];
  const children = [...caption, ...rest];
  let extraImage = false;
  visit({ type: 'root', children }, ['image', 'imageReference'], () => {
    extraImage = true;
  });
  return extraImage ? null : { image, caption: children };
}

// Accept either a flat roll or one level of named groups, never a mixture.
function parseSets(list) {
  if (!isList(list)) return null;
  if (!isList(list.children[0]?.children[1])) {
    return [{ label: '', photos: list.children.map(parsePhoto) }];
  }

  const sets = [];
  for (const item of list.children) {
    const [name, nested] = item.children;
    const label = plainText(name);
    if (!label || !isList(nested) || item.children.length !== 2) return null;
    sets.push({ label, photos: nested.children.map(parsePhoto) });
  }
  return sets;
}

// Leave image nodes in the tree for Astro to resolve and optimise.
function sizedImage(image, width) {
  const properties = { loading: 'lazy', decoding: 'async' };
  if (!image.url.startsWith('/') && !URL.canParse(image.url)) {
    properties.width = width;
    properties.layout = 'fixed';
    properties.sizes = `auto, ${width}px`;
  }
  return {
    ...image,
    data: { ...image.data, hProperties: properties },
  };
}

function thumb({ image }, label) {
  return element('button', {
    type: 'button',
    'aria-label': label || image.alt,
    'aria-pressed': 'false',
  }, [
    sizedImage({ ...image, alt: '' }, 144),
    ...(label ? [element('span', {}, [text(label)])] : []),
  ]);
}

function buildSet({ label, photos }) {
  const children = photos.map(({ image, caption }) =>
    element('figure', {}, [
      sizedImage(image, 720),
      ...(caption.length ? [element('figcaption', {}, caption)] : []),
    ])
  );

  if (label) children.unshift(element('strong', {}, [text(label)]));
  if (photos.length > 1) {
    children.push(element('div', {
      className: ['gallery-thumbs'],
      role: 'group',
      'aria-label': label || 'Images',
    }, photos.map(photo => thumb(photo))));
  }
  return element('div', { 'data-gallery-set': label }, children);
}

function controls(mode) {
  const unit = mode === 'groups' ? 'group' : 'image';
  const action = (name, label) => element('button', {
    type: 'button',
    'data-action': name,
    'aria-label': label,
  });

  return element('div', { className: ['gallery-controls'] }, [
    element('strong', {}),
    element('button', {
      type: 'button',
      'data-action': 'browse',
      'aria-expanded': 'false',
    }, [text('Groups')]),
    action('prev', 'Previous ' + unit),
    element('span', { role: 'status', 'aria-atomic': 'true' }),
    action('next', 'Next ' + unit),
  ]);
}

function buildGallery(sets, navigation, number) {
  const grouped = sets.length > 1;
  const mode = grouped ? navigation : 'images';
  const children = sets.map(buildSet);
  if (grouped || sets[0].photos.length > 1) children.push(controls(mode));
  if (grouped) {
    children.push(element('div', {
      className: ['gallery-covers'],
      role: 'group',
      'aria-label': 'Image groups',
    }, sets.map(set => thumb(set.photos[0], set.label))));
  }

  return element('section', {
    className: ['gallery'],
    'data-navigation': mode,
    'aria-label': 'Image gallery ' + number,
  }, children);
}

export default function remarkGallery() {
  return (tree, file) => {
    let count = 0;
    const nodes = tree.children;
    for (let i = 0; i < nodes.length; i++) {
      const match = marker.exec(plainText(nodes[i]));
      if (!match || plainText(nodes[i + 2]) !== '[/gallery]') continue;

      const sets = parseSets(nodes[i + 1]);
      if (!sets?.length || sets.some(({ photos }) =>
        !photos.length || photos.includes(null)
      )) continue;

      const gallery = buildGallery(sets, match[1] || 'images', ++count);
      nodes.splice(i, 3, gallery);
    }

    if (count) {
      file.data.astro ??= {};
      file.data.astro.frontmatter ??= {};
      file.data.astro.frontmatter.hasGallery = true;
    }
  };
}
