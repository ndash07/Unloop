# Unloop

**Find the way out of your subscriptions.**

Paste a website link. Unloop searches public help and policy pages for cancellation guidance, shows the instructions with their sources, and points you to the account page or guide to take the next step.

**[Try the live demo](https://instant-cove-udkss1d.tmp.now)**

## What you can do

- **Find cancellation steps.** Drop a link and follow source-backed guidance when available.
- **See the evidence.** Read the original sources, with live checks and dated references clearly labelled.
- **Organise your subscriptions.** Track amounts, billing frequency, payment dates and cancellation deadlines in one workspace.

To try it, open **Inspect website**, enter `dropbox.com`, and choose **Find cancellation steps**. You sign in and confirm any cancellation on the provider’s website. A lookup never cancels a subscription.

## Built with

Next.js, React, TypeScript and Tailwind CSS, hosted on Vercel. The Supabase integration includes **Auth**, **PostgreSQL** for saved records, and **private Storage** for evidence files, with owner-based access policies.

**Demo status:** Supabase is not connected yet. The live app uses a labelled sample workspace; edits are temporary. Sign-in, cloud saving and uploads require a configured Supabase project.

The current finder reads public pages using text extraction. It cannot guarantee results on every site or inspect signed-in accounts. A browser extension with on-page guidance is planned.

## Run locally

Use Node.js 24:

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://127.0.0.1:5173/).

[Setup, deployment and checks](DEVELOPMENT.md) · [Supabase setup](supabase/README.md) · [Product roadmap](PRODUCT_SPEC.md)
