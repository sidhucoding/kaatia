import Svg from './Svg.jsx';
export const Score = ({r}) => r ? <span className="sc" title="IGDB score out of 100"><Svg of={window.ICON.star}/>{r}</span> : null;
export default function GameCard({g}) {
  return <a className="gc" href={window.gameUrl(g.s)}><span className="pic"><img src={window.igdb(g.c)} alt={g.n + ' cover'} loading="lazy" width="264" height="352"/></span><span><b>{g.n}</b><span className="by"><span>{g.y || 'No date yet'}</span><Score r={g.r}/></span></span></a>;
}
