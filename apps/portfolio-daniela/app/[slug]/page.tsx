import Page from '../page';

export function generateStaticParams() {
  return [{ slug: process.env.NEXT_PUBLIC_PORTFOLIO_SLUG || 'daniela-morales' }];
}

export default function CreatorSlugPage() {
  return <Page />;
}
