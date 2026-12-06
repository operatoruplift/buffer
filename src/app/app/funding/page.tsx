import FundingBoardView from '@/components/FundingBoard';

export const metadata = {
  title: 'Funding and liquidations · Buffer',
  description: 'Hourly funding for Velocity perpetual markets from public Velocity, Pacifica, and Phoenix prints, with a Hyperliquid reference and recent Velocity liquidation prints.',
};

export default function FundingPage() {
  return <FundingBoardView />;
}
