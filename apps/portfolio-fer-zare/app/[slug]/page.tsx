import Page from '../page';

export function generateStaticParams() {
  return [{ slug: process.env.NEXT_PUBLIC_PORTFOLIO_SLUG || 'fer-zare' }];
}

export default function CreatorSlugPage() {
  return <Page />;
}
