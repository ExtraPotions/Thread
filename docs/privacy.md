# Your Data

[Back to the README](../README.md)

Thread has no server, no statistics and no ads. Your records stay in your browser. Only Sync sends some, to a computer of your own, once you have set it up.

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

It also keeps the names and ids of up to 20 of your accounts, the menu's size, width, place and last open section, the installed version, the notices already shown and the last update check. With Sync it also keeps its address, the device's name and number, and for each account a copy of what was last synced. Notes are plain text: anyone who can use your browser profile can read them.

In Reddit's own browser storage, and only until you close the tab, are the last page and a change of layout. Older versions also kept the menu's size and the last update check there; Thread deletes them when you visit. Reddit can read its storage and what Thread shows in its page, such as tags, nicknames, and a note while you have it open.

**System → Reset All Settings** deletes the records of every account in your userscript manager and ends Sync on this device. Two things stay there: the note about Reddit's own layout, until the next feed has given that layout back, and how often you reset Thread and when you last did, so that a tab you opened before can't bring old records back. Such a tab starts afresh when you reload it.

## What leaves your browser

- **Update check:** Thread asks GitHub for its newest version: by itself at most every 12 hours and after an update, and when you switch the check on. It sends no cookies and nothing about you or your settings. GitHub sees your internet address and browser, as every website does. Turn it off in **System → Update Notifications**.
- **Installing and updating:** your userscript manager gets Thread and its icon from GitHub.
- **Media from other sites:** a picture or player that Reddit links to loads from that site when you open it. That site sees your internet address, and a player also that you come from Reddit.
- **Reddit's own layout:** a view that needs Reddit's Card or Compact layout sets it in Reddit's View menu, and Reddit saves that with your account.

## Sync, if you set it up

Sync is off until you enter the address of [your own sync service](https://github.com/ExtraPotions/exp-core/tree/main/sync#readme) under **System → Sync**. Thread then sends to that address, and nowhere else:

- for the account that is signed in, with its name: the posts you read, your filters, your local collections, and the tags, notes, nicknames and ignores you gave people. It sends them when you open Reddit or come back to it, and when you change something. Settings stay on each device;
- the name you gave the device, or its kind, such as iPad;
- the report that **Diagnostics → Copy** copies: at most every five minutes while Reddit is on screen, and when you press **Copy**.

The service keeps one merged copy, the last report of each device, and for 90 days what was removed. Every device gets the whole copy, with all accounts that use this service. It asks for no password, so let only your own devices reach it. Clear the address to stop. What is on the service and on your other devices stays there, also after a Reset on this one.

## What you can share

These hand you text or a file. It reaches nobody until you paste or send it, so read it first. Issues on GitHub are public.

- **Report a Problem** opens GitHub with only the product and its version, and copies a short report to your clipboard: version, status, your browser and userscript manager, the site, the window size and the last errors.
- **Diagnostics → Copy** copies a longer one. It adds how many posts Thread handles, faulty filters, whether your records can be saved, whether it knows your account, your language and display preferences, how the page is built (counts and loading times), and up to 100 messages and errors from its console. Thread itself adds neither your account's name nor any text of the page.
- **Settings Transfer → Export** saves a file with the settings, filters, people with their notes, and collections of the account that is signed in.
- **Sync File → Export** saves a file with the filters, people with their notes, collections and read posts of that account.

From messages and errors, both reports take out links, paths, email addresses and what looks like sign-in data. Reddit writes its own messages, though, and one can hold a name, so no filter catches everything.
