---
title: ChoPaeng
headline: A website, bots and a staff dashboard that run as one system
summary: ChoPaeng runs treasure islands for an Animal Crossing community. Members find open islands and order items on the website or in Discord. Behind it, the system checks each arriving visitor against their membership and alerts staff when something doesn’t match.
order: 1
published: true
url: https://www.chopaeng.com
screenshot: ../../assets/work/chopaeng-islands.png
screenshotAlt: ChoPaeng's island page, showing 46 of 48 islands online, a search box, and cards for each island with its map.
phoneScreenshot: ../../assets/work/chopaeng-islands-phone.png
facts:
  - value: 1.4M
    label: flights, searches, orders and site visits counted
  - value: 34k
    label: Discord members
  - value: '48'
    label: islands monitored
factsSource: From ChoPaeng’s own live counters, 25 December 2026
gallery:
  - image: ../../assets/work/chopaeng-orders.png
    alt: The order page, with ready-made packs on the left and the member’s own order on the right.
    caption: Members build an order on the website, and the bot delivers it in the game.
  - image: ../../assets/work/chopaeng-catalog.png
    alt: The catalog page, showing 7,135 items with search, language, category, color and season filters.
    caption: The catalog holds 7,135 items and can be searched in other languages.
---

## The problem

ChoPaeng’s members sign up through Discord, Patreon, Twitch or Google. When they fly to an island, they arrive as a game character with a different name. Some islands are open to everyone and some are for paying members, so for every arrival somebody has to know who has just landed and whether they’re allowed to be there.

With 48 islands running at once, people can’t do that by hand.

## What was built

**A check on every arrival.** The system reads each landing and works out which member it is, using their nickname, their saved characters and whether they had just asked for the island’s code. If the visitor and the membership don’t match, staff get an alert with the actions they need on it: admit, warn, remove, or look into it further.

**A website members use every day.** It shows which islands are open and what’s on them, searches the full item and villager catalog, takes orders, and keeps each member’s profile. It’s available in 11 languages.

**Bots for Discord and Twitch.** Members can search, order and check islands without leaving the chat they’re already in.

**A dashboard for staff.** Arrivals, islands, announcements and the record of who did what are in one place.

## How it fits together

The website, both bots and the dashboard all use the same API and database, so an answer given in Discord is the same answer the website gives. The API and bots are written in Python with a MariaDB database. The website is React and TypeScript, served by Cloudflare, with pages prepared in advance so they load quickly and show up in search.

More than 90 files of automated tests check the API and bots.

ChoPaeng is an unofficial fan community. Animal Crossing is a trademark of Nintendo, which isn’t involved in this work.
