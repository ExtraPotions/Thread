# Your Data

[Back to the README](../README.md)

Thread has no server, no statistics and no ads. Your records stay in your browser.

## What it reads

The Reddit page you have open, and which account is signed in: Thread asks Reddit for its name and id, so that each account has its own records.

## What it keeps

In your userscript manager, separately for each Reddit account you use in this browser, and once for reading signed out:

- your settings, filters, and views and sort orders for communities;
- the tags, notes and nicknames you give people, and whom you ignore;
- your local collections with their notes;
- the posts you read, the posts a filter hid, the discussions you visited with the comments you read and collapsed there, and your place in each feed with its address, a search included;
- up to five copies of your settings, filters, people and collections from before an import;
- which layout Reddit had before a community's view changed it.

It also keeps the names and ids of up to 20 of your accounts, the installed version, the notices already shown and the last update check. Notes are plain text: anyone who can use your browser profile can read them.

In Reddit's own browser storage are the menu's size and last open section and the last update check, and until you close the tab the last page and a change of layout. Reddit can read these and what Thread shows in its page, such as tags, nicknames, and a note while you have it open.

**System → Reset All Settings** deletes the records of every account in your userscript manager. Two things stay there: the note about Reddit's own layout, until the next feed has given that layout back, and how often you reset Thread, so that a tab you opened before can't bring old records back. Such a tab saves none until you reload it. The rest goes when you clear Reddit's site data in your browser.

## What leaves your browser

- **Update check:** Thread asks GitHub for its newest version: by itself at most every 12 hours and after an update, and when you press Check for Updates. It sends no cookies and nothing about you or your settings. GitHub sees your internet address and browser, as every website does. Turn it off in **Look → Update Notifications**.
- **Installing and updating:** your userscript manager gets Thread and its icon from GitHub.
- **Media from other sites:** a picture or player that Reddit links to loads from that site when you open it. That site sees your internet address, and a player also that you come from Reddit.
- **Reddit's own layout:** a view that needs Reddit's Card or Compact layout sets it in Reddit's View menu, and Reddit saves that with your account.

## What you can share

These hand you text or a file. It reaches nobody until you paste or send it, so read it first. Issues on GitHub are public.

- **Report a Problem** opens GitHub with only the product and its version, and copies a short report to your clipboard: versions, status, other ExtraPotions products on the page, your browser and userscript manager, the site, the window size and the last errors. Links, paths, email addresses and what looks like sign-in data are taken out of the errors, but no filter catches everything.
- **Diagnostics → Copy** copies Thread's own state: its version, how many posts it handles, faulty filters, whether your records can be saved, and whether it knows your account, but not its name.
- **Settings Transfer → Export Current Account** saves a file with your settings, filters, people with their notes, and collections.
