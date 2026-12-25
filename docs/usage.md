# Using Thread for Reddit

[Back to the README](../README.md)

## Install and open

1. Install a userscript manager such as [Violentmonkey](https://violentmonkey.github.io/get-it/) or [Tampermonkey](https://www.tampermonkey.net/).
2. [Install Thread for Reddit](https://github.com/ExtraPotions/Thread/releases/latest/download/thread.user.js) and confirm in your userscript manager.
3. Refresh modern Reddit and open Thread from its tab on the right edge of the window, next to the tabs of any other ExtraPotions products.

## Features and controls

- **Choose your layout:** keep Reddit's Native view or use Cards, Compact Cards or Grid in **Feed → Content View**. On feeds, Thread's feed buttons sit in Reddit's own sort row, so posts start where they normally do; other pages keep a separate strip. Cards keep Reddit's whole-image media frames, Grid packs cards of different heights into up to four readable columns without empty gaps, and switching views fades in briefly unless your device asks for reduced motion. Saved List preferences use Compact Cards. Cards and Grid set Reddit's own View menu to Card and Compact Cards sets it to Compact, so posts arrive with the right media; the feed reloads once when that changes. Choosing Compact or Card in Reddit's View menu switches Thread to match.
- **Keep a view for each community:** turn on **Feed → Remember Community View**, then choose a view while you are in a community. It comes back there, and every other feed keeps your usual view. Reddit has one layout for your whole account, so a feed reloads once when it needs the other one, and Native feeds get back the layout you had. Views are remembered on each device.
- **Read media comfortably:** use thumbnail previews in Compact Cards and open full media when you want it. Opened images and embedded players fit the post width while keeping the original player controls.
- **Filter your feed:** hide, dim or blur matching posts and comments with reversible local rules, a whole community with **Filter r/…** in a post's actions menu, or one flair in that community with **Filter Flair**. Manage community filters in **Feed → Community Filters** and flair filters in **Filters**.
- **Skip the blur:** turn on **Feed → Unblur Spoilers** or **Unblur Mature Media**. Mature media unblurs only where Reddit already shows it to your signed-in account. Once a spoiler is revealed, by you or by Thread, it has its thumbnail and **View Media** like any other post.
- **Make room for posts:** collapse Reddit's right sidebar with the handle at its edge, like the left navigation rail. The feed widens into the free space, and your choice is remembered.
- **Keep private notes:** add local author tags, notes and nicknames. Personal records stay paused when your account cannot be identified reliably.
- **Navigate discussions:** jump between loaded comments, return to a reading position and track unread comments when local read tracking is enabled.
- **Keep a local reading library:** save posts and comments into collections with private notes, search, rename and removal Undo. Your local library is separate from Reddit Saved.
- **Browse fresh posts:** optionally mark read posts, hide them and undo the last read change.
- **Tune your reading:** choose Reddit, Comfortable, Dense or Book typography in **Look → Reading Style**.
Choose Light, Dark or System in **Look → Menu Theme**, and Light, Dark or System in **Look → Site Theme**. The two are independent.

## Compact Cards

Compact Cards shows thumbnail-and-text rows with two-line previews and a **Thread Actions** disclosure. Promoted posts use Reddit's own compact layout. Full media stays collapsed until you tap the thumbnail (**Open Media**) or Reddit's existing expand control. Opened images and players keep their full readable layout.

## Post actions

Open **Thread Actions** with the small icon button at the right end of the post's voting/share row. It matches the native button size and opens a menu list without resizing the card. On narrow Grid cards with many native buttons, the row wraps and the icon stays at the right on a second line. Posts without a native action row show the icon at the end of the post.

## Tablet and phone layouts

In Compact Cards on tablet-width feeds, the vote, comment and share row sits beside the thumbnail, so rows with a thumbnail stay short. On phone widths the row spans the post below the thumbnail. Reddit continues to place native actions in its own overflow menu when they do not fit.

## Media

Native galleries retain Reddit's slide sizing and navigation. **View Media** shows one image per gallery slide in order, without feed thumbnails or decorative background copies. Swipe left or right to turn the pages; zoomed in, your finger moves the picture instead.

Previews recover when Reddit refreshes a post or loads its media later. Hide, blur and collapse also apply to media previews. **Close Media** pauses native audio/video; embedded providers keep their own playback controls.

## Local collections

Use **Save to Collection** in **Thread Actions**. The collection field suggests the names you already use, and a comment is titled with its first words. Open **Local Collections** in the feed bar or **Read → Local Collections** to manage up to 500 bookmarks. Settings export/import includes this library; private notes stay in your local userscript storage until you export them.

## Read tracking

Set **Feed → Read Posts** to **Mark** to mark posts when opening them or using **Mark Read**, or **Mark and Hide** to also hide them. **Mark Above Read** in a post's **Thread Actions** marks every loaded post above it at once. **Mark on Scroll** also marks posts you have had on the screen for a moment; with **Mark on Scroll and Hide** they stay where they are and are hidden the next time the page loads. **Show Read Posts** and **Undo Read Change** stay in the feed bar. Read markers expire after 30 days.

## Comment navigation

Discussion controls sit in Reddit’s own comment row, after its sort menu: a Jump list, previous and next arrows, and a More menu. Choose **Top-Level Comments** in the Jump list to go from one top-level comment to the next, or back, also from inside a reply chain. Each comment’s **Thread Actions** icon shares Reddit’s native footer. Open it for local tags, parent context, collapse and other comment actions.

On discussion pages, use **Next Top-Level Thread**, **Next Sibling Comment** or **Collapse / expand loaded replies** while keeping the parent available. **Search Loaded Comments** outlines matching comments and offers Previous/Next; hidden, collapsed, gated and unloaded content is excluded. Search and jumps cover the first 2,000 loaded comments.

## Returning to a feed

With a recognized account, Thread can return you to a loaded post and its screen offset when you come back to a feed. It respects an already-restored browser position and stops after a bounded wait if the saved post is unavailable. It does not load missing feed pages.

Account switching is unavailable. Thread uses native page data and keeps personal records local.

## Shared menu

Each section is a drawer: opening one closes the others, and the menu reopens on the one you used last. Open **System** for status, diagnostics, troubleshooting and Reset. Menu sizing is in **Look**. With multiple ExtraPotions products on the same page, their tabs stack on the right edge of the window. Donations are available from the header heart.

## Support and verification

[Report a problem](https://github.com/ExtraPotions/Thread/issues).

## Look

The menu is charcoal with orange highlights, in Light, Dark and System. System follows your device and updates when its appearance changes. Site theme uses the same charcoal with orange highlights and the same three choices and is independent of the menu. Legacy palette settings migrate to System. Gem themes, palette choices and custom menu opacity are no longer available.
