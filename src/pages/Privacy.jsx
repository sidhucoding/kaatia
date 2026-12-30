import {Contact, CLOUD} from '../components/Legal.jsx';
export default function Privacy() { return (
<main className="wrap page legal full"><article>
<header><h1>Privacy policy</h1>
<p className="soft">Last updated December 30, 2026</p>
<p className="big">KaaTia has no ads and no tracking cookies, and we don’t follow what you do. We don’t sell your data. This page explains the little that is saved, and which other companies are involved.</p></header>
<div className="lg">
<section className="glass s6">
<h2>What is saved in your browser</h2>
<p>These are needed for features you use. They stay on your device, and clearing this site’s data in your browser removes them.</p>
<div className="tbl"><table><thead><tr><th>Name</th><th>What it’s for</th><th>How long</th></tr></thead><tbody>
<tr><td>kaatia1</td><td>Your arena champions and the bracket you’re playing</td><td>Until you clear it</td></tr>
<tr><td>kaatia-me</td><td>Games, reviews, lists and feedback you save without an account</td><td>Until you clear it, or until they move to your account</td></tr>
<tr><td>kaatia-remind</td><td>Games you asked to be reminded about</td><td>Until the reminder is shown or turned off</td></tr>
<tr><td>kaatia-quiz</td><td>Your best quiz scores</td><td>Until you clear it</td></tr>
<tr data-when="cloud" hidden={!CLOUD}><td>kaatia-google</td><td>Checks that a Google login was started by you</td><td>Until you come back from Google or close the tab</td></tr>
<tr data-when="cloud" hidden={!CLOUD}><td>kaatia-steam</td><td>Checks that a Steam sign-in was started by you</td><td>Until you come back from Steam or close the tab</td></tr>
<tr data-when="cloud" hidden={!CLOUD}><td>kaatia-now-…</td><td>Steam’s numbers for a game page you opened, so we don’t ask Steam again each time</td><td>Until you close the tab</td></tr>
<tr data-when="cloud" hidden={!CLOUD}><td>kaatia-say</td><td>A short message for the next page, such as “You’re logged out”</td><td>Until it has been shown</td></tr>
<tr><td>kaatia-cookies</td><td>Your answer to the cookie question</td><td>Until you clear it</td></tr>
<tr><td>kaatia-intro</td><td>Remembers that you’ve seen the opening animation</td><td>Until you close the tab</td></tr>
<tr><td>kaatia-v</td><td>Stops the page from reloading twice after an update</td><td>Until you close the tab</td></tr>
<tr data-when="cloud" hidden={!CLOUD}><td>sb-…-auth-token</td><td>Keeps you logged in</td><td>Until you log out</td></tr>
</tbody></table></div>
<p>If you turn on release reminders, your browser asks before it shows notifications. You can turn them off in its settings.</p>
</section>
<section className="glass s6" id="cookies">
<h2>Cookies</h2>
<p>KaaTia doesn’t set any cookies of its own. Videos on this site come from Twitch and YouTube, and their players may set cookies. They stay off until you allow them. You can change your answer whenever you like under Cookie settings at the bottom of any page.</p>
</section>
<section className="glass s3">
<h2>If you make an account</h2>
<p data-when="local" hidden={CLOUD}><strong>Accounts aren’t open yet.</strong> When they are, this is what will be saved.</p>
<ul><li><strong>Your email address and login details</strong>, so you can log in. Your password is stored scrambled, and we can’t read it. If you log in with Twitch, Google or Discord, they send us your email, username and account number, never your password.</li><li><strong>Your profile picture</strong>, if you add one. It’s made small on your device first, which also removes details such as where a photo was taken. Everyone can see it.</li><li><strong>Your username and what you post</strong>: reviews, lists, the status of your games, arena champions and feedback. All of this is public. Reviews show on game pages, and other players can open your profile when they’re logged in.</li><li><strong>Your feedback points and reports.</strong> Other people only see the total number of points, not who gave them. Reports are only seen by us.</li><li><strong>Roles in our Discord server.</strong> If you pick roles there, we keep your Discord account number with the roles you picked, until you remove them.</li></ul>
<h3>If you connect Steam</h3>
<p>This is up to you. You sign in on Steam’s own page, so we never see your Steam password. We then save your public Steam ID, name, picture and level, and the games you own with how long you’ve played them. We ask Steam for this when you connect, when you press Refresh, and once a night to keep your hours up to date. It shows on your profile unless you choose Hide from others, and Disconnect deletes it. While you’re logged in, opening a game’s page also asks Steam for your achievements in that game and how many people are playing it. We don’t store that.</p>
<h3>If you connect Xbox</h3>
<p>You put a short code in your public Xbox bio to show the account is yours, so we never see your password. We then save your public account number, name, picture, score, and the games you’ve played with their hours and achievements. Xbox is read through <a href="https://xbl.io" target="_blank" rel="noopener">OpenXBL</a>, an independent service that isn’t part of Microsoft, so it receives your gamertag. You can hide this from others, and Disconnect deletes it.</p>
<h3>Hours and names you type in</h3>
<p>Hours you add by hand, and your names on other platforms, are public on your profile until you remove them.</p>
<p>We use this to run your account and show what you share (our agreement with you), and to stop abuse and keep the site safe (our legitimate interest). For that, we count how much each account saves in an hour, and how many requests come from one network address in a minute. The address is scrambled first, and the counts are deleted after a day. Nothing is used for advertising or for automated decisions about you.</p>
<p>It’s kept until you delete it or your account. We make a private backup of what people post every night and keep each one for 14 days, so something you delete can stay in a backup for up to 14 days. If we remove something that was reported, we keep a private copy for 90 days in case it was a mistake.</p>
</section>
<section className="glass s3">
<h2>Other companies involved</h2>
<ul><li><strong>GitHub</strong> hosts the site, and logs visitors’ IP addresses for security. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub’s privacy statement</a>.</li><li><strong>Supabase</strong> stores accounts, profile pictures, what people post and linked gaming accounts, on servers in Canada. See <a href="https://supabase.com/privacy" target="_blank" rel="noopener">Supabase’s privacy policy</a>.</li><li><strong>Picture hosts.</strong> Covers and pictures load straight from IGDB, Steam, Twitch, news sites and the other places named under <a href="credits">Copyright and credits</a>. Like any website, they can see your IP address and which page asked for the picture.</li><li><strong>Twitch and YouTube.</strong> A player only loads when you press play and have allowed cookies. After that, their own privacy policies apply, and they may use cookies.</li></ul>
<p>These companies may handle data in other countries, including the United States.</p>
</section>
<section className="glass s2">
<h2>Your choices and rights</h2>
<p>You can change or delete what you saved, or delete your whole account, from <a href="profile">My space</a>. Depending on where you live, you may also have the right to ask for a copy of your data, have it corrected or deleted, object to how it’s used, or take it elsewhere. Contact us and we’ll answer within 30 days. If you’re not happy with the answer, you can complain to your local privacy authority.</p>
</section>
<section className="glass s2">
<h2>Children</h2>
<p>Accounts are for people aged 13 and over, or older where the law says so. If a younger child has made one, tell us and we’ll delete it.</p>
</section>
<section className="glass s2">
<h2>If something goes wrong</h2>
<p>If your data is ever exposed in a way that could harm you, we’ll tell you and the authorities where the law requires it.</p>
</section>
<section className="glass s3">
<h2>How fast the site is</h2>
<p>Your browser tells us how long requests to our own service took and whether they worked, so we can find slow parts. This says nothing about who you are or which game you looked at, and it’s deleted after 14 days. Our server functions keep similar notes for 14 days.</p>
</section>
<section className="glass s3">
<h2>Changes</h2>
<p>When this policy changes, so does the date at the top. If we ever want to use data in a new way, we’ll say so on the site first, and ask you where the law requires it.</p>
</section>
<section className="glass s3">
<h2>Contact</h2><p data-contact=""><Contact/></p>
</section>
</div>
</article></main>
) }
