import '../engine/photos.js';
import {Contact, Photos} from '../components/Legal.jsx';
export default function Credits() { return (
<main className="wrap page legal full"><article>
<header><h1>Copyright and credits</h1>
<p className="soft">Last updated December 24, 2026</p>
<p className="big">Game names, covers, artwork, characters and logos belong to their owners. KaaTia is an unofficial, free fan project that isn’t endorsed by or linked to any game company.</p></header>
<div className="lg">
<section className="glass s3">
<h2>Where things come from</h2>
<ul><li><strong>Your own hours and achievements</strong>, shown when you link an account, come from Steam, and from Xbox through <a href="https://xbl.io" target="_blank" rel="noopener">OpenXBL</a>. KaaTia isn’t part of or endorsed by either of them.</li><li><strong>Game details, covers and character pictures</strong> come from <a href="https://www.igdb.com" target="_blank" rel="noopener">IGDB.com</a>.</li><li><strong>Pictures of guns, maps, cars and characters</strong> are from the games themselves and belong to their publishers. They load from Activision’s Call of Duty sites, Steam, PUBG’s and Riot’s public art, Blizzard, the PokéAPI project, Fortnite-API, Fortnite.GG, CODMunity, FiveM’s vehicle list, Fextralife, the Minecraft, Apex Legends, PUBG and Smash wikis, and Grand Theft Wiki.</li><li><strong>Steam games and hours</strong> on profiles come from the Steam Web API, only for players who connect their account. They’re shown as Steam reports them, with no promise that they’re complete or correct. KaaTia isn’t affiliated with or endorsed by Valve.</li><li><strong>Headlines</strong> come from each outlet’s public feed and link to the full story on its site.</li><li><strong>Streams</strong> come from <a href="https://www.twitch.tv" target="_blank" rel="noopener">Twitch</a>, and <strong>Dota 2 results</strong> from <a href="https://www.opendota.com" target="_blank" rel="noopener">OpenDota</a>.</li><li><strong>Facts about players</strong> were checked against Wikipedia. Each card links to their own accounts.</li><li><strong>Scenery, icons and the KaaTia logo</strong> were made for this site.</li></ul>
</section>
<section className="glass s3">
<h2 id="remove">Ask for something to be removed</h2>
<p>If you own something shown here and want it credited differently or taken down, contact us with:</p>
<ul><li>your name, and who you represent if it isn’t you</li><li>what the work is</li><li>the address of the page it’s on</li><li>how to reach you</li><li>a statement that you own it or can act for the owner, and that what you say is true</li></ul>
<p>We’ll take it down while we check. If something you posted was removed by mistake, tell us and we’ll look again.</p>
<p data-contact=""><Contact/></p>
</section>
<section className="glass s6">
<h2>Riot Games</h2>
<p>KaaTia was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.</p>
</section>
<section className="glass s6">
<h2>Console photos</h2>
<p>These come from Wikimedia Commons. They were cropped and resized, and cropped versions of Share Alike photos keep the same licence.</p>
<ul id="photos" className="small"><Photos/></ul>
</section>
</div>
</article></main>
) }
