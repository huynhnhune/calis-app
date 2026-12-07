import { Badge, Button, Card, ChakraProvider, Input, Progress, Textarea, chakra, createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';
import parse, { attributesToProps, domToReact } from 'html-react-parser';
import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

const system = createSystem(defaultConfig, defineConfig({
  preflight: false,
  theme: {
    tokens: {
      fonts: {
        body: { value: 'var(--font-body)' },
        heading: { value: 'var(--font-display)' },
      },
    },
  },
}));

const css = (name) => `var(--${name})`;

const options = {
  replace(node) {
    if (!node.attribs) return;
    const classes = new Set((node.attribs.class ?? '').split(/\s+/));
    if (classes.has('lightbox')) return;
    const { selected, ...attributes } = node.attribs;
    const props = attributesToProps(attributes, node.name);
    const children = () => domToReact(node.children, options);

    if (node.name === 'button' || (node.name === 'a' && classes.has('btn'))) {
      const main = classes.has('pri');
      const flame = classes.has('flame');
      const ghost = classes.has('ghost');
      const variant = main || flame ? 'solid' : ghost ? 'ghost' : 'outline';

      return (
        <Button as={node.name} {...props} type={node.name === 'button' ? (props.type ?? 'submit') : undefined}
          data-chakra="button" unstyled={!classes.has('btn')} variant={variant} size={classes.has('sm') ? 'sm' : 'md'}
          {...(classes.has('btn') ? {
            bg: main ? css('action') : flame ? css('flame') : ghost ? 'transparent' : css('surface'),
            color: main ? css('on-action') : flame ? css('on-flame') : classes.has('danger') ? css('danger') : ghost ? css('accent') : css('fg'),
            borderColor: main ? css('action') : flame ? css('flame') : ghost ? 'transparent' : css('line'),
            fontSize: css('fs-small'), minH: main ? '52px' : classes.has('sm') || ghost ? '44px' : '48px',
            borderRadius: css(classes.has('sm') ? 'r-sm' : 'r-btn'),
          } : {})}
        >{children()}</Button>
      );
    }

    if (node.name === 'select') {
      const options = node.children.flatMap((child) => child.name === 'optgroup' ? child.children : [child]);
      const selected = options.find((child) => child.name === 'option' && child.attribs?.selected !== undefined);
      return <chakra.select {...props} data-chakra="select" defaultValue={selected?.attribs?.value}>{children()}</chakra.select>;
    }
    if (node.name === 'option' && selected !== undefined) return <option {...props}>{children()}</option>;
    if (node.name === 'input' && ['text', 'number', 'date', 'time'].includes(node.attribs.type)) {
      return <Input {...props} data-chakra="input" variant="outline" />;
    }
    // A textarea's text is its starting value (React ignores children here), e.g. the note of a workout being edited.
    if (node.name === 'textarea') return <Textarea {...props} data-chakra="textarea" variant="outline"
      defaultValue={node.children.map((child) => child.data ?? '').join('')} />;

    if (classes.has('card') || classes.has('tile') || classes.has('hl')) {
      return <Card.Root as={node.name} {...props} data-chakra="card" variant="outline"
        bg={classes.has('t-habit') ? css('flame-soft') : css('surface')}
        borderColor={classes.has('t-habit') ? 'transparent' : css('line')} borderRadius={css('r-card')} color={css('fg')}>{children()}</Card.Root>;
    }

    if (classes.has('pill') && node.name === 'span') {
      const tone = classes.has('good') ? 'good' : classes.has('warn') ? 'warn' : classes.has('acc') ? 'accent' : null;
      return <Badge {...props} data-chakra="badge" variant="subtle"
        bg={css(tone ? tone + '-soft' : 'surface-2')} color={css(tone ?? 'muted')}
        borderRadius={css('r-pill')} fontSize={css('fs-caption')} lineHeight={css('lh-caption')}
        textTransform="none">{children()}</Badge>;
    }

    if (classes.has('bar') && ['div', 'span'].includes(node.name)) {
      const indicator = node.children.find((child) => child.name === 'i');
      const percent = Number(indicator?.attribs?.style?.match(/width:\s*(-?[\d.]+)%/)?.[1]);
      if (Number.isFinite(percent)) return (
        <Progress.Root as={node.name} {...props} data-chakra="progress" value={Math.min(100, Math.max(0, percent))}
          aria-label="Tiến độ" variant="subtle" size="sm">
          <Progress.Track as="span" bg={css('surface-2')} display="block" h="full">
            <Progress.Range as="span" display="block" bg={css('accent')} />
          </Progress.Track>
        </Progress.Root>
      );
    }
  },
};

const roots = new Map();
let revision = 0;

// The HTML prototype owns its state and delegated events. React owns the contents of these regions.
window.renderCalisRegion = (element, html) => {
  let root = roots.get(element);
  if (!root) {
    root = createRoot(element);
    roots.set(element, root);
  }
  const content = parse(html, options);
  flushSync(() => root.render(<ChakraProvider value={system} key={++revision}>{content}</ChakraProvider>));
};

await import('virtual:calis-prototype');
