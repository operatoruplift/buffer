import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findMarket } from '@/lib/market-catalog';
import { MarketDesk } from '@/components/MarketDesk';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const market = findMarket(id);
  const title = market ? `${market.name}. Buffer` : 'Market. Buffer';
  const description = market
    ? `${market.summary} Simulated orders stay on this device.`
    : 'This market is not in the Buffer catalog.';
  return {
    title,
    description,
    openGraph: { title, description, url: `/app/market/${id.toLowerCase()}`, siteName: 'Buffer', type: 'website', images: [{ url: '/brand/preview.png', width: 1000, height: 440, alt: 'Buffer mark on a pale field' }] },
    twitter: { card: 'summary_large_image', title, description, images: ['/brand/preview.png'] },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findMarket(id)) notFound();
  return <MarketDesk id={id} />;
}
