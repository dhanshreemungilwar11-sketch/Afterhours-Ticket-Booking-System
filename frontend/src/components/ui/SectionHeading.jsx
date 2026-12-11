import { Fragment } from 'react';
import { cn } from '../../utils/format';

const HIGHLIGHT = {
  lime: 'text-lime',
  pink: 'text-pink',
  orange: 'text-orange',
  violet: 'text-violet',
};

/**
 * Big section title. Words wrapped in *asterisks* are highlighted in a brand
 * colour, e.g. "Trending *this week*". Only colour changes, never the weight.
 */
export default function SectionHeading({ as: Tag = 'h2', children, highlight = 'lime', size = 'lg', className, id }) {
  const parts = String(children).split(/(\*[^*]+\*)/g);
  return (
    <Tag id={id} className={cn(size === 'xl' ? 'display-xl' : size === 'md' ? 'display-md' : 'display-lg', className)}>
      {parts.map((part, i) =>
        part.startsWith('*') && part.endsWith('*') ? (
          <span key={i} className={HIGHLIGHT[highlight]}>
            {part.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </Tag>
  );
}
