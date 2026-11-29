---
title: About
layout: layouts/page.html
summary: Platform engineer, indie app maker and runner from Zevenbergen. I like open tools, RSS and building small things that do one job well.
permalink: /about/
---

<!-- TODO: add a photo here -->

Hi, I'm Mijndert. I build cloud infrastructure for a living and small, useful software for fun. I live in Zevenbergen, in the west of Noord-Brabant, with my wife and our corgi, Sam.

One of my goals for 2026 was to consume less and create more. This page is mostly the evidence: the apps and tools I've made, what I believe about software, and what I get up to away from a keyboard.

## Currently

- Building FeedRepeater and a redesign of this site
- Reading book title
- Playing game title
- Running three times a week

<p class="muted">Updated October 2026</p>

## Things I make

Most of these started because I wanted the thing to exist for myself. Where it made sense, I open-sourced it or made it free.

{% set projectItems = projects %}
{% include 'partials/projects-list.html' %}

## What I care about

I like tools I can own. That means open source where possible, privacy by default, and self-hosting when it's practical. This site is built with Eleventy and served from an OpenBSD box, and a Synology at home runs Jellyfin, Forgejo and my own Grafana monitoring. RSS is how I follow the web, which is why so many of my side projects end up being about feeds.

I also think a useful tool shouldn't sit behind a paywall. When CalAction started getting real use, I removed the Pro upgrade and made the whole app free.

At work and at home I stick to one rule: if it's not in code, it might as well not exist. Infrastructure, configuration and documentation all belong in a Git repository, written clearly enough that the code explains itself.

## Away from the keyboard

I run three times a week, mostly to clear my head. I'm not a marathoner (my longest run so far is 16 km), but I've come to rely on the routine. When the roads are icy, I swap the run for the rowing machine.

The rest of my free time goes to family, books and games. I play mostly single-player video games these days, spread across a Steam Deck, a Switch and an Xbox, and I have a weakness for incremental games I end up completing to 100%. Board games are for evenings with friends and family. I follow Formula 1, I'm slowly learning to cook properly on a Big Green Egg, and I carry a Sony RX100 IV around while chasing Fuji-style film looks.

## Work

By day I'm Lead Platform Engineer at [Otrium](https://www.otrium.com), a fashion marketplace in Amsterdam. I look after our AWS and Kubernetes platform, security and cloud costs, and I coach and manage the engineers who keep it all running.

Before that I spent nearly eight years as an AWS consultant at inQdo Cloud, moving data centres into AWS and tidying up existing setups for clients ranging from banks to web agencies. All in, I've worked in infrastructure for 18 years, starting as a sysadmin in 2008. The full history is on [LinkedIn](https://www.linkedin.com/in/mijndertstuij/).

## Elsewhere

The best way to reach me is on [Mastodon](https://fosstodon.org/@mijndert). You can also find my code on [GitHub](https://github.com/mijndert), follow this site via [RSS](/feeds/), or email me at <!-- TODO: email address -->.
