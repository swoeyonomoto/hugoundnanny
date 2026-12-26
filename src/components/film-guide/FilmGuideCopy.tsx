import { Fragment } from 'react';

// Only *italic*, **bold** and line breaks are rendered; never use it for text a couple typed.
export function GuideRichText({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\n)/g).map((part, index) => part === '\n' ? <br key={index} /> : part.startsWith('**') ? <b key={index}>{part.slice(2, -2)}</b> : part.startsWith('*') ? <em key={index}>{part.slice(1, -1)}</em> : <Fragment key={index}>{part}</Fragment>)}</>;
}
